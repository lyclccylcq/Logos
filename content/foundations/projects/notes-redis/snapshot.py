"""Change just one startup option on COPIES of a disposable RDB."""
from pathlib import Path
import shutil
import tempfile

from lab import local_server, run_cli


def main():
    with tempfile.TemporaryDirectory(prefix="snapshot-", dir="/tmp") as tmp:
        root = Path(tmp)
        with local_server(root, "source") as path:
            saved = run_cli(path, "SET page 7\nSAVE")
            assert saved == ["OK", "OK"]
        for option, expected in [("no", 1), ("yes", 0)]:
            target = root / option
            target.mkdir()
            shutil.copyfile(root / "dump.rdb", target / "dump.rdb")
            with local_server(target, "restored", "--appendonly", option) as path:
                # Neither target has an AOF at the beginning of the run.
                response = run_cli(path, "EXISTS page")
                print("AOF", option, "found", response[0])
                assert int(response[0]) == expected
        assert (root / "dump.rdb").is_file()


if __name__ == "__main__":
    main()
