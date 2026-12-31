"""All sizes are invented token counts, not character counts or API usage."""
fixed = {"output": 200, "rules": 120, "question": 80, "tools": 150}
history = [("old", 130), ("recent", 110), ("question+tool+reply", 140)]
evidence = [("A2", 160), ("A2-copy", 160)]
summary = [("known facts + source + unresolved", 50)]
space = 1000 - sum(fixed.values())


def total(parts):
    return sum(cost for label, cost in parts)


def show_budget():
    print("available", space)
    for notes in [history + evidence, history + evidence[:1], summary + history[1:] + evidence[:1],
                  summary + history[2:] + evidence[:1]]:
        print("selected", total(notes), "free", space - total(notes))


def append(messages, seen, user, project, thread, event):
    key = user, project, thread
    identity = key, event["id"]
    if identity in seen:
        return "duplicate" if event == seen[identity] else "conflict"
    stream = messages.setdefault(key, [])
    if event["seq"] != len(stream) + 1:
        return "gap"
    seen[identity] = event.copy()
    stream.append(event.copy())
    return "added"


if __name__ == "__main__":
    show_budget()
    log, ids = {}, {}
    one = {"id": "n1", "seq": 1, "role": "user", "text": "西馆周日几点闭馆"}
    two = {"id": "n2", "seq": 2, "role": "assistant", "text": "18:00 [A2]"}
    three = {"id": "n3", "seq": 3, "role": "user", "text": "周六呢"}
    for event in (one, one, three, two, three):
        print(append(log, ids, "u1", "demo", "s1", event))
    print("thread sizes", len(log["u1", "demo", "s1"]), len(log.get(("u2", "demo", "s1"), [])))


def assemble(available, groups, summary):
    # Fixed instructions, current request and output allowance are already deducted.
    if available < 0:
        raise ValueError("fixed fields are too large")
    if total(groups) <= available:
        return groups
    if not groups or total([summary, groups[-1]]) > available:
        return None  # Re-plan instead of dropping the latest whole interaction.
    kept = []
    left = available - total([summary])
    for group in reversed(groups):
        if group[1] > left:
            break
        kept.insert(0, group)
        left -= group[1]
    return [summary] + kept


if __name__ == "__main__":
    # The summary in this example only covers the dropped first group.
    units = [("old", 80), ("user+call+receipt+reply", 55)]
    brief = ("summary", 20)
    plans = [assemble(n, units, brief) for n in (135, 75, 74)]
    print("history budgets", [total(x) if x is not None else "re-plan" for x in plans])
    assert plans == [units, [brief, units[-1]], None]
    # With a fixed 20-unit summary of the omitted prefix, 90 is still too small for both recent groups.
    extra = [units[0], ("previous", 35), units[-1]]
    assert assemble(90, extra, brief) == [brief, units[-1]]
