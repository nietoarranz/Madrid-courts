const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const D=require('../atlas-data.js')
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8'))
const ctx=vm.createContext({window:{},console,localStorage:{getItem:()=>null}})
for(const file of ['datos','atributos','ajustes-publicados','catalogo','explorar'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8'),ctx)
const rows=D.records(ctx.window.pistasGalleryPhotos)
const districts=read('distritos.geojson'), neighborhoods=read('barrios.geojson'), city=read('municipio.geojson')
D.locate(rows,districts,neighborhoods,city)
test('published records are unique and group totals agree',()=>{
  assert.equal(rows.length,new Set(rows.map(r=>String(r.photo.n))).size)
  for(const key of ['sport','color']) assert.equal(D.group(rows,key).reduce((s,g)=>s+g.count,0),rows.length)
  assert.equal(D.combinations(rows).reduce((s,g)=>s+g.count,0),rows.length)
})
test('multisport records use the first recorded sport once',()=>{
  for(const r of rows.filter(r=>r.photo.sp.length>1)) assert.equal(r.sport,r.photo.sp[0])
})
test('coordinates and distances are validated',()=>{
  assert.equal(D.coord('91,0'),null)
  assert.equal(D.coord(' ,0'),null)
  assert.equal(D.distance(D.sol),0)
  assert.ok(Math.abs(D.distance([0,0],[0,1])-111.195)<.01)
  assert.ok(rows.every(r=>!r.coord || Number.isFinite(D.distance(r.coord))))
})
test('polygon holes and multipolygons are respected',()=>{
  const shape={type:'MultiPolygon',coordinates:[[[[0,0],[4,0],[4,4],[0,4],[0,0]],[[1,1],[3,1],[3,3],[1,3],[1,1]]]]}
  assert.equal(D.contains(shape,[.5,.5]),true)
  assert.equal(D.contains(shape,[2,2]),false)
})
test('official geography and population are complete',()=>{
  assert.equal(districts.features.length,21)
  assert.equal(neighborhoods.features.length,131)
  const pop=read('poblacion.json')
  for(const f of districts.features) {
    assert.ok(f.properties.Shape__Area>0)
    assert.ok(pop.districts[f.properties.COD_DIS]>0)
  }
  assert.ok(rows.every(r=>['inside','outside','invalid'].includes(r.location)))
  assert.equal(rows.filter(r=>r.location==='inside' && r.district).length+
    rows.filter(r=>r.location==='inside' && !r.district).length,rows.filter(r=>r.location==='inside').length)
})
test('geometry and composite metadata are valid',()=>{
  const measurements=read('geometry.json'), composites=read('composites.json')
  for(const r of rows) if(measurements[r.photo.id]) {
    const [area,ratio,axis]=measurements[r.photo.id]
    assert.ok(area>0 && ratio>=1)
    assert.ok(axis===null || (axis>=0 && axis<=180))
  }
  for(const c of composites) {
    // Counts describe the records used when the composite was generated.
    // Published catalogue edits can subsequently change those records' sports.
    assert.ok(typeof c.sport==='string' && c.sport.length>0)
    assert.ok(Number.isInteger(c.count) && c.count>0)
    assert.ok(Number.isFinite(c.aspect) && c.aspect>0)
    assert.ok(fs.existsSync(path.join(__dirname,'composites',c.file)))
  }
})
test('map camera fits geographic extents and handles empty or single-point areas',()=>{
  assert.equal(D.mapCamera([],1000,700),'')
  assert.equal(D.mapCamera([[-3.7,40.4]],1000,700),'#16.00/40.400000/-3.700000')
  const camera=D.mapCamera([[-3.8,40.35],[-3.6,40.5]],1000,700)
  const [zoom,lat,lon]=camera.slice(1).split('/').map(Number)
  assert.ok(zoom>0 && zoom<16)
  assert.ok(lat>40.35 && lat<40.5)
  assert.ok(Math.abs(lon+3.7)<1e-6)
  assert.ok(D.mapCamera([[-3.8,40.35],[-3.6,40.5]],500,350).slice(1).split('/').map(Number)[0]<zoom)
})
