"""Read-only practice service. Runs on loopback unless explicitly in a container."""
import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
from lab import format_short, format_long


class NotesHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ("/notes/7", "/health"):
            self.send_error(404)
            return
        text = "ok" if self.path == "/health" else render(7)
        body = text.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--long", action="store_true")
    parser.add_argument("--container", action="store_true")
    args = parser.parse_args()
    render = format_long if args.long else format_short
    host = "0.0.0.0" if args.container else "127.0.0.1"
    with HTTPServer((host, 8017), NotesHandler) as server:
        print("http://127.0.0.1:8017/notes/7", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
