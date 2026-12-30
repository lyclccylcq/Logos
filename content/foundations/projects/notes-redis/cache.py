"""Real local Redis, simulated source and clock for a repeatable interleaving."""
from collections import Counter
import tempfile

from lab import local_server, run_cli


def stale_fill(path):
    database = "old"
    delayed = database       # A misses and reads this value, but is delayed.
    database = "new"         # B commits.
    old = run_cli(path, f"DEL page\nSET page {delayed} EX 60\nGET page")
    print("source", database, "cache", old[-1])
    assert old == ["0", "OK", "old"]

    # One controlled interleaving. The version survives the deletion here.
    fixed = run_cli(path, """
DEL page
SET current 2
EVAL "if redis.call('GET',KEYS[1]) == ARGV[1] then redis.call('SET',KEYS[2],ARGV[2],'EX',60) return 1 else return 0 end" 2 current page 1 old
EXISTS page
EVAL "if redis.call('GET',KEYS[1]) == ARGV[1] then redis.call('SET',KEYS[2],ARGV[2],'EX',60) return 1 else return 0 end" 2 current page 2 new
GET page
""")
    print("old accepted", fixed[2], "new accepted", fixed[4], "cache", fixed[5])
    assert fixed == ["1", "OK", "0", "0", "1", "new"]


def burst():
    # Model only. Exactly one read per key right as its TTL ends.
    for groups in (1, 4):
        times = Counter(60 + key % groups for key in range(12))
        print("batches", groups, "peak", max(times.values()), "loads", sum(times.values()))
        assert max(times.values()) == 12 // groups and sum(times.values()) == 12


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="cache-", dir="/tmp") as folder:
        with local_server(folder, "lab") as sock:
            stale_fill(sock)
    burst()
