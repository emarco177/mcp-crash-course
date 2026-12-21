import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {test} from 'node:test'
const origin = 'http://localhost:8787'
const redirect_uri = 'http://127.0.0.1:4567/callback'
const post = (path,body,headers) => fetch(origin+path,{method:'POST',body,headers,redirect:'manual'})
export async function start(){
 const r=await post('/register',JSON.stringify({client_name:'Local test client',redirect_uris:[redirect_uri],token_endpoint_auth_method:'none',grant_types:['authorization_code'],response_types:['code']}),{'content-type':'application/json'})
 assert.equal(r.status,201)
 const {client_id}=await r.json()
 const code_challenge=createHash('sha256').update(randomBytes(32).toString('base64url')).digest('base64url')
 return origin+'/authorize?'+new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:'mcp:tools',resource:origin+'/mcp',code_challenge_method:'S256',code_challenge,state:randomBytes(16).toString('hex')})
}
if (process.argv[1]?.endsWith('redirect-check.mjs')) test('Allow returns 302 with /callback and a separate S256 challenge', async()=>{
 const url=await start()
 const page=await fetch(url,{redirect:'manual'})
 assert.equal(page.status,200)
 const handle=(await page.text()).match(/name="handle" value="([^"]+)"/)?.[1]
 assert.ok(handle)
 const cookie=page.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ')
 const r=await post('/authorize',new URLSearchParams({decision:'allow',handle}),{cookie,origin})
 assert.equal(r.status,302)
 const target=new URL(r.headers.get('location'))
 const q=target.searchParams
 assert.ok(target.protocol==='https:' && target.pathname==='/authorize')
 assert.ok(q.get('redirect_uri')===origin+'/callback')
 assert.ok(q.get('code_challenge_method')==='S256' && q.get('code_challenge')?.length===43 && q.get('code_challenge')!==new URL(url).searchParams.get('code_challenge'))
})
