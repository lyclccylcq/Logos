#!/usr/bin/env python3
"""Publish the existing Logos service with trusted HTTPS on its static IPv4."""

import argparse
import datetime
from ipaddress import IPv4Address
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import tempfile
import time
import urllib.request

from public_ip import ACME_ROOT, CERTIFICATE_DIR, DEPLOY_HOOK, WEBROOT, build_caddy_site, with_default_sni, pages_origin_from_environment


def run(*args, timeout=300):
    environment = os.environ.copy()
    environment.update({"DEBIAN_FRONTEND":"noninteractive", "PIP_DISABLE_PIP_VERSION_CHECK":"1",
                        "PIP_NO_INPUT":"1", "PIP_CONFIG_FILE":"/dev/null",
                        "PIP_EXTRA_INDEX_URL":"", "PIP_TRUSTED_HOST":""})
    result = subprocess.run(args, capture_output=True, text=True, timeout=timeout, env=environment)
    if result.returncode:
        # ACME output can contain account details. Keep credential-bearing logs private.
        log = Path(ACME_ROOT) / "setup-error.log"
        log.write_text(result.stdout + result.stderr)
        log.chmod(0o600)
        raise RuntimeError("Command failed: " + " ".join(args[:2]) + "; details in " + str(log))
    return result.stdout.strip()


