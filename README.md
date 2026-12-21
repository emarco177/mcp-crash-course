# Todos MCP

Start with an empty directory and Node 22.23 or newer. Run `npm init -y` and use the dependency versions in package.json. If you downloaded a checkpoint, run `npm ci`. Stay in this directory throughout. Each auth tag is a checkpoint you can compare on GitHub.

Draw two arrows. Your client calls Todos MCP at /mcp with a Worker-issued credential. The tools call todos-api with a different credential issued by Auth0. The first arrow uses Streamable HTTP. The second arrow uses ordinary JSON requests.

Never commit local values. Keep the browser's developer tools and credential screens out of recordings.
