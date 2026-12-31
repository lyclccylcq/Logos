"""Fixed scores. Use them to compare weighting, not to report model quality."""
relevance = {"copy": 0.90, "new": 0.75}
# The best first document has already been selected.
overlap = {"copy": 0.95, "new": 0.20}
for weight in (0.5, 0.9):
    values = {doc: round(weight * score - (1 - weight) * overlap[doc], 4)
              for doc, score in relevance.items()}
    print(weight, values, "next", max(values, key=values.get))


def evaluate(gold, ranked, k):
    if not gold:
        return "test abstention"
    if len(set(ranked)) != len(ranked) or k < 1:
        raise ValueError("deduplicate or fix k")
    positions = [i for i, key in enumerate(ranked[:k], start=1) if key in gold]
    first = 1 / positions[0] if positions else 0
    return len(positions) / len(gold), len(positions) / k, first


ranked = ["bad", "A", "B", "other", "C"]
print("recall, precision, reciprocal rank at 5", evaluate(set("ABCD"), ranked, 5))
print("at 2", evaluate(set("ABCD"), ranked, 2))
print("no gold", evaluate(set(), ranked, 5))
