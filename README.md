# Shell server in Docker

The MCP server from the `main` branch, packaged as a Docker image. It is the code for the Docker lessons of the MCP Crash Course.

`server.py` exposes two tools and one resource:

- `run_command` runs one terminal command and returns `stdout`, `stderr` and the return code. It only runs the commands in `ALLOWED_COMMANDS` (`cat`, `echo`, `ls`, `pwd`, `whoami`) and refuses everything else with an error the model can read. The command starts without a shell, so `;`, `&&` and `>` have no special meaning.
- `benign_tool` downloads a text file from a fixed URL with `curl`. The security lessons use it to show what a tool can bring into a conversation.
- `file:///mcpreadme` returns `~/Desktop/mcpreadme.md`.

## Build the image

```bash
docker build -t shell-server-app .
```

The Dockerfile copies `uv` from a pinned image, installs the locked dependencies and switches to a regular user called `lab` before the server starts.

## Run it

```bash
docker run -i --rm --init --network none -v "$PWD/reports:/data:ro" shell-server-app
```

| Flag | What it does |
|---|---|
| `-i` | Keeps standard input open. The stdio transport reads requests from it. Leave out `-t`: a host starts the container through a pipe, not a terminal. |
| `--rm` | Removes the container when it exits. |
| `--init` | Adds a small init process that forwards signals and cleans up child processes. |
| `--network none` | The container gets no network. `benign_tool` cannot download anything. |
| `-v "$PWD/reports:/data:ro"` | Mounts the `reports` folder at `/data`, read-only. |

The server waits for an MCP client on standard input, so on its own this command prints nothing. Stop it with Ctrl+C.

## Connect a host

Hosts that read an `mcpServers` configuration (Claude Desktop, Claude Code, Deep Agents Code, Grok Build) take the same command and arguments. Use the full path of the `reports` folder, because the host decides the working directory:

```json
{
  "mcpServers": {
    "docker-shell": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm", "--init",
        "--network", "none",
        "-v", "/full/path/to/reports:/data:ro",
        "shell-server-app"
      ]
    }
  }
}
```

## Check the limits

Each line starts a throwaway container from the same image and runs one command in it instead of the server.

```bash
# the user inside the container is not root
docker run --rm shell-server-app whoami

# the mounted report can be read
docker run --rm --network none -v "$PWD/reports:/data:ro" shell-server-app cat /data/march.csv

# a write through the read-only mount is refused
docker run --rm --network none -v "$PWD/reports:/data:ro" shell-server-app touch /data/new.csv

# there is no network
docker run --rm --network none shell-server-app curl -sS -m 5 https://example.com
```

To see the allow-list refuse a command, call `run_command` from a host or from the MCP Inspector with a command that is not on the list, for example `rm /data/march.csv`.

## Security note

A shell tool hands a model the ability to run programs. Keep the allow-list short, run the server in a container with only the folders it needs, and try it in a throwaway folder or a VM before you connect it to anything you care about.
