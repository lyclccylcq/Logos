"""Paired classroom records only. Delays and costs are invented, not measured."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Trial:
    group: str
    expected: str
    quick: str
    extra: str


rows = [
    Trial("label", "west", "west", "west"),
    Trial("label", "east", "east", "east"),
    Trial("label", "west", "west", "west"),
    Trial("label", "east", "east", "east"),
    # A must be before C. B must be last. D must be first.
    Trial("order", "DACB", "DABC", "DACB"),
    # B must be first. D must be right before A. C must be last.
    Trial("order", "BDAC", "BDAC", "BDAC"),
    # C must be first. B must be last. D must be before A.
    Trial("order", "CDAB", "CADB", "CDAB"),
    # D is first. A is last. C must precede B.
    Trial("order", "DCBA", "DCBA", "DBCA"),
]


def assess(items, route):
    formatted = correct = cost = 0
    delays = []
    for item in items:
        use_extra = route(item)
        result = item.extra if use_extra else item.quick
        if item.group == "label":
            formatted += result in ("west", "east")
        else:
            formatted += sorted(result) == list("ABCD")
        correct += result == item.expected
        delays.append(40 if use_extra else 10)
        cost += 3 if use_extra else 1
    return formatted, correct, cost, max(delays)


if __name__ == "__main__":
    for name, route in [
        ("quick", lambda item: False),
        ("extra", lambda item: True),
        ("mixed", lambda item: item.group == "order")
    ]:
        for group in ["label", "order", "all"]:
            subset = [r for r in rows if group in ("all", r.group)]
            print(name, group, assess(subset, route))
    assert assess(rows, lambda item: False) == (8, 6, 8, 10)
    assert assess(rows, lambda item: True) == (8, 7, 24, 40)
    assert assess(rows, lambda item: item.group == "order") == (8, 7, 16, 40)