def write_file(path, content, group="root", mode=0o600):
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix=".logos-", dir=path.parent)
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(content.encode() if isinstance(content, str) else content)
        shutil.chown(temporary, user="root", group=group)
        os.chmod(temporary, mode)
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def reload_caddy():
    run("caddy", "validate", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile")
    run("systemctl", "reload", "caddy.service")


def health():
    for attempt in range(30):
        try:
            with urllib.request.urlopen("http://127.0.0.1:4173/api/health", timeout=3) as response:
                if json.load(response)["status"] == "ok":
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("Logos health check failed.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ip", required=True)
    args = parser.parse_args()
    address = str(IPv4Address(args.ip))
    if os.geteuid() != 0:
        raise RuntimeError("Run through sudo.")
    root = Path(ACME_ROOT)
    root.mkdir(mode=0o755, exist_ok=True)
    root.chmod(0o755)
    webroot = Path(WEBROOT)
    challenge = webroot / ".well-known/acme-challenge"
    challenge.mkdir(parents=True, exist_ok=True)
    for directory in (webroot, webroot / ".well-known", challenge):
        directory.chmod(0o755)
    for name in ("config", "work", "staging-config", "staging-work"):
        directory = root / name
        directory.mkdir(mode=0o700, exist_ok=True)
        directory.chmod(0o700)
    logs = Path("/var/log/logos-acme")
    logs.mkdir(mode=0o700, exist_ok=True)
    evolve_pid = run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value")
    if run("systemctl", "is-active", "evolve.service") != "active":
        raise RuntimeError("Evolve is not healthy.")
    health()
    fragment = Path("/etc/caddy/logos.caddy")
    main_config = Path("/etc/caddy/Caddyfile")
    environment = Path("/etc/logos/logos.env")
    old_fragment, old_environment = fragment.read_bytes(), environment.read_bytes()
    old_main = main_config.read_bytes()
    final_main = with_default_sni(old_main.decode(), address)
    auth = re.search(r"^\s*([A-Za-z0-9_-]+)\s+(\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53})\s*$", old_fragment.decode(), re.MULTILINE)
    multi_user = bool(re.search(rb"^LOGOS_MULTI_USER=1$", old_environment, re.MULTILINE))
    if not auth and not multi_user:
        raise RuntimeError("Existing password protection was not found.")
    username, password_hash = auth.groups() if auth else (None, None)
    version = re.match(r"v?(\d+)\.(\d+)", run("caddy", "version"))
    directive = "basic_auth" if tuple(map(int, version.groups())) >= (2, 8) else "basicauth"
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup = Path("/var/backups") / ("logos-public-ip-" + stamp)
    backup.mkdir(mode=0o700)
    write_file(backup / "logos.caddy", old_fragment)
    write_file(backup / "Caddyfile", old_main)
    write_file(backup / "logos.env", old_environment)

    certbot = Path("/opt/logos/certbot/bin/certbot")
    if not certbot.exists():
        print(json.dumps({"stage":"installing-certificate-client"}), flush=True)
        # Use an isolated Python environment. Evolve's Python environment is untouched.
        package = subprocess.run(["dpkg-query", "-W", "-f=${Status}", "python3-venv"], capture_output=True, text=True)
        if package.returncode or package.stdout.strip() != "install ok installed":
            run("apt-get", "update", timeout=300)
            run("apt-get", "install", "-y", "--no-install-recommends", "python3-venv", timeout=300)
        run("python3", "-m", "venv", "/opt/logos/certbot")
        run("/opt/logos/certbot/bin/python", "-m", "pip", "install", "--no-cache-dir", "--only-binary=:all:", "--index-url", "https://pypi.org/simple", "certbot>=5.4,<7", timeout=300)
    certbot_version = run(str(certbot), "--version")
    match = re.search(r"(\d+)\.(\d+)\.(\d+)", certbot_version)
    if not match or tuple(map(int, match.groups())) < (5, 4, 0):
        raise RuntimeError("Certbot 5.4 or later is required.")
    help_text = run(str(certbot), "--help", "all")
    for flag in ("--ip-address", "--preferred-profile", "--webroot-path"):
        if flag not in help_text:
            raise RuntimeError("Certbot is missing required support: " + flag)
    # This negated flag is intentionally hidden from Certbot's help text.
    run(str(certbot), "renew", "--no-random-sleep-on-renew", "--help")
    print(json.dumps({"stage":"runtime-ready", "certbot":certbot_version}), flush=True)

    temporary_site = (
        old_fragment.decode().rstrip() + "\n\nhttp://" + address + " {\n"
        + "\thandle /.well-known/acme-challenge/* {\n\t\troot * " + WEBROOT + "\n\t\tfile_server\n\t}\n"
        + "\thandle {\n\t\trespond \"Logos HTTPS is being configured\" 503\n\t}\n}\n"
    )
    if "# Managed by Logos public IP deployment" in old_fragment.decode():
        temporary_site = old_fragment.decode()
    changed_environment = False
    changed_site = False
    changed_main = False
    try:
        write_file(fragment, temporary_site, "caddy", 0o640)
        changed_site = True
        reload_caddy()
        token = "logos-" + secrets.token_hex(16)
        probe = challenge / token
        probe.write_text(token)
        probe.chmod(0o644)
        try:
            with urllib.request.urlopen("http://" + address + "/.well-known/acme-challenge/" + token, timeout=15) as response:
                if response.read().decode() != token:
                    raise RuntimeError("Public ACME challenge route failed.")
        finally:
            probe.unlink(missing_ok=True)
        print(json.dumps({"stage":"challenge-route-ready"}), flush=True)
        common = [str(certbot), "certonly", "--non-interactive", "--agree-tos", "--register-unsafely-without-email",
                  "--preferred-profile", "shortlived", "--webroot", "--webroot-path", WEBROOT,
                  "--ip-address", address, "--cert-name", "logos-ip", "--key-type", "ecdsa", "--keep-until-expiring"]
        run(*common, "--staging", "--config-dir", str(root / "staging-config"),
            "--work-dir", str(root / "staging-work"), "--logs-dir", str(logs / "staging"), timeout=300)
        print(json.dumps({"stage":"staging-certificate-verified"}), flush=True)
        run(*common, "--config-dir", str(root / "config"), "--work-dir", str(root / "work"),
            "--logs-dir", str(logs), timeout=300)
        print(json.dumps({"stage":"trusted-certificate-issued"}), flush=True)

        here = Path(__file__).resolve().parent
        write_file(Path(DEPLOY_HOOK), (here / "deploy_certificate.py").read_bytes(), "root", 0o750)
        run(DEPLOY_HOOK)
        write_file(fragment, build_caddy_site(address, username, password_hash, directive,
                   pages_origin_from_environment(old_environment.decode()), multi_user), "caddy", 0o640)
        write_file(main_config, final_main, "caddy", 0o640)
        changed_main = True
        text = old_environment.decode()
        if re.search(r"^PUBLIC_ORIGIN=.*$", text, re.MULTILINE):
            text = re.sub(r"^PUBLIC_ORIGIN=.*$", "PUBLIC_ORIGIN=https://" + address, text, flags=re.MULTILINE)
        else:
            text = text.rstrip() + "\nPUBLIC_ORIGIN=https://" + address + "\n"
        write_file(environment, text, "logos", 0o640)
        changed_environment = True
        run("systemctl", "restart", "logos.service")
        health()
        reload_caddy()
        for unit in ("logos-certificate.service", "logos-certificate.timer"):
            target = Path("/etc/systemd/system") / unit
            write_file(target, (here / unit).read_bytes(), "root", 0o644)
        run("systemd-analyze", "verify", "/etc/systemd/system/logos-certificate.service", "/etc/systemd/system/logos-certificate.timer")
        run("systemctl", "daemon-reload")
        run("systemctl", "enable", "--now", "logos-certificate.timer")
        run("systemctl", "start", "logos-certificate.service", timeout=90)
        if run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value") != evolve_pid:
            raise RuntimeError("Evolve process changed during publishing.")
        print(json.dumps({"stage":"published", "url":"https://" + address,
                          "passwordProtection":not multi_user, "multiUser":multi_user, "renewalTimerEnabled":True,
                          "rollbackDirectory":str(backup), "evolveProcessUnchanged":True}), flush=True)
    except Exception:
        if changed_site:
            write_file(fragment, old_fragment, "caddy", 0o640)
        if changed_main:
            write_file(main_config, old_main, "caddy", 0o640)
        if changed_environment:
            write_file(environment, old_environment, "logos", 0o640)
            run("systemctl", "restart", "logos.service")
        reload_caddy()
        raise


if __name__ == "__main__":
    main()
