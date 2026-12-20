# MCP quickstart

Start with the [setup branch](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab-setup). Stay in that folder for the whole section. Open a tag below to compare files. Repeated tags mean the tracked files stayed the same.

| Lesson | Code | What to do |
| --- | --- | --- |
| 1 · Overview | — | Start here with the section overview. |
| 2 · Without MCP | — | Try the question in dcode. |
| 3 · Setup | [quickstart-03-setup](https://github.com/emarco177/mcp-crash-course/tree/quickstart-03-setup) | `docs.py` loads the docs. `.python-version` selects Python, `pyproject.toml` lists dependencies and `uv.lock` pins them. `.gitignore` excludes local files. |
| 4 · Python functions | [quickstart-04-python-functions](https://github.com/emarco177/mcp-crash-course/tree/quickstart-04-python-functions) | Add `search_docs` and `read_doc` to `docs.py`. |
| 5 · FastMCP server | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Register the tools in `docs.py` and run over stdio. |
| 6 · MCP Inspector | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Test both tools in Inspector. |
| 7 · Connect to dcode | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Copy `.mcp.json.example` to `.mcp.json`. |
| 8 · Python client | [quickstart-08-python-client](https://github.com/emarco177/mcp-crash-course/tree/quickstart-08-python-client) | Run `03_client.py` and paste a URL from its results. |
| 9 · LangChain agent | [quickstart-09-langchain-agent](https://github.com/emarco177/mcp-crash-course/tree/quickstart-09-langchain-agent) | Copy `.env.example` to `.env` and add your key privately. `04_agent.py` lets a model call tools. Model calls may cost money. |
| 10 · Two servers | [quickstart-10-two-servers](https://github.com/emarco177/mcp-crash-course/tree/quickstart-10-two-servers) | `links.py` extracts hostnames. `05_agent_multi_client.py` uses both servers. |
| 11 · Streamable HTTP | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | `06_mixed.py` mixes HTTP and stdio. The optional `07_shared_clients.py` shares one server between two clients. |
| 12 · Deploy to cloud | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | Point your local config at the deployed server. |
| 13 · Managed server | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | Connect to a managed endpoint. |

For Lesson 11, leave `uv run fastmcp run docs.py --transport http --host 127.0.0.1 --port 8000` running in a second terminal.

## Fell behind?

For example, to continue after Lesson 8, save your edits and create a new branch at its tag. Substitute the tag you need and choose a fresh branch name each time.

```sh
git stash push -u -m "My quickstart work"
git fetch origin --tags
git switch -c resume-08 quickstart-08-python-client
```

Your edits stay in the stash. Ignored files such as `.env` and `.mcp.json` stay in place.
