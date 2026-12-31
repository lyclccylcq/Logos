from collections import Counter
from math import log


def merge(items, pair):
    result = []
    i = 0
    while i < len(items):
        if tuple(items[i:i+2]) == pair:
            result.append("".join(pair))
            i += 2
        else:
            result.append(items[i])
            i += 1
    return result


def learn(words, steps):
    rows = [list(word) for word in words]
    rules = []
    for _ in range(steps):
        pairs = Counter(pair for row in rows for pair in zip(row, row[1:]))
        if not pairs:
            break
        # More frequent first, then lexicographic order for ties.
        pair = min(pairs, key=lambda p: (-pairs[p], p))
        rules.append(pair)
        rows = [merge(row, pair) for row in rows]
    return rules


class Tokenizer:
    def __init__(self, words, steps):
        self.rules = learn(words, steps)
        self.vocab = sorted(set("".join(words)))
        for pair in self.rules:
            if "".join(pair) not in self.vocab:
                self.vocab.append("".join(pair))
        self.index = {piece: i for i, piece in enumerate(self.vocab)}

    def encode(self, text):
        parts = list(text)
        for pair in self.rules:
            parts = merge(parts, pair)
        if not all(part in self.index for part in parts):
            raise ValueError("character outside practice vocabulary")
        return [self.index[part] for part in parts]

    def decode(self, ids):
        if any(type(i) is not int or not 0 <= i < len(self.vocab) for i in ids):
            raise ValueError("unknown id")
        return "".join(self.vocab[i] for i in ids)


def best(text, weights):
    # Each entry stores the best log probability and pieces up to that boundary.
    states = [None] * (len(text) + 1)
    states[0] = (0.0, [])
    for end in range(1, len(text) + 1):
        for start in range(end):
            part = text[start:end]
            if part not in weights or states[start] is None:
                continue
            score, path = states[start]
            candidate = score + log(weights[part])
            if states[end] is None or candidate > states[end][0]:
                states[end] = (candidate, path + [part])
    if states[-1] is None:
        raise ValueError("no segmentation")
    return states[-1][1]


if __name__ == "__main__":
    words = ["low", "low", "lower", "log"]
    for steps in (0, 1, 2):
        tokenizer = Tokenizer(words, steps)
        text = "lowlog"
        ids = tokenizer.encode(text)
        assert tokenizer.decode(ids) == text
        print("rules", tokenizer.rules, "ids", ids, "text", tokenizer.decode(ids))
    assert merge(list("aaaa"), ("a", "a")) == ["aa", "aa"]
    weights = {"北": 0.12, "京": 0.24, "市": 0.20, "北京": 0.32, "京市": 0.08, "北京市": 0.04}
    print("best", best("北京市", weights))
