"""Temporary, authenticated Elasticsearch 8.19.9 for the search lesson."""
from base64 import b64encode
from contextlib import contextmanager
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import tempfile
import time


def local_port():
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def client(port, password):
    token = b64encode(("elastic:" + password).encode()).decode()

    def request(method, path, data=None):
        headers = {"Authorization": "Basic " + token}
        if isinstance(data, bytes):
            headers["Content-Type"] = "application/x-ndjson"
        elif data is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(data).encode()
        connection = HTTPConnection("127.0.0.1", port, timeout=45)
        try:
            connection.request(method, path, body=data, headers=headers)
            response = connection.getresponse()
            status = response.status
            raw = response.read()
        finally:
            connection.close()
        if status == 503:
            raise ConnectionError("node is still starting")
        if not 200 <= status < 300:
            raise RuntimeError(f"{method} {path} HTTP {status}: {raw[:320]!r}")
        return json.loads(raw)

    return request


@contextmanager
def temporary_node(home):
    if not (home / "lib/elasticsearch-8.19.9.jar").is_file():
        raise ValueError("需要新解压的 Elasticsearch 8.19.9 目录。")
    with tempfile.TemporaryDirectory(prefix="search-lesson-") as work:
        root = Path(work).resolve()
        if shutil.disk_usage(root).free < 4 * 1024**3:
            raise RuntimeError("临时目录所在磁盘请预留至少 4 GiB 可用空间。")
        conf = root / "config"
        conf.mkdir()
        (root / "tmp").mkdir()
        (root / "home").mkdir()
        (conf / "jvm.options.d").mkdir()
        for filename in ("jvm.options", "log4j2.properties"):
            shutil.copyfile(home / "config" / filename, conf / filename)
        for filename in ("users", "roles.yml", "users_roles", "role_mapping.yml"):
            (conf / filename).touch()
        cluster = "lesson-" + secrets.token_hex(8)
        port = local_port()
        settings = {
            "cluster.name": cluster,
            "node.name": "paper",
            "network.host": "127.0.0.1",
            "http.port": port,
            "transport.port": 0,
            "discovery.type": "single-node",
            "path.logs": str(root / "logs"),
            "path.data": str(root / "data"),
            # Only this throw-away node and 603 short documents. Keep absolute
            # free-space limits; do not copy these classroom settings to a service.
            "cluster.routing.allocation.disk.watermark.low": "3gb",
            "cluster.routing.allocation.disk.watermark.high": "2gb",
            "cluster.routing.allocation.disk.watermark.flood_stage": "1gb",
            "xpack.security.enabled": True,
            "xpack.security.autoconfiguration.enabled": False,
            "xpack.security.enrollment.enabled": False,
            "xpack.ml.enabled": False,
            "ingest.geoip.downloader.enabled": False,
        }
        (conf / "elasticsearch.yml").write_text(
            "".join(key + ": " + json.dumps(value) + "\n" for key, value in settings.items())
        )
        environment = {"PATH": os.environ["PATH"], "HOME": str(root / "home"),
                       "ES_PATH_CONF": str(conf), "ES_TMPDIR": str(root / "tmp"),
                       "ES_JAVA_OPTS": "-Xms512m -Xmx512m"}
        keystore = home / "bin/elasticsearch-keystore"
        password = secrets.token_urlsafe(28)
        for args, value in [(["create"], ""), (["add", "--stdin", "bootstrap.password"], password + "\n")]:
            subprocess.run([keystore, *args], input=value, cwd=root, text=True, env=environment,
                           stdout=subprocess.DEVNULL, check=True, timeout=45)
        request = client(port, password)
        output = root / "server.log"
        with output.open("wb") as log:
            process = subprocess.Popen([home / "bin/elasticsearch"], cwd=root, env=environment,
                                       stdout=log, stderr=subprocess.STDOUT)
            try:
                until = time.monotonic() + 115
                while time.monotonic() < until:
                    if process.poll() is not None:
                        raise RuntimeError(output.read_text(errors="replace")[-1900:])
                    try:
                        info = request("GET", "/")
                    except (ConnectionError, TimeoutError):
                        time.sleep(0.25)
                        continue
                    if info["cluster_name"] != cluster or info["version"]["number"] != "8.19.9":
                        raise RuntimeError("临时集群的名称或版本不符，已停止。")
                    break
                else:
                    raise TimeoutError("请检查可用内存和回环端口权限。")
                yield request
            finally:
                if process.poll() is None:
                    process.terminate()
                    try:
                        process.wait(timeout=35)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait()
