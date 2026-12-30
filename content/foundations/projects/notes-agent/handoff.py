"""Synthetic support queue. All actors and tasks are fixed by this local demo."""
from contextlib import closing
import sqlite3


def setup(db):
    db.executescript("""
        CREATE TABLE task(
            id TEXT PRIMARY KEY, team TEXT NOT NULL,
            rev INTEGER NOT NULL, owner TEXT NOT NULL,
            locale TEXT NOT NULL, raw_text TEXT NOT NULL
        );
        INSERT INTO task VALUES ('q7','west',1,'auto','zh','synthetic note');
        CREATE TABLE queue(id TEXT, rev INTEGER, PRIMARY KEY(id, rev));
    """)


def visible(db, team, task):
    # This simple field projection never includes the free-form source text.
    return db.execute(
        "SELECT id, rev, owner, locale FROM task WHERE team=? AND id=?",
        (team, task),
    ).fetchone()


def handoff(db, team, task, version, inject=False):
    with db:
        result = db.execute(
            """UPDATE task SET owner='review', rev=rev+1
               WHERE team=? AND id=? AND rev=? AND owner='auto'""",
            (team, task, version)
        )
        if result.rowcount != 1:
            return "no change"
        if inject:
            raise RuntimeError("stop between writes")
        db.execute("INSERT INTO queue VALUES(?,?)", (task, version + 1))
    return "queued"


def try_automatic_update(db, team, task, version):
    # Demonstrate a conditional local update. No external message is sent.
    with db:
        return db.execute(
            """UPDATE task SET rev=rev+1
               WHERE team=? AND id=? AND rev=? AND owner='auto'""",
            (team, task, version)
        ).rowcount


if __name__ == "__main__":
    with closing(sqlite3.connect(":memory:")) as db:
        setup(db)
        request = ("west", "q7", 1)
        check = lambda: visible(db, "west", "q7")
        queued = lambda: db.execute("SELECT COUNT(*) FROM queue").fetchone()[0]
        assert visible(db, "east", "q7") is None
        print("before", check())
        try:
            handoff(db, *request, inject=True)
        except RuntimeError:
            print("rollback", check(), queued())
        assert check() == ("q7", 1, "auto", "zh") and queued() == 0
        print("retry", handoff(db, *request), check())
        print("duplicate", handoff(db, *request), queued())
        stale = try_automatic_update(db, *request)
        current = try_automatic_update(db, "west", "q7", 2)
        print("automatic writes", stale, current)
        assert check() == ("q7", 2, "review", "zh")
        assert (queued(), stale, current) == (1, 0, 0)
