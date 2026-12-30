"""No external requests. Python 3.11+."""
import asyncio
import subprocess
import sys
from typing import TypedDict


class Job(TypedDict):
    label: str
    count: int


def read_job(payload: object) -> Job:
    if not isinstance(payload, dict):
        raise ValueError("need an object")
    label = payload.get("label")
    count = payload.get("count")
    if not isinstance(label, str) or not label.strip():
        raise ValueError("missing label")
    if type(count) is not int or not 1 <= count <= 5:
        raise ValueError("count 1..5")
    return {"label": label, "count": count}


async def run_one(job: Job, ready: asyncio.Event) -> str:
    try:
        await asyncio.wait_for(ready.wait(), timeout=0.2)
    except TimeoutError:
        return job["label"] + ":timeout"
    return job["label"] * job["count"]


async def compare():
    # A never signals readiness. B can finish immediately.
    a, b = asyncio.Event(), asyncio.Event()
    b.set()
    first = read_job({"label": "A", "count": 1})
    second = read_job({"label": "B", "count": 2})
    jobs = [asyncio.create_task(run_one(first, a)), asyncio.create_task(run_one(second, b))]
    try:
        for done in asyncio.as_completed(jobs):
            print("finished", await done)
        # Reusing completed Task objects does not execute either job again.
        print("input order", await asyncio.gather(*jobs))
    finally:
        for job in jobs:
            if not job.done():
                job.cancel()
        await asyncio.gather(*jobs, return_exceptions=True)


if __name__ == "__main__":
    child = subprocess.run(
        [sys.executable, "-c", "print(6 * 7)"],
        capture_output=True, text=True, check=True, timeout=10,
    )
    print("child", child.stdout.strip())
    try:
        read_job({"label": "A", "count": "1"})
    except ValueError as error:
        print("validation", error)
    asyncio.run(compare())
