# LangChain and MCP (lectures #39–#44)

## Setup

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and run these commands in the project directory.

```sh
uv sync
cp .env.example .env
```

Set `OPENAI_API_KEY` in your local `.env`. The agent uses `gpt-6-luna` via the OpenAI Responses API.
You need API access to that model. Model calls may incur charges.

## Run the math example

Run `uv run python main.py`. The client starts the math server over stdio,
prints `add` and `multiply`, then asks the agent to calculate `54 + 2 * 3` (60).

The optional weather demo runs with `uv run python servers/weather_server.py`
at `http://127.0.0.1:8000/sse`. It returns a fixed example. The math client
does not connect to it. Stop the server with Ctrl+C.

## What changed since the video?

- The lockfile uses LangChain 1.7.0 with the MCP extra, LangGraph 1.3.5,
  langchain-openai 1.8.11 and MCP 2.4.0. Use `uv sync` to install these versions.
- The old adapter 0.0.7 returned a list from `get_tools()`. Starting in 0.1,
  `MultiServerMCPClient` used `await client.get_tools()` without a context manager
  and required explicit transports. [LangChain retired that package](https://github.com/langchain-ai/langchain-mcp-adapters).
  The [new API](https://docs.langchain.com/oss/python/migrate/langchain-mcp-adapters)
  uses `async with MCPAdapter(...) as client` and `await client.list_tools()`.
  A beta warning on import is expected.
- Passing the math script path to `MCPAdapter` selects the `stdio` transport automatically.
  The math script path comes from `__file__`, so you can keep the repo anywhere.
- `langchain.agents.create_agent` replaces `create_react_agent`, and MCP 2 calls
  the server class `MCPServer` instead of `FastMCP`.
- Weather still uses SSE for the video. For new servers, the
  [MCP specification](https://modelcontextprotocol.io/specification/latest/basic/transports)
  recommends Streamable HTTP.
