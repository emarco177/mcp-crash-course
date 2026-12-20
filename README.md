# MCP Quickstart examples

To write the functions and build the server yourself, start on [project/mcp-docs-lab-setup](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab-setup). Keep your edits in that checkout.

For MCP Inspector and the rest of the videos, clone the finished examples alongside your starter checkout. Start from the directory that contains `mcp-crash-course`.

```sh
git clone -b project/mcp-docs-lab https://github.com/emarco177/mcp-crash-course.git mcp-finished
cd mcp-finished/hands_on
uv sync --locked
```

## Which file should I open?

| Task | Open in `hands_on` | What changes |
| --- | --- | --- |
| Functions, server and Inspector | [docs.py](hands_on/docs.py) | Compare your functions and server with the completed version. Test it in Inspector. |
| Connect to dcode | [.mcp.json.example](hands_on/.mcp.json.example) | Give Deep Agents Code the command to start the docs server. |
| Python client | [03_client.py](hands_on/03_client.py) | Choose a page and call the tools yourself. |
| LangChain agent | [04_agent.py](hands_on/04_agent.py) | Let a LangChain agent choose tools from one server. |
| Two servers | [05_agent_multi_client.py](hands_on/05_agent_multi_client.py) and [links.py](hands_on/links.py) | Connect the agent to two local servers over stdio. |
| Streamable HTTP | [06_mixed.py](hands_on/06_mixed.py) | Connect to the docs server over HTTP and keep the links server on stdio. |
| Shared server | [07_shared_clients.py](hands_on/07_shared_clients.py) | Run two Python clients against the same HTTP server. |

Follow the [run instructions](hands_on/README.md#08--mix-http-and-stdio) to start the server and run both examples.
