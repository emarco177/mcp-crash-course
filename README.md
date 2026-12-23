# TODO List: let my agent use my app

A TODO app with a web page, an API and a database. You sign in with Google. Then you connect an AI agent through MCP, without giving it your password or more access than it needs.

```text
Browser ──────────────► TODO List API ──► D1 database
   signs in with Google     ▲
                            │ access token from Auth0
Claude Code ──► MCP server ─┘
     │              │ checks the token
     └──► authorization server ──► Auth0 ──► Google
```

| Worker | Code | What it does |
|---|---|---|
| `app` | `src/api.ts`, `src/token.ts`, `web/` | The TODO List API, its web page and the database |
| `auth` | `src/auth.ts`, `src/consent.ts` | The authorization server: asks you to allow the agent, signs you in, issues the MCP token |
| `mcp` | `src/mcp.ts` | The resource server: checks the MCP token and offers `list_todos` and `add_todo` |

## Get the code

You need Node 22.20 or newer and Git.

```sh
git clone -b project/todo-app-with-mcp --single-branch https://github.com/emarco177/mcp-crash-course.git todo-app
cd todo-app
npm ci
npm test
```

`npm test` runs all three Workers on your computer with a small stand-in for Auth0, so it needs no account.

Start the TODO app on its own:

```sh
npm run app
curl -i http://localhost:8788/todos
```

The API answers `401`. Nobody has signed in yet.

## Set up Auth0

Use a development tenant.

1. **Authentication → Social.** Check that Google is on. Auth0's development keys are enough for this project.
2. **Applications → Create Application.** Name it `TODO Web App`, type **Single Page Application**. Under **URLs** add `http://localhost:8788` to Allowed Callback URLs, Allowed Logout URLs and Allowed Web Origins.
3. **Applications → APIs → Create API.** Name it `TODO List API`, identifier `https://todo-list-api`, algorithm RS256. Under **Permissions** add `read:todos` and `write:todos`.
4. In the API's settings, set user-delegated access to **per-app authorization**. Under **Application Access** give `TODO Web App` both permissions.

Then copy the settings file and fill in `tenant` (the domain, without `https://`) and `webAppId`:

```sh
cp settings.example.json settings.local.json
npm run app
```

Open http://localhost:8788 and continue with Google.

## Deploy the TODO app

```sh
npx wrangler login
npx wrangler d1 create my-todo-db
```

Choose your own `prefix` in `settings.local.json`; the database is named `<prefix>-db`. Fill in `subdomain` (the part before `.workers.dev`) and `database` (the ID that was printed).

```sh
npm run setup -- --hosted app
npx wrangler d1 migrations apply my-todo-db --remote -c .runtime/hosted/app/wrangler.jsonc
npx wrangler deploy -c .runtime/hosted/app/wrangler.jsonc
```

Add the new `https://` address to the same three URL fields of `TODO Web App`.

## Add the authorization server and the MCP server

1. In Auth0 create `TODO MCP Server`, type **Regular Web Application**. Add the callback `http://localhost:8787/callback`, and the hosted one that `npm run setup -- --hosted` prints.
2. In `TODO List API` → **Application Access**, give `TODO MCP Server` only `read:todos`.
3. Put its client ID in `settings.local.json` as `mcpAppId`. Put its client secret in a file named `.dev.vars`:

```text
APP_SECRET=the-client-secret
```

Git ignores both files. Run everything locally with `npm run dev`, or deploy:

```sh
npx wrangler kv namespace create my-todo-grants     # put the ID in settings.local.json as "namespace"
npm run setup -- --hosted
npx wrangler deploy -c .runtime/hosted/auth/wrangler.jsonc --secrets-file .dev.vars
npx wrangler deploy -c .runtime/hosted/mcp/wrangler.jsonc
```

## Connect your agent

```sh
claude mcp add --transport http todo https://my-todo-mcp.<subdomain>.workers.dev/mcp
claude mcp login todo
claude
```

Ask "What is on my TODO list?" and then "Add Pack the camera to my list". The first works. The second gets a `403`, because `TODO MCP Server` can only read.

Give it `write:todos` in Auth0 under **Application Access**, sign in again with `claude mcp logout todo` and `claude mcp login todo`, and ask once more. The task appears in the web page, marked "Added by my agent".

## Who checks what

| Question | Who answers | Where |
|---|---|---|
| Who is this? | Google, through Auth0 | the sign-in page |
| Is this token real, and for this API? | The API | `checkToken` in `src/token.ts` |
| Does it allow this operation? | The API, on every route | `need(...)` in `src/token.ts` |
| Whose tasks? | The API | `WHERE owner = ?` in `src/api.ts` |

A token that was already issued keeps its permissions until it expires. That is why you sign in again after changing them.

## If something goes wrong

- **A port is busy.** Stop the other copy with Control+C.
- **Auth0 reports a callback mismatch.** Compare the address it shows with the URLs in the application.
- **A Worker does not start.** Run again with `LAB_DEBUG=1` in front of the command.

## Clean up

Delete your `mcp`, `auth` and `app` Workers, the D1 database and the KV namespace in Cloudflare, then the two applications and the API in Auth0. Run `npx wrangler logout` and `claude mcp remove todo`.

## Sources

[Cloudflare: MCP authorization](https://developers.cloudflare.com/agents/model-context-protocol/protocol/authorization/) · [Cloudflare blog: a TODO example with Auth0](https://blog.cloudflare.com/building-ai-agents-with-mcp-authn-authz-and-durable-objects/)
