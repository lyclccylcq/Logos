from math import exp, log, sqrt


def dot(a, b):
    if len(a) != len(b):
        raise ValueError("different widths")
    return sum(x * y for x, y in zip(a, b))


def multiply(a, b):
    if not a or not b or not b[0]:
        raise ValueError("empty matrix")
    if any(len(row) != len(a[0]) for row in a) or any(len(row) != len(b[0]) for row in b):
        raise ValueError("ragged matrix")
    columns = list(zip(*b))
    return [[dot(row, col) for col in columns] for row in a]


def softmax(scores):
    peak = max(scores)
    scaled = [exp(value - peak) for value in scores]
    return [value / sum(scaled) for value in scaled]


if __name__ == "__main__":
    a = [[1, 2], [3, 4]]
    b = [[2, 0, 1], [1, 2, 3]]
    print("product", multiply(a, b))
    print("length", sqrt(dot([3, 4], [3, 4])))
    print("probabilities", [round(p, 3) for p in softmax([0, log(3)])])
    net = dot([2, 1], [3, -1]) - 2
    print("relu", max(0, net))
    loss = lambda w: (w - 3) ** 2
    w, h = 1, 0.0001
    numerical = (loss(w + h) - loss(w - h)) / (2 * h)
    print("slope", round(numerical, 4), "exact", 2 * (w - 3))
