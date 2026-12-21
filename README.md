# Todos MCP

Start with an empty directory and Node 22.23 or newer. Run `npm init -y` and use the dependency versions in package.json. If you downloaded a checkpoint, run `npm ci`. Stay in this directory throughout. Each auth tag is a checkpoint you can compare on GitHub.

Draw two arrows. Your client calls Todos MCP at /mcp with a Worker-issued credential. The tools call todos-api with a different credential issued by Auth0. The first arrow uses Streamable HTTP. The second arrow uses ordinary JSON requests.

Never commit local values. Keep the browser's developer tools and credential screens out of recordings.

## Auth0

Create a fresh Regular Web Application and an RS256 custom API. Pick an unused identifier such as `urn:todos-api`. Define `read:todos` and `read:billing`, enable RBAC and allow this application to request both permissions under the API's access policy. Use a database connection enabled for this app. Create a lab user with only `read:todos`. Use client secret POST for the application token endpoint. Allow these exact callbacks, substituting your actual Worker origin.

- http://localhost:8787/callback
- https://todos-mcp.YOUR-SUBDOMAIN.workers.dev/callback

Enter the tenant hostname without a scheme and the API identifier in api.jsonc. Use the same values in mcp.jsonc when you create it. Store the app secret privately in .dev.vars using the example. Run local commands only on your own machine.

## Run the API

Run `npm run api` in a fresh terminal. Try `curl -i http://localhost:8788/me`. Expect 401 until a user signs in. The subject identifies the signed-in account. The records in this lab are fixtures.
