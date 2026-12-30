"""A fresh repository for each invocation. No account, user config or network."""
from contextlib import contextmanager
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


class Repo:
    def __init__(self, path, env):
        self.path = path
        self.env = env
        self.path.mkdir()

    def git(self, *args, failure=False, data=False):
        if "--show" in sys.argv:
            print(f"[{self.path.name}] git", *args)
        result = subprocess.run(
            ["git", "--no-pager", *args], cwd=self.path, env=self.env,
            stdin=subprocess.DEVNULL, capture_output=True, timeout=20
        )
        if (result.returncode != 0) != failure:
            raise RuntimeError((args, result.returncode, result.stderr.decode(errors="replace")))
        if data:
            return result.stdout
        return result.stdout.decode("utf-8", errors="replace").rstrip("\r\n")

    def write(self, name, value):
        (self.path / name).write_text(value + "\n", encoding="utf-8", newline="\n")

    def save(self, name, value, message):
        self.write(name, value)
        self.git("add", "--", name)
        self.git("commit", "-m", message)
        return self.git("rev-parse", "HEAD")

    def body(self):
        return (self.path / "note.txt").read_text(encoding="utf-8").strip()


@contextmanager
def practice():
    if not shutil.which("git"):
        raise SystemExit("Install Git first and verify git --version.")
    with TemporaryDirectory(prefix="notes-git-") as folder:
        root = Path(folder).resolve()
        empty = root / "empty"
        empty.mkdir()
        # Clear inherited hooks, author overrides, index and repository locations.
        env = {k: v for k, v in os.environ.items() if not k.upper().startswith("GIT_")}
        env.update(
            HOME=str(root), USERPROFILE=str(root), XDG_CONFIG_HOME=str(root),
            GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=str(root / "ignored"),
            GIT_TEMPLATE_DIR=str(empty), GIT_TERMINAL_PROMPT="0", GIT_ALLOW_PROTOCOL="file",
            GIT_AUTHOR_NAME="Learner", GIT_COMMITTER_NAME="Learner",
            GIT_AUTHOR_EMAIL="learner@example.invalid", GIT_COMMITTER_EMAIL="learner@example.invalid",
            LC_ALL="C", GIT_MERGE_AUTOEDIT="no",
        )
        repo = Repo(root / "first", env)
        repo.git("init", "-b", "main")
        repo.git("config", "core.autocrlf", "false")
        repo.save("note.txt", "A", "start")
        yield repo
