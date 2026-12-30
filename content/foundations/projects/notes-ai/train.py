from math import log
from numbers_lab import softmax

# One row per current letter. Three scores in the row predict the next letter.
letters = "ABC"
x = [0, 1]
y = [1, 2]
weights = [[0.0] * 3 for _ in letters]


def mean_loss(inputs, targets):
    losses = [-log(softmax(weights[i])[t]) for i, t in zip(inputs, targets, strict=True)]
    return sum(losses) / len(losses)


def update(rate):
    # A new zero table for every update.
    gradients = [[0.0] * 3 for _ in letters]
    for i, target in zip(x, y, strict=True):
        probabilities = softmax(weights[i])
        for k, p in enumerate(probabilities):
            gradients[i][k] += (p - int(k == target)) / len(x)

    # No weight changed before this loop.
    for i in range(len(letters)):
        for k in range(len(letters)):
            weights[i][k] -= rate * gradients[i][k]


if __name__ == "__main__":
    for step in range(11):
        if step in (0, 1, 10):
            print(step, "train", round(mean_loss(x, y), 4),
                  "unseen", round(mean_loss([2], [0]), 4),
                  "A", [round(v, 4) for v in weights[0]])
        if step < 10:
            update(1.0)
    assert mean_loss(x, y) < 0.3
    assert weights[2] == [0.0, 0.0, 0.0]
