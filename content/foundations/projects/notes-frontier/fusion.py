"""Optional local LangChain Core routing exercise. No real model or OCR."""
import os
for key in ("LANGSMITH_TRACING", "LANGCHAIN_TRACING", "LANGCHAIN_TRACING_V2"):
    os.environ[key] = "false"

from langchain_core.runnables import RunnableLambda
from patches import encode, image, project


def choose(task):
    tools = ["notice"]
    if "图" in task["question"]:
        tools.append("patch")
    return task, tools


def collect(pair):
    task, tools = pair
    result = {"date": "周日", "time": "18:00", "source": "公告 A2"}
    if "patch" in tools:
        # A human-supplied legend maps the bottom-right patch to a fictional symbol.
        rows = task.get("pixels")
        if rows and len(rows) == 4 and all(len(r) == 4 for r in rows):
            feature = project(encode(rows)[3])
            if feature == [8, 8]:
                result["symbol"] = "方形标记 [示意图右下]"
    return tools, result


def report(pair):
    tools, data = pair
    if "patch" in tools and "symbol" not in data:
        return tools, "图示无法核实"
    text = data["date"] + data["time"] + " [" + data["source"] + "]"
    return tools, text + (" " + data["symbol"] if "symbol" in data else "")


flow = RunnableLambda(choose) | RunnableLambda(collect) | RunnableLambda(report)
if __name__ == "__main__":
    for task in [{"question": "闭馆时间"}, {"question": "闭馆时间和图中标记", "pixels": image},
                 {"question": "闭馆时间和图中标记", "pixels": image[:2]}]:
        print(*flow.invoke(task))
