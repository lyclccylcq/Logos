"""Two separate local processes, one temporary, synthetic SQLite checkpoint."""
import multiprocessing
from pathlib import Path
from tempfile import TemporaryDirectory

from graph_lab import Command, build
from langgraph.checkpoint.sqlite import SqliteSaver


def step(path, action):
    with SqliteSaver.from_conn_string(path) as checkpoint:
        graph = build(checkpoint)
        config = {"configurable": {"thread_id": "example"}}
        if action == "start":
            state = graph.invoke({"day": "周日"}, config)
            assert "__interrupt__" in state and "result" not in state
            print("start", graph.get_state(config).next, state["hits"])
        else:
            assert not graph.get_state({"configurable": {"thread_id": "other"}}).values
            assert graph.get_state(config).next == ("verify",)
            state = graph.invoke(Command(resume=True), config)
            assert state["result"] == "周日 18:00 [A2]"
            assert graph.get_state(config).next == ()
            print("resume", state["result"])


def run():
    context = multiprocessing.get_context("spawn")
    with TemporaryDirectory() as folder:
        path = str(Path(folder) / "example.sqlite")
        for action in ("start", "resume"):
            child = context.Process(target=step, args=(path, action))
            child.start()
            child.join()
            if child.exitcode != 0:
                raise RuntimeError(f"{action} failed")


if __name__ == "__main__":
    run()
