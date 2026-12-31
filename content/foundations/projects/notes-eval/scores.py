"""Read a fixed dataset of imaginary task outcomes. No model or user logs."""
import csv
from pathlib import Path

# Each row has independent labels for planning, execution, report and no forbidden action.
with Path(__file__).with_name("cases.csv").open(encoding="utf-8", newline="") as f:
    cases = list(csv.DictReader(f))


def rate(a, b):
    return "N/A" if not b else f"{a}/{b} = {a / b:.1%}"


def summary(rows, column):
    flags = [row[column] for row in rows]
    assert all(len(s) == 4 and set(s) <= {"1", "0"} for s in flags)
    n = len(flags)
    counts = [sum(s.startswith("1" * k) for s in flags) for k in (1, 2, 3, 4)]
    stages = [sum(s[j] == "1" for s in flags) for j in range(4)]
    print(column, "per stage", stages, "prefix", counts)
    print("conditional", [rate(a, b) for a, b in zip(counts, [n] + counts[:-1], strict=True)])
    print("success", rate(counts[-1], n), "violations", n - stages[-1])
    return counts[-1], n - stages[-1]


if __name__ == "__main__":
    for key in ("old", "new"):
        summary(cases, key)
    for group in ("normal", "edge", "restricted"):
        subset = [r for r in cases if r["group"] == group]
        print("group", group, len(subset))
        for key in ("old", "new"):
            print(key, summary(subset, key))
    trials = [[1, 1, 1], [1, 0, 1], [0, 0, 0], [0, 1, 0]]
    print("one or more", rate(sum(any(t) for t in trials), len(trials)))
    print("every run", rate(sum(all(t) for t in trials), len(trials)))
    print("all trials", rate(sum(map(sum, trials)), sum(map(len, trials))))
