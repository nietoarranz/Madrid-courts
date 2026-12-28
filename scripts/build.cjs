const fs = require('node:fs')
const path = require('node:path')
const { publicMapboxToken, mapboxConfig } = require('./mapbox-token.cjs')
const root = path.resolve(__dirname, '..')
const source = path.join(root, 'web')
const dest = path.join(root, 'dist')
fs.rmSync(dest, {recursive: true, force: true})
fs.mkdirSync(dest, {recursive: true})
for (const name of fs.readdirSync(source)) {
  if (/\.(html|css|js)$/.test(name) && !name.startsWith('test-')) {
    fs.copyFileSync(path.join(source, name), path.join(dest, name))
  }
}
for (const name of ['favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'maskable-icon-192.png', 'maskable-icon-512.png', 'site.webmanifest']) {
  fs.copyFileSync(path.join(source, name), path.join(dest, name))
}
for (const name of ['vendor', 'fonts', 'hd', 'mini', 'hover-sprites', 'palette-sprites', 'vistas', 'entorno', 'original-webp', 'map-tiles', 'intro']) {
  fs.cpSync(path.join(source, name), path.join(dest, name), {recursive: true})
}
fs.copyFileSync(path.join(source, 'social-preview.png'), path.join(dest, 'social-preview.png'))
const atlas = path.join(dest, 'atlas-data')
fs.mkdirSync(atlas)
for (const name of ['geography.js', 'metadata.js', 'composites', 'README.md', 'LIEFLAT-LICENSE.txt']) {
  fs.cpSync(path.join(source, 'atlas-data', name), path.join(atlas, name), {recursive: true})
}
const token = publicMapboxToken(root)
if (token) {
  fs.writeFileSync(path.join(dest, 'mapbox-config.js'), mapboxConfig(token))
}
fs.writeFileSync(path.join(dest, '.nojekyll'), '')
console.log('Static site built in dist/')
