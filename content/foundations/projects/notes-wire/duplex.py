"""A WebSocket client and a short-lived server on loopback. No external data."""
import asyncio

from websockets.asyncio.client import connect
from websockets.asyncio.server import serve


async def notes(peer):
    await peer.send("ready")  # Push a message before receiving any note.
    for number in (1, 2):
        text = await peer.recv()
        await peer.send(f"{number} {text}")


async def main():
    async with serve(notes, "127.0.0.1", 0, origins=[None]) as server:
        port = server.sockets[0].getsockname()[1]
        async with connect(f"ws://127.0.0.1:{port}", proxy=None) as client:
            greeting = await client.recv()
            print(greeting)
            assert greeting == "ready"
            for title in ("A", "B"):
                await client.send(title)
            replies = [await client.recv(), await client.recv()]
            print(*replies, sep="\n")
            assert replies == ["1 A", "2 B"]


if __name__ == "__main__":
    asyncio.run(asyncio.wait_for(main(), 8))
