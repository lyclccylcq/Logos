# Fictional groups, no personal data.
rows = [
    ("n1", "整理便笺", "归档"),
    ("n1", "把便笺整理一下", "归档"),
    ("n1", "整理便笺", "归档"),
    ("n2", "安排会议", "日程"),
    ("n3", "整理会议记录", "归档"),
    ("n4", "整理明细", "归档"),
    ("n4", "整理明细", "日程"),
]
groups = {}
for group, question, answer in rows:
    groups.setdefault((group, question), set()).add(answer)
conflicts = [key for key, labels in groups.items() if len(labels) > 1]
usable = [(g, query, next(iter(labels))) for (g, query), labels in groups.items() if len(labels) == 1]
train = [r for r in usable if r[0] != "n3"]
hold = [r for r in usable if r[0] == "n3"]
assert not {r[0] for r in train} & {r[0] for r in hold}, "same event in both sets"
assert not {r[1] for r in train} & {r[1] for r in hold}, "same text in both sets"
print("raw", len(rows), "conflicts", conflicts, "usable", len(usable))
print("train", len(train), "hold", len(hold))

# The symbols are local teaching IDs. Labels are already shifted once.
pieces = ["user", "整理便笺", "assistant", "归档", "end", "pad"]
target_positions = {3, 4}
pairs = [(pieces[i - 1], pieces[i] if i in target_positions else "-") for i in range(1, len(pieces))]
print("pairs", pairs)
assert sum(t != "-" for _, t in pairs) == 2

# Independent practice, not the four rows above. A/B/C stand for three labels.
first = ["A", "A", "B", "C", "B"]
second = ["A", "A", "B", "A", "B"]
assert len(first) == len(second) and len(first) > 0
review = [i for i, (a, b) in enumerate(zip(first, second), 1) if a != b]
print("agree", len(first) - len(review), "/", len(first), "review", review)


def accuracy(routine, ambiguous):
    # Assume 100% success on routine notes, 50% on ambiguous notes.
    return (routine + 0.5 * ambiguous) / (routine + ambiguous)


for name, easy, hard in [("week1", 8, 2), ("week2", 4, 6)]:
    print(name, "hard", f"{hard}/{easy + hard}", "expected", f"{accuracy(easy, hard):.0%}")
