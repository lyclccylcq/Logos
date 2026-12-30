"""A paper model with synthetic device capabilities. No discovery on your network."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Target:
    name: str
    available: bool
    allowed: bool
    displays_text: bool


def send(target, acknowledged):
    if not target.available:
        return "offline"
    if not target.allowed:
        return "denied"
    if not target.displays_text:
        return "unsupported"
    if not acknowledged:
        return "unknown"
    return "confirmed"


if __name__ == "__main__":
    trials = [
        (Target("tablet", False, True, True), False, "offline"),
        (Target("TV", True, False, True), False, "denied"),
        (Target("speaker", True, True, False), False, "unsupported"),
        (Target("screen", True, True, True), False, "unknown"),
        (Target("screen", True, True, True), True, "confirmed"),
    ]
    for device, reply, expected in trials:
        result = send(device, reply)
        print(device.name, result)
        assert result == expected
