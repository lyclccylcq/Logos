"""Compare a linear adapter with its merged form using exact small integers."""


def matrix_vector(rows, x):
    return [sum(a * b for a, b in zip(row, x, strict=True)) for row in rows]


base = [[1, 0], [0, 1]]
a = [1, -1]  # compress two coordinates to one
b = [2, 4]   # expand the single number to two
# Scale is 1. No bias, dropout, activation or rounding.
merged = [[base[i][j] + b[i] * a[j] for j in range(2)] for i in range(2)]
print("merged", merged)
for x in ([2, 3], [3, 2], [1, 1]):
    raw = matrix_vector(base, x)
    change = matrix_vector([[v] for v in b], matrix_vector([a], x))
    separate = [v + delta for v, delta in zip(raw, change, strict=True)]
    together = matrix_vector(merged, x)
    print("input", x, "change", change, "separate", separate, "together", together)
    assert separate == together

for rank in (1, 2, 4):
    print("rank", rank, "trainable", rank * (8 + 8), "base", 8 * 8)
