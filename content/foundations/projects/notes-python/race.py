"""The first completed task may have failed. Python 3.11+, no network."""
import asyncio


async def first_success(tasks, on_rejected):
    pending = set(tasks)
    try:
        while pending:
            done, pending = await asyncio.wait(
                pending, return_when=asyncio.FIRST_COMPLETED
            )
            for task in done:  # More than one may be ready at once.
                try:
                    return task.result()
                except ValueError as error:
                    print("skipped", error)
                    on_rejected()
        raise RuntimeError("no usable reply")
    finally:
        for task in tasks:
            if not task.done():
                task.cancel()
        # Let cancelled tasks finish their cleanup. Collect all exceptions.
        await asyncio.gather(*tasks, return_exceptions=True)


async def main():
    started = asyncio.Event()
    proceed = asyncio.Event()
    cleaned = asyncio.Event()

    async def slow():
        try:
            started.set()
            await asyncio.Event().wait()  # This gate never opens.
        finally:
            cleaned.set()

    async def invalid():
        await started.wait()
        raise ValueError("A")

    async def valid():
        await proceed.wait()
        return "B"

    tasks = [asyncio.create_task(job()) for job in (slow, invalid, valid)]
    # Open B's gate only after the caller has observed A's failure.
    async with asyncio.timeout(2):
        answer = await first_success(tasks, proceed.set)
    print("answer", answer)
    print("cancelled", tasks[0].cancelled(), "cleaned", cleaned.is_set())
    assert answer == "B" and tasks[0].cancelled() and cleaned.is_set()


if __name__ == "__main__":
    asyncio.run(main())
