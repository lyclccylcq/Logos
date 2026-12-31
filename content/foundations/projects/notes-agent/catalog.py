"""A deterministic catalogue of 1,000 fictitious operations, all inert."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Tool:
    number: int
    group: int
    operation: str
    description: str


def catalog():
    rows = [Tool(n, n // 50, "read", "other") for n in range(1000)]
    rows[0] = Tool(0, 0, "write", "west sunday close hours note")
    rows[1] = Tool(1, 0, "read", "west sunday close hours price")
    rows[2] = Tool(2, 0, "read", "west sunday close hours holiday")
    rows[3] = Tool(3, 0, "read", "west sunday close hours draft")
    rows[4] = Tool(4, 0, "read", "west sunday close")
    return rows


def shortlist(tools, group, query, allowed, k):
    candidates = [row for row in tools if row.group == group and row.operation in allowed]
    words = set(query.split())
    def order(row):
        matched = len(words.intersection(row.description.split()))
        return -matched, row.number  # smaller number breaks ties
    return [row.number for row in sorted(candidates, key=order)[:k]]


if __name__ == "__main__":
    tools = catalog()
    query = "west sunday close hours"
    print("catalog", len(tools), "groups", len({t.group for t in tools}))
    for k in (3, 4):
        names = shortlist(tools, 0, query, {"read"}, k)
        print("limit", k, names, "target", 4 in names, "definition budget", k * 120)
        assert names == list(range(1, k + 1))
        assert 0 not in names
    assert 4 not in shortlist(tools, 1, query, {"read"}, 4)
    print("wrong group misses 4")
