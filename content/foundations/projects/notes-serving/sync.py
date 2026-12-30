def average(shards):
    size = sum(n for n, _ in shards)
    if size == 0:
        raise ValueError("no samples")
    return sum(n * gradient for n, gradient in shards) / size


for shards in ([(1, 2), (1, -1)], [(1, 2), (3, -1)], [(1, 1), (3, 3)]):
    grad = average(shards)
    print("gradient", grad, "updated", round(1 - 0.1 * grad, 4))
print("split dot", 2 * 4 + 3 * 5, "=", sum([2 * 4, 3 * 5]))
print("pipeline slots", ["A/-", "B/A", "C/B", "-/C"])
