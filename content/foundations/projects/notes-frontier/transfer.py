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

    # Second, disjoint exercise. Train, augmentation proposals and final examples
    # are written independently. Frozen source groups are the only prior knowledge.
    source_groups = {"闭馆": 0, "结束": 0, "打烊": 0, "票价": 1, "收费": 1, "花费": 1}
    initial = [("闭馆", 1, "时间"), ("票价", 1, "费用")]
    # (keyword, number of sites, target). Counts change, targets stay.
    augmented = [("闭馆", 2, "时间"), ("票价", 2, "费用")]
    unseen = [("结束", 1, "时间"), ("打烊", 2, "时间"),
              ("收费", 1, "费用"), ("花费", 2, "费用")]
    assert {x for x, n, y in initial + augmented}.isdisjoint(x for x, n, y in unseen)
    for reuse in (False, True):
        for expand in (False, True):
            def feature(item):
                word, count = item
                return (source_groups[word] if reuse else word, count)
            records = initial + (augmented if expand else [])
            labels = fit([((x, n), y) for x, n, y in records], feature)
            hits = sum(labels.get(feature((x, n))) == y for x, n, y in unseen)
            print("reuse", reuse, "expand", expand, "hits", hits, "/", len(unseen))
            assert hits == (2 * (1 + expand) if reuse else 0)
