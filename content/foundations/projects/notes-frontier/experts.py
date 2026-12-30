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
    print("loads", counts, "peak/mean", max(counts) / (sum(counts) / len(counts)))
    print("all / active parameters in toy units", 30 + 4 * 10, 30 + 2 * 10)
