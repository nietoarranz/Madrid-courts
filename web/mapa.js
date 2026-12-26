const byId=id=>document.getElementById(id)
const panel=byId('mapPanel')
const coords=p=>p.coord.split(',').map(Number)
const utm=proj4('+proj=utm +zone=30 +ellps=GRS80 +units=m','EPSG:3857')
let madrid, layers
const token=(window.MAPBOX_PUBLIC_TOKEN||'').trim()
const useMapbox=token.startsWith('pk.')


// Cada ortofoto cubre 150 m en ETRS89 / UTM 30N. El nombre indica su centro.
function courtPhoto(p,ring){
 const [x,y]=p.t.split('.')[0].split('-').map(Number)
 const [cx,cy]=utm.forward([x,y])
 const [east,north]=utm.forward([x+75,y])
 const half=Math.hypot(east-cx,north-cy)
 const angle=Math.atan2(cy-north,east-cx)*180/Math.PI
 const corner=k=>L.CRS.EPSG3857.unproject(L.point(cx+k*half,cy+k*half))
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 1000 1000')
 svg.style.overflow='visible'
 svg.style.pointerEvents='none'
 const shape=ring.trim().split(/\s+/).map(pair=>pair.split(',').map(Number))
 const polygon=shape.map(([u,v])=>u+'px '+v+'px').join(',')
 const img=document.createElementNS(svg.namespaceURI,'image')
 img.setAttribute('href',(p.t.endsWith('.webp')?'vistas/':'entorno/')+p.t)
 img.setAttribute('width',1000)
 img.setAttribute('height',1000)
 img.setAttribute('transform','rotate('+angle+' 500 500)')
 img.style.clipPath='polygon('+polygon+')'
 img.style.pointerEvents='visiblePainted'
 img.setAttribute('class','court')
 img.onclick=()=>openCard(p)
 svg.append(img)
 L.svgOverlay(svg,[corner(-1),corner(1)]).addTo(layers)
}

function drawCourts(){
 if(panel.hidden)return
 layers.clearLayers()
 const z=madrid.getZoom(), bounds=madrid.getBounds()
 byId('mapHelp').textContent=archiveText(z<16?'Select a point for details or zoom in to see the photographs.':'Select a court to open its details. Points indicate locations without outlines.')
 const visible=z<16?bounds.pad(0.1):bounds.getSouthWest().toBounds(300).extend(bounds.getNorthEast().toBounds(300))
 for(const p of result){
  const ll=coords(p)
  if(!visible.contains(ll))continue
  if(z>=16&&p.tipo!=='Punto'){
   for(const ring of p.rings?.length?p.rings:[p.poly])courtPhoto(p,ring)
  }else{
   L.circleMarker(ll,{radius:z<14?3:6,color:'#193e31',weight:1,fillColor:'#d2f354',fillOpacity:1})
    .on('click',()=>openCard(p)).addTo(layers)
  }
 }
}
function fitResults(){
 if(useMapbox)return fitMapbox()
 if(result.length)madrid.fitBounds(result.map(coords),{padding:[30,30],maxZoom:19,animate:false})
 drawCourts()
}
function switchView(active){
 panel.hidden=!active
 grid.hidden=more.parentElement.hidden=active
 order.hidden=order.labels[0].hidden=active
 direction.hidden=active||!order.value
 byId('overview').hidden=!active
 byId('listView').setAttribute('aria-pressed',String(!active))
 byId('mapView').setAttribute('aria-pressed',String(active))
}
function showMap(p){
 switchView(true)
 if(useMapbox)return showMapbox(p)
 if(!madrid){
  madrid=L.map('streetMap',{fadeAnimation:false,preferCanvas:true,minZoom:10,maxZoom:21,zoomAnimation:false,maxBounds:[[40.19,-4.05],[40.72,-3.3]]})
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxNativeZoom:19,maxZoom:21,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Orthophotos PNOA / IGN'
  }).on('tileerror',()=>byId('tileWarning').hidden=false).on('tileload',()=>byId('tileWarning').hidden=true).addTo(madrid)
  layers=L.layerGroup().addTo(madrid)
  madrid.on('moveend',drawCourts)
 }
 madrid.invalidateSize()
 if(p)madrid.setView(coords(p),19,{animate:false})
 else if(result.length===1||(!madrid.getZoom()&&result.length&&result.length<publicCaptures.length))fitResults()
 else if(madrid.getZoom()==null)madrid.setView([40.44,-3.669],17)
 else drawCourts()
 byId('ordering').scrollIntoView({block:'start'})
}
byId('listView').onclick=()=>switchView(false)
byId('mapView').onclick=()=>showMap()
byId('overview').onclick=fitResults
document.addEventListener('resultsChanged',()=>{
 if(!panel.hidden){
  direction.hidden=true
  if(useMapbox)return updateMapbox()
  if(result.length===1)fitResults()
  else if(result.length&&!result.some(p=>madrid.getBounds().contains(coords(p))))fitResults()
  else drawCourts()
 }
})

window.addEventListener('courtslanguagechange',()=>{if(madrid&&!panel.hidden&&!useMapbox) byId('mapHelp').textContent=archiveText(madrid.getZoom()<16?'Select a point for details or zoom in to see the photographs.':'Select a court to open its details. Points indicate locations without outlines.')})
