"""Finite toy decoder. Includes finished beams in the width; no length adjustment."""
from math import isfinite, isclose, log, exp

EOS = "<end>"


def choices(prefix):
    if not prefix:
        return {"A": 0.6, "B": 0.4}
    if prefix == ("A",):
        return {EOS: 0.5, "x": 0.5}
    if prefix == ("B",):
        return {EOS: 0.9, "x": 0.1}
    return {EOS: 1.0}


def search(next_items, width, steps):
    if width < 1 or steps < 0:
        raise ValueError("invalid budget")
    beams = [((), 0.0)]
    for _ in range(steps):
        pool = []
        for prefix, score in beams:
            if prefix and prefix[-1] == EOS:
                pool.append((prefix, score))
                continue
            probs = next_items(prefix)
            if not all(isfinite(p) and 0 <= p <= 1 for p in probs.values()) or not isclose(sum(probs.values()), 1):
                raise ValueError("invalid distribution")
            for token, p in probs.items():
                if p > 0:
                    pool.append((prefix + (token,), score + log(p)))
        beams = sorted(pool, key=lambda pair: (-pair[1], pair[0]))[:width]
        if all(seq[-1] == EOS for seq, score in beams):
            break
    return beams


if __name__ == "__main__":
    for width in (1, 2):
        result = search(choices, width, 3)
        print(width, [(seq, round(exp(score), 4)) for seq, score in result])
