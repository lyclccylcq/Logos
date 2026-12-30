"""Compare where signals come from. No optimizer or real model."""
from statistics import mean, pstdev


def normalize(values):
    sd = pstdev(values)
    if sd == 0:
        return None
    return [round((v - mean(values)) / sd, 3) for v in values]


def clipped(ratio, advantage, low, high):
    limited = min(1 + high, max(1 - low, ratio))
    return round(min(ratio * advantage, limited * advantage), 3)


if __name__ == "__main__":
    # Each list contains the scores of two responses to one prompt.
    groups = [[0, 0], [1, 1], [0, 1], [1, 0]]
    informative = [g for g in groups if 0 < mean(g) < 1]
    print("generated", len(groups) * 2, "kept", len(informative) * 2)
    assert informative == [[0, 1], [1, 0]]
    print("by group", [normalize(g) for g in groups])
    flat = [v for g in groups for v in g]
    print("by batch", normalize(flat))
    print("positive", clipped(1.5, 2, 0.2, 0.2), clipped(1.5, 2, 0.2, 0.3))
    print("negative", clipped(1.5, -2, 0.2, 0.2), clipped(1.5, -2, 0.2, 0.3))
    assert normalize(groups[0]) is None
    assert clipped(1.5, 2, 0.2, 0.3) == 2.6
    assert clipped(1.5, -2, 0.2, 0.3) == -3
