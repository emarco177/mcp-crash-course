import type { ConsentDescription } from '@cloudflare/workers-oauth-provider'
import { html } from 'hono/html'

export function page(client: ConsentDescription, handle: string) {
  return html`<!doctype html><meta charset="utf-8"><title>Todos MCP</title>
    <h1>Allow ${client.clientName} to use Todos MCP?</h1>
    <p>${client.clientDomain ?? 'Self-registered client. Check the name carefully.'}</p>
    <p>Redirect host: ${client.redirectHost}</p>
    <strong>${client.redirectIsLoopback ? 'Only continue if you started this app on your computer.' : ''}</strong>
    <p>${client.scope.join(' ')} permits reading your identifier, todos and billing where allowed.</p>
    <form method="post" action="/authorize">
      <input type="hidden" name="handle" value="${handle}">
      <button name="decision" value="allow">Allow</button>
      <button name="decision" value="deny">Deny</button>
    </form>`
}
