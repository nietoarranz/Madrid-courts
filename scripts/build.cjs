const fs = require('node:fs')
const path = require('node:path')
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
for (const name of ['vendor', 'fonts', 'hd', 'mini', 'vistas', 'entorno', 'original-webp', 'map-tiles']) {
  fs.cpSync(path.join(source, name), path.join(dest, name), {recursive: true})
}
const atlas = path.join(dest, 'atlas-data')
fs.mkdirSync(atlas)
for (const name of ['geography.js', 'metadata.js', 'composites']) {
  fs.cpSync(path.join(source, 'atlas-data', name), path.join(atlas, name), {recursive: true})
}
fs.writeFileSync(path.join(dest, '.nojekyll'), '')
console.log('Static site built in dist/')
