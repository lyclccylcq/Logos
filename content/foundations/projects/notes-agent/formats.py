"""Restore fictional opening hours after a change of response format."""
import json


def minute_of_day(version, value):
    if version == "v1" and isinstance(value, str):
        if (len(value) == 5 and value[2] == ":" and value.isascii()
                and value[:2].isdigit() and value[3:].isdigit()):
            h, m = int(value[:2]), int(value[3:])
            if h < 24 and m < 60:
                return 60 * h + m
    if version == "v2" and isinstance(value, dict) and set(value) == {"time", "unit"}:
        minutes = value["time"]
        if value["unit"] == "minute" and type(minutes) is int and 0 <= minutes < 1440:
            return minutes
    raise ValueError("format")


def restore(raw, permitted):
    state = json.loads(raw)
    # Re-check access at read time. A stored permission flag would be stale.
    if state["branch"] not in permitted:
        return "denied"
    try:
        total = minute_of_day(state["version"], state["value"])
    except ValueError:
        return "unknown"
    hours, minutes = divmod(total, 60)
    return f"{hours:02d}:{minutes:02d}"


def record(version, value):
    return json.dumps({"version": version, "branch": "west", "value": value})


if __name__ == "__main__":
    old = record("v1", "18:05")
    new = record("v2", {"time": 1085, "unit": "minute"})
    for state, permitted, expected in [
        (old, {"west"}, "18:05"),
        (new, {"west"}, "18:05"),
        (old, {"east"}, "denied"),
        (new, set(), "denied"),
        (record("v2", {"time": 1085, "unit": "second"}), {"west"}, "unknown"),
        (record("v1", "17:65"), {"west"}, "unknown"),
        (record("v2", "18:05"), {"west"}, "unknown"),
    ]:
        actual = restore(state, permitted)
        print(actual)
        assert actual == expected
