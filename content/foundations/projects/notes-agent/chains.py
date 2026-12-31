"""Run a real LangChain Core pipeline with a local stand-in for the model."""
import os
# Do not enable external traces in this exercise.
for key in ("LANGSMITH_TRACING", "LANGCHAIN_TRACING", "LANGCHAIN_TRACING_V2"):
    os.environ[key] = "false"

from langchain_core.messages import AIMessage
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda

template = ChatPromptTemplate.from_messages([
    ("system", "只根据演示公告回答闭馆时间，缺证据回答资料不足。"),
    ("human", "日期 {day}"),
])


def local_reply(prompt):
    messages = prompt.to_messages()
    text = messages[-1].content
    return AIMessage(content="18:00 [A2]" if text == "日期 周日" else "资料不足")


stub = RunnableLambda(local_reply)
parse = StrOutputParser()
chain = template | stub | parse
if __name__ == "__main__":
    sample = {"day": "周日"}
    formatted = template.invoke(sample)
    response = stub.invoke(formatted)
    print("roles", [m.type for m in formatted.to_messages()])
    print("stages", type(formatted).__name__, type(response).__name__, type(parse.invoke(response)).__name__)
    print("one", chain.invoke(sample))
    print("many", chain.batch([sample, {"day": "周六"}]))
    try:
        chain.invoke({"date": "周日"})
    except KeyError:
        print("missing day")
    else:
        raise AssertionError("missing variable was accepted")
