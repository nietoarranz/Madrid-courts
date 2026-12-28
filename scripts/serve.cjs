const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { publicMapboxToken, mapboxConfig } = require('./mapbox-token.cjs')
const root = path.resolve(__dirname, '../web')
const token = publicMapboxToken(path.resolve(__dirname, '..'))
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.mp4':'video/mp4','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}
types['.ico'] = 'image/x-icon'
types['.webmanifest'] = 'application/manifest+json'
const server = http.createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch { res.writeHead(400).end(); return }
  if (pathname === '/mapbox-config.js') {
    res.writeHead(200, {'Content-Type':'text/javascript; charset=utf-8', 'Cache-Control':'no-store'})
    res.end(req.method === 'HEAD' ? undefined : mapboxConfig(token))
    return
  }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404).end(); return }
    const headers = {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges':'bytes'}
    let start = 0, end = stat.size - 1, status = 200
    if (req.headers.range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      if (!match) { res.writeHead(416, {'Content-Range':'bytes */'+stat.size}).end(); return }
      start = Number(match[1])
      if (match[2]) end = Math.min(Number(match[2]), end)
      if (start > end || start >= stat.size) { res.writeHead(416, {'Content-Range':'bytes */'+stat.size}).end(); return }
      status = 206
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`
    }
    headers['Content-Length'] = Math.max(0, end - start + 1)
    res.writeHead(status, headers)
    if (req.method === 'HEAD' || !stat.size) { res.end(); return }
    fs.createReadStream(file, {start, end}).pipe(res)
  })
})

const requestedPort = Number(process.env.PORT || 8000)
if (!Number.isInteger(requestedPort) || requestedPort < 1 || requestedPort > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535')
}
let port = requestedPort
server.on('error', error => {
  if (error.code === 'EADDRINUSE' && port < 65535 && port - requestedPort < 20) {
    port++
    server.listen(port, '127.0.0.1')
    return
  }
  console.error('Could not start preview server:', error.message)
  process.exitCode = 1
})
server.on('listening', () => console.log('Preview: http://localhost:' + port))
server.listen(port, '127.0.0.1')
