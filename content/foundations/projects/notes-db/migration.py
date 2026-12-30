"""Match one upgraded SQLite table to a new table without touching user data."""
import sqlite3
from contextlib import closing


def inspect(db):
    return db.execute("PRAGMA table_info(draft)").fetchall()


with closing(sqlite3.connect(":memory:")) as old, closing(sqlite3.connect(":memory:")) as new:
    old.execute("CREATE TABLE draft(id INTEGER PRIMARY KEY, body TEXT NOT NULL)")
    old.execute("INSERT INTO draft VALUES(7, 'A')")
    old.commit()
    with old:
        old.execute("BEGIN")
        old.execute("ALTER TABLE draft ADD COLUMN revision INTEGER NOT NULL DEFAULT 0")
    new.execute("""CREATE TABLE draft(
        id INTEGER PRIMARY KEY, body TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0
    )""")
    assert inspect(old) == inspect(new)
    before = old.execute("SELECT id, body, revision FROM draft").fetchall()
    assert before == [(7, "A", 0)]
    print("schema match", before)
