"""Two connections to a fresh toy database. Only invented values."""
from collections import deque
from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

SCHEMA = """
CREATE TABLE prefs (
    workspace TEXT NOT NULL,
    person TEXT NOT NULL,
    project TEXT NOT NULL,
    revision INTEGER NOT NULL,
    language TEXT,
    PRIMARY KEY (workspace, person, project)
)
"""


def read(db, scope):
    row = db.execute(
        "SELECT revision, language FROM prefs "
        "WHERE workspace=? AND person=? AND project=?", scope
    ).fetchone()
    return row or (0, None)


def save(db, scope, expected, language, allowed):
    # The caller is trusted to supply identity and permission in this toy.
    if allowed is not True:
        return "denied"
    if language not in ("中文", "English", None):
        return "invalid"
    # A deletion clears the value but keeps a higher revision.
    with db:
        if expected == 0:
            changed = db.execute(
                "INSERT OR IGNORE INTO prefs VALUES (?, ?, ?, 1, ?)",
                (*scope, language)
            )
        else:
            changed = db.execute(
                "UPDATE prefs SET language=?, revision=revision+1 "
                "WHERE workspace=? AND person=? AND project=? AND revision=?",
                (language, *scope, expected)
            )
        if changed.rowcount != 1:
            return "conflict"
    return "deleted" if language is None else "saved"


def exercise(path):
    key = ("club", "reader1", "west")
    recent = deque(maxlen=2)  # Local to one fictional conversation.
    for event in ["choose", "read", "verify"]:
        recent.append(event)
    print("recent", list(recent))
    assert list(recent) == ["read", "verify"]
    with closing(sqlite3.connect(path)) as db:
        db.execute(SCHEMA)
        denied = save(db, key, 0, "中文", False)
        assert denied == "denied"
        assert read(db, key) == (0, None)
        created = save(db, key, 0, "中文", True)
        print(created, *read(db, key))
    recent.clear()
    with closing(sqlite3.connect(path)) as a, closing(sqlite3.connect(path)) as b:
        print("reopen", list(recent), *read(a, key))
        for outside in [("club", "reader2", "west"), ("club", "reader1", "east"),
                        ("other", "reader1", "west")]:
            assert read(a, outside) == (0, None)
        print("isolated", 3)
        version_a = read(a, key)[0]
        version_b = read(b, key)[0]
        first = save(a, key, version_a, "English", True)
        second = save(b, key, version_b, "中文", True)
        print("two copies", first, second, *read(b, key))
        assert second == "conflict" and read(a, key) == (2, "English")
        deleted = save(a, key, 2, None, True)
    with closing(sqlite3.connect(path)) as db:
        late = save(db, key, 2, "中文", True)
        print(deleted, "late", late, *read(db, key))
        assert late == "conflict" and read(db, key) == (3, None)
        stale_insert = save(db, key, 0, "English", True)
        assert stale_insert == "conflict"


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        exercise(Path(folder) / "demo.sqlite")
