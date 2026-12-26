// Run from any directory: node web/atlas-data/derive-geometry.cjs
// Original OSM geometry remains in export.geojson; derived values are written separately.
const fs=require('node:fs'), path=require('node:path')
const project=require('../vendor/proj4.js')('EPSG:4326','+proj=utm +zone=30 +ellps=GRS80 +units=m')
const source=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../export.geojson')))
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function hull(points) {
  const p=[...new Map(points.map(v=>[v.join(','),v])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  if(p.length<3) return p
  const half=arr=>{const s=[];for(const v of arr){while(s.length>1&&cross(s.at(-2),s.at(-1),v)<=0)s.pop();s.push(v)}return s}
  return [...half(p).slice(0,-1),...half([...p].reverse()).slice(0,-1)]
}
function area(ring) {
  let a=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1]
  return Math.abs(a)/2
}
function bearing(a,b) {
  const r=Math.PI/180, p=a[1]*r,q=b[1]*r,d=(b[0]-a[0])*r
  return (Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/r+360)%180
}
function measure(g) {
  const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]
  if(!polys.length)return null
  const projected=polys.map(p=>p.map(r=>r.map(v=>project.forward(v))))
  const surface=projected.reduce((sum,p)=>sum+area(p[0])-p.slice(1).reduce((a,r)=>a+area(r),0),0)
  const h=hull(projected.flat(2))
  if(h.length<3 || surface<=0)return null
  let best=null
  for(let i=0;i<h.length;i++){
    const a=h[i],b=h[(i+1)%h.length],angle=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(angle),s=Math.sin(angle)
    const xs=h.map(([x,y])=>x*c+y*s),ys=h.map(([x,y])=>-x*s+y*c)
    const loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys)
    const w=hiX-loX,t=hiY-loY,box=w*t
    if(!best||box<best.box)best={box,w,t,angle,c,s,loX,hiX,loY,hiY}
  }
  if(!best||Math.min(best.w,best.t)<.1)return null
  const {w,t,c,s,loX,hiX,loY,hiY}=best
  const midX=(loX+hiX)/2,midY=(loY+hiY)/2
  const ends=w>=t?[[loX,midY],[hiX,midY]]:[[midX,loY],[midX,hiY]]
  const [a,b]=ends.map(([x,y])=>project.inverse([x*c-y*s,x*s+y*c]))
  const ratio=Math.max(w,t)/Math.min(w,t)
  return [Math.round(surface*10)/10,Math.round(ratio*100)/100,ratio>=1.1?Math.round(bearing(a,b)*10)/10:null]
}
const out={}
for(const f of source.features){const m=measure(f.geometry);if(m)out[f.id||f.properties['@id']]=m}
fs.writeFileSync(path.join(__dirname,'geometry.json'),JSON.stringify(out))
console.log('Geometrías medidas:',Object.keys(out).length)
