"""Two steps, then a separate check of signed repetition scores. No language model."""
from math import exp, isclose, log


def adjust(scores, seen, penalty):
    """Compare with RepetitionPenaltyLogitsProcessor in Transformers 4.47.1."""
    if penalty <= 0:
        raise ValueError("penalty must be positive")
    values = list(scores)
    for token in set(seen):
        score = scores[token]
        values[token] = score * penalty if score < 0 else score / penalty
    return values


def beam(width):
    # All paths have the same length. No early stop or length normalization.
    options = {"": {"A": 0.6, "B": 0.4},
               "A": {"x": 0.5, "y": 0.5},
               "B": {"x": 0.1, "y": 0.9}}
    active = [("", 0.0)]
    for _ in range(2):
        candidates = []
        for prefix, total in active:
            for token, probability in options[prefix].items():
                candidates.append((prefix + token, total + log(probability)))
        # Larger total first. At a tie use the earlier string alphabetically.
        active = sorted(candidates, key=lambda row: (-row[1], row[0]))[:width]
        print(width, [(path, round(exp(score), 2)) for path, score in active])
    return active[0]


if __name__ == "__main__":
    for width, winner, probability in [(1, "Ax", 0.30), (2, "By", 0.36)]:
        route, total = beam(width)
        assert route == winner and isclose(exp(total), probability)

    for alpha in (0, 1):
        values = [-2.0 / 2**alpha, -3.0 / 4**alpha]
        print("alpha", alpha, values)
    # These are logits. They can be negative and do not sum to one.
    original = [2.0, -2.0, 0.0]
    scores = adjust(original, [0, 0, 1], 2.0)
    weights = [exp(value - max(scores)) for value in scores]
    result = [weight / sum(weights) for weight in weights]
    print("scores", scores, "probabilities", [round(p, 4) for p in result])
    assert scores == [1.0, -4.0, 0.0] and isclose(sum(result), 1.0)
    assert adjust(original, [0, 1], 1.0) == original
    assert adjust(original, [1], 2.0) == [2.0, -4.0, 0.0]
