const controls=[]
const publicSettings=catalog.load()
const publicCaptures=catalog.records(publicSettings).filter(record=>!record.hidden).map(record=>record.data)
const fields=catalog.fields
const numberFormat={format:n=>window.courtsI18n.number(n)}
const archiveText=key=>window.archiveCopy.label(key)
const isSpanish=()=>window.courtsI18n.lang==='es-ES'
function refreshIntro(){
 document.getElementById('intro').textContent=isSpanish()
  ? numberFormat.format(publicCaptures.length)+' pistas deportivas fotografiadas desde arriba. Selecciona una para ver su entorno.'
  : numberFormat.format(publicCaptures.length)+' sports courts photographed from above. Select one to view its surroundings.'
}
refreshIntro()
const order=document.getElementById('order')
const direction=document.getElementById('direction')
const collator=new Intl.Collator('en-GB',{numeric:true})
let descending=false
for(const [key,label] of Object.entries({number:'Court number',...fields})){
 order.add(new Option(archiveText(label),key))
}
order.onchange=()=>{descending=false;render()}
direction.onclick=()=>{descending=!descending;render()}
function compareTracks(a,b){
 const key=order.value
 const x=key==='sp'?a.sp.join(' · '):a[key]
 const y=key==='sp'?b.sp.join(' · '):b[key]
 if((x==='Sin datos')!==(y==='Sin datos'))return x==='Sin datos'?1:-1
 return collator.compare(x,y)*(descending?-1:1)||Number(a.number)-Number(b.number)
}
for(const [key,label] of Object.entries(fields)){
 const el=document.createElement('select')
 el.setAttribute('aria-label',label)
 el.add(new Option(key==='sp'?window.courtsI18n.t('allSports'):archiveText(label),''))
 for(const [value,total] of catalog.options(publicCaptures,key)){
  el.add(new Option(key==='sp'?courtsCopy.label(value)+' ('+total+')':archiveText(label)+' · '+courtsCopy.label(value),value))
 }
 el.onchange=render
 filters.insertBefore(el,numero)
 controls.push({key,el})
}
numero.oninput=render
reset.onclick=()=>{numero.value='';controls.forEach(({el})=>el.value='');render()}
const portada=[1,1138,1004,1557,942,888,27,996,988,970,1000,911,2126,921,419,894,905,1013,81,1063]
const visibleById=new Map(publicCaptures.map(p=>[Number(p.n),p]))
const mix=[...portada.map(id=>visibleById.get(id)).filter(Boolean),...publicCaptures.filter(p=>!portada.includes(+p.n)).sort((a,b)=>(Number(a.n)*1789%4627)-(Number(b.n)*1789%4627))]
let result=[],limit=0
function render(){
 controls.forEach(({el})=>el.classList.toggle('active',!!el.value))
 const q=numero.value.trim()
 const selected=controls.map(({el,key})=>[key,el.value])
 result=(controls[0].el.value?publicCaptures:mix).filter(p=>catalog.matches(p,q,selected))
 direction.hidden=!order.value
 direction.textContent=descending?'↓ '+archiveText('Descending'):'↑ '+archiveText('Ascending')
 if(order.value)result.sort(compareTracks)
 grid.replaceChildren()
 count.value=numberFormat.format(result.length)+' / '+numberFormat.format(publicCaptures.length)+(isSpanish()?' fotografías':' photographs')
 tip.textContent=archiveText(({'Por verificar':catalog.verificationReason,'Recinto':'One outline covers several courts or a large area. The photo shows its centre.','Cubierta':'The roof obscures the playing surface.','Multideporte':'OpenStreetMap records several uses or a multi-sport court.','Punto':'OpenStreetMap has no outline. The image shows the area around the point.'})[controls[1].el.value]||'')
 empty.hidden=!!result.length
 limit=0
 appendPage()
 document.dispatchEvent(new Event('resultsChanged'))
}
function appendPage(){
 const end=Math.min(result.length,limit+100)
 for(;limit<end;limit++){
 const p=result[limit],btn=document.createElement('button')
 const image=document.createElement('img'),caption=document.createElement('figcaption')
 const swatch=document.createElement('span'),sport=document.createElement('div')
 image.loading='lazy'
 image.decoding='async'
 image.src='mini/'+p.n+'.webp'
 image.alt=p.sp.map(courtsCopy.label).join(', ')+' · '+p.number
 swatch.style.backgroundColor=p.hex
 swatch.title=courtsCopy.label(p.color)
 caption.append(p.number,swatch)
 sport.className='sport'
 sport.textContent=p.sp.map(courtsCopy.label).join(' · ')
 btn.append(image,caption,sport)
 btn.onclick=()=>openCard(p,image)
 grid.append(btn)
 }
 more.hidden=limit>=result.length
 more.textContent=isSpanish()?'Ver '+numberFormat.format(Math.min(100,result.length-limit))+' más':'View '+numberFormat.format(Math.min(100,result.length-limit))+' more'
}
more.onclick=appendPage
function displayFields(id,entries){
 const list=document.getElementById(id)
 list.replaceChildren()
 for(const [label,value] of entries){
  const row=document.createElement('div')
  const term=document.createElement('dt')
  const description=document.createElement('dd')
  term.textContent=archiveText(label)
  description.textContent=Array.isArray(value)?value.join(' · '):value
  row.append(term,description)
  list.append(row)
 }
}
function openCard(p,preview){
 const attrs=catalog.attributes(p,publicSettings)
 const address=[attrs['addr:street'],attrs['addr:housenumber'],attrs['addr:postcode'],attrs['addr:city']].filter(Boolean).join(', ')
 const fields=[
  ['Sport',p.sp.map(courtsCopy.label)],['Type',courtsCopy.label(p.tipo)],['Surface',courtsCopy.label(p.s)],['Colour',courtsCopy.label(p.color)+' · '+p.hex],
  ['Lighting',courtsCopy.label(p.l)],['Access',courtsCopy.label(p.a)],['Photo year',p.year],['Resolution',numberFormat.format(p.cm)+' cm/pixel'],
  ['Coordinates'+(p.tipo==='Punto'?' (approximate)':''),p.coord.replace(',',', ')]
 ]
 if(address)fields.push(['Address',address])
 displayFields('courtFields',fields)
 const chip=document.createElement('span')
 chip.id='chip'
 chip.style.background=p.hex
 document.querySelector('#courtFields div:nth-child(4) dd').prepend(chip,' ')
 document.getElementById('metadata').open=false
 const raw={...attrs,...p}
 delete raw.imageGeometryEdited
 displayFields('rawFields',Object.entries(raw).map(([key,value])=>[catalog.labels[key] || ({n:'Capture number',name:'Name','addr:street':'Street','addr:housenumber':'Street number','addr:postcode':'Postcode','addr:city':'City'})[key] || key, Array.isArray(value)?value: value ?? window.courtsI18n.t('noData')]))

 document.getElementById('locate').onclick=()=>{detail.close();showMap(p)}
 heading.textContent=(attrs.name||archiveText('Court'))+' / '+p.number
 download.href=window.courtDetailPhoto.hd(p.n)
 window.courtDetailPhoto.render(photo,p.n,preview)
 photo.alt=window.courtsI18n.t('aerial')+' · '+p.sp.map(courtsCopy.label).join(', ')+' '+p.number
 download.download='Madrid-'+p.number+'.webp'
 area.setAttribute('href',(p.t.endsWith('.webp')?'vistas/':'entorno/')+p.t)
 outline.setAttribute('points',p.tipo==='Punto'?'':p.rings?.length?p.rings[0]:p.poly)
 extra.setAttribute('points',p.tipo==='Punto'?'':p.rings?.[1]||'')
 third.setAttribute('points',p.tipo==='Punto'?'':p.rings?.[2]||'')
 marker.setAttribute('r',p.tipo==='Punto'?21:0)
 if(p.tipo==='Punto'){
 const points=p.poly.trim().split(/\s+/).map(pair=>pair.split(',').map(Number))
 const [x,y]=[0,1].map(axis=>{
  const values=points.map(point=>point[axis])
  return (Math.min(...values)+Math.max(...values))/2
 })
 marker.setAttribute('cx',x);marker.setAttribute('cy',y)
 }
 maps.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.coord)
 osm.href='https://www.openstreetmap.org/'+p.id
 credit.textContent=archiveText(({'2024':'Madrid City Council · 2024','2025':'Community of Madrid · 2025','IGN':'PNOA / IGN'})[p.year]||p.year)
 credit.textContent+=' · '+archiveText('Surrounding imagery PNOA / IGN')
 document.getElementById('photos').classList.remove('expanded')
 zoom.setAttribute('aria-pressed','false')
 detail.showModal();detail.scrollTop=0
}
render()
zoom.onclick=()=>{
 const big=document.getElementById('photos').classList.toggle('expanded')
 zoom.setAttribute('aria-pressed',String(big))
 detail.scrollTop=0
}

