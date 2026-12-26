let glMap, photoLayer
const glCoords=p=>coords(p).reverse()
const photos=new Map()
const svgNode=name=>document.createElementNS('http://www.w3.org/2000/svg',name)
const mercatorToLngLat=proj4('EPSG:3857','EPSG:4326')

// Keep the north-up ortho underneath for margins outside the portrait crop.
function addOriginal(group,p){
 const frame=cropFrames[p.n]
 if(!frame||p.imageGeometryEdited||group.querySelector('.original'))return
 const [cx,cy,angle,w,h]=frame
 for(const mask of group.children){
  const photo=svgNode('image')
  photo.setAttribute('class','original')
  photo.setAttribute('width',w)
  photo.setAttribute('height',h)
  photo.setAttribute('preserveAspectRatio','none')
  photo.setAttribute('transform',`translate(${cx} ${cy}) rotate(${angle}) translate(${-w/2} ${-h/2})`)
  photo.style.pointerEvents='none'
  photo.setAttribute('href','original-webp/'+p.n+'.webp')
  mask.append(photo)
 }
}
function createPhoto(p){
 const group=svgNode('g')
 // Project three corners of the 150 m UTM image to retain its true orientation.
 const [x,y]=p.t.split('.')[0].split('-').map(Number)
 const corners=[[-75,75],[75,75],[-75,-75]].map(([dx,dy])=>
  mercatorToLngLat.forward(utm.forward([x+dx,y+dy])))
 for(const ring of p.rings?.length?p.rings:[p.poly]){
  const image=svgNode('image')
  image.setAttribute('href',(p.t.endsWith('.webp')?'vistas/':'entorno/')+p.t)
  image.setAttribute('width',1000)
  image.setAttribute('height',1000)
  const polygon=ring.trim().split(/\s+/).map(pair=>pair.split(',').join('px ')+'px').join(',')
  const mask=svgNode('g')
  mask.style.clipPath='polygon('+polygon+')'
  image.style.pointerEvents='visiblePainted'
  image.setAttribute('class','court')
  image.onclick=()=>openCard(p)
  mask.append(image)
  group.append(mask)
 }
 photoLayer.append(group)
 return {group,corners}
}
function positionPhotos(){
 const close=glMap.getZoom()>=15
 const visible=new Set()
 if(close){
  const bounds=glMap.getBounds()
  const sw=bounds.getSouthWest(),ne=bounds.getNorthEast()
  for(const p of result){
   if(p.tipo==='Punto')continue
   const [lng,lat]=glCoords(p)
   if(lng<sw.lng-.002||lng>ne.lng+.002||lat<sw.lat-.002||lat>ne.lat+.002)continue
   visible.add(p)
   if(!photos.has(p))photos.set(p,createPhoto(p))
   const {group,corners}=photos.get(p)
   if(glMap.getZoom()>=17)addOriginal(group,p)
   const [a,b,c]=corners.map(ll=>glMap.project(ll))
   group.setAttribute('transform','matrix('+[(b.x-a.x)/1000,(b.y-a.y)/1000,(c.x-a.x)/1000,(c.y-a.y)/1000,a.x,a.y].join(' ')+')')
  }
 }
 for(const [p,{group}] of photos)if(!visible.has(p)){group.remove();photos.delete(p)}
}
function drawMapbox(){
 const close=glMap.getZoom()>=15
 byId('mapHelp').textContent=archiveText(close?'Select a court to open its details. Points indicate locations without outlines.':'Select a point for details or zoom in to see the photographs.')
 positionPhotos()
 glMap.getSource('pistas-madrid')?.setData({type:'FeatureCollection',features:result
  .filter(p=>!close||p.tipo==='Punto').map(p=>({type:'Feature',properties:{n:p.n},
   geometry:{type:'Point',coordinates:glCoords(p)}}))})
}
function fitMapbox(){
 if(result.length){
  const bounds=new mapboxgl.LngLatBounds()
  result.forEach(p=>bounds.extend(glCoords(p)))
  glMap.fitBounds(bounds,{padding:32,maxZoom:18,duration:0})
 }
 drawMapbox()
}
function updateMapbox(){
 if(!glMap)return
 if(result.length===1||result.length&&!result.some(p=>glMap.getBounds().contains(glCoords(p))))fitMapbox()
 else drawMapbox()
}
function showMapbox(p){
 if(!glMap){
  const warning=byId('tileWarning')
  warning.textContent=archiveText('Mapbox could not be loaded. Check the connection and map style access.')
  if(!window.mapboxgl||!mapboxgl.supported()){
   warning.textContent=archiveText('Mapbox requires WebGL 2. Open the page in a browser with graphics acceleration.')
   warning.hidden=false
   return
  }
  glMap=new mapboxgl.Map({container:'streetMap',accessToken:token,
   style:'mapbox://styles/quiquenieto/cmrteufl100be01qkf9bc9dw4',
   center:[-3.7038,40.4168],zoom:11,minZoom:9,maxZoom:21,
   projection:'mercator',maxPitch:0,dragRotate:false,touchPitch:false,
   customAttribution:'Orthophotos © Madrid City Council and the Community of Madrid · PNOA / IGN'})
  glMap.touchZoomRotate.disableRotation()
  glMap.addControl(new mapboxgl.NavigationControl({showCompass:false}),'top-right')
  glMap.addControl(new mapboxgl.GeolocateControl({positionOptions:{enableHighAccuracy:true,timeout:10000},fitBoundsOptions:{maxZoom:15},trackUserLocation:true,showUserHeading:true}),'top-right')
  photoLayer=svgNode('svg')
  photoLayer.id='courtLayer'
  glMap.getCanvasContainer().append(photoLayer)
  glMap.on('error',()=>warning.hidden=false)
  glMap.on('move',positionPhotos)
  glMap.on('moveend',drawMapbox)
  glMap.on('load',()=>{
   warning.hidden=true
   glMap.addSource('pistas-madrid',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
   glMap.addLayer({id:'courts',type:'circle',source:'pistas-madrid',paint:{
    'circle-radius':['interpolate',['linear'],['zoom'],10,2,15,6],
    'circle-color':'#d2f354','circle-stroke-color':'#193e31','circle-stroke-width':1}})
   glMap.on('click','courts',e=>{
    const item=result.find(p=>p.n===e.features[0].properties.n)
    if(!item)return
    openCard(item)
   })
   drawMapbox()
  })
 }
 glMap.resize()
 if(p)glMap.jumpTo({center:glCoords(p),zoom:18})
 else updateMapbox()
 byId('ordering').scrollIntoView({block:'start'})
}

window.addEventListener('courtslanguagechange',()=>{if(glMap&&!panel.hidden) byId('mapHelp').textContent=archiveText(glMap.getZoom()>=15?'Select a court to open its details. Points indicate locations without outlines.':'Select a point for details or zoom in to see the photographs.')})
