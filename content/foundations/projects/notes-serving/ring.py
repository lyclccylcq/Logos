"""Three simple models. These counts are not GPU benchmark results."""


def ring_sum(rows):
    n = len(rows)
    if n == 0 or any(len(row) != n for row in rows):
        raise ValueError("one scalar per rank per chunk")
    parts = [list(row) for row in rows]
    # Each pair (rank, chunk) sends its previous value to the next rank.
    for step in range(n - 1):
        old = [row[:] for row in parts]
        for rank in range(n):
            chunk = (rank - step) % n
            parts[(rank + 1) % n][chunk] += old[rank][chunk]
    owners = [(rank + 1) % n for rank in range(n)]
    reduced = [parts[rank][owners[rank]] for rank in range(n)]
    for step in range(n - 1):
        old = [row[:] for row in parts]
        for rank in range(n):
            chunk = (owners[rank] - step) % n
            parts[(rank + 1) % n][chunk] = old[rank][chunk]
    return reduced, parts


def update(batches, weight=1.0, rate=0.1):
    # Gradient of the per-sample loss (weight - target)^2 / 2.
    total = 0
    count = 0
    for batch in batches:
        total += sum(weight - target for target in batch)
        count += len(batch)
    if not count:
        raise ValueError("no samples")
    return weight - rate * total / count


def sectors(stride, offset=0):
    # Aligned base, four bytes per item, sectors of 32 bytes.
    return len({(offset + thread * stride) * 4 // 32 for thread in range(32)})


if __name__ == "__main__":
    samples = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
    print("ring", ring_sum(samples))
    for n in range(1, 10):
        data = [[(i - 3) * j + 2 * i for j in range(n)] for i in range(n)]
        result = [sum(column) for column in zip(*data)]
        assert ring_sum(data)[1] == [result] * n
    print("equal update", update([[-1, 2, 2, 2]]), update([[-1], [2, 2, 2]]))
    assert update([[-1], [2, 2, 2]]) == 1.025
    print("sectors", sectors(1), sectors(1, 1), sectors(8))
    assert (sectors(1), sectors(1, 1), sectors(8)) == (4, 5, 32)
