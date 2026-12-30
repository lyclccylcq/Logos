"""Learn four simple word features on a source task, reuse them in a second task."""
from collections import Counter

# Source examples explicitly teach a feature: asking when (0) or how much (1).
source = [("何时", 0), ("几点", 0), ("价格", 1), ("多少钱", 1)]
encoder = dict(source)
# Two training examples in the target domain and two held-out questions.
train = [("几点", "时间表"), ("价格", "票务")]
test = [("何时", "时间表"), ("多少钱", "票务")]


def fit(pairs, key):
    grouped = {}
    for token, label in pairs:
        grouped.setdefault(key(token), Counter())[label] += 1
    return {group: c.most_common(1)[0][0] for group, c in grouped.items()}


def evaluate(training, key):
    labels = fit(training, key)
    return [labels.get(key(t), "未知") == y for t, y in test]


if __name__ == "__main__":
    print("word only", evaluate(train, lambda x: x))
    print("reuse", evaluate(train, encoder.__getitem__))
    # Keep the same labels only when the question still means the same thing.
    candidates = [("几点", "何时", True), ("价格", "几点", False)]
    for old, new, verified in candidates:
        print("change", old, new, "label preserved", verified, encoder[old] == encoder[new])
