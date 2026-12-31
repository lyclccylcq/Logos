"""Four synthetic routed experts, one shared expert, no model weights."""
from math import isclose


def select(scores, outputs, shared):
    chosen = sorted(range(len(scores)), key=lambda i: (-scores[i], i))[:2]
    weight = sum(scores[i] for i in chosen)
    if len(chosen) < 2 or any(scores[i] <= 0 for i in chosen):
        raise ValueError("two positive weights required")
    normalized = [scores[i] / weight for i in chosen]
    combined = sum(w * outputs[i] for i, w in zip(chosen, normalized, strict=True))
    return chosen, normalized, combined + shared


if __name__ == "__main__":
    counts = [0] * 4
    for scores in [[.60, .20, .12, .08], [.45, .15, .3, .10],
                   [.55, .25, .1, .1], [.4, .3, .2, .1]]:
        chosen, weights, result = select(scores, [2, 6, 1, 3], shared=1)
        for i in chosen:
            counts[i] += 1
        print("routed", chosen, [round(w, 2) for w in weights], "total", round(result, 2))
        assert isclose(sum(weights), 1)
    assert counts == [4, 3, 1, 0]
    print("loads", counts, "peak/mean", max(counts) / (sum(counts) / len(counts)))
    print("all / active parameters in toy units", 30 + 4 * 10, 30 + 2 * 10)

    # Same scores, different rule for combining the selected branches.
    s = [.60, .20, .12, .08]
    out = [2, 6, 1, 3]
    indexes, weights, norm = select(s, out, shared=1)
    direct = 1 + sum(s[i] * out[i] for i in indexes)
    assert isclose(norm, 4) and isclose(direct, 3.4)
    print("selected normalization", norm, "original weights", round(direct, 2))

    # A separate top-1 example with two experts.
    def aux(received, mean_probability):
        assert sum(received) > 0 and isclose(sum(mean_probability), 1)
        return .01 * len(received) * sum(n / sum(received) * p
                                       for n, p in zip(received, mean_probability, strict=True))

    balanced, busy = aux([2, 2], [.5, .5]), aux([4, 0], [.9, .1])
    print("top-1 aux", round(balanced, 3), round(busy, 3))
    assert isclose(balanced, .01) and isclose(busy, .018)
