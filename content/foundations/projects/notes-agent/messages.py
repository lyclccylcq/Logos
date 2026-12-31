"""Rehearse the part AFTER a model proposes tools. Fixed messages, no provider."""
import os
for key in ("LANGSMITH_TRACING", "LANGCHAIN_TRACING", "LANGCHAIN_TRACING_V2"):
    os.environ[key] = "false"

from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.tools import tool


@tool
def add(left: int, right: int) -> str:
    """Return the sum of two small integers."""
    return str(left + right)


def request(key, left, right):
    return {"type": "tool_call", "name": "add", "id": key,
            "args": {"left": left, "right": right}}


def check(calls, permitted):
    if not 1 <= len(calls) <= 2:
        raise ValueError("budget")
    ids = set()
    for call in calls:
        key, name, args = call["id"], call["name"], call["args"]
        if not key or key in ids:
            raise ValueError("call id")
        ids.add(key)
        if name != add.name or name not in permitted:
            raise ValueError("permission")
        if set(args) != {"left", "right"} or not all(
            type(x) is int and 0 <= x <= 99 for x in args.values()
        ):
            raise ValueError("arguments")


def match(calls, replies):
    waiting = {call["id"]: call["name"] for call in calls}
    results = {}
    for reply in replies:
        key = reply.tool_call_id
        if key not in waiting or waiting.pop(key) != reply.name or reply.status != "success":
            raise ValueError("unexpected reply")
        results[key] = reply
    if waiting:
        raise ValueError("missing reply")
    return [results[call["id"]] for call in calls]


def expect_error(action, reason):
    try:
        action()
    except ValueError as error:
        assert str(error) == reason
        print("stop", reason)
    else:
        raise AssertionError("unexpected acceptance")


if __name__ == "__main__":
    # A fixed stand-in for the model's next message.
    plan = AIMessage(content="", tool_calls=[request("r1", 2, 3), request("r2", 4, 5)])
    calls = plan.tool_calls
    check(calls, {"add"})
    # This host deliberately finishes the second request first.
    received = [add.invoke(call) for call in reversed(calls)]
    assert all(isinstance(item, ToolMessage) for item in received)
    print("received", [(r.tool_call_id, r.content) for r in received])
    ordered = match(calls, received)
    print("ordered", [(r.tool_call_id, r.content) for r in ordered])
    assert [r.content for r in ordered] == ["5", "9"]
    expect_error(lambda: check(calls, set()), "permission")
    expect_error(lambda: check([request("r3", True, 2)], {"add"}), "arguments")
    expect_error(lambda: check([request("", 1, 2)], {"add"}), "call id")
    expect_error(lambda: check([calls[0], calls[0]], {"add"}), "call id")
    expect_error(lambda: match(calls, received[:1]), "missing reply")
    expect_error(lambda: match(calls, [received[0], received[0]]), "unexpected reply")
