"""Contrast a pencil-and-paper ACK model with two loopback experiments."""
import socket


def next_number(arrivals):
    # Toy model: retain out-of-order bytes, no wraparound or control flags.
    received = set()
    position = 10
    for number in arrivals:
        received.add(number)
        while position in received:
            position += 1
        print("receive", number, "expect", position)
    return position


def take(stream, size):
    parts = bytearray()
    while len(parts) < size:
        chunk = stream.recv(size - len(parts))
        if not chunk:
            raise RuntimeError("stream ended early")
        parts.extend(chunk)
    return bytes(parts)


def tcp():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
        server.settimeout(4)
        server.bind(("127.0.0.1", 0))
        server.listen(1)
        with socket.create_connection(server.getsockname(), timeout=4) as sender:
            receiver, _ = server.accept()
            with receiver:
                receiver.settimeout(4)
                sender.sendall(b"ab")
                sender.sendall(b"cd")
                sender.shutdown(socket.SHUT_WR)
                first, rest = take(receiver, 1), take(receiver, 3)
                print("TCP", first, rest)
                assert first + rest == b"abcd"
                assert receiver.recv(1) == b""


def udp():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as receiver:
        receiver.settimeout(4)
        receiver.bind(("127.0.0.1", 0))
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sender:
            sender.settimeout(4)
            sender.bind(("127.0.0.1", 0))
            # Receive each one before sending the next, with plenty of space.
            for message in [b"ab", b"cd"]:
                sender.sendto(message, receiver.getsockname())
                data, peer = receiver.recvfrom(16)
                print("UDP", data)
                assert peer == sender.getsockname() and data == message


if __name__ == "__main__":
    end = next_number([10, 11, 13, 12])
    assert end == 14
    tcp()
    udp()
