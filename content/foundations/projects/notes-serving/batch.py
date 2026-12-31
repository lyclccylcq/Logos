from math import ceil


def simulate(continuous):
    waiting = [["A", 1], ["B", 3], ["C", 2]]
    live = []
    rounds = []
    while live or waiting:
        if continuous or not live:
            while waiting and len(live) < 2:
                live.append(waiting.pop(0))
        rounds.append("".join(name for name, _ in live))
        live = [[name, steps - 1] for name, steps in live if steps > 1]
    return rounds


def percentile(values, p):
    if not values or not 0 < p <= 1:
        raise ValueError("use a nonempty list and 0 < p <= 1")
    return sorted(values)[ceil(p * len(values)) - 1]


print("static", simulate(False))
print("continuous", simulate(True))
samples = [20] * 18 + [80, 900]
print("first token ms", [percentile(samples, x) for x in (0.5, 0.95, 0.99)])
print("mean ms", sum(samples) / len(samples))
assert simulate(True) == ["AB", "BC", "BC"]
assert percentile(samples, 0.95) == 80


# Each interval accepts arrivals, uses available service capacity and
# declines overflow beyond the 10 remaining waiting slots. No automatic retry.
def admission(arrivals, capacity, limit):
    waiting = 0
    rows = []
    for count in arrivals:
        demand = waiting + count
        done = min(demand, capacity)
        waiting = min(demand - done, limit)
        denied = demand - done - waiting
        rows.append((done, waiting, denied))
    return rows


rows = admission([12] * 10 + [0], capacity=10, limit=10)
for second in (1, 5, 6, 10, 11):
    print("second", second, "done waiting declined", rows[second - 1])
totals = (sum(r[0] for r in rows), rows[-1][1], sum(r[2] for r in rows))
print("end", totals)
assert rows[4] == (10, 10, 0) and rows[5] == (10, 10, 2)
assert sum(totals) == 120 and totals == (110, 0, 10)
assert admission([12], capacity=10, limit=0) == [(10, 0, 2)]
