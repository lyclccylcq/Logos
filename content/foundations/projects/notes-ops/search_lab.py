"""Synthetic documents. Count examined candidates, not wall time or ES performance."""
from collections import defaultdict


def make_index(documents):
    terms = defaultdict(set)
    for key, (words, status) in documents.items():
        for word in words.split():
            terms[word].add(key)
    return terms


def replace_if_newer(rows, idx, revision, text):
    old = rows.get(idx)
    if old and revision <= old[0]:
        return False
    rows[idx] = (revision, text)
    return True


def main():
    docs = {i: (("red" if i % 5 == 0 else "blue") +
                (" cup" if i % 3 == 0 else " pen"),
                "hidden" if i % 2 == 0 else "public") for i in range(1, 601)}
    wanted = {i for i, (text, status) in docs.items()
              if text == "red cup" and status == "public"}
    inverted = make_index(docs)
    candidates = inverted["red"] & inverted["cup"]
    hits = {i for i in candidates if docs[i][1] == "public"}
    wrong = hits & set(range(1, 301))
    print("scan", len(docs), "candidates", len(candidates), "hits", len(hits))
    print("partial", len(wrong), "missing", len(wanted - wrong))
    assert len(wanted) == 20 and wanted == hits and len(wrong) == 10
    # Two different shard strategies for the very same query.
    for shards in [3, 7]:
        counts = [sum(i % shards == k for i in hits) for k in range(shards)]
        print("distribution", counts)

    search_rows = {}
    accepted = [replace_if_newer(search_rows, 7, v, txt) for v, txt in
                [(1, "v1"), (3, "v3"), (2, "v2"), (3, "v3"), (4, None), (3, "v3")]]
    print("apply", accepted, "final", search_rows[7])
    assert accepted == [True, True, False, False, True, False]
    assert search_rows[7] == (4, None)


if __name__ == "__main__":
    main()
