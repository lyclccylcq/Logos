"""Only two valid predictions. All probabilities are invented."""
from math import exp, isclose, log, log2
from statistics import mean


def measures(rows, targets):
    correct = []
    for row, target in zip(rows, targets, strict=True):
        if any(not 0 <= p <= 1 for p in row) or not isclose(sum(row), 1):
            raise ValueError("not a probability row")
        if target is None:  # No next token to score at this position.
            continue
        if target not in range(len(row)) or not row[target] > 0:
            raise ValueError("this exercise needs a positive target probability")
        correct.append(row[target])
    if not correct:
        raise ValueError("no targets")
    nats = mean(-log(p) for p in correct)
    bits = mean(-log2(p) for p in correct)
    assert isclose(exp(nats), 2 ** bits)
    return correct, nats, bits, exp(nats)


# Prefixes A, AB, ABC. Each row's three columns represent A, B and C.
rows = [[0.25, 0.50, 0.25],
        [0.50, 0.375, 0.125],
        [0.25, 0.25, 0.50]]
for labels in ([1, 2, None], [1, None, None], [None, None, None]):
    try:
        probs, nats, bits, ppl = measures(rows, labels)
    except ValueError as exc:
        print(exc)
    else:
        print(probs, "nat", round(nats, 4), "bit", round(bits, 4),
              "PPL", round(ppl, 4))
