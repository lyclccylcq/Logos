"""Compare search visibility, BM25 scores, replica placement and filtering."""
import argparse
import json
import math
from time import perf_counter
from pathlib import Path
from search_node import temporary_node


def first_three(call):
    # This is a disposable index with automatic refresh turned off.
    settings = {"number_of_shards": 1, "number_of_replicas": 1, "refresh_interval": "-1"}
    mapping = {"properties": {"title": {"type": "text", "analyzer": "standard"}}}
    call("PUT", "/letters", {"settings": settings, "mappings": mapping})
    for num, title in enumerate(["red cup pen", "red red pen", "blue cup pen"], 1):
        call("PUT", f"/letters/_doc/{num}", {"title": title})
    exists = call("GET", "/letters/_doc/1")["found"]
    query = {"query": {"match": {"title": "red"}}}
    before = call("POST", "/letters/_search", query)["hits"]["total"]["value"]
    print("get", exists, "search", before)
    assert exists and before == 0
    call("POST", "/letters/_refresh")
    hits = call("POST", "/letters/_search", query)["hits"]["hits"]
    print("after refresh", len(hits), "rank", *[hit["_id"] for hit in hits])
    assert [hit["_id"] for hit in hits] == ["2", "1"]
    scores = [call("POST", f"/letters/_explain/{num}", query)["explanation"]["value"]
              for num in [1, 2]]
    print("score", *[round(x, 4) for x in scores])
    assert scores[0] < scores[1] < 2 * scores[0]

    why = call("POST", "/_cluster/allocation/explain",
               {"index": "letters", "shard": 0, "primary": False})
    causes = {d["decider"] for node in why["node_allocation_decisions"]
              for d in node["deciders"] if d["decision"] == "NO"}
    print("replica", why["current_state"], "same_shard", "same_shard" in causes)
    assert why["current_state"] == "unassigned" and "same_shard" in causes


def compare(call):
    fields = {"title": {"type": "text"}, "visible": {"type": "boolean"}, "n": {"type": "integer"}}
    call("PUT", "/cards", {"mappings": {"properties": fields},
                           "settings": {"number_of_shards": 2, "number_of_replicas": 0}})
    lines = []
    for n in range(1, 601):
        title = ("red" if n % 5 == 0 else "blue") + (" cup" if n % 3 == 0 else " pen")
        lines.append(json.dumps({"index": {"_id": str(n)}}))
        lines.append(json.dumps({"title": title, "visible": bool(n % 2), "n": n}))
    bulk = call("POST", "/cards/_bulk?refresh=true", ("\n".join(lines) + "\n").encode())
    assert not bulk["errors"] and len(bulk["items"]) == 600
    allowed = {"term": {"visible": True}}
    terms = {"match": {"title": {"query": "red cup", "operator": "and"}}}
    expected = set(range(15, 601, 30))
    agreed = {}
    for name, condition in [
        ("scored", {"must": [terms], "filter": [allowed]}),
        ("filtered", {"filter": [allowed, terms]}),
        ("shortened", {"filter": [allowed, terms, {"range": {"n": {"lte": 300}}}]}),
    ]:
        result = call("POST", "/cards/_search", {"query": {"bool": condition}, "size": 600,
                                                 "track_total_hits": True, "profile": True})
        assert result["_shards"]["failed"] == 0 and not result["timed_out"]
        ids = {int(hit["_id"]) for hit in result["hits"]["hits"]}
        shards = len(result["profile"]["shards"])
        print(name, "shards", shards, "hits", len(ids), "missing", len(expected - ids))
        assert shards == 2
        want = {n for n in expected if name != "shortened" or n <= 300}
        assert ids == want and len(ids) == result["hits"]["total"]["value"]
        if ids == expected:
            agreed[name] = {"query": {"bool": condition}, "size": 600,
                            "track_total_hits": True, "_source": False}
    assert set(agreed) == {"scored", "filtered"}

    # Measure end-to-end, not profile time. Alternate order and verify every result.
    samples = {name: [] for name in agreed}
    for i in range(30):
        order = list(agreed) if i % 2 == 0 else list(reversed(agreed))
        for name in order:
            start = perf_counter()
            result = call("POST", "/cards/_search", agreed[name])
            elapsed_ms = 1000 * (perf_counter() - start)
            assert not result["timed_out"] and result["_shards"]["failed"] == 0
            assert {int(hit["_id"]) for hit in result["hits"]["hits"]} == expected
            assert result["hits"]["total"]["value"] == len(expected)
            if i >= 5:
                samples[name].append(elapsed_ms)
    for name, values in samples.items():
        rank = math.ceil(0.95 * len(values))
        print(name, "requests", len(values), "p95_ms", round(sorted(values)[rank - 1], 3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("home", type=Path, help="newly extracted Elasticsearch 8.19.9")
    with temporary_node(parser.parse_args().home.resolve()) as request:
        first_three(request)
        compare(request)
