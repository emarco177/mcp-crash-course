# Todos MCP

Start with an empty directory and Node 22.23 or newer. Run `npm init -y` and use the dependency versions in package.json. If you downloaded a checkpoint, run `npm ci`. Stay in this directory throughout. Each auth tag is a checkpoint you can compare on GitHub.

Keep the `overrides` entry in package.json when starting from scratch. Agents 0.37.1 declares MCP Server 2.4.0 as an optional peer. The override makes Agents use the same 2.6.0 server as this project so that `npm ci` can resolve the dependency tree.

Draw two arrows. Your client calls Todos MCP at /mcp with a Worker-issued credential. The tools call todos-api with a different credential issued by Auth0. The first arrow uses Streamable HTTP. The second arrow uses ordinary JSON requests.

Never commit local values. Keep credentials private.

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

1. Start with a lab user who has only `read:todos`. Leave both local Workers running. In a third terminal, run `npm run check`. TypeScript should return to the prompt without errors.
2. Launch Inspector and keep it running for the whole test.

   ```sh
   npm run inspect -- --web --transport http --server-url http://localhost:8787/mcp
   ```

   Open the startup address in your browser if it doesn't open automatically. Keep that address private because it contains a session token.
3. Turn on the **Streamable HTTP** connection. On the Todos MCP consent page, check that the client is Inspector and the destination is its loopback address. Approve the request and sign in as the lab user.
4. Open **Tools**. You should see `list-todos`, `read-billing` and `who-am-i`. Select `list-todos` and choose **Execute Tool**. Look for **Book a train**.
5. Run `read-billing` the same way. Expect `insufficient_scope`. In **Protocol**, expand the `tools/call` response to see `"isError": true`. The API returned 403 and the tool reported the refusal.
6. In Auth0, grant `read:billing` to the same user. Retry `read-billing` in the same Inspector session before the token expires. Expect the same refusal. Changing permissions doesn't update a token already issued.
7. Choose **Clear OAuth** and confirm. Reconnect, check the consent page, approve and sign in again as the same user. Run `read-billing` again. The new grant lets you see a balance of **USD 12**.

## Deploy to your free Workers account

1. Copy `api.jsonc` to `api.local.jsonc` and `mcp.jsonc` to `mcp.local.jsonc`. Fill in the Auth0 settings. Check both Worker names in Cloudflare. Use unused names for a new lab or verify that the existing Workers belong to this lab. Create or reuse a dedicated KV namespace and set its `id` on the `OAUTH_KV` binding in `mcp.local.jsonc`.
2. In the same terminal you'll use for deployment, replace the example hostnames below with your own. `API_URL` is the HTTPS API origin without a trailing slash. `MCP_URL` is the full HTTPS endpoint including `/mcp`.

   ```sh
   API_URL="https://todos-api.YOUR-SUBDOMAIN.workers.dev"
   MCP_URL="https://todos-mcp.YOUR-SUBDOMAIN.workers.dev/mcp"
   ```

   In `mcp.local.jsonc`, set `API_BASE_URL` to the value of `API_URL` and `MCP_ORIGIN` to the value of `MCP_URL` without `/mcp`. In Auth0, allow that MCP origin followed by `/callback`.
3. If needed, run `npx wrangler login` and authorize Wrangler in your browser. Confirm you're using the intended Cloudflare account. Deploy the API and check that Wrangler reports the expected origin.

   ```sh
   npx wrangler deploy -c api.local.jsonc
   curl -i "$API_URL/me"
   ```

   Expect **401 Unauthorized** with a Bearer challenge. The public API is reachable and requires a token.
4. Choose one deployment path for the MCP Worker.

   **Existing Worker** — Deploy, then enter your existing Auth0 application secret at Wrangler's hidden prompt. Keep the secret private because it authenticates the application to Auth0.

   ```sh
   npx wrangler deploy -c mcp.local.jsonc
   npx wrangler secret put AUTH0_CLIENT_SECRET -c mcp.local.jsonc
   ```

   Expect Wrangler to confirm the deployment and the secret upload.

   **New Worker requiring its first secret** — Put only `AUTH0_CLIENT_SECRET` and its value in your private `.dev.vars` file. Deploy with the secret in one command.

   ```sh
   npx wrangler deploy -c mcp.local.jsonc --secrets-file .dev.vars
   ```

   Check that the deployed origin matches `MCP_ORIGIN`.
5. Check discovery before signing in.

   ```sh
   node discovery.mjs "$MCP_URL"
   ```

   Look for the 401 challenge, the full resource URL ending in `/mcp`, the MCP origin as issuer and PKCE `S256`.
6. If you completed the local test, remove `read:billing` from the lab user in Auth0 so only `read:todos` remains. Stop the local Inspector process and start Inspector against the public endpoint.

   ```sh
   npm run inspect -- --web --transport http --server-url "$MCP_URL"
   ```

   Repeat steps 3–7 of [Try the tools](#try-the-tools) with a fresh sign-in. Expect **Book a train**, then a billing refusal both before and immediately after granting `read:billing` in the same session. After **Clear OAuth** and a new sign-in, expect **USD 12**.

Keep callback queries, cookies, bearer tokens and raw logs private. Keep observability disabled for this lab. Before broader use, restrict client onboarding, rate-limit registration, review access policies and implement revocation and expiry handling for both credentials.

## Deep Agents Code

Copy dcode.example.json to dcode.local.json. Replace the example URL with your verified endpoint. Run `dcode mcp login todos --mcp-config dcode.local.json` privately and approve the request you started. Use the same configuration when starting the host. Try asking it to list your todos. Never paste the API credential into a host.

[Cloudflare reference](https://github.com/cloudflare/ai/tree/34a8f4c00c0871883215a7114e9a7f3e7747ee1b/demos/remote-mcp-auth0) · [MCP authorization](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/authorization) · [Auth0 RBAC](https://auth0.com/docs/manage-users/access-control/configure-core-rbac/enable-role-based-access-control-for-apis)
