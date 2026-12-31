from math import exp, isclose


def layout(lengths, block):
    if block <= 0 or any(n < 0 for n in lengths):
        raise ValueError("invalid sizes")
    blocks = [(n + block - 1) // block for n in lengths]
    return blocks, sum(blocks) * block - sum(lengths)


def locate(number, capacity, table):
    # The first token is number 1. Array indices and offsets start at 0.
    if number < 1 or capacity < 1:
        raise ValueError("positive position and capacity required")
    index, offset = divmod(number - 1, capacity)
    return table[index], offset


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
print("A slots", [locate(n, 4, blocks) for n in range(1, 6)])
positions = [16, 17, 32, 33, 48, 49]
slots = [locate(n, 16, ["A", "B", "C", "D"]) for n in positions]
print("boundaries", slots)
assert slots == [("A", 15), ("B", 0), ("B", 15), ("C", 0), ("C", 15), ("D", 0)]
assert layout([0, 16, 32, 33], 16) == ([0, 1, 2, 3], 15)

pairs = [(0, 2), (1, 4), (3, 8)]
reference = sum(exp(s) * v for s, v in pairs) / sum(exp(s) for s, _ in pairs)
for size in (1, 2, 3):
    value = online(pairs, size)
    print("tile", size, "value", round(value, 5))
    assert isclose(reference, value)
shifted = [(s + 1000, v) for s, v in pairs]
assert isclose(reference, online(shifted, 2))
