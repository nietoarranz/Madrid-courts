const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { EventEmitter } = require('node:events')
const { createRequire } = require('node:module')

test('preview retries occupied ports and reports the port that listens', () => {
  const file = path.join(__dirname, 'serve.cjs')
  const server = new EventEmitter()
  const ports = [], messages = []
  server.listen = (port, host) => ports.push([port, host])
  const localRequire = createRequire(file)
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    __dirname,
    require: name => name === 'node:http' ? { createServer: () => server } : localRequire(name),
    process: { env: { PORT: '8000' } },
    console: { log: message => messages.push(message), error: message => messages.push(message) }
  }, { filename: file })
  server.emit('error', { code: 'EADDRINUSE' })
  server.emit('listening')
  assert.deepEqual(ports, [[8000, '127.0.0.1'], [8001, '127.0.0.1']])
  assert.deepEqual(messages, ['Preview: http://localhost:8001'])
})
