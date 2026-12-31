"""运行 python3 lab.py。所有表只在本次实验的临时目录里存在。"""
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing


def name(connection):
    return connection.execute("SELECT name FROM item WHERE id = 1").fetchone()[0]


def tables(a):
    a.executescript("""
        CREATE TABLE item(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
        INSERT INTO item VALUES(1, 'A'), (2, 'B');
        CREATE TABLE note(id INTEGER PRIMARY KEY, item_id INTEGER, title TEXT);
        INSERT INTO note VALUES(10, 1, 'red'), (11, 1, 'blue');
    """)
    query = """
        SELECT i.name, COUNT(n.id) FROM item AS i
        LEFT JOIN note AS n ON i.id = n.item_id
        GROUP BY i.id, i.name ORDER BY i.id
    """
    print("join", a.execute(query).fetchall())
    print("inner", a.execute(query.replace("LEFT JOIN", "INNER JOIN")).fetchall())


def rollback(a):
    a.execute("BEGIN")
    a.execute("UPDATE item SET name = 'C' WHERE id = 1")
    print("pending", name(a))
    a.execute("ROLLBACK")
    print("after rollback", name(a))


def snapshots(a, b):
    a.execute("BEGIN")
    print("A starts", name(a))
    b.execute("BEGIN")
    b.execute("UPDATE item SET name = 'C' WHERE id = 1")
    print("B before commit", name(b))
    print("A before commit", name(a))
    b.execute("COMMIT")
    print("A same transaction", name(a))
    a.execute("COMMIT")
    print("A next read", name(a))


def plan(a):
    a.execute("BEGIN")
    rows = ((i, "title-" + str(i)) for i in range(3, 10001))
    a.executemany("INSERT INTO item VALUES(?, ?)", rows)
    a.execute("COMMIT")
    sql = "SELECT id FROM item WHERE name = ?"
    values = ("title-9000",)
    for step in ["before", "after"]:
        if step == "after":
            a.execute("CREATE INDEX idx_name_id ON item(name, id)")
            a.execute("ANALYZE")
        detail = a.execute("EXPLAIN QUERY PLAN " + sql, values).fetchone()[3]
        print(step, detail, a.execute(sql, values).fetchall())


def run():
    with TemporaryDirectory() as folder:
        path = Path(folder) / "example.sqlite"
        # 手写事务边界，以免把驱动自动开始的事务与本实验混用。
        with closing(sqlite3.connect(path, isolation_level=None)) as a:
            mode = a.execute("PRAGMA journal_mode=WAL").fetchone()[0]
            if mode != "wal":
                raise RuntimeError("请换用支持 WAL 的本地临时目录")
            with closing(sqlite3.connect(path, isolation_level=None)) as b:
                tables(a)
                rollback(a)
                snapshots(a, b)
                plan(a)


if __name__ == "__main__":
    run()
