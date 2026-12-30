"""Six synthetic requests. Scores are inputs, not measured model predictions."""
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


if __name__ == "__main__":
    for t, m in [(0, 0), (0.6, 0.1), (0.8, 0.1)]:
        print(t, m, *evaluate(t, m))
