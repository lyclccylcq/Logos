"""Six synthetic requests. Scores are inputs, not measured model predictions."""
from math import hypot
from statistics import mean


# Larger scores mean closer. Columns: lookup, change, gold action.
CASES = [
    (0.90, 0.10, "lookup"), (0.72, 0.59, "lookup"),
    (0.20, 0.82, "change"), (0.48, 0.80, "change"),
    (0.48, 0.54, "ask"), (0.83, 0.81, "ask"),
]


def route(lookup, change, threshold, margin):
    if max(lookup, change) < threshold or abs(lookup - change) < margin:
        return "ask"
    # A selected change is only a routing suggestion. No tool is executed here.
    return "lookup" if lookup > change else "change"


def evaluate(threshold, margin):
    predictions = [route(a, b, threshold, margin) for a, b, gold in CASES]
    correct = sum(pred == gold for pred, (_, _, gold) in zip(predictions, CASES, strict=True))
    risky = sum(pred == "change" and gold != "change"
                for pred, (_, _, gold) in zip(predictions, CASES, strict=True))
    return predictions, correct, risky


def direction(rows):
    # One vector per example. Reduce across rows, not across coordinates.
    if not rows:
        raise ValueError("empty route")
    center = [mean(axis) for axis in zip(*rows, strict=True)]
    norm = hypot(*center)
    return [value / norm for value in center] if norm else None


def score(query, examples):
    u, v = direction([query]), direction(examples)
    if u is None or v is None:
        return None
    return sum(a * b for a, b in zip(u, v, strict=True))


def decide(query):
    lookup = score(query, [(2, 0), (2, 2)])
    change = score(query, [(0, 2), (2, 2)])
    if lookup is None or change is None:
        return "ask"
    return route(lookup, change, 0.6, 0.1)


if __name__ == "__main__":
    for t, m in [(0, 0), (0.6, 0.1), (0.8, 0.1)]:
        print(t, m, *evaluate(t, m))
    # Compare routes with hand-written two-dimensional vectors.
    results = [decide(q) for q in [(2, 1), (1, 2), (1, 1), (0, 0)]]
    print("vectors", results)
    assert results == ["lookup", "change", "ask", "ask"]
