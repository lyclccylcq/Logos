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
