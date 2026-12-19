from mcp.server.mcpserver import MCPServer

mcp = MCPServer("Weather")


@mcp.tool()
async def get_weather(location: str) -> str:
    """Get weather for location."""
    print("This is a log from the SSE Server")
    return "Hot as hell"


if __name__ == "__main__":
    mcp.run(transport="sse")
