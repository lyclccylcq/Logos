"""Local stdio client and server in one file. No remote MCP endpoint or model."""
import asyncio
from pathlib import Path
import sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.server.fastmcp import FastMCP


def serve():
    server = FastMCP("FictionalLibrary", log_level="ERROR")

    @server.tool()
    def close_at(day: str) -> str:
        """Look up the closing time for a day in the fictional notice."""
        return "18:00 [A2]" if day == "周日" else "资料不足"

    server.run(transport="stdio")


async def client():
    child = StdioServerParameters(command=sys.executable,
                                 args=["-B", str(Path(__file__).resolve()), "serve"])
    async with stdio_client(child) as (reader, writer):
        async with ClientSession(reader, writer) as session:
            init = await session.initialize()
            print("version", init.protocolVersion, "tools", init.capabilities.tools is not None)
            listed = await session.list_tools()
            print("list", [(tool.name, tool.inputSchema["required"]) for tool in listed.tools])
            for args in [{"day": "周日"}, {"day": "周六"}, {}]:
                result = await session.call_tool("close_at", arguments=args)
                print("call", args, "invalid" if result.isError else result.content[0].text)


if __name__ == "__main__":
    if sys.argv[1:] == ["serve"]:
        serve()
    else:
        asyncio.run(client())
