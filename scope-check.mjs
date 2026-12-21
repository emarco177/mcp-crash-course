// Local-only fixture. Exercise the real Hono routes with an in-memory test issuer.
import { createServer } from 'node:http'
import { SignJWT, generateKeyPair, exportJWK } from 'jose'
import api from './api.ts'
const {publicKey, privateKey} = await generateKeyPair('RS256')
const jwk = await exportJWK(publicKey)
const env = {AUTH0_DOMAIN:'issuer.invalid', AUTH0_AUDIENCE:'urn:test'}
globalThis.fetch = async url => {
  if (String(url) !== 'https://issuer.invalid/.well-known/jwks.json') throw Error('Unexpected endpoint')
  return Response.json({keys:[jwk]})
}
createServer(async (req,res) => {
  if (req.method !== 'GET' || req.url !== '/billing') return res.writeHead(404).end()
  const headers = {}
  if (req.headers['x-test-user'] === 'todos') {
    const jwt = await new SignJWT({scope:'read:todos'}).setProtectedHeader({alg:'RS256'})
      .setIssuer('https://issuer.invalid/').setAudience(env.AUTH0_AUDIENCE).setSubject('test')
      .setExpirationTime('1m').sign(privateKey)
    headers.Authorization = 'Bearer ' + jwt
  }
  const r = await api.request('/billing',{headers},env)
  res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text())
}).listen(8790,'127.0.0.1')
