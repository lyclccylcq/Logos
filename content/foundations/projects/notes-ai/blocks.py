from math import cos, sin, pi, sqrt, isclose
from numbers_lab import dot


def rotate(pair, angle):
    x, y = pair
    return [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)]


def norm(x, center=True):
    offset = sum(x) / len(x) if center else 0.0
    y = [v - offset for v in x]
    scale = sqrt(sum(v * v for v in y) / len(y) + 1e-5)
    return [v / scale for v in y]


def show(x):
    return [round(v, 3) for v in x]


q, k = [1, 0], [1, 1]
r1 = dot(rotate(q, 0), rotate(k, pi / 2))
r2 = dot(rotate(q, pi / 2), rotate(k, pi))
print("relative", round(r1, 3), round(r2, 3))
assert isclose(r1, r2)
x = [1, 3]
print("centered", show(norm(x)), "rms", show(norm(x, False)))
print("constant", show(norm([2, 2])))
# The sublayer is the identity function in this comparison.
print("pre", show([a + b for a, b in zip(x, norm(x))]))
print("post", show(norm([a + a for a in x])))
print("dense weights", 2 * 12 * 48, "gated weights", 3 * 12 * 32)
