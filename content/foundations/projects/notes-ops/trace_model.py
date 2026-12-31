"""Independent draws from a fixed synthetic sequence, not measured traffic."""
from random import Random


def sample_counts():
    source = Random(7)
    totals = []
    for _ in range(10):
        kept = sum(source.randrange(1000) == 0 for _ in range(1000))
        totals.append(kept)
    return totals


if __name__ == "__main__":
    counts = sample_counts()
    print("ten windows", *counts)
    print("expected per window", 1000 * 0.001)
    assert min(counts) == 0 and max(counts) > 1
    spans = [("abc", "1", None), ("abc", "2", "1"), ("xyz", "3", None)]
    related = [s for s in spans if s[0] == "abc"]
    print("same trace", len(related), "parent of second", related[1][2])
    assert related[1][2] == related[0][1]
