"""Replicate synthetic values to two fresh local servers. Requires Redis 7.2."""
from contextlib import contextmanager
import os
from pathlib import Path
import secrets
import socket
import subprocess
import tempfile
import time

from lab import local_server


def run(path, token, commands):
    # No shell, no token on the command line, no connection to a default port.
    proc = subprocess.run(
        ["redis-cli", "-s", str(path), "--raw"], input=commands + "\n",
        text=True, capture_output=True, timeout=8, check=True,
        env={**os.environ, "REDISCLI_AUTH": token},
    )
    return proc.stdout.splitlines()


def private_settings(folder, token):
    config = folder / "local.conf"
    with config.open("x") as f:
        os.fchmod(f.fileno(), 0o600)
        f.write("bind 127.0.0.1\nprotected-mode yes\n")
        f.write(f"requirepass {token}\nmasterauth {token}\n")
    return config


@contextmanager
def instance(root, name, token, *args):
    folder = root / name
    folder.mkdir(mode=0o700)
    config = private_settings(folder, token)
    with local_server(folder, name, *args, config=config) as path:
        if run(path, token, "PING") != ["PONG"]:
            raise RuntimeError("临时实例没有正常应答")
        yield path


def wait_for_copy(path, token, value):
    limit = time.monotonic() + 12
    while time.monotonic() < limit:
        info = run(path, token, "INFO replication")
        if "role:slave" in info and "master_link_status:up" in info:
            if run(path, token, "GET note") == [value]:
                return
        time.sleep(0.1)
    raise RuntimeError("副本没有追上，请检查 Redis 7.2 和本机回环网络权限")


def main():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = str(s.getsockname()[1])
    token = secrets.token_hex(32)
    with tempfile.TemporaryDirectory(prefix="copies-", dir="/tmp") as tmp:
        root = Path(tmp)
        primary = ("--port", port, "--repl-diskless-sync-delay", "0")
        follow = ("--replicaof", "127.0.0.1", port)
        with instance(root, "main", token, *primary) as leader:
            written = run(leader, token, "SET note A")
            if written != ["OK"]:
                raise RuntimeError("临时主库写入失败")
            with instance(root, "one", token, *follow) as one:
                with instance(root, "two", token, *follow) as two:
                    for copy in [one, two]:
                        wait_for_copy(copy, token, "A")
                    print("initial A A")
                    # WAIT applies to preceding writes from this same connection.
                    replies = run(leader, token, "SET note B\nWAIT 2 4000")
                    assert replies == ["OK", "2"], replies
                    for copy in [one, two]:
                        wait_for_copy(copy, token, "B")
                    print("ack", replies[1], "copies B B")
                    rejected = run(one, token, "SET note X")
                    assert any("READONLY" in line for line in rejected), rejected
                    print("replica READONLY")
                replies = run(leader, token, "SET note C\nWAIT 2 1000\nGET note")
                wait_for_copy(one, token, "C")
                print("ack", replies[1], "primary", replies[2], "one C")
                assert replies == ["OK", "1", "C"], replies


if __name__ == "__main__":
    main()
