"""Caddy configuration shared by initial publishing and later app releases."""

from ipaddress import IPv4Address
import re

ACME_ROOT = "/var/lib/logos-acme"
WEBROOT = ACME_ROOT + "/webroot"
CERTIFICATE_DIR = "/etc/caddy/logos-tls"
DEPLOY_HOOK = "/usr/local/libexec/logos-certificate-deploy"


def with_default_sni(config, address):
    address = str(IPv4Address(address))
    existing = re.search(r"^\s*default_sni\s+(\S+)", config, re.MULTILINE)
    if existing:
        if existing.group(1) != address:
            raise ValueError("An existing default TLS name needs manual review")
        return config
    lines = config.splitlines(keepends=True)
    first = next((index for index,line in enumerate(lines) if line.strip() and not line.lstrip().startswith("#")), None)
    if first is not None and lines[first].strip() == "{":
        lines.insert(first + 1, "\tdefault_sni " + address + "\n")
        return "".join(lines)
    return "{\n\tdefault_sni " + address + "\n}\n\n" + config


def build_caddy_site(address, username, password_hash, directive="basicauth"):
    address = str(IPv4Address(address))
    if not re.fullmatch(r"[A-Za-z0-9_-]+", username):
        raise ValueError("Invalid authentication username")
    if not re.fullmatch(r"\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}", password_hash):
        raise ValueError("Invalid bcrypt hash")
    if directive not in {"basicauth", "basic_auth"}:
        raise ValueError("Invalid Caddy authentication directive")
    return (
        "# Managed by Logos public IP deployment\n"
        + "http://" + address + " {\n"
        + "\thandle /.well-known/acme-challenge/* {\n"
        + "\t\troot * " + WEBROOT + "\n\t\tfile_server\n\t}\n"
        + "\thandle {\n\t\tredir https://" + address + "{uri} 308\n\t}\n}\n\n"
        + "https://" + address + " {\n"
        + "\ttls " + CERTIFICATE_DIR + "/fullchain.pem " + CERTIFICATE_DIR + "/privkey.pem\n"
        + "\tencode zstd gzip {\n\t\tmatch {\n"
        + "\t\t\theader Content-Type application/json*\n"
        + "\t\t\theader Content-Type text/html*\n"
        + "\t\t\theader Content-Type text/css*\n"
        + "\t\t\theader Content-Type text/javascript*\n"
        + "\t\t\theader Content-Type application/javascript*\n"
        + "\t\t\theader Content-Type image/svg+xml*\n\t\t}\n\t}\n"
        + "\t" + directive + " {\n\t\t" + username + " " + password_hash + "\n\t}\n"
        + "\treverse_proxy 127.0.0.1:4173 {\n\t\tflush_interval -1\n\t}\n}\n"
    )
