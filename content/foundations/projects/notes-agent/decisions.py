"""No live actions. Compare two toy plans and two ways to read a review."""
import json
from collections import deque


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate field")
        result[key] = value
    return result


def supported(encoded, document):
    try:
        result = json.loads(encoded, object_pairs_hook=unique)
    except (ValueError, TypeError):
        return False
    fields = {"passed", "day", "time"}
    if type(result) is not dict or set(result) != fields:
        return False
    # Only factual consistency for this exercise. This is NOT authorization.
    return (result["passed"] is True and result["day"] == document["day"]
            and result["time"] == document["time"])


def stale():
    plan = ["check", "use-old"]
    done = []
    for step in plan:
        done.append(step)
        if step == "check":
            plan = ["use-new"]  # Does not redirect the iterator already created.
    return done


def revised(budget):
    pending = deque(["check", "use-old"])
    done = []
    while pending and len(done) < budget:
        step = pending.popleft()
        done.append(step)
        if step == "check":
            pending.clear()
            pending.extend(["read-new", "verify-new"])
    return done, "unfinished" if pending else "done"


if __name__ == "__main__":
    print("substring", "APPROVED" in "NOT APPROVED")
    source = {"day": "周日", "time": "18:00"}
    good = {"passed": True, **source}
    forms = [good, {**good, "passed": False}, {**good, "passed": "true"},
             {**good, "passed": 1},
             {**good, "day": "周六"}, {**good, "time": "17:00"}]
    results = [supported(json.dumps(form), source) for form in forms]
    results += [supported("NOT APPROVED", source),
                supported('{"passed":false,"passed":true,"day":"周日","time":"18:00"}', source)]
    print("checked", results)
    assert results == [True] + [False] * 7
    print("old", stale())
    print("new", *revised(3))
    print("limit", *revised(2))
    assert stale() == ["check", "use-old"]
    assert revised(3) == (["check", "read-new", "verify-new"], "done")
    assert revised(2) == (["check", "read-new"], "unfinished")
