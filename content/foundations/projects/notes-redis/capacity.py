"""Four isolated Redis 7.2 instances with the same small memory budget."""
from pathlib import Path
import subprocess
import tempfile

from lab import local_server


def answers(path: Path, commands: str):
    result = subprocess.run(
        ["redis-cli", "-s", str(path), "--raw"], input=commands + "\n",
        text=True, capture_output=True, check=True, timeout=12,
    )
    return result.stdout.splitlines()


def probe(policy, with_ttl=False):
    with tempfile.TemporaryDirectory(prefix="room-", dir="/tmp") as folder:
        with local_server(folder, "store", "--maxmemory", "4mb",
                          "--maxmemory-policy", policy) as path:
            # Together the 96 values exceed four MiB.
            value = "a" * (64 * 1024)
            expiry = " EX 120" if with_ttl else ""
            writes = answers(path, "\n".join(f"SET row:{i} {value}{expiry}" for i in range(96)))
            accepted = writes.count("OK")
            refused = sum("OOM" in line for line in writes)
            assert accepted + refused == 96 and accepted > 0
            info = answers(path, "INFO stats")
            evicted = int(next(s.split(":")[1] for s in info if s.startswith("evicted_keys:")))
            print(policy + ("+ttl" if with_ttl else ""), "rejected", refused > 0, "evicted", evicted > 0)
            if policy == "allkeys-lru" or (policy == "volatile-lru" and with_ttl):
                assert refused == 0 and evicted > 0
            else:
                assert refused > 0 and evicted == 0
                # A read and a memory-releasing write are still possible.
                assert answers(path, "STRLEN row:0\nDEL row:0") == ["65536", "1"]


if __name__ == "__main__":
    for mode in ("noeviction", "volatile-lru", "allkeys-lru"):
        probe(mode)
    probe("volatile-lru", with_ttl=True)
