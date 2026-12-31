"""No real side effects: simulate one reservation and one delayed event."""
from dataclasses import dataclass, field


@dataclass
class Desk:
    records: dict = field(default_factory=dict)
    writes: int = 0

    def reserve(self, request_id, seat, lose_reply=False):
        # Sequential single-user simulation. In production, include tenant and owner,
        # enforce uniqueness atomically, and persist state and receipt together.
        if request_id in self.records:
            stored, state = self.records[request_id]
            if seat != stored:
                return "conflict"
            return state
        self.records[request_id] = (seat, "booked")
        self.writes += 1
        if lose_reply:
            raise TimeoutError("commit succeeded, reply lost")
        return "booked"

    def cancel(self, request_id):
        if request_id not in self.records:
            return "unknown"
        seat, state = self.records[request_id]
        if state == "booked":
            self.records[request_id] = (seat, "cancelled")
            self.writes += 1
        return "cancelled"


def accept(state, task, version, key, value):
    if (task, version) != (state["task"], state["version"]):
        return "stale"
    if key in state["results"]:
        return "duplicate" if state["results"][key] == value else "conflict"
    state["results"][key] = value
    return "accepted"


def delegate(route, target, remaining):
    if remaining < 1 or target in route:
        return None
    return route + [target], remaining - 1


if __name__ == "__main__":
    desk = Desk()
    try:
        desk.reserve("r7", "E2", lose_reply=True)
    except TimeoutError:
        print("timeout, found", desk.records.get("r7"))
    print("replay", desk.reserve("r7", "E2"), desk.writes)
    print("change", desk.reserve("r7", "E3"), desk.writes)
    print("undo", desk.cancel("r7"), desk.writes)
    print("again", desk.cancel("r7"), desk.writes)
    print("late retry", desk.reserve("r7", "E2"), desk.writes)
    state = {"task": "hours", "version": 2, "results": {}}
    for args in [("hours", 2, "west", "18:00"), ("hours", 1, "west", "17:00"),
                 ("price", 2, "west", "10"), ("hours", 2, "west", "18:00"),
                 ("hours", 2, "west", "19:00")]:
        print(accept(state, *args), state["results"])
    path, left = delegate(["A"], "B", 2)
    print("B to A", delegate(path, "A", left))
    # A -> B -> C -> A: looking only at the three destinations misses A.
    chain = ["A"]
    remaining = 4
    for target in ["B", "C", "A"]:
        result = delegate(chain, target, remaining)
        if result is None:
            print("cycle stopped", chain, target)
            break
        chain, remaining = result
    assert chain == ["A", "B", "C"] and remaining == 2
    assert delegate(["A", "B"], "D", 1) == (["A", "B", "D"], 0)
    assert delegate(["A", "C"], "D", 1) == (["A", "C", "D"], 0)
