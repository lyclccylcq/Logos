"""Local HTTP round trips, W3C context and in-memory OpenTelemetry spans only."""
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread

from opentelemetry.context import Context
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace import SpanKind
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator


def trial(tracer, output, forward):
    carrier = {}
    propagation = TraceContextTextMapPropagator()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            parent = propagation.extract(self.headers, context=Context())
            with tracer.start_as_current_span("lookup", context=parent, kind=SpanKind.SERVER):
                body = b"note 7"
                self.send_response(200)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

    output.clear()
    with HTTPServer(("127.0.0.1", 0), Handler) as server:
        server.timeout = 5
        worker = Thread(target=server.handle_request, daemon=True)
        worker.start()
        with tracer.start_as_current_span("request", kind=SpanKind.CLIENT):
            if forward:
                propagation.inject(carrier)
            conn = HTTPConnection(*server.server_address, timeout=4)
            try:
                conn.request("GET", "/notes/7", headers=carrier)
                reply = conn.getresponse()
                text = reply.read()
                assert reply.status == 200 and text == b"note 7"
            finally:
                conn.close()
        worker.join(timeout=6)
        if worker.is_alive():
            raise RuntimeError("本机服务等待超时")

    spans = {s.name: s for s in output.get_finished_spans()}
    parent, child = spans["request"], spans["lookup"]
    related = parent.context.trace_id == child.context.trace_id
    linked = child.parent is not None and child.parent.span_id == parent.context.span_id
    print("status", reply.status, "forward", forward, "same", related, "parent", linked)
    assert related == linked == forward


if __name__ == "__main__":
    provider = TracerProvider()
    memory = InMemorySpanExporter()
    provider.add_span_processor(SimpleSpanProcessor(memory))
    tracer = provider.get_tracer("notes.exercise")
    try:
        trial(tracer, memory, True)
        trial(tracer, memory, False)
    finally:
        provider.shutdown()
