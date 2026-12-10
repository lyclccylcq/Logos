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


def pages_origin_from_environment(text):
    match = re.search(r"^PAGES_ORIGIN=(.*)$", text, re.MULTILINE)
    if not match:
        return None
    return match.group(1).strip().strip('"').strip("'") or None


def build_proxy(username, password_hash, directive="basicauth", pages_origin=None, multi_user=False):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", username):
        raise ValueError("Invalid authentication username")
    if not re.fullmatch(r"\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}", password_hash):
        raise ValueError("Invalid bcrypt hash")
    if directive not in {"basicauth", "basic_auth"}:
        raise ValueError("Invalid Caddy authentication directive")
    cors = ""
    if pages_origin:
        if not re.fullmatch(r"https://[a-z0-9][a-z0-9.-]*(?::[0-9]{1,5})?", pages_origin):
            raise ValueError("Invalid Pages HTTPS origin")
        cors = (
            "\t\t@pages_api {\n\t\t\tpath /api/*\n"
            + "\t\t\theader Origin " + pages_origin + "\n\t\t}\n"
            + "\t\theader @pages_api {\n"
            + '\t\t\tAccess-Control-Allow-Origin "' + pages_origin + '"\n'
            + '\t\t\tVary "Origin"\n\t\t}\n'
            + "\t\t@pages_preflight {\n\t\t\tpath /api/*\n\t\t\tmethod OPTIONS\n"
            + "\t\t\theader Origin " + pages_origin + "\n\t\t}\n"
            + "\t\thandle @pages_preflight {\n"
            + '\t\t\theader Access-Control-Allow-Methods "GET, POST"\n'
            + '\t\t\theader Access-Control-Allow-Headers "Authorization, Content-Type"\n'
            + '\t\t\theader Access-Control-Max-Age "600"\n'
            + '\t\t\trespond "" 204\n\t\t}\n'
        )
    if multi_user:
        encoding = build_proxy(username, password_hash, directive, pages_origin, False).split("\troute {", 1)[0]
        return (
            encoding + "\troute {\n" + cors
            + "\t\t@legacy_bootstrap path /api/auth/bootstrap\n"
            + "\t\thandle @legacy_bootstrap {\n\t\t\t" + directive + " {\n\t\t\t\t" + username + " " + password_hash + "\n\t\t\t}\n"
            + "\t\t\treverse_proxy 127.0.0.1:4173 {\n\t\t\t\theader_up X-Logos-Authenticated-User {http.auth.user.id}\n\t\t\t}\n\t\t}\n"
            + "\t\thandle {\n\t\t\treverse_proxy 127.0.0.1:4173 {\n\t\t\t\theader_up -X-Logos-Authenticated-User\n\t\t\t\tflush_interval -1\n\t\t\t}\n\t\t}\n\t}\n"
        )
    return (
        "\tencode zstd gzip {\n\t\tmatch {\n"
        + "\t\t\theader Content-Type application/json*\n"
        + "\t\t\theader Content-Type text/html*\n"
        + "\t\t\theader Content-Type text/css*\n"
        + "\t\t\theader Content-Type text/javascript*\n"
        + "\t\t\theader Content-Type application/javascript*\n"
        + "\t\t\theader Content-Type image/svg+xml*\n\t\t}\n\t}\n"
        + "\troute {\n" + cors
        + '\t\t@session_api {\n\t\t\tpath /api/*\n\t\t\theader Authorization "Bearer *"\n\t\t}\n'
        + '\t\thandle @session_api {\n\t\t\treverse_proxy 127.0.0.1:4173 {\n'
        + '\t\t\t\theader_up -X-Logos-Authenticated-User\n\t\t\t\tflush_interval -1\n\t\t\t}\n\t\t}\n'
        + "\t\thandle {\n\t\t\t" + directive + " {\n\t\t\t\t" + username + " " + password_hash + "\n\t\t\t}\n"
        + '\t\t\treverse_proxy 127.0.0.1:4173 {\n\t\t\t\theader_up X-Logos-Authenticated-User {http.auth.user.id}\n'
        + "\t\t\t\tflush_interval -1\n\t\t\t}\n\t\t}\n\t}\n"
    )


def build_caddy_site(address, username, password_hash, directive="basicauth", pages_origin=None, multi_user=False):
    address = str(IPv4Address(address))
    return (
        "# Managed by Logos public IP deployment\n"
        + "http://" + address + " {\n"
        + "\thandle /.well-known/acme-challenge/* {\n"
        + "\t\troot * " + WEBROOT + "\n\t\tfile_server\n\t}\n"
        + "\thandle {\n\t\tredir https://" + address + "{uri} 308\n\t}\n}\n\n"
        + "https://" + address + " {\n"
        + "\ttls " + CERTIFICATE_DIR + "/fullchain.pem " + CERTIFICATE_DIR + "/privkey.pem\n"
        + build_proxy(username, password_hash, directive, pages_origin, multi_user) + "}\n"
    )
