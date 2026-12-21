# Todos MCP

Start with an empty directory and Node 22.23 or newer. Run `npm init -y` and use the dependency versions in package.json. If you downloaded a checkpoint, run `npm ci`. Stay in this directory throughout. Each auth tag is a checkpoint you can compare on GitHub.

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
