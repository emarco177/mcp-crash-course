# Hands-on MCP with LangChain

Open this folder in a terminal. Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and run `uv sync --locked`. The project selects Python 3.12. The first documentation lookup needs internet access. The model and hosted examples also need internet access. Model calls may incur charges.

The complete solution is here. To code along from scratch, use a **working copy**. For lesson 02, remove the FastMCP import and everything below `docs = load_docs()` in that copy of `docs.py`. Keep the loader. In lesson 03 add the import back and register both tools at the bottom of that same file. The branch includes a starting copy in `lesson02_starter`.

## 01 · Ask the question before adding MCP

Install [Deep Agents Code](https://docs.langchain.com/oss/deepagents/code/overview) separately. We used `uv tool install --python 3.14 deepagents-code`. Open an empty folder, start `dcode`, choose a model you can access and configure the provider privately. Leave the normal tools available. Reuse this question throughout the section.

> In MCP 2026-07-28, how does a Streamable HTTP client cancel a request? Quote and link the transports spec.

Find a tool call that opened a page. Compare its URL with the citation in the answer. An agent may answer correctly from memory, consult a different source or ask for permission. Look at your own run.

## 02 · Find a page, then read it

If you used the LangChain dataset in this directory, remove the old generated `llms-full.txt` before starting. The supplied loader in `docs.py` downloads [the MCP Markdown export](https://modelcontextprotocol.io/llms-full.txt). It builds a dictionary keyed by the source URL of each page. The first run saves `llms-full.txt` beside the script. To refresh, stop the server, remove that local cache file, and rerun. The export can change or omit pages.

Use `async def` for `search_docs(query)` and `read_doc(url)`. Open `uv run python` in the project folder. Run the following lines in the interpreter. Leave a blank line after each loop.

```python
import asyncio
from docs import search_docs, read_doc

for url in asyncio.run(search_docs(query="transports")):
    print(url)

guide = asyncio.run(read_doc(url="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http"))
for line in guide.splitlines():
    if "Closing the SSE" in line:
        print(line)

```

Search matches a substring of an address, ignoring case. A blank query matches every address, so choose a specific path. Read takes an exact returned address and returns cached Markdown. It never fetches a URL from the caller. If the example changes, choose a URL from your results and inspect the page. Exit Python before continuing.

## 03 · Make the same file an MCP server

Put `from fastmcp import FastMCP` with the other imports in `docs.py`. Add these lines below the two functions.

```python
server = FastMCP(name="mydocs")
server.tool(name_or_fn=search_docs)
server.tool(name_or_fn=read_doc)

if __name__ == "__main__":
    server.run(transport="stdio")
```

Pass the functions themselves so the server can call them later. Leave the loader private. Check the input fields with `uv run fastmcp list docs.py --input-schema`.

Run `uv run docs.py` and look for `mydocs` in the FastMCP startup banner. That name comes from `FastMCP(name="mydocs")`. FastMCP writes the banner to standard error (`stderr`), leaving standard output (`stdout`) for MCP messages. The server waits for a client to send a request on standard input. Stop it with Ctrl+C.

## 04 · Invoke both tools in Inspector

Install Node.js and npm. Run `uv run fastmcp dev inspector docs.py`. Open the local Inspector link privately. Connect and check the launch command on the Servers tab. FastMCP adds `--no-banner` when it starts the server through Inspector, so the startup banner you saw in the terminal is hidden for this run. You can keep the same `docs.py`.

Select Protocol → Tools. Inspect `tools/list`. Run `search_docs` with `transports`. Copy the address ending in `/transports/streamable-http` without quotes. Run `read_doc` with that URL. Find each `tools/call` in the activity. Stop Inspector after testing.

## 05 · Connect Deep Agents Code

Review `.mcp.json.example`. In a fresh project copy with no existing configuration, copy it to `.mcp.json`. From that same directory, launch `dcode`. Check the startup command before trusting the project. It should run `uv run docs.py`. Look for two tools and ask the original question. If needed, explicitly ask it to use mydocs to search for `transports` and read the Streamable HTTP spec. Your model may choose other tools or pages.

## 06 · Make the choice in Python

Run `uv run 03_client.py`. When the program pauses, paste an exact address from the printed list. No model key is needed. To save the result in a shell with tee and grep, run

```sh
uv run python -u 03_client.py | tee page.txt
grep 'Closing the SSE' page.txt
```

The second command runs after you choose a page and the client exits. Inspect the saved Markdown if the wording changes.

## 07A · Let the model choose

Copy `.env.example` to `.env` if needed and set `OPENAI_API_KEY` privately. The complete agent lives in [04_agent.py](04_agent.py), following [03_client.py](03_client.py). The example uses `openai:gpt-6.3-astra` with `reasoning_effort="medium"`. The agent receives every tool returned by `adapter.list_tools()`. Use a model you have access to and adjust the reasoning option if necessary. Run `uv run 04_agent.py`. Compare **Available** (the tools discovered), **Requested** (the model’s choices and arguments), and **Returned** (the results and their status). Check the cited spec. The system prompt supplies the query. The model chooses a page from the results.

Optional tracing requires `LANGSMITH_API_KEY` and `LANGSMITH_TRACING=true`. Traces may include prompts, tool arguments and results. Use public examples.

## 07B · Give one agent tools from two servers

Run `uv run 05_agent_multi_client.py` from `hands_on` with the same environment as 07A. The [two-server example](05_agent_multi_client.py) starts both local servers over stdio.

1. FastMCP’s [ClientGroup](https://github.com/PrefectHQ/fastmcp/blob/v4.2.0/fastmcp_slim/fastmcp/client/group.py#L48-L67) takes a dictionary of named clients. The `guide` client launches [docs.py](docs.py) and the `links` client launches [links.py](links.py). Each has its own session.
2. LangChain’s [MCPAdapter](https://github.com/langchain-ai/langchain/blob/langchain==1.5.2/libs/langchain_v1/langchain/mcp/adapter.py#L189-L191) accepts the group as its `target`. Calling [adapter.list_tools()](https://github.com/langchain-ai/langchain/blob/langchain==1.5.2/libs/langchain_v1/langchain/mcp/adapter.py#L239-L241) gives the agent all three LangChain tools.
3. Follow the URL in the trace. `guide_search_docs` finds the Streamable HTTP spec. The agent passes that URL to `links_host`, which extracts the hostname locally. The agent can answer without calling `guide_read_doc`.

| Input to host | Output |
| --- | --- |
| `https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http` | `modelcontextprotocol.io` |

With tracing enabled, open the run in LangSmith and compare the first tool’s output to the second tool’s input. Your run may vary as the model and docs change.

## 08 · Mix HTTP and stdio

Video 08 uses two consecutive examples. Keep [05_agent_multi_client.py](05_agent_multi_client.py) from 07B as your working reference. [06_mixed.py](06_mixed.py) is the finished two-server agent. [07_shared_clients.py](07_shared_clients.py) shows two clients sharing the docs server after the agent exits.

Open two terminals in `hands_on`. Use the same model setup as 07A for the agent. The shared-client example runs without a model key.

### Terminal 1 · Start the docs server once

```sh
uv run fastmcp run docs.py --transport http --host 127.0.0.1 --port 8000
```

Leave this process running. FastMCP imports the server from [docs.py](docs.py). The stdio entry point still works when you launch that file directly.

### Terminal 2 · Run the mixed agent

```sh
uv run 06_mixed.py
```

Compare the two clients with 07B. The `guide` client now gets `http://127.0.0.1:8000/mcp` instead of a file path. The `links` client still starts [links.py](links.py) over stdio. One `ClientGroup` supplies both to the same `MCPAdapter`.

Follow the URL from the result of `guide_search_docs` to the input of `links_host`. Look for the hostname `modelcontextprotocol.io` in the answer. The exact messages may vary.

### Terminal 2 · Share the running server

```sh
uv run 07_shared_clients.py
```

Two clients search concurrently for the Streamable HTTP and stdio pages. Check for two page URLs and new requests in terminal 1. Stop the server with Ctrl+C when you finish, or keep it running for lesson 09.

## 09 · Share the endpoint with Deep Agents Code

Keep terminal one running. In a separate clean folder, save this as `.mcp.json` and launch `dcode`.

```json
{"mcpServers":{"mydocs":{"type":"http","url":"http://127.0.0.1:8000/mcp"}}}
```

Check `/mcp`, then ask mydocs to search for `transports/streamable-http` and return just the URL. Compare it with the agent’s result. Stop the server with Ctrl+C.

## 10 · Optional deployment

Use the separate deployment sample supplied with the lesson. Fork it and select `main`, entry point `docs.py:server` and dependency file `uv.lock` in FastMCP Gateway. Its loader keeps the index in memory for read-only hosts. Review cost and repository permissions first. Keep authentication enabled. Replace the local URL with your own full HTTPS endpoint ending in `/mcp`, add `"auth": "oauth"` inside `mydocs` and run `dcode mcp login mydocs --mcp-config .mcp.json`. Review access before approving. Reopen dcode, check both tools and repeat the opening question. Remove unused deployments.

## 11 · Use the public MCP documentation server

In a fresh folder use this independent `.mcp.json`. You can skip deployment.

```json
{"mcpServers":{"mcpdocs":{"type":"http","url":"https://modelcontextprotocol.io/mcp"}}}
```

Inspect `/mcp`. Ask dcode to use `search_model_context_protocol` for the opening question. Review the proposed call and avoid sending feedback. Compare the citation with [Cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http#cancellation). We close the response stream.
