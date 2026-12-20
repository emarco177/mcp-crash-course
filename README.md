# MCP quickstart

Clone once. Stay in this folder for the whole section.

```sh
git clone -b project/mcp-docs-lab-setup https://github.com/emarco177/mcp-crash-course.git
cd mcp-crash-course
uv sync --locked
```

Open `docs.py` and add your two functions below `docs = load_docs()`. The first run downloads the documentation. The project requires Python 3.11 or newer and selects 3.12.

- For dcode, copy `.mcp.json.example` to `.mcp.json`.
- For the agent, copy `.env.example` to `.env` and add your API key privately. Model calls may cost money.

[Compare with the final code](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab) at any time. You can copy individual files into this folder without switching branches.
