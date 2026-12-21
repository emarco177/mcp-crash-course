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
at `http://127.0.0.1:8000/mcp`. It returns a fixed example. The math client
does not connect to it. Stop the server with Ctrl+C.

## How the code works

- `uv sync` installs LangChain with the MCP extra, LangGraph, langchain-openai
  and the MCP SDK from the lockfile.
- `main.py` opens the math server with `async with MCPAdapter(...) as client`
  and reads its tools with `await client.list_tools()`. A beta warning on import is expected.
- Passing the math script path to `MCPAdapter` selects the `stdio` transport automatically.
  The path comes from `__file__`, so you can keep the repo anywhere.
- The agent is built with `langchain.agents.create_agent`. Both servers use the SDK's `MCPServer` class.
- The weather server uses Streamable HTTP at `/mcp`.
