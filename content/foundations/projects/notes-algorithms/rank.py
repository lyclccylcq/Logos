from math import fsum, hypot, isfinite


def unit(vec):
    if not vec or not all(isfinite(x) for x in vec):
        raise ValueError("expected finite coordinates")
    scale = max(abs(x) for x in vec)
    if scale == 0:
        return None
    scaled = [x / scale for x in vec]
    length = hypot(*scaled)
    return [x / length for x in scaled]


def closest(query, docs, k):
    if type(k) is not int or k < 0:
        raise ValueError("k must be a nonnegative integer")
    q = unit(query)
    if q is None:
        raise ValueError("query has no direction")
    scores = []
    for index, doc in enumerate(docs):
        if len(doc) != len(q):
            raise ValueError("wrong dimension")
        d = unit(doc)
        if d is None:
            continue
        score = fsum(x * y for x, y in zip(q, d, strict=True))
        scores.append((index, score))
    scores.sort(key=lambda row: (-row[1], row[0]))
    return scores[:k]


if __name__ == "__main__":
    docs = [[2, 0], [1, 1], [0, 0], [-1, 0], [1, 0]]
    print([(i, round(s, 3)) for i, s in closest([1, 0], docs, 5)])
