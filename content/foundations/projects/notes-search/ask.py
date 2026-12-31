"""Answer by extracting a current, visible cell. No model is called."""
from retrieve import load, eligible, retrieve

ACTIVE = {"A": "2", "B": "1", "C": "1", "D": "1"}
PUBLIC = {"public"}


def answer(rows, question, day, field, active, rights):
    visible = eligible(rows, active, rights)
    exact, semantic, merged = retrieve(visible, question)
    by_id = {r["id"]: r for r in visible}
    candidates = [by_id[key] for key in merged]
    matches = [r for r in candidates if r["weekday"] == day and r["field"] == field]
    if not matches:
        return "资料不足"
    if len({r["value"] for r in matches}) != 1:
        return "资料冲突，待核实"
    doc = matches[0]
    return f'{day}{field} {doc["value"]} [{doc["id"]} v{doc["version"]} {doc["source"]}]'


if __name__ == "__main__":
    rows = load()
    visible = eligible(rows, ACTIVE, PUBLIC)
    print("visible", [r["id"] + r["version"] for r in visible])
    for query in ("周日 闭馆", "星期日 关门"):
        print(query, retrieve(visible, query))
        print(answer(rows, query, "周日", "闭馆", ACTIVE, PUBLIC))
    print("missing", answer(rows, "周六 闭馆", "周六", "闭馆", ACTIVE, PUBLIC))
    print("conflict", answer(rows, "周日 闭馆", "周日", "闭馆", ACTIVE, {"public", "staff"}))
