#!/usr/bin/env python3
"""Update app code and enable an authenticated Pages frontend on the shared VM."""

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import time
import urllib.request
from urllib.parse import urlsplit

from public_ip import build_caddy_site, pages_origin_from_environment
from release import stage_release


def run(*args):
    result = subprocess.run(args, capture_output=True, text=True, timeout=60)
    if result.returncode:
        raise RuntimeError("Command failed: " + " ".join(args[:2]))
    return result.stdout.strip()


def write(path, content, group="root", mode=0o600):
    path.write_bytes(content.encode() if isinstance(content, str) else content)
    shutil.chown(path, user="root", group=group)
    path.chmod(mode)


def health():
    for attempt in range(30):
        try:
            with urllib.request.urlopen("http://127.0.0.1:4173/api/health", timeout=2) as response:
                if json.load(response)["status"] == "ok":
                    return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError("Logos did not become healthy")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--release", required=True, type=Path)
    parser.add_argument("--pages-origin", required=True)
    parser.add_argument("--multi-user", action="store_true", help="Enable invitation accounts and browser sign-in")
    parser.add_argument("--app-url", help="Trusted frontend base URL for invitation links, including its path")
    args = parser.parse_args()
    if os.geteuid() != 0:
        raise RuntimeError("Run through sudo")
    current = Path("/opt/logos/current")
    if not current.is_symlink():
        raise RuntimeError("Existing Logos installation required")
    previous = current.resolve()
    fragment = Path("/etc/caddy/logos.caddy")
    environment = Path("/etc/logos/logos.env")
    old_fragment = fragment.read_bytes()
    old_environment = environment.read_bytes()
    match = re.search(rb"\b(logos)\s+(\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53})", old_fragment)
    address = re.search(r"^PUBLIC_ORIGIN=https://([0-9.]+)$", old_environment.decode(), re.MULTILINE)
    multi_user = args.multi_user or bool(re.search(rb"^LOGOS_MULTI_USER=1$", old_environment, re.MULTILINE))
    if not address or (not match and not multi_user):
        raise RuntimeError("Expected protected public IP deployment")
    username, password_hash = (part.decode() for part in match.groups()) if match else (None, None)
    directive = "basic_auth" if b"basic_auth {" in old_fragment else "basicauth"
    site = build_caddy_site(address.group(1), username, password_hash, directive, args.pages_origin, multi_user)
    text = old_environment.decode()
    text = re.sub(r"^PAGES_ORIGIN=.*\n?", "", text, flags=re.MULTILINE)
    text = re.sub(r"^LOGOS_AUTH_REQUIRED=.*\n?", "", text, flags=re.MULTILINE)
    text = text.rstrip() + "\nPAGES_ORIGIN=" + args.pages_origin + "\n"
    text += "LOGOS_AUTH_REQUIRED=1\n"
    if multi_user:
        text = re.sub(r"^LOGOS_MULTI_USER=.*\n?", "", text, flags=re.MULTILINE)
        text += "LOGOS_MULTI_USER=1\n"
        if args.app_url:
            app = urlsplit(args.app_url)
            if (not re.fullmatch(r"https://[A-Za-z0-9.:-]+/[A-Za-z0-9_./-]*", args.app_url)
                    or "https://" + app.netloc not in (args.pages_origin, "https://" + address.group(1))):
                raise RuntimeError("Invalid frontend base URL")
            text = re.sub(r"^LOGOS_APP_URL=.*\n?", "", text, flags=re.MULTILINE)
            text += "LOGOS_APP_URL=" + args.app_url + "\n"
    if pages_origin_from_environment(text) != args.pages_origin:
        raise RuntimeError("Invalid Pages configuration")
    if run("systemctl", "is-active", "evolve.service") != "active":
        raise RuntimeError("Evolve must be healthy")
    evolve_pid = run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup = Path("/var/backups") / ("logos-pages-" + stamp)
    backup.mkdir(mode=0o700)
    write(backup / "logos.caddy", old_fragment)
    write(backup / "logos.env", old_environment)
    write(backup / "previous-release", str(previous))
    with sqlite3.connect("file:/var/lib/logos/logos.sqlite?mode=ro", uri=True) as source:
        has_accounts = source.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").fetchone()
        if not has_accounts:
            with sqlite3.connect(backup / "logos.sqlite") as destination:
                source.backup(destination)
    if has_accounts:
        backup_env = {**os.environ, "LOGOS_DB_PATH": "/var/lib/logos/logos.sqlite"}
        key_match = re.search(r"^LOGOS_SECRET_FILE=(.*)$", old_environment.decode(), re.MULTILINE)
        if key_match:
            backup_env["LOGOS_SECRET_FILE"] = key_match.group(1).strip().strip("\"'")
        result = subprocess.run(["/opt/logos/node/bin/node", str(args.release / "scripts/backup.mjs"), str(backup / "logos.sqlite")], env=backup_env, capture_output=True, timeout=60)
        if result.returncode:
            raise RuntimeError("Full account backup failed; app version was not changed")
    (backup / "logos.sqlite").chmod(0o600)
    release = Path("/opt/logos/releases") / stamp
    stage_release(args.release, release, "/opt/logos/node/bin/node")
    next_link = Path("/opt/logos/.current-next")
    try:
        write(fragment, site, "caddy", 0o640)
        run("caddy", "validate", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile")
        write(environment, text, "logos", 0o640)
        next_link.symlink_to(release)
        next_link.replace(current)
        run("systemctl", "restart", "logos.service")
        health()
        run("systemctl", "reload", "caddy.service")
        if run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value") != evolve_pid:
            raise RuntimeError("Evolve process changed")
    except Exception:
        write(fragment, old_fragment, "caddy", 0o640)
        write(environment, old_environment, "logos", 0o640)
        next_link.unlink(missing_ok=True)
        next_link.symlink_to(previous)
        next_link.replace(current)
        run("systemctl", "restart", "logos.service")
        run("systemctl", "reload", "caddy.service")
        raise
    print(json.dumps({"release":str(release), "rollbackDirectory":str(backup),
                      "pagesOrigin":args.pages_origin, "evolveProcessUnchanged":True}))


if __name__ == "__main__":
    main()
