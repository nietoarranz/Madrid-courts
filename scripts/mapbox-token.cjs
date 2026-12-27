const fs = require('node:fs')
const path = require('node:path')

function publicMapboxToken(root, env = process.env) {
  const file = path.join(root, '.env.local')
  const local = fs.existsSync(file)
    ? /^\s*MAPBOX_PUBLIC_TOKEN\s*=\s*(.*?)\s*$/m.exec(fs.readFileSync(file, 'utf8'))?.[1]
    : ''
  const token = (env.MAPBOX_PUBLIC_TOKEN || local || '').trim().replace(/^(['"])(.*)\1$/, '$2')
  if (token && !/^pk\.[A-Za-z0-9._-]+$/.test(token)) {
    throw new Error('MAPBOX_PUBLIC_TOKEN must be a public Mapbox token')
  }
  return token
}

function mapboxConfig(token) {
  return 'window.MAPBOX_PUBLIC_TOKEN = ' + JSON.stringify(token) + ';\n'
}

module.exports = { publicMapboxToken, mapboxConfig }
