"""Serial simulation with a hand-written clock. No external operations."""
from dataclasses import dataclass


@dataclass
class Breaker:
    failures: int = 0
    opens_until: int | None = None
    cooldown: int = 5

    def step(self, second, outcome):
        probe = self.opens_until is not None
        if probe and second < self.opens_until:
            return "blocked"  # A rejected request does not extend the cooldown.
        if outcome == "ok":
            self.failures = 0
            self.opens_until = None
            return "recovered" if probe else "ok"
        if outcome != "timeout":
            raise ValueError("use ok or timeout")
        self.failures += 1
        if probe or self.failures >= 2:
            self.opens_until = second + self.cooldown
            return "reopened" if probe else "open"
        return "failed"


if __name__ == "__main__":
    # 'ok' at second 4 and 12 means the dependency would have answered if called.
    timeline = [(0, "timeout"), (1, "ok"), (2, "timeout"), (3, "timeout"),
                (4, "ok"), (8, "timeout"), (12, "ok"), (13, "ok"), (14, "ok")]
    breaker = Breaker()
    results = []
    for now, event in timeline:
        status = breaker.step(now, event)
        print(now, status, breaker.opens_until)
        results.append(status)
    assert results == ["failed", "ok", "failed", "open", "blocked",
                       "reopened", "blocked", "recovered", "ok"]
