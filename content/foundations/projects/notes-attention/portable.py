"""Four short calculations that require no machine learning packages."""
from math import cos, pi, sin
import sys
from plain import attend, causal


def heads():
    # Already projected. One head is assigned the first column, one the second.
    rows = [[2, 10], [6, 14]]
    by_head = []
    for i in (0, 1):
        v = [[row[i]] for row in rows]
        _, output = attend([[0], [0]], [[0], [0]], v, causal(0, 2))
        by_head.append([row[0] for row in output])
    return [list(row) for row in zip(*by_head, strict=True)]


def positions():
    def piece(start, size):
        return [[round(cos(p * pi / 2)), round(sin(p * pi / 2))] for p in range(start, start+size)]
    full = piece(0, 5)
    assert piece(0, 3) + piece(3, 2) == full
    return full


def cache():
    v = [[2], [6], [10], [22]]
    keep = causal(2, 2)
    _, output = attend([[0], [0]], [[0]] * 4, v, keep)
    return keep, output


def lora():
    # W is the identity. A = [0.5, 0.5], B = [0.25, 0.25] transposed.
    x = [2, 0]
    a, b = [.5, .5], [.25, .25]
    hidden = sum(w * v for w, v in zip(a, x, strict=True))
    return [v + hidden * weight for v, weight in zip(x, b, strict=True)]


if __name__ == "__main__":
    examples = {"heads": heads, "positions": positions, "cache": cache, "lora": lora}
    for name in sys.argv[1:] or examples:
        print(name, examples[name]())
