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
