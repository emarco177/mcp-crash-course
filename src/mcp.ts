import { env } from "cloudflare:workers"
import { OAuthResourceServer, insufficientScope } from "@cloudflare/workers-oauth-provider"
import { McpServer } from "@modelcontextprotocol/server"
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server"
import { z } from "zod"
import type SignIn from "./auth"

type Config = { RESOURCE: string; ISSUER: string; API: string; AUTH_SERVER: Service<SignIn> }
const cfg = env as unknown as Config

function createServer() {
  const server = new McpServer({ name: "TODO List", version: "1.0.0" })
  const { apiToken } = getMcpAuthContext()?.props as { apiToken: string }

  // Call the TODO List API as the person who signed in.
  async function callApi(method: string, body?: object) {
    const response = await fetch(cfg.API + "/todos", {
      method, redirect: "manual", body: body && JSON.stringify(body),
      headers: { Authorization: "Bearer " + apiToken, "Content-Type": "application/json" }
    })
    const text = `${method} /todos  ${response.status}  ${await response.text()}`
    return { isError: !response.ok, content: [{ type: "text" as const, text }] }
  }

  server.registerTool("list_todos",
    { description: "Show my tasks" },
    () => callApi("GET"))

  server.registerTool("add_todo",
    { description: "Add a task to my list", inputSchema: z.object({ title: z.string() }) },
    ({ title }) => callApi("POST", { title }))

  return server
}

const handler = createMcpHandler(createServer)

// Every request comes through here before it gets to a tool.
export default new OAuthResourceServer<Config>({
  // No token: answer 401, and tell the agent where to get one.
  resourceMetadata: {
    resource: cfg.RESOURCE,
    authorization_servers: [cfg.ISSUER]
  },
  requiredScopes: ["mcp:connect"],

  // 1. Authentication: is this token good? If not, 401.
  validateToken: env => env.AUTH_SERVER.validateToken,

  handler: {
    fetch(request, env, ctx) {
      // 2. Authorization: may this agent come in? If not, 403.
      if (!ctx.auth.scope.includes("mcp:connect")) {
        return insufficientScope(ctx.auth, ["mcp:connect"])
      }
      // Both checks passed. Run the tool.
      return handler(request, env, ctx)
    }
  }
})
