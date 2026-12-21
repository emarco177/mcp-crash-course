import {createServer} from 'node:http'
import {start} from './redirect-check.mjs'
const server = createServer(async (req,res) => {
  if (req.headers.host !== '127.0.0.1:8791' || req.method !== 'GET' || req.url !== '/')
    return res.writeHead(404).end()
  server.close()
  try {
    res.writeHead(302, {Location: await start(), 'Cache-Control':'no-store'}).end()
  } catch {
    res.writeHead(502).end('Check the local MCP Worker.')
  }
})
server.listen(8791,'127.0.0.1')
