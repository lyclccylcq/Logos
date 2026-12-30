from math import exp, log, isclose


def probabilities(scores, temperature):
    if temperature <= 0:
        raise ValueError("temperature must be positive")
    peak = max(scores)
    weights = [exp((s - peak) / temperature) for s in scores]
    total = sum(weights)
    return [x / total for x in weights]


def speculate(target, draft):
    # Exhaustive one-step probability check. This is not a speed benchmark.
    common = [min(p, q) for p, q in zip(target, draft, strict=True)]
    reject = max(0.0, 1.0 - sum(common))
    residual = [max(0, p - q) for p, q in zip(target, draft)]
    remaining = sum(residual)
    if not remaining:
        return common, reject, target
    corrected = [r / remaining for r in residual]
    final = [a + reject * r for a, r in zip(common, corrected)]
    return common, reject, final


for temperature in (0.5, 1, 2):
    print(temperature, [round(p, 4) for p in probabilities([0, log(4)], temperature)])
target, draft = [0.4, 0.6], [0.7, 0.3]
common, reject, final = speculate(target, draft)
print("accepted mass", common, "reject", round(reject, 2), "result", [round(p, 2) for p in final])
assert all(isclose(a, b) for a, b in zip(target, final))
