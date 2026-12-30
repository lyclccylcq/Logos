"""Python 3.11+. Reproducible small examples, not product clients."""
from collections import defaultdict
import sqlite3


def format_short(note):
    return f"note {note}"


def format_long(note):
    return f"study note {note}"


def save(db, event_id, note, render=format_short):
    with db:
        result = db.execute(
            "INSERT INTO inbox VALUES (?) ON CONFLICT(id) DO NOTHING", (event_id,)
        )
        if result.rowcount == 0:
            return "duplicate"
        message = render(note)
        db.execute("INSERT INTO sent VALUES (?)", (message,))
        return message


def consume(render=format_short):
    # A simulated append-only log and the next position saved by this group.
    log = [("e7", 7), ("e8", 8), ("e9", 9)]
    next_position = 0
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE inbox(id TEXT PRIMARY KEY)")
        db.execute("CREATE TABLE sent(text TEXT)")
        print("first", next_position, save(db, *log[0], render))
        print("restart at", next_position)
        for offset in range(next_position, len(log)):
            print("replay", offset, save(db, *log[offset], render))
            next_position = offset + 1
        print("next", next_position, "rows", db.execute("SELECT COUNT(*) FROM sent").fetchone()[0])
    finally:
        db.close()


def backlog(partitions, consumers, incoming, capacity, seconds):
    workers = min(partitions, consumers)
    return max(0, incoming - workers * capacity) * seconds


def timings():
    # Simplified root 0..100 ms. Service calls overlap.
    busy = set(range(10, 60)) | set(range(40, 80))
    print("child union", len(busy), "outside", 100 - len(busy))
    samples = [15, 20, 17, 12, 36, 25, 18, 19, 21, 500]
    print("mean", sum(samples) / len(samples), "max", max(samples))


def search():
    notes = {1: "red cup", 2: "red pen", 3: "blue cup"}
    postings = defaultdict(set)
    for doc, message in notes.items():
        for term in message.split():
            postings[term].add(doc)
    print("red", sorted(postings["red"]))
    print("red AND cup", sorted(postings["red"] & postings["cup"]))


if __name__ == "__main__":
    consume()
    for n in [2, 3, 6]:
        print("consumers", n, "pending", backlog(3, n, 350, 100, 60))
    timings()
    search()
