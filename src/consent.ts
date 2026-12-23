import { html } from "hono/html"
import type { ConsentDescription } from "@cloudflare/workers-oauth-provider"

export function page(client: ConsentDescription, handle: string) {
  return html`<!doctype html>
  <html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Connect to TODO List</title>
  <style>
    body { background:#faf8f3; color:#152c29; font: 25px/1.45 system-ui; margin:0; }
    main { max-width:960px; margin:4vh auto; padding:34px 60px; background:white;
      border:1px solid #bad3c5; border-radius:18px }
    h1 { font-size:44px; margin:8px 0 20px }
    strong { font-family:monospace; color:#11653f }
    p { margin:15px 0; overflow-wrap:anywhere }
    form { display:flex; justify-content:flex-end; gap:14px; padding-top:10px }
    button { padding:14px 38px; font:inherit; font-weight:600; border-radius:10px;
      border:1px solid #11653f; color:#11653f; background:white; cursor:pointer }
    button[value=allow] { background:#11653f; color:white }
    button:hover { outline:4px solid #bbdec9 }
  </style>
  <body><main>
  <h1>Connect ${client.clientName} to your TODO List?</h1>
  <p>${client.clientDomain || "The app supplied this name. Verify the app before continuing."}</p>
  <p>Return to <strong>${client.redirectHost}</strong></p>
  <p>${client.redirectIsLoopback ? "Only continue if you started this app on your computer." : ""}</p>
  <p><strong>mcp:connect</strong> lets this app use your TODO List tools for you.</p>
  <p>If you allow it, you will sign in with Google next.</p>
  <form method="post" action="/authorize">
    <input type="hidden" name="handle" value="${handle}">
    <button name="decision" value="deny">Deny</button>
    <button name="decision" value="allow">Allow</button>
  </form></main></body></html>`
}
