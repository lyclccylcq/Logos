"""Evaluate fixed, invented outputs. This file never contacts a model."""
import json

# input, expected label, baseline reply, revised reply
cases = [
    ("确定明天下午开会", "日程", '{"label":"日程"}', '{"label":"日程"}'),
    ("把课堂笔记放进资料夹", "归档", '应当归档', '{"label":"归档"}'),
    ("这个呢", "待确认", '{"label":"日程"}', '{"label":"待确认"}'),
    ("取消整理，先安排会议", "日程", '{"label":"日程"}', '{"label":"归档"}'),
    ("把会议记录收进资料夹", "归档", '{"label":"日程"}', '{"label":"归档"}'),
]


def read(text):
    try:
        row = json.loads(text)
    except json.JSONDecodeError:
        return None
    if type(row) is not dict or set(row) != {"label"}:
        return None
    if row["label"] not in ("日程", "归档", "待确认"):
        return None
    return row["label"]


for column in (2, 3):
    labels = [read(row[column]) for row in cases]
    valid = sum(label is not None for label in labels)
    bad = [i for i, (label, row) in enumerate(zip(labels, cases), 1) if label != row[1]]
    print(column - 1, "valid", valid, "correct", len(cases) - len(bad), "wrong rows", bad)

# Assemble two local examples. Nothing is sent to an API.
def messages(task, body):
    rules = {"classify": "只返回 label 字段，值为日程、归档或待确认。",
             "title": "只返回 title 字段，值为简短标题。"}
    if not body.strip():
        raise ValueError("missing body")
    return [{"role": "system", "content": rules[task]},
            {"role": "user", "content": body}]


first, second = (messages("classify", row[0]) for row in cases[:2])
assert first[0] == second[0] and first[1] != second[1]
assert first[1] == {"role": "user", "content": cases[0][0]}
assert messages("title", cases[0][0])[0] != first[0]
print("same rules", first[0] == second[0], "different input", first[1] != second[1])
