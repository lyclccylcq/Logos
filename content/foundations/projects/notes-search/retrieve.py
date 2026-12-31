"""Small local retrieval example. All notices are fictional."""
import csv
from math import log, sqrt
from pathlib import Path

AXES = [("周日", "星期日"), ("工作日",), ("闭馆", "关门"), ("票价", "门票")]


def load():
    with Path(__file__).with_name("notices.csv").open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def eligible(rows, active, rights):
    return [r for r in rows if r["access"] in rights and active.get(r["id"]) == r["version"]]


def vector(text):
    # Hand-built features, not a trained embedding model.
    return [int(any(word in text for word in names)) for names in AXES]


def cosine(a, b):
    aa, bb = sum(x * x for x in a), sum(x * x for x in b)
    if not aa or not bb:
        return 0.0  # No matching feature: do not return this result.
    return sum(x * y for x, y in zip(a, b, strict=True)) / sqrt(aa * bb)


def bm25(tokens, documents, k=1.2, b=0.75):
    if not documents:
        return []
    n = len(documents)
    avg = sum(len(d) for d in documents) / n
    scores = [0.0] * n
    if not avg:
        return scores
    for token in set(tokens):
        count = sum(token in d for d in documents)
        rarity = log(1 + (n - count + 0.5) / (count + 0.5))
        for i, d in enumerate(documents):
            hits = d.count(token)
            length_penalty = 1 - b + b * len(d) / avg
            scores[i] += rarity * hits * (k + 1) / (hits + k * length_penalty)
    return scores


def ranked_ids(rows, scores):
    pairs = zip(rows, scores, strict=True)
    useful = [(-s, r["id"]) for r, s in pairs if s > 0]
    return [doc_id for _, doc_id in sorted(useful)]


def retrieve(rows, question):
    docs = [row["keywords"].split() for row in rows]
    exact = ranked_ids(rows, bm25(question.split(), docs))
    query = vector(question)
    semantic = ranked_ids(rows, [cosine(query, vector(r["keywords"])) for r in rows])
    combined = {}
    for ranked in (exact, semantic):
        for place, doc_id in enumerate(ranked, start=1):
            combined[doc_id] = combined.get(doc_id, 0.0) + 1 / (10 + place)
    merged = sorted(combined, key=lambda key: (-combined[key], key))
    return exact, semantic, merged
