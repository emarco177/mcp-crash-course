import { OAuthProvider, insufficientScope, type OAuthHelpers, type OAuthResourceContext } from '@cloudflare/workers-oauth-provider'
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
