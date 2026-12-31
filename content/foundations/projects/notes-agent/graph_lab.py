"""Small, local state graph. No provider, API key, model or external action."""
import os
from typing import Annotated, TypedDict

os.environ["LANGCHAIN_TRACING_V2"] = "false"
os.environ["LANGSMITH_TRACING"] = "false"

from langchain_core.messages import HumanMessage
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import StateGraph, START, END, add_messages
from langgraph.types import Command, interrupt


def merge_ids(old, updates):
    return sorted(set(old).union(updates))


class State(TypedDict, total=False):
    day: str
    hits: Annotated[list[str], merge_ids]
    approved: bool
    result: str


def scan(state):
    return {"hits": ["A2", "A2"] if state["day"] == "周日" else []}


def missing(state):
    return {"result": "资料不足"}


def verify(state):
    # This node starts again when resumed. Keep side effects out of it.
    decision = interrupt({"day": state["day"], "evidence": state["hits"]})
    return {"approved": decision is True}


def finish(state):
    return {"result": "周日 18:00 [A2]" if state["approved"] else "未确认"}


def build(checkpoint):
    flow = StateGraph(State)
    flow.add_node("scan", scan)
    flow.add_node("missing", missing)
    flow.add_node("verify", verify)
    flow.add_node("finish", finish)
    flow.add_edge(START, "scan")
    flow.add_conditional_edges("scan", lambda s: "verify" if s["hits"] else "missing",
                               ["verify", "missing"])
    flow.add_edge("verify", "finish")
    flow.add_edge("missing", END)
    flow.add_edge("finish", END)
    return flow.compile(checkpointer=checkpoint)


def run():
    memory = InMemorySaver()
    app = build(memory)
    for name, day, allow, expected in [
        ("one", "周日", True, "周日 18:00 [A2]"),
        ("two", "周六", True, "资料不足"),
        ("three", "周日", False, "未确认"),
    ]:
        config = {"configurable": {"thread_id": name}}
        state = app.invoke({"day": day}, config)
        if "__interrupt__" in state:
            assert "result" not in state
            assert state["hits"] == ["A2"]
            print(name, "paused", state["__interrupt__"][0].value)
            # Rebuild within this process. A new memory store would be empty.
            state = build(memory).invoke(Command(resume=allow), config)
        print(name, state["result"])
        assert state["result"] == expected
    old = [HumanMessage(content="周六", id="q"), HumanMessage(content="西馆", id="place")]
    fixed = add_messages(old, [HumanMessage(content="周日", id="q")])
    print([m.content for m in fixed])
    assert [m.content for m in fixed] == ["周日", "西馆"]


class Count(TypedDict):
    attempts: int
    ready_at: int


def retry_demo():
    def read(state):
        return {"attempts": state["attempts"] + 1}

    def route(state):
        done = state["attempts"] >= state["ready_at"]
        return END if done or state["attempts"] >= 3 else "read"

    flow = StateGraph(Count)
    flow.add_node("read", read)
    flow.add_edge(START, "read")
    flow.add_conditional_edges("read", route, ["read", END])
    app = flow.compile()
    for ready_at in (2, 5):
        final = app.invoke({"attempts": 0, "ready_at": ready_at})
        tries = final["attempts"]
        print("attempts", tries, "success", tries >= ready_at)
        assert tries == min(ready_at, 3)


if __name__ == "__main__":
    run()
    retry_demo()
