# MCP Quickstart setup

Start here for Python functions and the FastMCP server.

```sh
git clone -b project/mcp-docs-lab-setup https://github.com/emarco177/mcp-crash-course.git
cd mcp-crash-course/lesson02_starter
uv sync --locked
```

Open `lesson02_starter` in your editor. In `docs.py`, write your functions below `docs = load_docs()`. The first import downloads the MCP documentation.

## From MCP Inspector onward

The finished files are in [hands_on on project/mcp-docs-lab](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab/hands_on). Keep your work here. In a new terminal in the parent directory of `mcp-crash-course`, run

```sh
git clone -b project/mcp-docs-lab https://github.com/emarco177/mcp-crash-course.git mcp-finished
cd mcp-finished/hands_on
uv sync --locked
```
