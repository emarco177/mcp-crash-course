import { tools } from './tools'
import { authorizationErrorRedirect, AuthorizationError, OAuthProvider, insufficientScope, type OAuthHelpers, type OAuthResourceContext } from '@cloudflare/workers-oauth-provider'
import { page } from './consent'
import { Hono } from 'hono'
import { env } from 'cloudflare:workers'

type Bindings = {
  MCP_ORIGIN: string
  API_BASE_URL: string
  AUTH0_DOMAIN: string
  AUTH0_AUDIENCE: string
  AUTH0_CLIENT_ID: string
  AUTH0_CLIENT_SECRET: string
  OAUTH_KV: KVNamespace
  OAUTH_PROVIDER: OAuthHelpers
}

const origin = (env as unknown as Bindings).MCP_ORIGIN
const login = new Hono<{ Bindings: Bindings }>()
const scope = 'mcp:tools'
login.get('/authorize', async c => {
  const oauth = c.env.OAUTH_PROVIDER
  const request = await oauth.parseAuthRequest(c.req.raw)
  if (c.req.query('code_challenge_method') !== 'S256' || !c.req.query('code_challenge'))
    return c.text('Use S256 PKCE', 400)
  if (!request.scope.includes(scope)) return c.text('Request mcp:tools', 400)
  const client = await oauth.describeConsent(request)
  const { handle, headers } = await oauth.beginConsent(request)
  headers.set('Content-Type', 'text/html; charset=utf-8')
  return new Response(String(await page(client, handle)), { headers })
})

login.post('/authorize', async c => {
  const oauth = c.env.OAUTH_PROVIDER
  const form = await c.req.formData()
  const handle = String(form.get('handle'))
  if (form.get('decision') !== 'allow') {
    const denied = await oauth.denyConsent(c.req.raw, handle)
    return new Response(null, { status: 302, headers: denied.headers })
  }
  const approved = await oauth.approveConsent(c.req.raw, handle)
  const verifier = crypto.randomUUID() + crypto.randomUUID()
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  const { state, headers } = await oauth.beginUpstream(approved.request, {
    headers: approved.headers, data: { verifier }
  })
  const url = new URL('https://' + c.env.AUTH0_DOMAIN + '/authorize')
  url.search = new URLSearchParams({
    client_id: c.env.AUTH0_CLIENT_ID, response_type: 'code',
    redirect_uri: origin + '/callback', audience: c.env.AUTH0_AUDIENCE,
    scope: 'read:todos read:billing', state,
    code_challenge: challenge, code_challenge_method: 'S256'
  }).toString()
  headers.set('Location', url.href)
  return new Response(null, { status: 302, headers })
})

login.get('/callback', async c => {
  const oauth = c.env.OAUTH_PROVIDER
  const { request, data, headers } = await oauth.finishUpstream<{ verifier: string }>(c.req.raw)
  const code = c.req.query('code')
  if (!code || c.req.query('error')) {
    headers.set('Location', authorizationErrorRedirect(request, 'access_denied'))
    return new Response(null, { status: 302, headers })
  }
  const response = await fetch('https://' + c.env.AUTH0_DOMAIN + '/oauth/token', {
    method: 'POST', redirect: 'manual',
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, code_verifier: data.verifier,
      redirect_uri: origin + '/callback', client_id: c.env.AUTH0_CLIENT_ID,
      client_secret: c.env.AUTH0_CLIENT_SECRET
    })
  })
  if (!response.ok) return c.text('Code exchange failed', 502)
  const { access_token } = await response.json<{ access_token: string }>()
  const identity = await fetch(c.env.API_BASE_URL + '/me', {
    redirect: 'manual', headers: { Authorization: 'Bearer ' + access_token }
  })
  if (!identity.ok) return c.text('Identity check failed', 502)
  const { subject } = await identity.json<{ subject: string }>()
  const { redirectTo } = await oauth.completeAuthorization({
    request, userId: subject, metadata: {}, scope: [scope],
    props: { apiToken: access_token }
  })
  headers.set('Location', redirectTo)
  return new Response(null, { status: 302, headers })
})

login.onError((error, c) => error instanceof AuthorizationError
  ? c.text('Invalid authorization request', 400)
  : c.text('Sign-in unavailable', 502))

export default new OAuthProvider<Bindings>({
  apiRoute: '/mcp',
  apiHandler: {
    async fetch(request, bindings, ctx) {
      const { auth, props } = ctx as OAuthResourceContext<{ apiToken: string }>
      if (!auth.scope.includes(scope)) return insufficientScope(auth, [scope])
      return tools(bindings.API_BASE_URL, props.apiToken)(request, bindings, ctx)
    }
  },
  defaultHandler: login,
  authorizeEndpoint: '/authorize',
  tokenEndpoint: '/token',
  clientRegistrationEndpoint: '/register',
  clientIdMetadataDocumentEnabled: true,
  scopesSupported: [scope],
  requiredScopes: [scope],
  resourceMetadata: {
    resource: origin + '/mcp',
    authorization_servers: [origin]
  },
  accessTokenTTL: 600,
  refreshTokenTTL: 0
})
