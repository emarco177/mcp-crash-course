// Runs the whole project on this computer. A small stand-in for Auth0 signs the tokens,
// so this needs no account. It checks our code, not your Auth0 settings.
import { createServer } from "node:http"
import { randomBytes, randomUUID, createHash } from "node:crypto"
import assert from "node:assert/strict"
import { generateKeyPair, exportJWK, SignJWT } from "jose"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { launch } from "./start.mjs"

const base = Number(process.env.BASE_PORT || 8787)
const issuer = `http://localhost:${base}`, app = `http://localhost:${base + 1}`
const resource = `http://localhost:${base + 2}/mcp`, identity = `http://localhost:${base + 3}`
const redirect_uri = `http://127.0.0.1:${base + 4}/callback`
const sha = text => createHash("sha256").update(text).digest("base64url")

// ---- the stand-in for Auth0 ----
let granted = "read:todos"
const { publicKey, privateKey } = await generateKeyPair("RS256")
const codes = new Map()
const sign = (scope, azp, sub = "google-oauth2|me") => new SignJWT({ scope, azp }).setProtectedHeader({ alg: "RS256", kid: "test" })
  .setIssuer(identity + "/").setAudience("https://todo-list-api").setSubject(sub).setExpirationTime("15m").sign(privateKey)
const fake = createServer(async (req, res) => {
  const url = new URL(req.url, identity), query = url.searchParams
  if (url.pathname === "/.well-known/jwks.json")
    return res.end(JSON.stringify({ keys: [{ ...await exportJWK(publicKey), alg: "RS256", kid: "test" }] }))
  if (url.pathname === "/authorize") {
    assert.equal(query.get("connection"), "google-oauth2")
    const code = randomUUID()
    codes.set(code, query.get("code_challenge"))
    const back = new URL(query.get("redirect_uri"))
    back.searchParams.set("state", query.get("state"))
    back.searchParams.set("code", code)
    return res.writeHead(302, { Location: back.href }).end()
  }
  let body = ""
  for await (const chunk of req) body += chunk
  const form = new URLSearchParams(body)
  if (form.get("client_secret") !== "practice-only" || sha(form.get("code_verifier")) !== codes.get(form.get("code")))
    return res.writeHead(400).end()
  res.end(JSON.stringify({ access_token: await sign(granted, "practice-mcp"), token_type: "Bearer" }))
})

// ---- what an MCP client does when it connects ----
async function connect(decision) {
  const first = await fetch(resource)
  assert.equal(first.status, 401)
  const metadata = await (await fetch(first.headers.get("www-authenticate").match(/resource_metadata="([^"]+)"/)[1])).json()
  assert.deepEqual(metadata.authorization_servers, [issuer])
  const server = await (await fetch(issuer + "/.well-known/oauth-authorization-server")).json()
  const { client_id } = await (await fetch(server.registration_endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_name: "Test agent", redirect_uris: [redirect_uri], token_endpoint_auth_method: "none",
      grant_types: ["authorization_code"], response_types: ["code"], scope: "mcp:connect" })
  })).json()

  const verifier = randomBytes(40).toString("base64url"), cookies = new Map()
  const visit = async (url, options = {}) => {
    const response = await fetch(url, { redirect: "manual", ...options,
      headers: { cookie: [...cookies].map(c => c.join("=")).join("; "), Origin: issuer } })
    for (const line of response.headers.getSetCookie()) {
      const [name, ...value] = line.split(";")[0].split("=")
      cookies.set(name, value.join("="))
    }
    return response
  }
  const page = await (await visit(server.authorization_endpoint + "?" + new URLSearchParams({
    response_type: "code", client_id, redirect_uri, resource, scope: "mcp:connect", state: "s",
    code_challenge: sha(verifier), code_challenge_method: "S256"
  }))).text()
  assert.match(page, /Test agent/)
  let next = (await visit(issuer + "/authorize", {
    method: "POST", body: new URLSearchParams({ decision, handle: page.match(/name="handle" value="([^"]+)"/)[1] })
  })).headers.get("location")
  if (decision === "deny") return assert.equal(new URL(next).searchParams.get("error"), "access_denied")

  next = (await visit(next)).headers.get("location")   // sign in
  next = (await visit(next)).headers.get("location")   // back at our callback
  const grant = await (await fetch(server.token_endpoint, { method: "POST", body: new URLSearchParams({
    grant_type: "authorization_code", code: new URL(next).searchParams.get("code"), redirect_uri, client_id, resource, code_verifier: verifier
  }) })).json()
  assert.ok(grant.access_token)
  // The MCP token is not accepted by the API. The two tokens are separate.
  assert.equal((await fetch(app + "/todos", { headers: { Authorization: "Bearer " + grant.access_token } })).status, 401)

  const client = new Client({ name: "Test agent", version: "1.0.0" })
  await client.connect(new StreamableHTTPClientTransport(new URL(resource), {
    requestInit: { headers: { Authorization: "Bearer " + grant.access_token } } }))
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return r.content[0].text }
  const result = { list: await call("list_todos"), add: await call("add_todo", { title: "Pack the camera" }), after: await call("list_todos") }
  await client.close()
  return result
}

const step = text => console.log("ok  ", text)
let stop
try {
  await new Promise((yes, no) => fake.once("error", no).listen(base + 3, "localhost", yes))
  stop = await launch("practice")
  const web = await sign("read:todos write:todos", "practice-web")
  const me = { Authorization: "Bearer " + web, "Content-Type": "application/json" }
  const other = { Authorization: "Bearer " + await sign("read:todos write:todos", "practice-web", "google-oauth2|someone") }
  const list = async headers => (await fetch(app + "/todos", { headers })).json()

  assert.equal((await fetch(app + "/todos")).status, 401)
  step("No token: the API answers 401")
  for (const old of await list(me)) await fetch(app + "/todos/" + old.id, { method: "DELETE", headers: me })
  const made = await fetch(app + "/todos", { method: "POST", headers: me, body: JSON.stringify({ title: "Book the train to Lisbon" }) })
  assert.equal(made.status, 201)
  step("The web app adds a task")
  const mine = await made.json()
  assert.deepEqual(await list(other), [])
  assert.equal((await fetch(app + "/todos/" + mine.id, { method: "PATCH", headers: { ...other, "Content-Type": "application/json" }, body: '{"done":true}' })).status, 404)
  step("Another person cannot see or change it")

  await connect("deny")
  step("I click Deny: the agent gets access_denied")
  let run = await connect("allow")
  assert.match(run.list, /200.*Lisbon/)
  assert.match(run.add, /403.*write:todos/)
  step("read:todos only: the agent lists tasks, and cannot add one")
  granted = "read:todos write:todos"
  run = await connect("allow")
  assert.match(run.add, /201.*Pack the camera/)
  assert.match(run.after, /Pack the camera.*"added_by":"agent"/)
  step("With write:todos: the agent adds a task")
  console.log("\nPASS")
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  stop?.()
  fake.close()
}
