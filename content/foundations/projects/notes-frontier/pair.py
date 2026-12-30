"""Compare a Python-only contract with real, loopback-only Java-to-Python HTTP."""
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import subprocess
import sys
from threading import Thread


class Router:
    def __init__(self):
        self.receipts = {}

    def route(self, payload):
        if (type(payload) is not dict or set(payload) != {"id", "text"}
                or not all(type(v) is str and 0 < len(v.strip()) <= 50 for v in payload.values())):
            return 422, {"error": "需要编号和文本"}
        key, text = payload["id"], payload["text"]
        if key in self.receipts:
            old, reply = self.receipts[key]
            if old != text:
                return 409, {"error": "同号内容不同"}
            return 200, reply
        label = {"几点": "时间表", "票价": "票务"}.get(text, "待澄清")
        reply = {"id": key, "label": label}
        self.receipts[key] = (text, reply)
        return 200, reply


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/v1/route":
            return self.send_error(404)
        if self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 1024:
                return self.send_error(400)
            data = json.loads(self.rfile.read(size).decode("utf-8"))
        except ValueError:
            return self.send_error(400)
        status, result = self.server.router.route(data)
        body = json.dumps(result, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    router = Router()
    if sys.argv[1:] == ["--java"]:
        with HTTPServer(("127.0.0.1", 0), Handler) as server:
            server.router = router
            t = Thread(target=server.serve_forever, daemon=True)
            t.start()
            try:
                subprocess.run(["java", "-Dfile.encoding=UTF-8", "Client.java", str(server.server_port)],
                               cwd=Path(__file__).resolve().parent, timeout=30, check=True)
            finally:
                server.shutdown()
                t.join()
    else:
        for payload in [{"id": "r1", "text": "几点"}, {"id": "r1", "text": "几点"},
                        {"id": "r1", "text": "票价"}, {"id": "r2", "text": "票价"}, {"id": "r3"}]:
            print(*router.route(payload))
    print("receipts", len(router.receipts))
    assert router.receipts == {
        "r1": ("几点", {"id": "r1", "label": "时间表"}),
        "r2": ("票价", {"id": "r2", "label": "票务"}),
    }
