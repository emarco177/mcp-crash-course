# MCP quickstart

**Before Lesson 2**, set up your model provider’s API key for Deep Agents Code (`dcode`). You’ll use it again in Lesson 7. The videos use OpenAI. Model calls may cost money.

On Intel Macs, this branch’s lock selects cryptography 51.0.1, which has no macOS x86_64 wheel. A source build may require Rust, OpenSSL and the Xcode command line tools.

## Setup · Lesson 3

Clone once. Stay in this folder for the whole section. If you already have the setup branch open, just run `uv sync --locked`.

```sh
git clone -b project/mcp-docs-lab-setup https://github.com/emarco177/mcp-crash-course.git
cd mcp-crash-course
uv sync --locked
```

`.python-version` selects Python. `pyproject.toml` lists dependencies, `uv.lock` pins them and `.gitignore` excludes private files.

## Forking?

Leave **Copy the main branch only** unchecked so your fork includes the lab branches and tags. If you already cloned a main-only fork, run these in that clone, then run `uv sync --locked`.

```sh
git fetch https://github.com/emarco177/mcp-crash-course.git --tags project/mcp-docs-lab-setup:project/mcp-docs-lab-setup
git switch project/mcp-docs-lab-setup
```

## Lessons

Compare your work with a tag below or the [final branch](https://github.com/emarco177/mcp-crash-course/tree/project/mcp-docs-lab). Repeated tags mean the files stayed the same.

The scripts keep their filenames from the videos. Their numbers differ from lesson numbers, so look for `03_client.py` in Lesson 8.

| Lesson | Code | What to do |
| --- | --- | --- |
| 1 · Overview | — | Follow the section overview. |
| 2 · Without MCP | — | Try the question in `dcode`. |
| 3 · Setup | [quickstart-03-setup](https://github.com/emarco177/mcp-crash-course/tree/quickstart-03-setup) | Open `docs.py`. The first run of `load_docs` downloads the docs. |
| 4 · Python functions | [quickstart-04-python-functions](https://github.com/emarco177/mcp-crash-course/tree/quickstart-04-python-functions) | Add `search_docs` and `read_doc` to `docs.py`. |
| 5 · FastMCP server | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Register both tools and run `docs.py` over stdio. |
| 6 · MCP Inspector | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Test both tools in Inspector. |
| 7 · Connect to dcode | [quickstart-05-fastmcp-server](https://github.com/emarco177/mcp-crash-course/tree/quickstart-05-fastmcp-server) | Copy `.mcp.json.example` to `.mcp.json` for `dcode`. |
| 8 · Python client | [quickstart-08-python-client](https://github.com/emarco177/mcp-crash-course/tree/quickstart-08-python-client) | Run `03_client.py` and paste a URL from its results. |
| 9 · LangChain agent | [quickstart-09-langchain-agent](https://github.com/emarco177/mcp-crash-course/tree/quickstart-09-langchain-agent) | Copy `.env.example` to `.env` and set `OPENAI_API_KEY` privately for `04_agent.py`. |
| 10 · Two servers | [quickstart-10-two-servers](https://github.com/emarco177/mcp-crash-course/tree/quickstart-10-two-servers) | `05_agent_multi_client.py` uses `docs.py` and `links.py` to find a URL and extract its hostname. |
| 11 · Streamable HTTP | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | Run `06_mixed.py`. Edit your local `.mcp.json` to use HTTP as shown at 5:41–5:53. |
| 12 · Deploy to cloud | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | Point your local `.mcp.json` at the deployed server. |
| 13 · Managed server | [quickstart-11-streamable-http](https://github.com/emarco177/mcp-crash-course/tree/quickstart-11-streamable-http) | Update the same file to use the managed endpoint. |

For Lesson 11, start the server in a second terminal and wait for it to be ready.

```sh
uv run fastmcp run docs.py --transport http --host 127.0.0.1 --port 8000
```

`07_shared_clients.py` is an extra example showing two clients sharing that server. The video uses `dcode` as the second client and skips this script.

## Fell behind?

For example, to continue after Lesson 8, save your edits and create a new branch at its tag. Substitute the tag you need and choose a fresh branch name each time.

```sh
git stash push -u -m "My quickstart work"
git fetch origin --tags
git switch -c resume-08 quickstart-08-python-client
```

Your edits stay in the stash. Ignored files such as `.env` and `.mcp.json` stay in place.
