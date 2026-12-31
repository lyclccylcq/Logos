"""Three TLS handshakes over a local socket pair. No DNS, web service or login."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shutil
import socket
import ssl
import subprocess
from tempfile import TemporaryDirectory


def server_context(directory):
    config = directory / "exercise.cnf"
    cert = directory / "local.pem"
    key = directory / "local.key"
    config.write_text("""[req]
prompt = no
distinguished_name = identity
x509_extensions = server
[identity]
CN = notes.test
[server]
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = DNS:notes.test
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always
""", encoding="ascii")
    command = [
        "openssl", "req", "-newkey", "rsa:2048", "-nodes", "-x509",
        "-sha256", "-days", "1", "-config", str(config),
        "-keyout", str(key), "-out", str(cert),
    ]
    result = subprocess.run(command, capture_output=True, timeout=30)
    if result.returncode:
        raise SystemExit("Cannot create a temporary certificate. Check openssl version and temp folder.")
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(cert, key)
    return ctx, cert


def serve(ctx, endpoint):
    try:
        with ctx.wrap_socket(endpoint, server_side=True) as sock:
            if sock.recv(1) == b"?":
                sock.sendall(b"7")
                return True
    except (ssl.SSLError, ConnectionResetError):
        # A rejected certificate ends the handshake before application data.
        pass
    return False


def trial(server, cert, trust, host):
    client = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    if trust:
        client.load_verify_locations(cafile=cert)
    assert client.check_hostname and client.verify_mode == ssl.CERT_REQUIRED
    with ThreadPoolExecutor(max_workers=1) as worker:
        left, right = socket.socketpair()
        with left, right:
            left.settimeout(5)
            right.settimeout(5)
            sent = worker.submit(serve, server, right)
            try:
                with client.wrap_socket(left, server_hostname=host) as sock:
                    sock.sendall(b"?")
                    reply = sock.recv(1)
                    assert reply == b"7"
                    print("accepted", host, sock.version(), "reply 7")
                    ok = True
            except ssl.SSLCertVerificationError as reason:
                print("rejected", host, reason.verify_message)
                ok = False
            responded = sent.result(timeout=6)
            assert responded == ok
    return ok


if __name__ == "__main__":
    if not shutil.which("openssl"):
        raise SystemExit("Run openssl version first. This exercise needs the openssl command.")
    with TemporaryDirectory() as tmp:
        server, cert = server_context(Path(tmp))
        results = [
            trial(server, cert, False, "notes.test"),
            trial(server, cert, True, "other.test"),
            trial(server, cert, True, "notes.test"),
        ]
        assert results == [False, False, True]
