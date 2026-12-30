"""本机的两对流式套接字。没有外部服务。"""

from contextlib import ExitStack
from selectors import DefaultSelector, EVENT_READ
from socket import socketpair


def simulate():
    with ExitStack() as resources:
        events = resources.enter_context(DefaultSelector())
        writers = {}
        buffers = {}
        messages = []
        for name in ("A", "B"):
            send, receive = socketpair()
            resources.enter_context(send)
            resources.enter_context(receive)
            receive.setblocking(False)
            events.register(receive, EVENT_READ, name)
            writers[name] = send
            buffers[name] = b""

        def round_trip(chunks):
            # 测试程序知道这一轮投放了多少字节。收消息的规则只依赖换行。
            remaining = sum(len(chunk) for chunk in chunks.values())
            for name, chunk in chunks.items():
                writers[name].sendall(chunk)
            while remaining:
                ready = events.select(timeout=3)
                if not ready:
                    raise TimeoutError("本轮还有未读字节")
                for key, _ in ready:
                    try:
                        chunk = key.fileobj.recv(2)
                    except BlockingIOError:
                        continue
                    if not chunk:
                        raise EOFError("写入端提前关闭")
                    remaining -= len(chunk)
                    name = key.data
                    buffers[name] += chunk
                    while b"\n" in buffers[name]:
                        line, buffers[name] = buffers[name].split(b"\n", 1)
                        messages.append((name, line.decode("utf-8")))
            print("lines", messages, "pending A", buffers["A"])

        round_trip({"A": b"he", "B": b"ok\n"})
        assert messages == [("B", "ok")] and buffers["A"] == b"he"
        round_trip({"A": b"llo\n"})
        assert messages == [("B", "ok"), ("A", "hello")]
        round_trip({"B": b"1\n2\n"})
        assert messages[-2:] == [("B", "1"), ("B", "2")]
        assert not any(buffers.values())


if __name__ == "__main__":
    simulate()
