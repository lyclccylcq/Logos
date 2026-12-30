"""Fictional data. An exercise in checking scope, never a compliance certificate."""
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Ticket:
    code: str
    team: str
    purposes: frozenset[str]
    expires: int
    category: str
    message: str


def select(rows, team, day, role):
    # In a service, authorization, team, clock and purpose must come from trusted sources.
    if role != "evaluator":
        return {}
    return {
        r.code: r.category for r in rows
        if r.team == team and "evaluate" in r.purposes and day < r.expires
    }


def reconcile(exported, rows, team, day):
    # Only this particular demo export. Check other stores separately.
    active = select(rows, team, day, "evaluator")
    for code in list(exported):
        if code not in active:
            del exported[code]
        else:
            exported[code] = active[code]


if __name__ == "__main__":
    allowed = frozenset(["support", "evaluate"])
    support = frozenset(["support"])
    tickets = [
        Ticket("a", "west", allowed, 5, "hours", "mock A"),
        Ticket("b", "west", support, 6, "seat", "mock B"),
        Ticket("c", "east", allowed, 6, "hours", "mock C"),
        Ticket("d", "west", allowed, 4, "seat", "mock D"),
        Ticket("e", "west", allowed, 6, "seat", "mock E"),
    ]
    sample = select(tickets, "west", 4, "evaluator")
    print("day 4", sample)
    assert sample == {"a": "hours", "e": "seat"}
    assert select(tickets, "west", 4, "guest") == {}
    tickets[-1] = replace(tickets[-1], purposes=support)
    print("outdated copy", sample)
    reconcile(sample, tickets, "west", 4)
    print("after review", sample)
    assert sample == {"a": "hours"}
    reconcile(sample, tickets, "west", 5)
    print("day 5", sample)
    assert sample == {}
