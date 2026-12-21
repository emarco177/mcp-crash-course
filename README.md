# Todos MCP

Start with an empty directory and Node 22.23 or newer. Run `npm init -y` and use the dependency versions in package.json. If you downloaded a checkpoint, run `npm ci`. Stay in this directory throughout. Each auth tag is a checkpoint you can compare on GitHub.

Draw two arrows. Your client calls Todos MCP at /mcp with a Worker-issued credential. The tools call todos-api with a different credential issued by Auth0. The first arrow uses Streamable HTTP. The second arrow uses ordinary JSON requests.

Never commit local values. Keep credentials private.

## Setup checklist

A free Auth0 account and a free Cloudflare account are enough for every lesson. Tick each line once. The sections below explain the values.

**Your machine**

- [ ] Node 22.23 or newer and npm. Check with `node -v`.
- [ ] `curl`, plus `jq` if you want formatted JSON from the checks.
- [ ] `git clone -b project/remote-mcp-auth https://github.com/emarco177/mcp-crash-course.git todos-mcp`, then `cd todos-mcp` and `npm ci`.

**Auth0, free plan**

- [ ] Sign up at [auth0.com](https://auth0.com/signup) and write down the tenant domain, for example `your-tenant.us.auth0.com`.
- [ ] Applications → Create Application → **Regular Web Application**.
- [ ] In the application, Credentials → Authentication Method → **Client Secret (Post)**.
- [ ] In the application, Settings → Allowed Callback URLs → `http://localhost:8787/callback`. Add the deployed `https://…/callback` address when you reach the deploy section.
- [ ] Applications → APIs → Create API with an unused identifier such as `urn:todos-api` and signing algorithm **RS256**.
- [ ] In the API, Permissions → add `read:todos` and `read:billing`.
- [ ] In the API, Settings → turn on **Enable RBAC**.
- [ ] In the API, Application Access → set **User-delegated Access** to Authorized for your application and select both permissions. Leave **Client Access** unauthorized.
- [ ] Authentication → Database → open the connection → Applications → enable it for your application.
- [ ] User Management → Users → Create User. Open the user → Permissions → Assign Permissions → your API → `read:todos` only.
- [ ] Put the tenant domain and API identifier in `api.jsonc` and `mcp.jsonc`, the application's client ID in `mcp.jsonc`, and the client secret in a private `.dev.vars` copied from `.dev.vars.example`.

**Cloudflare, free plan**

- [ ] Sign up at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up). The Workers Free plan covers both Workers and the KV namespace.
- [ ] `npx wrangler login`, approve in the browser, then `npx wrangler whoami` to confirm the account.
- [ ] Open Workers & Pages once in the dashboard so the account has a `workers.dev` subdomain.
- [ ] `npx wrangler kv namespace create todos-grants`. Copy the `id` it prints into `mcp.local.jsonc` on the `OAUTH_KV` binding: `"kv_namespaces": [{ "binding": "OAUTH_KV", "id": "PASTE-THE-ID" }]`.
- [ ] Continue with [Deploy to your free Workers account](#deploy-to-your-free-workers-account).

## TypeScript in this lab

Six idioms cover everything in `api.ts`, `mcp.ts` and `tools.ts`. Each one has a Python counterpart.

| In the lab | What it does | In Python |
| --- | --- | --- |
| `new Hono<{ Bindings: Bindings }>()` | A type argument in angle brackets | `list[str]`, `dict[str, int]` |
| `ReturnType<typeof createRemoteJWKSet> \| undefined` | The type a function returns, or nothing yet | `KeySet \| None` |
| `keys ??= createRemoteJWKSet(…)` | Assign only while the variable is empty | `if keys is None: keys = …` |
| `c.req.header('Authorization') ?? ''` and `…?.[1]` | A default for a missing value, and a lookup that stops at a missing value | `header or ''`, `m[1] if m else None` |
| `env as unknown as Bindings` | Tell the type checker which type to assume | `typing.cast(Bindings, env)` |
| `'hono/handler'`, `'agents/mcp/server'`, `'cloudflare:workers'` | Import from a module inside a package, or from the runtime | `from package.module import name` |

`npm ci` installs the locked versions, like `pip install -r requirements.txt`. `npm run check` runs the type checker.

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

Read the challenge first. Follow its metadata pointer and check the issuer. Prefer preconfigured registration, then a client ID metadata document. Dynamic registration at /register is a compatibility fallback. In this lab /register is open to any client so that Inspector and Deep Agents Code can register themselves. On a server you keep, close it by removing `clientRegistrationEndpoint` from the provider options in mcp.ts. Send the complete /mcp resource in both authorization and token requests. The single-resource library can infer a missing value. It rejects a different target.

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

1. Copy `dcode.example.json` to `dcode.local.json` and replace the example URL with your verified endpoint ending in `/mcp`.
2. Ask which servers still need a login. Expect `todos` in the list.

   ```sh
   dcode mcp login --mcp-config dcode.local.json
   ```
3. Log in to that server. Your browser opens the Todos MCP consent page. Check that the client is `deepagents-code` and the redirect host is `localhost`, approve and sign in as the lab user. Keep the printed address private.

   ```sh
   dcode mcp login todos --mcp-config dcode.local.json
   ```

   Expect `Logged in to MCP server 'todos'.`
4. Start the host with the same configuration and type `/mcp`. Expect one server and three tools: `todos_list-todos`, `todos_read-billing` and `todos_who-am-i`. The host puts the configuration key and an underscore in front of each registered name.

   ```sh
   dcode --mcp-config dcode.local.json
   ```
5. Ask `list my todos` and approve the call. Expect **Book a train**.
6. Ask `what is my billing balance?` and approve the call. With only `read:todos` on the lab user, expect `insufficient_scope` for `read:billing`. The API returned 403 and the tool reported the refusal.

The grant lasts ten minutes. When the host reports that `todos` needs authentication, run the login command again. Never paste the API credential into a host.

## Clean up

When you finish the lab, remove what you created.

- [ ] Delete both Workers: `npx wrangler delete -c mcp.local.jsonc` and `npx wrangler delete -c api.local.jsonc`.
- [ ] Delete the KV namespace and the grants stored in it: `npx wrangler kv namespace delete --namespace-id YOUR-NAMESPACE-ID`.
- [ ] In Auth0, remove the deployed `/callback` address from the application, or delete the application, the API and the lab user.
- [ ] Delete your private files: `.dev.vars`, `api.local.jsonc`, `mcp.local.jsonc` and `dcode.local.json`.

[Cloudflare reference](https://github.com/cloudflare/ai/tree/34a8f4c00c0871883215a7114e9a7f3e7747ee1b/demos/remote-mcp-auth0) · [MCP authorization](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/authorization) · [Auth0 RBAC](https://auth0.com/docs/manage-users/access-control/configure-core-rbac/enable-role-based-access-control-for-apis)

## Local checks

Use the branch checkout for these checks. Keep the sample configuration in place. Run each command from the project folder after `npm ci`. These exercises need no Auth0 sign-in.

**Billing.** In a separate terminal run `node scope-check.mjs`. This loopback-only fixture calls the API from `api.ts`. It creates a temporary test issuer in memory and handles its public key request locally. Only this fixture understands the test header. Never deploy it or add this header to the Worker.

```sh
curl -i http://127.0.0.1:8790/billing
curl -i -H 'X-Test-User: todos' http://127.0.0.1:8790/billing
```

The first call has no credential (401). The second has a signed test credential with only `read:todos` (403). Look for `read:billing` in the challenge. Stop the fixture with Ctrl+C.

**Consent.** Start `npm run mcp`. From another terminal run `node consent-check.mjs` and open `http://127.0.0.1:8791` on the same computer. The helper opens one local authorization request. Check the client, loopback address and scope, then close the tab. Keep the address bar private.

**Redirect.** Leave the local MCP Worker running.

```sh
node discovery.mjs
node --test redirect-check.mjs
```

The test registers a local client and submits Allow. It checks the 302 status, callback and separate S256 challenge without visiting the sign-in service. Stop the local Worker with Ctrl+C.
