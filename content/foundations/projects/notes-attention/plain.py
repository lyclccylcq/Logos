"""Scaled dot-product attention for one head. Input rows already contain Q, K, V."""
from math import exp, sqrt


def attend(queries, keys, values, visible):
    # First check the dimensions, then compute one query row at a time.
    if not queries or not keys or not values or not keys[0] or not values[0]:
        raise ValueError("empty input")
    d, v = len(keys[0]), len(values[0])
    if len(keys) != len(values) or len(visible) != len(queries):
        raise ValueError("unexpected row count")
    if (any(len(row) != d for row in queries + keys)
            or any(len(row) != v for row in values)
            or any(len(row) != len(keys) for row in visible)):
        raise ValueError("unexpected width")
    weights, output = [], []
    for q, mask in zip(queries, visible, strict=True):
        if not any(mask):
            weights.append([0.0] * len(keys))
            output.append([0.0] * v)
            continue
        scores = [sum(x*y for x, y in zip(q, k, strict=True)) / sqrt(d) for k in keys]
        maximum = max(s for s, take in zip(scores, mask, strict=True) if take)
        raw = [exp(s - maximum) if take else 0.0 for s, take in zip(scores, mask, strict=True)]
        denom = sum(raw)
        row = [x / denom for x in raw]
        weights.append(row)
        output.append([sum(p * value[j] for p, value in zip(row, values, strict=True))
                       for j in range(v)])
    return weights, output


def causal(past, size):
    return [[j <= past + i for j in range(past + size)] for i in range(size)]


if __name__ == "__main__":
    q = [[0, 0], [0, 0]]
    k = [[1, 0], [0, 1], [1, 1]]
    v = [[2], [6], [10]]
    for mask in [[[1, 0, 0], [1, 1, 0]], causal(1, 2), [[0, 0, 0], [0, 1, 0]]]:
        print(mask, *attend(q, k, v, mask))
