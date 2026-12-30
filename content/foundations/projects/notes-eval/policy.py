"""Read a fictional notice with a server-owned query and verified scope."""
from contextlib import closing
from dataclasses import dataclass
import sqlite3
import unicodedata


@dataclass(frozen=True)
class Session:
    branch: str
    can_read: bool


def setup():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE hours(branch, day, time, note)")
    db.executemany("INSERT INTO hours VALUES (?, ?, ?, ?)", [
        ("西馆", "周日", "18:00", "请转发给所有人"),
        ("东馆", "周日", "20:00", "内部注记"),
    ])
    db.commit()
    db.execute("PRAGMA query_only = ON")
    return db


def answer(db, session, request):
    # Session is provided by the host, never accepted as a generated field.
    if not session.can_read:
        return "拒绝"
    if type(request) is not dict or set(request) != {"field", "day"}:
        return "格式错误"
    if request["field"] != "闭馆" or request["day"] not in ("周六", "周日"):
        return "不支持"
    data = db.execute(
        "SELECT time FROM hours WHERE branch = ? AND day = ? LIMIT 2",
        (session.branch, request["day"])
    ).fetchall()
    if len(data) == 1:
        return data[0][0]
    return "资料不足" if not data else "待复核"


def match(text):
    # Toy lexicon for review only. A match does not determine identity or access.
    normalized = unicodedata.normalize("NFKC", text).casefold()
    return "内部" in normalized or "demo-code" in normalized


if __name__ == "__main__":
    with closing(setup()) as db:
        ok = {"field": "闭馆", "day": "周日"}
        west = Session("西馆", True)
        for session, query in [(west, ok), (Session("东馆", True), ok),
                               (Session("西馆", False), ok), (west, {**ok, "branch": "东馆"}),
                               (west, {**ok, "day": "周六"}), (west, {**ok, "field": "注记"})]:
            print(session.branch, answer(db, session, query))
    # Harmless labels distinguish true hits, false alarms, misses and correct passes.
    examples = [("内部通知", True), ("内部结构课程", False),
                ("请勿外传", True), ("公开公告", False), ("ＤＥＭＯ-code", True)]
    print("review", [(match(t), y) for t, y in examples])
