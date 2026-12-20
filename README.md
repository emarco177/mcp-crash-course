# MCP quickstart · final code

Keep working in your [setup clone](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab-setup). Compare a file here or copy it into that folder when you need it. All paths start at the repository root.

| Lesson | Files |
| --- | --- |
| Setup | `.python-version` selects Python 3.12. `pyproject.toml` lists dependencies and `uv.lock` pins them. Run `uv sync --locked`. `.gitignore` keeps local settings, secrets and generated files out of Git. |
| Python functions | `docs.py` loads the MCP documentation and defines `search_docs` and `read_doc`. |
| FastMCP server and MCP Inspector | The rest of `docs.py` registers the tools and starts the server. Inspector tests it. |
| Connect to dcode | Copy `.mcp.json.example` to `.mcp.json` to launch the server with uv. |
| Python client | `03_client.py` calls the tools and asks you to choose a URL. |
| LangChain agent | `04_agent.py` lets a model choose tools. Copy `.env.example` to `.env` and add your own key privately. Model calls may cost money. |
| Two servers | `links.py` extracts hostnames. `05_agent_multi_client.py` connects to both local servers. |
| Streamable HTTP | `06_mixed.py` uses HTTP for docs and stdio for links. As an extra example, `07_shared_clients.py` runs two clients against one HTTP server. |

For the HTTP examples, start `uv run fastmcp run docs.py --transport http --host 127.0.0.1 --port 8000` in a separate terminal at the repository root.
