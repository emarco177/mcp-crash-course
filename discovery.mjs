import assert from 'node:assert/strict'

const endpoint = process.argv[2] ?? 'http://localhost:8787/mcp'
const origin = new URL(endpoint).origin
const response = await fetch(endpoint, { method: 'POST', redirect: 'error' })
assert.equal(response.status, 401)
const challenge = response.headers.get('www-authenticate')
const pointer = challenge?.match(/resource_metadata="([^"]+)"/)?.[1]
assert.ok(pointer)
assert.equal(new URL(pointer).origin, origin)
const resource = await (await fetch(pointer, { redirect: 'error' })).json()
assert.equal(resource.resource, endpoint)
assert.deepEqual(resource.authorization_servers, [origin])
const server = await (await fetch(origin + '/.well-known/oauth-authorization-server', { redirect: 'error' })).json()
assert.equal(server.issuer, origin)
assert.equal(server.client_id_metadata_document_supported, true)
assert.deepEqual(server.code_challenge_methods_supported, ['S256'])
console.log('401 →', pointer)
console.log('Resource', resource.resource)
console.log('Issuer', server.issuer)
console.log('Client metadata enabled, PKCE S256')
