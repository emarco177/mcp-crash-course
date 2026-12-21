import { AuthorizationError, OAuthProvider, insufficientScope, type OAuthHelpers, type OAuthResourceContext } from '@cloudflare/workers-oauth-provider'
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
  return c.text('Sign-in pending', 501)
})

login.onError((error, c) => error instanceof AuthorizationError
  ? c.text('Invalid authorization request', 400)
  : c.text('Sign-in unavailable', 502))

export default new OAuthProvider<Bindings>({
  apiRoute: '/mcp',
  apiHandler: {
    async fetch(request, bindings, ctx) {
      const { auth } = ctx as OAuthResourceContext<unknown>
      if (!auth.scope.includes(scope)) return insufficientScope(auth, [scope])
      return new Response('Tools pending', { status: 501 })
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
