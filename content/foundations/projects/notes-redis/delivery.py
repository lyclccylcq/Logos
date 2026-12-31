"""Fresh Redis 7.2 instance, no existing subscribers. Observe a group, not a broker SLA."""
import json
import subprocess
import tempfile

from lab import local_server


def call(path, *args):
    result = subprocess.run(
        ["redis-cli", "-s", str(path), "--raw", *args],
        text=True, check=True, capture_output=True, timeout=5,
    )
    return result.stdout.splitlines()


def walk(path):
    for i in range(16):
        assert call(path, "SET", f"note:{i}", "A") == ["OK"]
    for i in range(16):
        assert call(path, "SET", f"other:{i}", "B") == ["OK"]
    cursor = "0"
    found = set()
    pages = 0
    while True:
        # Keep the empty page [] distinct from one key named "".
        page = subprocess.check_output(
            ["redis-cli", "-s", str(path), "--json", "SCAN", cursor,
             "MATCH", "note:*", "COUNT", "3"], text=True, timeout=5,
        )
        cursor, keys = json.loads(page)
        found.update(keys)
        pages += 1
        if cursor == "0":
            break
        if pages > 100:
            raise RuntimeError("too many pages for this fixed example")
    print("pages", pages, "unique notes", len(found))
    assert found == {f"note:{i}" for i in range(16)}


def stream(path):
    print("listeners", *call(path, "PUBLISH", "updates", "A"))
    assert call(path, "XADD", "history", "1-0", "note", "A") == ["1-0"]
    assert call(path, "XGROUP", "CREATE", "history", "workers", "0") == ["OK"]
    delivery = call(path, "XREADGROUP", "GROUP", "workers", "one", "STREAMS", "history", ">")
    assert delivery == ["history", "1-0", "note", "A"]
    print("delivered", delivery[-1])
    before = call(path, "XPENDING", "history", "workers")[0]
    acknowledged = call(path, "XACK", "history", "workers", "1-0")[0]
    after = call(path, "XPENDING", "history", "workers")[0]
    length = call(path, "XLEN", "history")[0]
    print("pending", before, "ack", acknowledged, "pending", after, "length", length)
    assert [before, acknowledged, after, length] == ["1", "1", "0", "1"]


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="history-", dir="/tmp") as folder:
        with local_server(folder, "demo") as socket:
            walk(socket)
            stream(socket)
