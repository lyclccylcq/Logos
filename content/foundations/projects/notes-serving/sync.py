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


# Idealized persistent model state per rank, in arbitrary storage units.
def stages(ranks, params=8, grads=8, optimizer=16):
    if ranks < 1 or params < 0 or grads < 0 or optimizer < 0:
        raise ValueError("invalid allocation")
    return [params + grads + optimizer,
            params + grads + optimizer / ranks,
            params + (grads + optimizer) / ranks,
            (params + grads + optimizer) / ranks]


for ranks, expected in [(1, [32, 32, 32, 32]), (2, [32, 24, 20, 16]),
                        (4, [32, 20, 14, 8])]:
    state = stages(ranks)
    print("ranks", ranks, "state", state)
    assert state == expected

# Each normalized token depends only on its own features. Causal attention
# instead needs earlier positions. Count visible keys; no actual networking.
for start, stop in [(0, 4), (4, 8)]:
    local_counts = list(range(1, stop - start + 1))
    global_counts = [i + 1 for i in range(start, stop)]
    missing = sum(global_counts) - sum(local_counts)
    print("start", start, "need", global_counts, "missing pairs", missing)
    assert missing == start * (stop - start)
