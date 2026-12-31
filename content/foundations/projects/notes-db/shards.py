"""Practice routing and reconciliation. Every connection is a private in-memory DB."""
import sqlite3


def empty_table():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE note(owner INTEGER PRIMARY KEY, revision INTEGER NOT NULL)")
    return db


def save(db, owner, revision):
    # One note per owner. A newer revision replaces an earlier complete snapshot.
    with db:
        db.execute(
            "INSERT INTO note VALUES (?, ?) ON CONFLICT(owner) DO UPDATE "
            "SET revision=excluded.revision WHERE excluded.revision > note.revision",
            (owner, revision),
        )


def version(db, owner):
    row = db.execute("SELECT revision FROM note WHERE owner=?", (owner,)).fetchone()
    return row[0] if row else None


def lookup(shards, owner):
    return shards[owner % len(shards)]


def rows(db):
    return list(db.execute("SELECT owner, revision FROM note ORDER BY owner"))


def mismatches(master, shards):
    return [
        owner for owner, revision in rows(master)
        if version(lookup(shards, owner), owner) != revision
    ]


def check():
    master, replica = empty_table(), empty_table()
    old = [empty_table() for _ in range(4)]
    new = [empty_table() for _ in range(6)]
    try:
        for owner in (7, 11, 12):
            save(master, owner, 1)
        # Snapshot first. No real replication or cluster is running here.
        snapshot = rows(master)
        for owner, revision in snapshot:
            save(replica, owner, revision)
            save(lookup(old, owner), owner, revision)

        save(master, 7, 2)
        print("write then read", version(master, 7), version(replica, 7))
        save(replica, 7, 2)
        print("caught up", version(replica, 7))
        assert version(master, 7) == version(replica, 7) == 2

        print("old shard 3", rows(old[3]))
        print("wrong route", version(old[7 % 6], 7))
        for owner, revision in snapshot:
            save(lookup(new, owner), owner, revision)
        print("before replay", mismatches(master, new))
        assert mismatches(master, new) == [7]

        # Replay the one change, then simulate a delayed duplicate of the old copy.
        save(lookup(new, 7), 7, 2)
        save(lookup(new, 7), 7, 1)
        total = sum(len(rows(db)) for db in new)
        print("after replay", mismatches(master, new), "rows", total)
        assert not mismatches(master, new) and total == len(rows(master))
    finally:
        for db in [master, replica, *old, *new]:
            db.close()


if __name__ == "__main__":
    check()
