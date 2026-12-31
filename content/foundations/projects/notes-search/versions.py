from ask import answer, ACTIVE, PUBLIC
from retrieve import eligible, load, retrieve

rows = load()
cache = {}


def search(query, active, rights):
    # An in-memory cache of candidate IDs. The caller supplies trusted permissions here.
    key = (query, tuple(sorted(active.items())), tuple(sorted(rights)), "axes-v1")
    if key not in cache:
        cache[key] = retrieve(eligible(rows, active, rights), query)[-1]
    ids = cache[key]
    # Recheck visibility on read, even when IDs came from the cache.
    current = {r["id"]: r for r in eligible(rows, active, rights)}
    return [current[i] for i in ids if i in current]


def run(tag, active, rights):
    drivers = search("周日 闭馆", active, rights)
    result = answer(drivers, "周日 闭馆", "周日", "闭馆", active, rights)
    print(tag, len(cache), result)
    return result


if __name__ == "__main__":
    v1 = {**ACTIVE, "A": "1"}
    old = run("old", v1, PUBLIC)
    new = run("new", ACTIVE, PUBLIC)
    same = run("same", ACTIVE, PUBLIC)
    assert "17:00" in old and "18:00" in new and new == same
    assert len(cache) == 2
    both = run("more access", ACTIVE, {"public", "staff"})
    limited = run("limited", ACTIVE, PUBLIC)
    assert both.startswith("资料冲突") and limited == new
    deleted = {k: v for k, v in ACTIVE.items() if k != "A"}
    removed = run("removed", deleted, PUBLIC)
    assert removed == "资料不足"
    assert all(row["id"] != "D" for row in search("周日 闭馆", ACTIVE, PUBLIC))
