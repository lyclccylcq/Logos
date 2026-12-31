"""A paper forecast. Compare it with promtool test rules backlog.test.yml."""
MAIL = [100, 120, 140, 150, 100, 110, 90]
SMS = [999] * 7


def states(series, limit, minutes):
    start = None
    for minute, value in enumerate(series):
        if value <= limit:
            start = None
            yield "inactive"
        else:
            if start is None:
                start = minute
            yield "firing" if minute - start >= minutes else "pending"


if __name__ == "__main__":
    series = {"mail": MAIL, "sms": SMS}["mail"]
    result = list(states(series, 100, 2))
    for minute, (value, state) in enumerate(zip(series, result)):
        print("minute", minute, "waiting", value, state)
    assert result == ["inactive", "pending", "pending", "firing",
                      "inactive", "pending", "inactive"]
