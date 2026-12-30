from math import ceil, exp, isclose


def layout(lengths, block):
    if block <= 0 or any(n < 0 for n in lengths):
        raise ValueError("invalid sizes")
    blocks = [ceil(n / block) for n in lengths]
    return blocks, sum(blocks) * block - sum(lengths)


def online(pairs, size):
    # One query. Accumulate a running maximum, mass and weighted value.
    maximum = float("-inf")
    mass = weighted = 0.0
    for i in range(0, len(pairs), size):
        tile = pairs[i:i + size]
        peak = max(maximum, max(score for score, _ in tile))
        factor = exp(maximum - peak)
        mass = mass * factor + sum(exp(s - peak) for s, _ in tile)
        weighted = weighted * factor + sum(exp(s - peak) * value for s, value in tile)
        maximum = peak
    return weighted / mass


print("pages / empty", layout([5, 3], 4), layout([5, 3], 2))
# The logical sequence of slots for request A is independent of physical block numbers.
blocks = [2, 0]
print("A slots", [(blocks[i // 4], i % 4) for i in range(5)])
pairs = [(0, 2), (1, 4), (3, 8)]
reference = sum(exp(s) * v for s, v in pairs) / sum(exp(s) for s, _ in pairs)
for size in (1, 2, 3):
    value = online(pairs, size)
    print("tile", size, "value", round(value, 5))
    assert isclose(reference, value)
shifted = [(s + 1000, v) for s, v in pairs]
assert isclose(reference, online(shifted, 2))