window.addEventListener('courtslanguagechange',()=>{
 refreshIntro()
 order.options[0].textContent=archiveText('Original order')
 for(const option of Array.from(order.options).slice(1)) option.textContent=archiveText(fields[option.value] || 'Court number field')
 for(const {key,el} of controls){
  const label=archiveText(fields[key])
  el.setAttribute('aria-label',label)
  el.options[0].textContent=key==='sp'?window.courtsI18n.t('allSports'):label
  const counts=new Map(catalog.options(publicCaptures,key))
  for(const option of Array.from(el.options).slice(1)) option.textContent=(key==='sp'?'':label+' · ')+courtsCopy.label(option.value)+(key==='sp'?' ('+numberFormat.format(counts.get(option.value)||0)+')':'')
 }
 direction.textContent=descending?'↓ '+archiveText('Descending'):'↑ '+archiveText('Ascending')
 count.value=numberFormat.format(result.length)+' / '+numberFormat.format(publicCaptures.length)+(isSpanish()?' fotografías':' photographs')
 more.textContent=isSpanish()?'Ver '+numberFormat.format(Math.min(100,result.length-limit))+' más':'View '+numberFormat.format(Math.min(100,result.length-limit))+' more'
 for(const btn of grid.children){
  const p=visibleById.get(Number(btn.querySelector('figcaption').firstChild.textContent))
  if(p){
   btn.querySelector('.sport').textContent=p.sp.map(courtsCopy.label).join(' · ')
   btn.querySelector('img').alt=p.sp.map(courtsCopy.label).join(', ')+' · '+p.number
   btn.querySelector('span').title=courtsCopy.label(p.color)
  }
 }
 if(tip.textContent) tip.textContent=archiveText(tip.textContent)
})
