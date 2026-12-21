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

## Discover the server

Set the client ID and matching domain and audience. Run `npm run mcp` beside the API. Use localhost consistently. Local KV is simulated. Run these from another terminal.

```sh
curl -i -X POST http://localhost:8787/mcp
curl http://localhost:8787/.well-known/oauth-protected-resource/mcp
curl http://localhost:8787/.well-known/oauth-authorization-server
```

Read the challenge first. Follow its metadata pointer and check the issuer. Prefer preconfigured registration, then a client ID metadata document. Dynamic registration at /register is a compatibility fallback. Send the complete /mcp resource in both authorization and token requests. The single-resource library can infer a missing value. It rejects a different target.

## Sign in

Approve only a client and destination you recognize. Each side has its own code, state and S256 proof. Auth0 sends the browser to /callback. The API verifies the Auth0 access token at /me before the provider issues the client a separate code. No refresh flow in this exercise. Sign in again after ten minutes or if the API credential expires earlier.

## Try the tools

Run `npm run check`. Start Inspector with `npm run inspect -- --cli http://localhost:8787/mcp --transport http --method tools/list`. Keep its private output off screen. Follow the browser prompt. Repeat the command with `--method tools/call --tool-name list-todos` in place of `--method tools/list`. Try who-am-i privately and read-billing. Expect an insufficient_scope tool error for billing. Grant the same user read:billing, repeat with `--relogin`, and check the USD balance. The API's 403 is inside a tool result at the client boundary.

## Deploy to your free Workers account

Confirm both Worker names are unused. Pick fresh names on any collision. In the dashboard create a dedicated KV namespace, then put its ID in the OAUTH_KV entry in your private MCP config. Make private copies named api.local.jsonc and mcp.local.jsonc. Fill in Auth0 values there. Set API_BASE_URL to the deployed API origin and MCP_ORIGIN to the deployed MCP origin, both HTTPS without trailing slashes. Add the exact /callback in Auth0. Keep .dev.vars limited to AUTH0_CLIENT_SECRET. Run privately.

```sh
npx wrangler login
npx wrangler deploy -c api.local.jsonc
npx wrangler deploy -c mcp.local.jsonc --secrets-file .dev.vars
node discovery.mjs https://todos-mcp.YOUR-SUBDOMAIN.workers.dev/mcp
```

Use the resulting address in Inspector. Repeat the permission experiment with a fresh login at each boundary. Never expose callback queries, cookies, bearer values, or raw logs. Keep observability disabled for this lab. Before broader use, restrict client onboarding, rate-limit registration, review access policies and implement revocation and expiry handling for both credentials.

## Deep Agents Code

Copy dcode.example.json to dcode.local.json. Replace the example URL with your verified endpoint. Run `dcode mcp login todos --mcp-config dcode.local.json` privately and approve the request you started. Use the same configuration when starting the host. Try asking it to list your todos. Never paste the API credential into a host.

[Cloudflare reference](https://github.com/cloudflare/ai/tree/34a8f4c00c0871883215a7114e9a7f3e7747ee1b/demos/remote-mcp-auth0) · [MCP authorization](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/authorization) · [Auth0 RBAC](https://auth0.com/docs/manage-users/access-control/configure-core-rbac/enable-role-based-access-control-for-apis)
