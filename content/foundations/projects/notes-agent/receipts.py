"""Pair the results of several fictitious calls, using a local wire format."""
from loop import dispatch


def pair(requests, outcomes):
    wanted = [call_id for call_id, payload in requests]
    if len(set(wanted)) != len(wanted):
        raise ValueError("duplicate request")
    by_id = {}
    for call_id, status, data in outcomes:
        if call_id in by_id or call_id not in wanted:
            raise ValueError("duplicate or unknown receipt")
        by_id[call_id] = (status, data)
    if len(by_id) != len(wanted):
        raise ValueError("incomplete")
    return [(call_id, *by_id[call_id]) for call_id in wanted]


def perform(requests):
    # The host allows two read-only operations for the visible notice A.
    allowed, visible = {"search", "read"}, {"A"}
    # Simulate replies arriving in a different order.
    for call_id, payload in reversed(requests):
        status, data = dispatch(payload, visible, allowed)
        if status == "document":
            data = (data["id"], data["version"], data["day"], data["closes"])
        yield call_id, status, data


if __name__ == "__main__":
    calls = [
        ("q1", '{"name":"read","args":{"id":"A"}}'),
        ("q2", '{"name":"search","args":{"day":"周六"}}'),
        ("q3", '{"name":"read","args":{"id":"B"}}'),
        ("q4", '{"name":"save","args":{"id":"A"}}'),
        ("q5", '{"name":"read","args":{"id":"B","id":"A"}}'),
    ]
    replies = list(perform(calls))
    print("arrived", [r[0] for r in replies])
    ordered = pair(calls, replies)
    for event in ordered:
        print(*event)
    assert ordered[0][2] == ("A", 2, "周日", "18:00")
    assert [r[1] for r in ordered] == ["document", "empty", "unavailable", "denied", "invalid"]
    for bad in [replies[1:], replies + replies[:1], [("q9", "empty", None)]]:
        try:
            pair(calls, bad)
        except ValueError as error:
            print("stopped", error)
        else:
            raise AssertionError("bad receipt accepted")
