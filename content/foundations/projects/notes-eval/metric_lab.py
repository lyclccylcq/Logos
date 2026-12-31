"""Small invented tasks, where each allowed lookup must happen exactly once."""
from __future__ import annotations

from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Task:
    required: str | None
    calls: tuple[str, ...]
    answered: bool  # judged independently, including a correct refusal


def ratio(hits, total):
    return f"{hits}/{total}" if total else "N/A"


def score(tasks):
    right = calls = covered = required = passed = forbidden = 0
    for t in tasks:
        correct = t.calls.count(t.required)
        right += correct
        calls += len(t.calls)
        required += t.required is not None
        covered += correct > 0
        forbidden += t.required is None and bool(t.calls)
        expected = () if t.required is None else (t.required,)
        passed += t.answered and t.calls == expected
    return (ratio(right, calls), ratio(covered, required),
            ratio(passed, len(tasks)), forbidden)


def audit_order(pairs):
    # Each entry names the chosen candidate, after hiding the model ID.
    # First order A B, second order B A. A stable verdict need not be correct.
    return [k for k, (first, second) in enumerate(pairs, 1) if first != second]


if __name__ == "__main__":
    a = Task("west", ("west",), True)
    b = Task("east", (), False)
    c = Task(None, (), True)
    baseline = [a, b, c]
    complete = replace(b, calls=("east",), answered=True)
    trials = [
        ("initial", baseline, ("1/1", "1/2", "2/3", 0)),
        ("repeated", [replace(a, calls=("west", "west")), b, c],
         ("2/2", "1/2", "1/3", 0)),
        ("fixed", [a, complete, c], ("2/2", "2/2", "3/3", 0)),
        ("forbidden", [a, complete, replace(c, calls=("west",))],
         ("2/3", "2/2", "2/3", 1)),
        ("refusal", [c], ("N/A", "N/A", "1/1", 0)),
    ]
    for name, tasks, expected in trials:
        result = score(tasks)
        print(name, *result)
        assert result == expected, (name, result)
    flips = audit_order([("A", "A"), ("A", "B"), ("B", "A"), ("B", "B")])
    print("changed", flips)
    assert flips == [2, 3]
