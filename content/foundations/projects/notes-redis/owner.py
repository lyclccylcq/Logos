"""Two small exercises on a temporary Redis process. No real orders or locks."""
import tempfile

from lab import local_server, run_cli


def main():
    with tempfile.TemporaryDirectory(prefix="lease-", dir="/tmp") as folder:
        with local_server(folder, "lab") as path:
            # PEXPIREAT forces a past deadline. A and B label this exercise only.
            kept = run_cli(path, """
SET lease A NX PX 60000
PEXPIREAT lease 1
SET lease B NX PX 60000
EVAL "if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end" 1 lease A
GET lease
""")
            print("old removed", kept[3], "owner", kept[4])
            assert kept == ["OK", "1", "OK", "0", "B"]

            # A separate model for checking a monotonically increasing number.
            latest, page = 0, ""
            for number, text in [(2, "current"), (1, "late")]:
                if number > latest:
                    latest, page = number, text
            print("latest", latest, "page", page)
            assert (latest, page) == (2, "current")


if __name__ == "__main__":
    main()
