// Plan crops in the existing portrait images using original OSM polygon vertices.
// Output is JSON on stdout for generate-composites.py.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const project=require('../vendor/proj4.js')('EPSG:4326','+proj=utm +zone=30 +ellps=GRS80 +units=m')
const ctx=vm.createContext({window:{},console,localStorage:{getItem:()=>null}})
for(const file of ['datos','atributos','ajustes-publicados','catalogo','explorar','crops','atlas-data'])
  vm.runInContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),ctx)
const frames=vm.runInContext('cropFrames',ctx)
const source=JSON.parse(fs.readFileSync(path.resolve(root,'../export.geojson')))
const features=new Map(source.features.map(f=>[f.id||f.properties['@id'],f]))
const measurements=JSON.parse(fs.readFileSync(path.join(__dirname,'geometry.json')))
const out=[]
for(const p of ctx.window.pistasGalleryPhotos) {
  const frame=frames[p.n], f=features.get(p.id), m=measurements[p.id]
  if(!frame || !f || !m || m[2]===null || p.imageGeometryEdited) continue
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[]
  if(!polys.length)continue
  const [fx,fy,angle=0,fw,fh]=frame
  const [tx,ty]=p.t.split('.')[0].split('-').map(Number)
  const cx=tx+(fx-500)*.15,cy=ty-(fy-500)*.15
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=fw*.15,h=fh*.15
  const uv=polys.flatMap(poly=>poly[0]).map(v=>{
    const [x,y]=project.forward(v),dx=x-cx,dy=y-cy
    return [.5+(dx*c-dy*s)/w,.5+(-dx*s-dy*c)/h]
  })
  const xs=uv.map(v=>v[0]),ys=uv.map(v=>v[1])
  const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
  if(box[0]<0 || box[1]<0 || box[2]>1 || box[3]>1 || box[2]-box[0]<.05 || box[3]-box[1]<.05)continue
  // The portrait frame was originally aligned to the long axis. Rotate a landscape
  // box by 90 degrees so all composites share a vertical longitudinal axis.
  const rotate=(box[2]-box[0])*w>(box[3]-box[1])*h
  const ratio=rotate ? (box[3]-box[1])*h/((box[2]-box[0])*w) : (box[2]-box[0])*w/((box[3]-box[1])*h)
  out.push({n:p.n,sport:ctx.window.atlasData.primary(p),box,rotate,ratio})
}
process.stdout.write(JSON.stringify(out))
