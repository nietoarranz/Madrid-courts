// Recover the axes of the portrait crops from the original UTM footprints.
const fs=require('fs'), proj4=require('./web/vendor/proj4.js')
const project=proj4('EPSG:4326','+proj=utm +zone=30 +ellps=GRS80')
const data=JSON.parse(fs.readFileSync('web/datos.js','utf8').split('=',2)[1].trim().replace(/;$/,''))
const features=JSON.parse(fs.readFileSync('Madrid-4622/ubicaciones.geojson')).features
const transforms={}
function hull(points){
 const half=pts=>{
  const out=[]
  for(const p of pts){
   while(out.length>=2){
    const a=out.at(-2),b=out.at(-1)
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
    out.pop()
   }
   out.push(p)
  }
  out.pop()
  return out
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 return half(points).concat(half(points.reverse()))
}
for(const [i,p] of data.entries()){
 if(p.tipo==='Punto')continue
 const f=features[i]
 if(f.properties.foto!==p.n+'.jpg')throw Error(p.n)
 const geo=f.geometry
 const rings=geo.type==='Polygon'?[geo.coordinates[0]]:geo.coordinates.map(poly=>poly[0])
 const pts=hull(rings.flat().map(ll=>project.forward(ll)))
 const span=(u,v)=>{
  const t=pts.map(([x,y])=>x*u+y*v)
  return Math.max(...t)-Math.min(...t)
 }
 let best=Infinity,angle
 for(const [j,[x,y]] of pts.entries()){
  const [a,b]=pts.at(j-1)
  let r=Math.atan2(y-b,x-a)
  const u=Math.cos(r),v=Math.sin(r),w=span(u,v),h=span(-v,u)
  if(w*h>=best)continue
  best=w*h
  if(w>h)r+=Math.PI/2
  angle=Math.atan2(Math.sin(r),Math.cos(r))
  if(Math.cos(angle)<0)angle+=Math.PI
 }
 const [tx,ty]=p.t.split('.')[0].split('-').map(Number)
 const [cx,cy]=project.forward(p.coord.split(',').map(Number).reverse())
 const w=p.W?p.W*p.cm/100:16,h=p.H?p.H*p.cm/100:32
 transforms[p.n]=[500+(cx-tx)/.15,500-(cy-ty)/.15,-angle*180/Math.PI,w/.15,h/.15].map(n=>+n.toFixed(5))
}
fs.writeFileSync('web/crops.js','const cropFrames='+JSON.stringify(transforms)+'\n')
