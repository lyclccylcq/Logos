#!/usr/bin/env python3
"""Install a prebuilt Logos release alongside Evolve, without changing Evolve."""

import argparse
import hashlib
from ipaddress import ip_address
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import socket
import sqlite3
import subprocess
import tempfile
import time
import urllib.request
from urllib.parse import urlsplit

from public_ip import CERTIFICATE_DIR, build_caddy_site, build_proxy, pages_origin_from_environment


def run(*args, input=None):
    result = subprocess.run(args, input=input, text=True, capture_output=True)
    if result.returncode:
        # Commands can process credentials. Keep their output out of deployment logs.
        raise RuntimeError("Command failed: " + " ".join(args[:2]))
    return result.stdout.strip()


def write_private(path, content, group, mode=0o640):
    path.write_text(content)
    shutil.chown(path, user="root", group=group)
    path.chmod(mode)


def node_runtime():
    link = Path("/opt/logos/node")
    if link.exists():
        version = run(str(link / "bin/node"), "--version")
        if not version.startswith("v24."):
            raise RuntimeError("An existing Logos runtime is outside Node.js 24.")
        return version
    base = "https://nodejs.org/dist/latest-v24.x/"
    with urllib.request.urlopen(base + "SHASUMS256.txt", timeout=45) as response:
        manifest = response.read(100_000).decode()
    match = re.search(
        r"^([a-f0-9]{64})\s+(node-v24\.\d+\.\d+-linux-x64\.tar\.xz)$",
        manifest,
        re.MULTILINE,
    )
    if not match:
        raise RuntimeError("The official Node.js 24 checksum manifest is invalid.")
    checksum, filename = match.groups()
    runtime_root = Path("/opt/logos/runtime")
    runtime_root.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".download-", dir=runtime_root) as temp:
        archive = Path(temp) / filename
        digest = hashlib.sha256()
        size = 0
        with urllib.request.urlopen(base + filename, timeout=60) as response:
            with archive.open("wb") as target:
                while chunk := response.read(1024 * 1024):
                    size += len(chunk)
                    if size > 128 * 1024 * 1024:
                        raise RuntimeError("Unexpected Node.js archive size.")
                    digest.update(chunk)
                    target.write(chunk)
        if digest.hexdigest() != checksum:
            raise RuntimeError("Node.js archive checksum mismatch.")
        run("tar", "-xJf", str(archive), "-C", temp)
        extracted = Path(temp) / filename.removesuffix(".tar.xz")
        destination = runtime_root / extracted.name
        if destination.exists():
            raise RuntimeError("Runtime destination already exists without a symlink.")
        shutil.move(str(extracted), destination)
    link.symlink_to(destination)
    return run(str(link / "bin/node"), "--version")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--release", required=True, type=Path)
    parser.add_argument("--release-id", required=True)
    parser.add_argument("--initial-db", required=True, type=Path)
    parser.add_argument("--access", required=True, type=Path)
    args = parser.parse_args()
    if os.geteuid() != 0:
        raise RuntimeError("Run this installer through sudo.")
    if not re.fullmatch(r"[0-9]{8}T[0-9]{6}Z", args.release_id):
        raise RuntimeError("Invalid release identifier.")
    access = json.loads(args.access.read_text())
    parsed = urlsplit(access["url"])
    if (
        parsed.scheme != "https"
        or not re.fullmatch(r"[a-z0-9.-]+", parsed.netloc)
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
        or access["username"] != "logos"
        or not re.fullmatch(r"[A-Za-z0-9_-]{24,128}", access["password"])
    ):
        raise RuntimeError("Invalid access configuration.")
    if run("systemctl", "is-active", "evolve.service") != "active":
        raise RuntimeError("Evolve must be healthy before deploying Logos.")
    evolve_pid = run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value")
    if not Path("/etc/systemd/system/logos.service").exists():
        with socket.socket() as probe:
            if probe.connect_ex(("127.0.0.1", 4173)) == 0:
                raise RuntimeError("Port 4173 is already in use.")
    for unit in ("logos.service", "logos-backup.service", "logos-backup.timer"):
        path = Path("/etc/systemd/system") / unit
        if path.exists() and not path.read_text().startswith("# Managed by Logos"):
            raise RuntimeError("Refusing to replace an unmanaged unit: " + unit)

    root = Path("/opt/logos")
    releases = root / "releases"
    releases.mkdir(parents=True, exist_ok=True)
    current = root / "current"
    if current.exists() and not current.is_symlink():
        raise RuntimeError("The current release path must be a symlink.")
    release = releases / args.release_id
    if release.exists():
        raise RuntimeError("This release already exists.")
    try:
        user = pwd.getpwnam("logos")
        if user.pw_dir != "/var/lib/logos":
            raise RuntimeError("The existing logos user has an unexpected home directory.")
    except KeyError:
        run("useradd", "--system", "--user-group", "--home-dir", "/var/lib/logos", "--no-create-home",
            "--shell", "/usr/sbin/nologin", "logos")
    state = Path("/var/lib/logos")
    state.mkdir(exist_ok=True)
    shutil.chown(state, user="logos", group="logos")
    state.chmod(0o700)
    config_dir = Path("/etc/logos")
    config_dir.mkdir(exist_ok=True)
    shutil.chown(config_dir, user="root", group="logos")
    config_dir.chmod(0o750)

    runtime_version = node_runtime()
    shutil.copytree(args.release, release)
    # Uploaded files are public application code. Runtime secrets live elsewhere.
    for directory, dirs, files in os.walk(release):
        Path(directory).chmod(0o755)
        for name in files:
            (Path(directory) / name).chmod(0o644)
    run(str(root / "node/bin/node"), "--check", str(release / "server/index.mjs"))

    database = state / "logos.sqlite"
    migrated = not database.exists()
    if migrated:
        with sqlite3.connect(args.initial_db.resolve().as_uri() + "?mode=ro&immutable=1", uri=True) as db:
            if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise RuntimeError("The initial database failed its integrity check.")
        shutil.copyfile(args.initial_db, database)
        shutil.chown(database, user="logos", group="logos")
        database.chmod(0o600)
    environment = config_dir / "logos.env"
    if not environment.exists():
        template = (release / "deploy/evolve/logos.env.example").read_text()
        template = re.sub(r"^PUBLIC_ORIGIN=.*$", "PUBLIC_ORIGIN=" + access["url"],
                          template, flags=re.MULTILINE)
        write_private(environment, template, "logos")

    previous = str(current.resolve()) if current.is_symlink() else None
    next_link = root / ".current-next"
    next_link.symlink_to(release)
    next_link.replace(current)
    for unit in ("logos.service", "logos-backup.service", "logos-backup.timer"):
        target = Path("/etc/systemd/system") / unit
        shutil.copyfile(release / "deploy/evolve" / unit, target)
        target.chmod(0o644)
    run("systemd-analyze", "verify", "/etc/systemd/system/logos.service",
        "/etc/systemd/system/logos-backup.service", "/etc/systemd/system/logos-backup.timer")
    run("systemctl", "daemon-reload")
    try:
        run("systemctl", "restart", "logos.service")
        for attempt in range(20):
            try:
                with urllib.request.urlopen("http://127.0.0.1:4173/api/health", timeout=3) as response:
                    if json.load(response)["status"] == "ok":
                        break
            except Exception:
                time.sleep(0.5)
        else:
            raise RuntimeError("Logos did not become healthy.")
    except Exception:
        if previous:
            next_link.symlink_to(previous)
            next_link.replace(current)
            run("systemctl", "restart", "logos.service")
        else:
            run("systemctl", "stop", "logos.service")
        raise

    caddyfile = Path("/etc/caddy/Caddyfile")
    fragment = Path("/etc/caddy/logos.caddy")
    old_config = caddyfile.read_text()
    old_fragment = fragment.read_text() if fragment.exists() else None
    caddy_version = run("caddy", "version")
    version_match = re.match(r"v?(\d+)\.(\d+)", caddy_version)
    if not version_match:
        raise RuntimeError("Cannot determine Caddy version.")
    directive = "basic_auth" if tuple(map(int, version_match.groups())) >= (2, 8) else "basicauth"
    password_hash = run("caddy", "hash-password", "--algorithm", "bcrypt",
                        input=access["password"] + "\n")
    pages_origin = pages_origin_from_environment(environment.read_text())
    try:
        address = ip_address(parsed.hostname)
    except ValueError:
        site = (
            parsed.netloc + " {\n" + build_proxy(access["username"], password_hash, directive, pages_origin) + "}\n"
        )
    else:
        if address.version != 4 or not (Path(CERTIFICATE_DIR) / "fullchain.pem").is_file():
            raise RuntimeError("Publish the public IP certificate before deploying this release.")
        site = build_caddy_site(str(address), access["username"], password_hash, directive, pages_origin)
    write_private(fragment, site, "caddy")
    import_line = "import /etc/caddy/logos.caddy"
    new_config = old_config
    if import_line not in old_config.splitlines():
        new_config = old_config.rstrip() + "\n\n# Logos managed site\n" + import_line + "\n"
    candidate = Path("/etc/caddy/.Caddyfile.logos-candidate")
    write_private(candidate, new_config, "caddy")
    try:
        run("caddy", "validate", "--config", str(candidate), "--adapter", "caddyfile")
        backup = Path("/etc/caddy/Caddyfile.before-logos." + args.release_id)
        write_private(backup, old_config, "root", 0o600)
        write_private(caddyfile, new_config, "caddy")
        run("systemctl", "reload", "caddy.service")
    except Exception:
        write_private(caddyfile, old_config, "caddy")
        if old_fragment is None:
            fragment.unlink(missing_ok=True)
        else:
            write_private(fragment, old_fragment, "caddy")
        run("systemctl", "reload", "caddy.service")
        raise
    finally:
        candidate.unlink(missing_ok=True)
    run("systemctl", "enable", "logos.service", "logos-backup.timer")
    run("systemctl", "start", "logos-backup.service", "logos-backup.timer")
    if run("systemctl", "show", "evolve.service", "-p", "MainPID", "--value") != evolve_pid:
        raise RuntimeError("Evolve's process changed during deployment. Inspect its service.")
    if run("systemctl", "is-active", "evolve.service") != "active":
        raise RuntimeError("Evolve is no longer active.")
    print(json.dumps({"release":args.release_id, "node":runtime_version, "databaseMigrated":migrated,
                      "url":access["url"], "evolveProcessUnchanged":True}, indent=2))


if __name__ == "__main__":
    main()
