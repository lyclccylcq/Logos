"""Parent lookups and MaxSim. Relevance scores below are illustrative."""
from csv import DictReader
from math import isclose
from pathlib import Path


def lookup(hits):
    # In this fixture the highest version of each record is current.
    current = {}
    with Path(__file__).with_name("notices.csv").open(encoding="utf-8") as f:
        for row in DictReader(f):
            doc = row["id"]
            if doc not in current or int(row["version"]) > int(current[doc]["version"]):
                current[doc] = row
    result = {}
    for representation, doc, version in hits:
        row = current.get(doc)
        if row and row["access"] == "public" and int(row["version"]) == version:
            result[doc, version] = (row["weekday"], row["field"], row["value"])
    return result


def late(scores):
    if not scores or not scores[0] or any(len(row) != len(scores[0]) for row in scores):
        raise ValueError("empty or ragged comparison")
    return sum(max(row) for row in scores)


if __name__ == "__main__":
    hits = [("heading", "A", 2), ("summary", "A", 2), ("text", "A", 1),
            ("heading", "D", 1), ("text", "C", 1)]
    visible = lookup(hits)
    print(visible)
    assert list(visible) == [("A", 2), ("C", 1)]
    assert lookup(hits[2:4]) == {}
    a = [[.9, .1], [.2, .3]]
    b = [[.6, .4], [.1, .8]]
    print("first word", late(a[:1]), late(b[:1]))
    print("both words", late(a), late(b))
    assert isclose(late(a), 1.2) and isclose(late(b), 1.4)
    assert late(a[:1]) > late(b[:1]) and late(a) < late(b)
