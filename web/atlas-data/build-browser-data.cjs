// Build script-loadable data for both file:// and HTTP deployments.
const fs=require('node:fs'),path=require('node:path')
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8'))
const write=(name,variable,data)=>fs.writeFileSync(path.join(__dirname,name),
  'window.'+variable+'='+JSON.stringify(data)+';\n')
write('geography.js','atlasGeography',['distritos','barrios','municipio'].map(n=>read(n+'.geojson')))
write('metadata.js','atlasMetadata',{
  population:read('poblacion.json'),geometry:read('geometry.json'),composites:read('composites.json')
})
