"""One saved note, two wrapper orders. All state lives for this run only."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Save:
    key: str
    user: str
    content: str


def retry(operation):
    def wrapped(command):
        try:
            return operation(command)
        except TimeoutError:
            return operation(command)
    return wrapped


def record(operation, attempts):
    def wrapped(command):
        attempts.append(command.key)
        return operation(command)
    return wrapped


def scenario(record_each):
    # The dictionary and callbacks are an in-memory model, not a durable outbox.
    writes, events, attempts, total = {}, [], [], []
    listeners = [events.append, lambda key: total.append(1)]

    def persist(command):
        if command.key not in writes:
            writes[command.key] = command
            for listener in listeners:
                listener(command.key)
            raise TimeoutError("first reply was lost after the write")
        if writes[command.key] != command:
            raise ValueError("same request key, different operation")
        return "saved"

    if record_each:
        send = retry(record(persist, attempts))
    else:
        send = record(retry(persist), attempts)

    def submit(command):
        checks = [lambda c: c.user == "owner", lambda c: bool(c.content.strip())]
        for allowed in checks:
            if not allowed(command):
                return "denied"
        return send(command)

    assert submit(Save("n0", "guest", "draft")) == "denied"
    assert submit(Save("n1", "owner", "  ")) == "denied"
    result = submit(Save("n2", "owner", "lesson"))
    print(result, "records", len(attempts), "writes", len(writes),
          "events", events, "counter", sum(total))
    assert events == ["n2"] and sum(total) == len(writes) == 1
    return len(attempts)


if __name__ == "__main__":
    assert scenario(record_each=True) == 2
    assert scenario(record_each=False) == 1
