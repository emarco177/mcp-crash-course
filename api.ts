import { Hono } from 'hono'
import { createRemoteJWKSet, jwtVerify } from 'jose'

type Bindings = { AUTH0_DOMAIN: string, AUTH0_AUDIENCE: string }
const api = new Hono<{ Bindings: Bindings, Variables: { subject: string, scopes: string[] } }>()
let keys: ReturnType<typeof createRemoteJWKSet> | undefined

api.use('*', async (c, next) => {
  const token = /^Bearer (\S+)$/i.exec(c.req.header('Authorization') ?? '')?.[1]
  const issuer = 'https://' + c.env.AUTH0_DOMAIN + '/'
  keys ??= createRemoteJWKSet(new URL('.well-known/jwks.json', issuer))
  try {
    if (!token) throw new Error()
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience: c.env.AUTH0_AUDIENCE, algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub']
    })
    if (typeof payload.sub !== 'string' || payload.sub.endsWith('@clients')) throw new Error()
    c.set('subject', payload.sub)
    c.set('scopes', typeof payload.scope === 'string' ? payload.scope.split(' ') : [])
  } catch {
    c.header('WWW-Authenticate', 'Bearer realm="todos"')
    return c.json({ error: 'unauthorized' }, 401)
  }
  await next()
})

api.get('/me', c => c.json({ subject: c.get('subject') }))
export default api
