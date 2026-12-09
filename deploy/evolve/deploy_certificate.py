#!/usr/bin/env python3
"""Install a renewed certificate atomically and gracefully reload Caddy."""

import os
from pathlib import Path
import shutil
import ssl
import subprocess
import tempfile

TARGET = Path("/etc/caddy/logos-tls")
LIVE = Path("/var/lib/logos-acme/config/live/logos-ip")


def run(*args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError("Certificate deployment command failed: " + " ".join(args[:2]))


def atomic_copy(data, target):
    descriptor, name = tempfile.mkstemp(prefix=".certificate-", dir=TARGET)
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(data)
        shutil.chown(name, user="root", group="caddy")
        os.chmod(name, 0o640)
        os.replace(name, target)
    finally:
        Path(name).unlink(missing_ok=True)


def main():
    if os.geteuid() != 0:
        raise RuntimeError("Certificate deployment requires root.")
    lineage = Path(os.environ.get("RENEWED_LINEAGE", str(LIVE))).resolve()
    if lineage != LIVE.resolve():
        raise RuntimeError("Unexpected certificate lineage.")
    chain, key = lineage / "fullchain.pem", lineage / "privkey.pem"
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(chain, key)
    run("openssl", "x509", "-in", str(chain), "-noout", "-checkend", "86400")
    TARGET.mkdir(mode=0o750, exist_ok=True)
    shutil.chown(TARGET, user="root", group="caddy")
    TARGET.chmod(0o750)
    names = ("fullchain.pem", "privkey.pem")
    previous = {name:(TARGET / name).read_bytes() if (TARGET / name).exists() else None for name in names}
    try:
        atomic_copy(chain.read_bytes(), TARGET / names[0])
        atomic_copy(key.read_bytes(), TARGET / names[1])
        run("caddy", "validate", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile")
        run("systemctl", "reload", "caddy.service")
    except Exception:
        for name, data in previous.items():
            if data is None:
                (TARGET / name).unlink(missing_ok=True)
            else:
                atomic_copy(data, TARGET / name)
        raise
    print("Logos certificate deployed and Caddy reloaded.")


if __name__ == "__main__":
    main()
