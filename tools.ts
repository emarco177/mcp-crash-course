import { McpServer } from '@modelcontextprotocol/server'
import { createMcpHandler } from 'agents/mcp/server'

export function tools(base: string, token: string) {
  return createMcpHandler(() => {
    const server = new McpServer({ name: 'Todos MCP', version: '1.0.0' })
    function read(name: string, path: string, description: string) {
      server.registerTool(name, { description }, async () => {
        const result = await fetch(base + path, {
          redirect: 'manual', headers: { Authorization: 'Bearer ' + token }
        })
        const text = result.ok || result.status === 403
          ? await result.text() : 'API request failed (' + result.status + ')'
        return { isError: !result.ok, content: [{ type: 'text' as const, text }] }
      })
    }
    read('list-todos', '/todos', 'List my todos')
    read('read-billing', '/billing', 'Read my current balance')
    read('who-am-i', '/me', 'Show my user identifier')
    return server
  })
}
