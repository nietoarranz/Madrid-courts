const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { publicMapboxToken, mapboxConfig } = require('./mapbox-token.cjs')

test('public token configuration is shared by development and builds', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mapbox-test-'))
  try {
    assert.equal(publicMapboxToken(root, {}), '')
    fs.writeFileSync(path.join(root, '.env.local'), 'MAPBOX_PUBLIC_TOKEN="pk.local.example"\n')
    assert.equal(publicMapboxToken(root, {}), 'pk.local.example')
    assert.equal(publicMapboxToken(root, { MAPBOX_PUBLIC_TOKEN: 'pk.env.example' }), 'pk.env.example')
    assert.throws(() => publicMapboxToken(root, { MAPBOX_PUBLIC_TOKEN: 'sk.secret' }))
    assert.equal(mapboxConfig('pk.local.example'), 'window.MAPBOX_PUBLIC_TOKEN = "pk.local.example";\n')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
