import { WorkerEntrypoint, env } from "cloudflare:workers"
import {
  OAuthAuthorizationServer, AuthorizationError, OAuthError,
  authorizationErrorRedirect
} from "@cloudflare/workers-oauth-provider"
import { page } from "./consent"

type Config = {
  ISSUER: string; RESOURCE: string; API: string; OAUTH_KV: KVNamespace
  IDENTITY: string; AUDIENCE: string; APP_ID: string; APP_SECRET: string
}
const settings = env as unknown as Config
const permission = "mcp:connect"

const auth = new OAuthAuthorizationServer<Config>({
  issuer: settings.ISSUER,
  resources: [settings.RESOURCE],
  scopesSupported: [permission],
  clientRegistrationEndpoint: "/oauth/register",
  clientIdMetadataDocumentEnabled: true,
  refreshTokenTTL: 0,
  accessTokenTTL: 600,
  async tokenExchangeCallback({ props }) {
    const remaining = props.expires - Math.floor(Date.now() / 1000) - 30
    if (remaining < 60) throw new OAuthError("invalid_grant", {description:"Please reconnect"})
    return { accessTokenTTL: Math.min(remaining, 600) }
  }
})

async function start(req: Request, cfg: Config) {
  const oauth = auth.getOAuthApi(cfg)
  const request = await oauth.parseAuthRequest(req)
  const query = new URL(req.url).searchParams
  if (query.get("code_challenge_method") !== "S256" || !query.get("code_challenge"))
    return new Response("Use S256 PKCE", { status: 400 })
  if (request.scope.length !== 1 || request.scope[0] !== permission)
    return new Response("Request only mcp:connect", { status: 400 })
  const client = await oauth.describeConsent(request)
  const { handle, headers } = await oauth.beginConsent(request)
  headers.set("Content-Type", "text/html; charset=utf-8")
  return new Response(String(await page(client, handle)), { headers })
}

async function decide(req: Request, cfg: Config) {
  const oauth = auth.getOAuthApi(cfg)
  const form = await req.formData()
  const handle = String(form.get("handle"))
  if (form.get("decision") !== "allow") {
    const denial = await oauth.denyConsent(req, handle)
    return new Response(null, { status: 303, headers: denial.headers })
  }
  const approved = await oauth.approveConsent(req, handle, { scope: [permission] })
  const verifier = crypto.randomUUID() + crypto.randomUUID()
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
  const { state, headers } = await oauth.beginUpstream(approved.request, {
    headers: approved.headers, data: { verifier }
  })
  const query = new URLSearchParams({
    client_id: cfg.APP_ID, response_type: "code", connection: "google-oauth2",
    audience: cfg.AUDIENCE, scope: "read:todos write:todos",
    redirect_uri: cfg.ISSUER + "/callback", state,
    code_challenge_method: "S256", code_challenge: challenge
  })
  headers.set("Location", cfg.IDENTITY + "/authorize?" + query)
  return new Response(null, { status: 303, headers })
}

async function callback(req: Request, cfg: Config) {
  const oauth = auth.getOAuthApi(cfg)
  const { request, data, headers } =
    await oauth.finishUpstream<{ verifier: string }>(req)
  const params = new URL(req.url).searchParams
  const code = params.get("code")
  if (!code || params.has("error")) {
    headers.set("Location", authorizationErrorRedirect(request, "access_denied"))
    return new Response(null, { status: 302, headers })
  }
  const exchange = await fetch(cfg.IDENTITY + "/oauth/token", {
    method: "POST", redirect: "manual",
    body: new URLSearchParams({
      grant_type: "authorization_code", code, code_verifier: data.verifier,
      client_id: cfg.APP_ID, client_secret: cfg.APP_SECRET,
      redirect_uri: cfg.ISSUER + "/callback"
    })
  })
  if (!exchange.ok) return new Response("Sign-in failed", { status: 502, headers })
  const { access_token } = await exchange.json<{ access_token: string }>()
  const me = await fetch(cfg.API + "/me", {
    headers: { Authorization: "Bearer " + access_token }, redirect: "manual"
  })
  if (!me.ok) return new Response("Cannot confirm identity", { status: 502, headers })
  const { id, expires } = await me.json<{ id: string; expires: number }>()
  const { redirectTo } = await oauth.completeAuthorization({
    request, userId: id, metadata: {}, scope: request.scope,
    props: { apiToken: access_token, expires }
  })
  headers.set("Location", redirectTo)
  return new Response(null, { status: 302, headers })
}

export default class SignIn extends WorkerEntrypoint<Config> {
  validateToken(resource: string, token: string) {
    return auth.validateToken(resource, token, this.env)
  }

  async fetch(req: Request) {
    try {
      const path = new URL(req.url).pathname
      if (path === "/authorize" && req.method === "GET") return await start(req, this.env)
      if (path === "/authorize" && req.method === "POST") return await decide(req, this.env)
      if (path === "/callback" && req.method === "GET") return await callback(req, this.env)
      return await auth.fetch(req, this.env, this.ctx)
    } catch (error) {
      if (error instanceof AuthorizationError && error.redirectTo)
        return Response.redirect(error.redirectTo, 302)
      return new Response("Restart the connection", {
        status: error instanceof AuthorizationError ? 400 : 500
      })
    }
  }
}
