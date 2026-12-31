"""Two publish failures and one restart, all local. Read README.md first."""
import argparse
from pathlib import Path
import time

import pika
from rabbit_local import temporary_node


def compare(connection):
    channel = connection.channel()
    channel.exchange_declare("notes", exchange_type="direct", durable=True)
    channel.exchange_declare("rejected", exchange_type="fanout", durable=True)
    classic = {"x-queue-type": "classic"}
    channel.queue_declare("review", durable=True, arguments=classic)
    channel.queue_bind("review", "rejected")
    channel.queue_declare("inbox", durable=True, arguments={
        **classic, "x-dead-letter-exchange": "rejected",
    })
    channel.queue_bind("inbox", "notes", routing_key="saved")
    channel.confirm_delivery()

    # A never reaches a queue. With mandatory, the publisher learns about it.
    try:
        channel.basic_publish("notes", "missing", b"A", mandatory=True)
    except pika.exceptions.UnroutableError as problem:
        assert problem.messages[0].body == b"A"
        print("returned A")
    else:
        raise AssertionError("A should not match any binding")
    assert channel.basic_get("review")[0] is None

    # B reaches inbox. The consumer refuses it after delivery.
    channel.basic_publish("notes", "saved", b"B", mandatory=True)
    method, _, body = channel.basic_get("inbox", auto_ack=False)
    assert body == b"B"
    channel.basic_reject(method.delivery_tag, requeue=False)
    # Rejecting a delivery does not imply the other queue is ready to read yet.
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        received, properties, body = channel.basic_get("review", auto_ack=False)
        if received:
            break
        connection.sleep(0.05)
    else:
        raise TimeoutError("请检查死信交换机、绑定和 requeue 设置。")
    assert body == b"B"
    reason = properties.headers["x-death"][0]["reason"]
    assert reason in ("rejected", b"rejected")
    channel.basic_ack(received.delivery_tag)
    print("dead letter B rejected")

    # Both C and D are confirmed. Only D is marked as persistent.
    channel.queue_declare("disk", durable=True, arguments=classic)
    for data, mode in [(b"C", 1), (b"D", 2)]:
        channel.basic_publish(
            "", "disk", data, mandatory=True,
            properties=pika.BasicProperties(delivery_mode=mode),
        )
    count = channel.queue_declare("disk", passive=True).method.message_count
    print("before restart", count)
    assert count == 2


def verify(connection):
    channel = connection.channel()
    count = channel.queue_declare("disk", passive=True).method.message_count
    messages = [channel.basic_get("disk", auto_ack=True)[2] for _ in range(count)]
    print("after restart", count, *[body.decode("ascii") for body in messages])
    assert messages == [b"D"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("home", type=Path, help="freshly extracted RabbitMQ generic Unix directory")
    args = parser.parse_args()
    with temporary_node(args.home.resolve()) as start:
        with start() as connection:
            compare(connection)
        with start() as connection:
            verify(connection)
