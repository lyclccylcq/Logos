"""只在回环地址提供固定的练习素材，不读取请求路径对应的文件。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import time

PAGE = Path(__file__).with_name("page.html").read_bytes()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/events", "/resume"):
            resume = self.path == "/resume"
            previous = self.headers.get("Last-Event-ID")
            if resume:
                print("Last-Event-ID", previous, flush=True)
                # First response ends after A. The next response supplies B and C.
                records = [(2, "B"), (3, "C")] if previous == "1" else [(1, "A")]
            else:
                records = [(1, "A"), (2, "B")]
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            for number, title in records:
                delay = 500 if resume else 5000
                text = f"retry: {delay}\nid: {number}\ndata: {title}\n\n"
                try:
                    self.wfile.write(text.encode("utf-8"))
                    self.wfile.flush()
                except (ConnectionResetError, BrokenPipeError):
                    break
                time.sleep(0.4)
            return
        if self.path in ("/search?q=ja", "/search?q=java"):
            # Only two fixed replies. The older query takes longer.
            term = self.path.split("=")[1]
            if term == "ja":
                time.sleep(0.8)
            data = term.encode("ascii")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        if self.path == "/":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(PAGE)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(PAGE)
            return
        self.send_error(404)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        print(f"http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
