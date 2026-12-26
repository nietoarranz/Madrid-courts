(() => {
  const I = window.courtsI18n
  const tr = I.t
  const D = window.atlasData
  const rows = D.records(window.pistasGalleryPhotos)
  const sports = D.group(rows,'sport'), colors = D.colors(rows)
  const total = rows.length
  const display = v => window.courtsCopy.label(v)
  const fmt = n => D.number.format(n)
  const displayCount = n => I.count(n, I.lang==='es-ES'?'pista':'court', I.lang==='es-ES'?'pistas':'courts')
  const pct = n => D.percent(total ? n/total : 0)
  const $ = id => document.getElementById(id)
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const link = (filters, content, title = '') => '<a href="'+esc(D.archive({...filters, ...(filters.sport ? {primary:'1'} : {})}))+'" title="'+esc(title)+'">'+content+'</a>'
  const swatch = hex => '<i class="swatch" aria-hidden="true" style="background:'+ (D.hexRGB(hex) ? hex : 'transparent') +'"></i>'
  const colorHex = new Map(colors.map(g => [g.name,g.hex]))
  const shades = ['#222222','#666666','#888888','#444444','#a1a1a1','#333333','#757575']
  const sportShade = new Map(sports.map((g,i) => [g.name,shades[i%shades.length]]))
  const shade = (key,name) => key === 'color' ? colorHex.get(name) || '#aaa' : sportShade.get(name) || '#777'
  $('total').textContent = fmt(total)
  let group = 'sport', districts = [], neighborhoods = [], city = null
  let dotGroups = [], dotLayout = null

  function canvasSize(canvas, width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.style.height = height+'px'
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr)
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr,0,0,dpr,0,0)
    return ctx
  }
  function drawDots() {
    const canvas = $('dots'), width = Math.max(1,canvas.clientWidth)
    const step = width < 600 ? 7 : 10
    const cols = Math.max(1,Math.floor((width-20)/step))
    const height = Math.max(50,Math.ceil(total/cols)*step+20)
    const ctx = canvasSize(canvas,width,height)
    let i=0
    dotLayout = { cols,step,width,groups:dotGroups }
    for (const g of dotGroups) {
      for (const row of g.items) {
        const x=10+(i%cols)*step+step/2, y=10+Math.floor(i/cols)*step+step/2
        ctx.fillStyle = group === 'color' && D.hexRGB(row.photo.hex) ? row.photo.hex : shade(group,g.name)
        ctx.beginPath(); ctx.arc(x,y,step*.32,0,Math.PI*2); ctx.fill(); i++
      }
    }
  }
  function renderDots() {
    dotGroups = D.group(rows,group)
    if (group === 'color') dotGroups = colors
    $('dot-legend').innerHTML = dotGroups.map(g => link({[group]:g.name},
      swatch(shade(group,g.name))+' '+esc(display(g.name))+' <b>'+fmt(g.count)+'</b> · '+pct(g.count),
      I.lang==='es-ES'?'Explorar '+display(g.name)+' en el catálogo':'Explore '+display(g.name)+' in the catalogue')).join('')
    $('dots').setAttribute('aria-label',I.lang==='es-ES' ? 'Censo de '+displayCount(total)+' por '+({sport:'deporte',color:'color',district:'distrito'}[group])+'. Explora los grupos en la leyenda.' : 'Census of '+displayCount(total)+' grouped by '+({sport:'sport',color:'colour',district:'district'}[group])+'. Explore groups using the legend.')
    drawDots()
  }
  function hitDot(e) {
    if (!dotLayout) return null
    const {cols,step,groups} = dotLayout, rect = $('dots').getBoundingClientRect()
    const col = Math.floor((e.clientX-rect.left-10)/step), row = Math.floor((e.clientY-rect.top-10)/step)
    if (col<0 || col>=cols || row<0) return null
    let index=row*cols+col
    for (const g of groups) { if (index<g.count) return g; index-=g.count }
    return null
  }
  $('dots').addEventListener('pointermove',e => {
    const g=hitDot(e); $('dots').title=g ? display(g.name)+' · '+fmt(g.count)+' · '+pct(g.count) : ''
    $('dots').style.cursor=g ? 'pointer' : 'default'
  })
  $('dots').addEventListener('click',e => { const g=hitDot(e); if(g) location.href=D.archive({[group]:g.name,...(group==='sport'?{primary:'1'}:{})}) })
  $('group-controls').addEventListener('click',e => {
    const key=e.target.dataset.group
    if (!key || e.target.disabled) return
    group=key
    for (const b of $('group-controls').children) b.setAttribute('aria-pressed',String(b.dataset.group===key))
    renderDots()
  })
  // Countable rungs follow Lieflat Lupi Basics F1, with a shared scale.
  function rungs(value,max) {
    const n=72, active=max ? value/max*n : 0
    let s=''
    for(let i=0;i<n;i++) {
      const ink=i<Math.ceil(active)
      s+='<path d="M'+(i*10+3)+' 3v18" stroke="'+(ink?'#222222':'#dddddd')+'" stroke-width="6"/>'
      if(ink && i%5===4) s+='<circle cx="'+(i*10+3)+'" cy="12" r="1.3" fill="#ffffff"/>'
    }
    return '<svg class="rungs" viewBox="0 0 720 24" preserveAspectRatio="none" aria-hidden="true">'+s+'</svg>'
  }
  function rankRow(name,value,max,label,filters) {
    return link(filters,'<span class="rank-name">'+esc(display(name))+'</span>'+rungs(value,max)+'<span class="rank-value">'+esc(label)+'</span>')
      .replace('<a ','<a class="rank-row" ')
  }
  function renderSportRank() {
  $('sport-rank').innerHTML = sports.map(g => rankRow(g.name,g.count,sports[0]?.count || 0,fmt(g.count)+' · '+pct(g.count),{sport:g.name})).join('')
  }
  renderSportRank()

  function drawFingerprint() {
    const canvas=$('fingerprint'), width=Math.max(1,canvas.clientWidth), height=110
    const ctx=canvasSize(canvas,width,height)
    let i=0
    for (const g of colors) for (const r of [...g.items].sort((a,b) => {
      const x=D.hue(a.photo.hex), y=D.hue(b.photo.hex)
      return x[0]-y[0] || x[1]-y[1] || x[2]-y[2] || x[3]-y[3]
    })) {
      const x=i++*width/Math.max(1,total)
      ctx.fillStyle=D.hexRGB(r.photo.hex) ? r.photo.hex : g.hex || '#aaa'
      ctx.fillRect(x,0,Math.max(.4,width/Math.max(1,total)*.84),height)
    }
  }
  function renderColorLegend() {
  $('color-legend').innerHTML = colors.map(g => link({color:g.name},
    swatch(g.hex)+' '+esc(display(g.name))+(I.lang==='es-ES'?' · HEX medio ':' · Mean HEX ')+esc(g.hex || tr('noData'))+' · '+fmt(g.count)+' · '+pct(g.count),
    I.lang==='es-ES'?'Tono medio de la categoría registrada':'Mean tone of the recorded category')).join('')
  }
  renderColorLegend()

  const combo = D.combinations(rows)
  const counts = new Map(combo.map(g => [JSON.stringify([g.sport,g.color]),g.count]))
  const count = (s,c) => counts.get(JSON.stringify([s,c])) || 0
  function stackedBar(items, key, all, sport) {
    const m = new Map(items.map(g=>[g.name,g.count]))
    const sum = items.reduce((a,g)=>a+g.count,0)
    return '<div class="stack-bar">'+all.map(g => {
      const n=m.get(g.name)||0
      if (!n) return ''
      const title=display(g.name)+' · '+fmt(n)+' · '+D.percent(n/sum)
      const style='width:'+(100*n/sum)+'%;background:'+shade(key,g.name)
      return sport ? '<a href="'+esc(D.archive({sport,color:g.name,primary:'1'}))+'" style="'+style+'" title="'+esc(title)+'" aria-label="'+esc(display(sport)+' · '+title)+'"></a>' :
        '<span style="'+style+'" title="'+esc(title)+'"></span>'
    }).join('')+'</div>'
  }
  function renderStacked() {
  $('stacked').innerHTML=sports.map(s => {
    const parts=colors.map(c=>({name:c.name,count:count(s.name,c.name)}))
    return '<div class="stack-row"><span class="stack-label">'+esc(display(s.name))+'</span>'+stackedBar(parts,'color',colors,s.name)+'</div>'
  }).join('')
  }
  renderStacked()

  let touchedSegment=null
  for (const event of ['pointerover','focusin']) $('stacked').addEventListener(event,e=>{
    const a=e.target.closest('a')
    if(a) $('stack-readout').textContent=a.getAttribute('aria-label')
  })
  $('stacked').addEventListener('pointerdown',e=>{if(e.pointerType==='touch') touchedSegment=e.target.closest('a')})
  $('stacked').addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(a && touchedSegment===a && a.dataset.preview!=='true') {
      e.preventDefault()
      for(const other of $('stacked').querySelectorAll('[data-preview]')) delete other.dataset.preview
      a.dataset.preview='true'
      $('stack-readout').textContent=a.getAttribute('aria-label')
    }
    touchedSegment=null
  })
  function renderStackLegend() {
  $('stack-legend').innerHTML=colors.map(g=>link({color:g.name},swatch(g.hex)+' '+esc(display(g.name)))).join('')
  }
  renderStackLegend()

  const maxCombo=Math.max(1,...combo.map(g=>g.count))
  function renderMatrix() {
  $('matrix').innerHTML='<table class="matrix-table"><thead><tr><th>'+tr('sport')+'</th>'+colors.map(c=>'<th scope="col">'+swatch(c.hex)+'<br>'+esc(display(c.name))+'</th>').join('')+'</tr></thead><tbody>'+
    sports.map(s=>'<tr><th scope="row">'+esc(display(s.name))+'</th>'+colors.map(c=>{
      const n=count(s.name,c.name), label=display(s.name)+' · '+display(c.name)+' · '+fmt(n)+' · '+pct(n)
      return '<td>'+(n ? '<a class="bubble-link" href="'+esc(D.archive({sport:s.name,color:c.name,primary:'1'}))+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"><i class="bubble" style="width:'+(36*Math.sqrt(n/maxCombo))+'px;height:'+(36*Math.sqrt(n/maxCombo))+'px"></i></a>' : '')+'</td>'
    }).join('')+'</tr>').join('')+'</tbody></table>'

  }
  renderMatrix()

  const distanceRows=rows.filter(r=>r.coord).map(r=>({sport:r.sport,km:D.distance(r.coord)}))
  const maxKm=Math.max(0,...distanceRows.map(r=>r.km))
  // Retain every valid coordinate, with one-kilometre intervals.
  const bins=Math.floor(maxKm)+1
  $('distance-sport').innerHTML='<option value="">'+tr('allSports')+'</option>'+sports.map(s=>'<option value="'+esc(s.name)+'">'+esc(display(s.name))+'</option>').join('')
  function histogram() {
    const sport=$('distance-sport').value, data=Array(bins).fill(0)
    for (const r of distanceRows) if (!sport || r.sport===sport) data[Math.floor(r.km)]++
    const max=Math.max(1,...data), width=Math.max(480,bins*18+58), h=220, plot=165, left=42, bw=(width-left-12)/bins
    let marks='<path d="M'+left+' 12V177H'+(width-12)+'" fill="none" stroke="#777"/>'
    data.forEach((v,i)=>{
      const bh=v/max*(plot-8), x=left+i*bw
      marks+='<rect x="'+(x+2)+'" y="'+(177-bh)+'" width="'+Math.max(1,bw-4)+'" height="'+bh+'" fill="#222222"><title>'+i+'–'+(i+1)+' km · '+displayCount(v)+'</title></rect>'
      if(i%Math.max(1,Math.ceil(bins/12))===0) marks+='<text x="'+x+'" y="194">'+i+'</text>'
    })
    marks+='<text x="2" y="16">'+fmt(max)+'</text><text x="20" y="178">0</text><text x="'+(width-65)+'" y="214">km</text>'
    const description=(I.lang==='es-ES'?'Histograma de distancias en kilómetros. ':'Distance histogram in kilometres. ')+data.map((n,i)=>fmt(i)+(I.lang==='es-ES'?' a ':' to ')+fmt(i+1)+' km: '+fmt(n)).join('; ')
    $('distance-chart').innerHTML='<svg class="histogram" viewBox="0 0 '+width+' '+h+'" role="img" aria-label="'+esc(description)+'">'+marks+'</svg>'
  }
  $('distance-sport').addEventListener('change',histogram)
  histogram()
  // One representative image per rare combination. Relative frequency breaks ties.
  const sportCounts=new Map(sports.map(s=>[s.name,s.count]))
  const rare=[...combo].sort((a,b)=>a.count-b.count || a.count/sportCounts.get(a.sport)-b.count/sportCounts.get(b.sport)).slice(0,12)
  function renderRare() {
  $('rare').innerHTML=rare.map(g=>{
    const p=g.items[0].photo
    return '<article class="rare-cell"><a href="'+esc(D.archive({court:p.n}))+'"><img loading="lazy" decoding="async" src="mini/'+encodeURIComponent(p.n)+'.webp" alt="'+(I.lang==='es-ES'?'Vista aérea de ':'Aerial view of ')+esc(display(g.sport))+' · '+esc(display(g.color))+'"><h4>'+esc(display(g.sport))+' / '+esc(display(g.color))+'</h4><p>'+displayCount(g.count)+(I.lang==='es-ES'?'<br>En toda la colección: ':'<br>Across the collection: ')+pct(g.count)+(I.lang==='es-ES'?'<br>Dentro de este deporte: ':'<br>Within this sport: ')+D.percent(g.count/sportCounts.get(g.sport))+'</p></a>'+link({sport:g.sport,color:g.color,primary:'1'},I.lang==='es-ES'?'Explorar combinación ↗':'Explore combination ↗')+'</article>'
  }).join('')
  }
  renderRare()


  let metric='count', distribution='sport', population=null
  function renderDistricts() {
    const data=districts.map(f=>{
      const name=f.properties.NOMBRE, items=rows.filter(r=>r.district===name)
      return {name,items,count:items.length,area:Number(f.properties.Shape__Area)/1e6,pop:population?.districts[f.properties.COD_DIS]}
    })
    const val=d=>metric==='area' ? d.count/d.area : metric==='population' ? d.count/d.pop*10000 : d.count
    const ranked=data.filter(d=>Number.isFinite(val(d))).sort((a,b)=>val(b)-val(a))
    const max=Math.max(1,...ranked.map(val))
    $('district-rank').innerHTML=ranked.map(d=>rankRow(d.name,val(d),max,
      metric==='area' || metric==='population' ? I.number(val(d),{maximumFractionDigits:2})+(metric==='area' ? ' / km²' : I.lang==='es-ES'?' / 10.000 habitantes':' / 10,000 residents') : fmt(d.count)+' · '+pct(d.count),{district:d.name})).join('')
    const select=$('neighborhood-district')
    const previous=select.value
    if (!select.options.length) {
      select.innerHTML=data.map(d=>'<option>'+esc(display(d.name))+'</option>').join('')
    } else select.value=previous
    renderNeighborhoods()
    const keys=distribution==='sport' ? sports : colors
    $('district-small').innerHTML=data.sort((a,b)=>a.name.localeCompare(b.name,'en-GB')).map(d=>{
      const parts=keys.map(k=>({name:k.name,count:d.items.filter(r=>r[distribution]===k.name).length}))
      return '<article class="small-cell"><h4>'+esc(display(d.name))+'</h4>'+stackedBar(parts,distribution,keys,null)+'<p>'+displayCount(d.count)+'</p></article>'
    }).join('')
    $('district-key').innerHTML=keys.map(k=>link({[distribution]:k.name},swatch(shade(distribution,k.name))+' '+esc(display(k.name)))).join('')
  }
  function renderNeighborhoods() {
    const district=$('neighborhood-district').value
    const names=neighborhoods.filter(f=>f.properties.NOMDIS===district).map(f=>({
      name:f.properties.NOMBRE, count:rows.filter(r=>r.neighborhood===f.properties.NOMBRE && r.district===district).length
    })).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'en-GB'))
    const max=Math.max(1,...names.map(n=>n.count))
    $('neighborhood-rank').innerHTML=names.map(n=>rankRow(n.name,n.count,max,displayCount(n.count),{district,neighborhood:n.name})).join('')
  }
  $('neighborhood-district').addEventListener('change',renderNeighborhoods)
  D.metadata().then(data=>{
    population=data.population
    $('metric-controls').querySelector('[data-metric="population"]').disabled=false
    if(districts.length) renderDistricts()
  }).catch(()=>{})
  function bindSwitch(id,attr,callback) {
    $(id).addEventListener('click',e=>{
      const value=e.target.dataset[attr]
      if (!value) return
      for(const b of $(id).children) b.setAttribute('aria-pressed',String(b.dataset[attr]===value))
      callback(value); if(districts.length) renderDistricts()
    })
  }
  bindSwitch('metric-controls','metric',v=>metric=v)
  bindSwitch('district-controls','distribution',v=>distribution=v)

  let mapsDrawn=false
  function spatialMaps() {
    mapsDrawn=true
    // Local equirectangular projection, longitude scaled at Madrid's latitude.
    const allPoints=D.polygons(city.features[0].geometry).flat(2)
    const cos=Math.cos(40.41694*Math.PI/180)
    const xs=allPoints.map(p=>p[0]*cos), ys=allPoints.map(p=>p[1])
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys)
    const scale=Math.min(284/(maxX-minX),284/(maxY-minY))
    const project=([lon,lat])=>[150+(lon*cos-(minX+maxX)/2)*scale,150-(lat-(minY+maxY)/2)*scale]
    const path=D.polygons(city.features[0].geometry).map(rings=>rings.map(ring=>ring.map((p,i)=>{
      const [x,y]=project(p); return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
    }).join('')+'Z').join('')).join('')
    // Reuse a single outline definition across maps.
    const defs=document.createElementNS('http://www.w3.org/2000/svg','svg')
    defs.setAttribute('width','0'); defs.setAttribute('height','0'); defs.style.position='absolute'
    defs.innerHTML='<defs><path id="city-outline" d="'+path+'"/></defs>'
    document.getElementById('city-outline')?.closest('svg')?.remove()
    document.body.appendChild(defs)
    const mapGroups=[{name:I.lang==='es-ES'?'Todas las pistas':'All courts',items:rows},...sports]
    $('maps').innerHTML=mapGroups.map(g=>'<article class="map-cell"><h4>'+esc(display(g.name))+'</h4><svg viewBox="0 0 300 300" role="img" aria-label="'+esc(display(g.name))+(I.lang==='es-ES'?' en Madrid':' in Madrid')+'"><use href="#city-outline" fill="none" stroke="#777777" stroke-width="1"/>'+
      g.items.filter(r=>r.coord).map(r=>{
        const [x,y]=project([r.coord[1],r.coord[0]])
        return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="1.25" fill="#222222"/>'
      }).join('')+'</svg><p>'+displayCount(g.items.filter(r=>r.location==='inside').length)+(I.lang==='es-ES'?' dentro de la ciudad':' within the city')+'</p></article>').join('')
  }
  const compositeSelect=$('composite-sport')
  let composites=[]
  function showComposite() {
    const item=composites.find(c=>c.sport===compositeSelect.value)
    if (!item) return
    const img=$('composite-image')
    if (img.getAttribute('src') !== 'atlas-data/composites/'+item.file) img.src='atlas-data/composites/'+item.file
    img.alt=(I.lang==='es-ES'?'Composición de ':'Composite of ')+displayCount(item.count)+(I.lang==='es-ES'?' de ':' for ')+display(item.sport)
    $('composite-caption').textContent=display(item.sport)+' / '+I.count(item.count,I.lang==='es-ES'?'polígono alineado':'aligned polygon',I.lang==='es-ES'?'polígonos alineados':'aligned polygons')+(I.lang==='es-ES'?' · catálogo publicado':' · published catalogue')
  }
  compositeSelect.addEventListener('change',showComposite)
  function loadComposites() {
    D.metadata().then(data=>{
      composites=[...data.composites].sort((a,b)=>b.count-a.count)
      compositeSelect.innerHTML=composites.map(c=>'<option value="'+esc(c.sport)+'">'+esc(display(c.sport))+'</option>').join('')
      showComposite()
    }).catch(()=>{$('composite-caption').textContent=I.lang==='es-ES'?'No se han podido cargar las composiciones.':'Composites could not be loaded.'})
  }
  const orientationSelect=$('orientation-sport')
  orientationSelect.innerHTML='<option value="">'+tr('allSports')+'</option>'+sports.map(s=>'<option value="'+esc(s.name)+'">'+esc(display(s.name))+'</option>').join('')
  let measurements=null
  function orientation() {
    if (!measurements) return
    const sport=orientationSelect.value
    const measured=rows.filter(r=>!sport || r.sport===sport).map(r=>({row:r,m:measurements[r.photo.id]})).filter(x=>x.m)
    const valid=measured.filter(x=>x.m[2]!==null)
    const bins=Array(18).fill(0)
    for (const x of valid) bins[Math.floor((x.m[2]%180)/10)]++
    const max=Math.max(1,...bins)
    const point=(angle,r)=>[150+Math.sin(angle*Math.PI/180)*r,150-Math.cos(angle*Math.PI/180)*r]
    let marks=''
    bins.forEach((n,i)=>{
      const angle=i*10+5, a=point(angle,26), b=point(angle,26+100*n/max)
      marks+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#222222" stroke-width="4"><title>'+i*10+'–'+(i*10+10)+'° · '+fmt(n)+'</title></line>'
    })
    $('orientation-chart').innerHTML='<svg class="compass" viewBox="0 0 310 300" role="img" aria-label="'+esc(bins.map((n,i)=>fmt(i*10)+(I.lang==='es-ES'?' a ':' to ')+fmt(i*10+10)+(I.lang==='es-ES'?' grados: ':' degrees: ')+fmt(n)).join('; '))+'"><path d="M150 24V276 M150 150H280" stroke="#aaaaaa" fill="none"/>'+marks+'<g font-size="12" class="compass-labels" fill="#191a18"><text x="145" y="16">N</text><text x="285" y="154">E</text><text x="145" y="294">S</text></g></svg>'
    $('geometry-summary').textContent=I.lang==='es-ES'?fmt(valid.length)+' ejes válidos · '+fmt(measured.length)+' polígonos medidos. Se omiten los ejes de polígonos casi cuadrados (proporción inferior a 1,1).':fmt(valid.length)+' valid axes · '+fmt(measured.length)+' polygons measured. Axes of near-square polygons (ratio below 1.1) are omitted.'
    const median=a=>{a.sort((x,y)=>x-y);return a.length ? (a[(a.length-1)>>1]+a[a.length>>1])/2 : null}
    const groups=sport ? [sports.find(s=>s.name===sport)] : sports
    $('geometry-table').innerHTML='<table class="matrix-table"><thead><tr><th>'+tr('sport')+'</th><th>'+(I.lang==='es-ES'?'Polígonos':'Polygons')+'</th><th>'+(I.lang==='es-ES'?'Área mediana (m²)':'Median area (m²)')+'</th><th>'+(I.lang==='es-ES'?'Proporción mediana':'Median ratio')+'</th></tr></thead><tbody>'+groups.filter(Boolean).map(g=>{
      const ms=measured.filter(x=>x.row.sport===g.name).map(x=>x.m)
      const a=median(ms.map(m=>m[0])), b=median(ms.map(m=>m[1]))
      return '<tr><th>'+esc(display(g.name))+'</th><td>'+fmt(ms.length)+'</td><td>'+(a===null?'—':I.number(a,{maximumFractionDigits:1}))+'</td><td>'+(b===null?'—':I.number(b))+'</td></tr>'
    }).join('')+'</tbody></table>'
  }
  orientationSelect.addEventListener('change',orientation)
  function loadGeometry() {
    D.metadata().then(data=>{measurements=data.geometry;orientation()})
      .catch(()=>{$('geometry-summary').textContent=I.lang==='es-ES'?'No se han podido cargar las medidas geométricas.':'Geometry measurements could not be loaded.'})
  }
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();loadGeometry()}
    },{rootMargin:'400px'})
    observer.observe(orientationSelect)
    const compositeObserver=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){compositeObserver.disconnect();loadComposites()}
    },{rootMargin:'400px'})
    compositeObserver.observe(compositeSelect)
  } else { loadGeometry(); loadComposites() }
  renderDots()
  drawFingerprint()
  const resize=()=>{drawDots();drawFingerprint()}
  if ('ResizeObserver' in window) {
    let last=0
    new ResizeObserver(entries=>{
      const w=entries[0].contentRect.width
      if(w!==last){last=w;resize()}
    }).observe($('dots'))
  } else window.addEventListener('resize',resize)
  function renderGeoStatus() {
    if (!city) return
    const outside=rows.filter(r=>r.location==='outside').length
    const invalid=rows.filter(r=>r.location==='invalid').length
    const unassigned=rows.filter(r=>r.location==='inside' && !r.district).length
    $('geo-status').textContent=I.lang==='es-ES'
      ? displayCount(total-outside-invalid)+' en la ciudad · '+displayCount(outside)+' fuera · '+displayCount(invalid)+' sin coordenadas válidas · '+displayCount(unassigned)+' sin distrito dentro de la ciudad'
      : displayCount(total-outside-invalid)+' within the city · '+displayCount(outside)+' outside · '+displayCount(invalid)+' without valid coordinates · '+displayCount(unassigned)+' without a district inside the city'
  }
  D.geo().then(([d,n,c])=>{
    districts=d.features; neighborhoods=n.features; city=c
    D.locate(rows,d,n,c)
    const outside=rows.filter(r=>r.location==='outside').length
    const invalid=rows.filter(r=>r.location==='invalid').length
    const unassigned=rows.filter(r=>r.location==='inside' && !r.district).length
    renderGeoStatus()
    $('group-controls').querySelector('[data-group="district"]').disabled=false
    renderDistricts()
    if ('IntersectionObserver' in window) {
      const mapsObserver=new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)){mapsObserver.disconnect();spatialMaps()}
      },{rootMargin:'500px'})
      mapsObserver.observe($('maps'))
    } else spatialMaps()
  }).catch(error=>{
    console.error(error)
    $('geo-status').textContent=I.lang==='es-ES'?'No se han podido cargar los límites de la ciudad. Los gráficos de distritos y los mapas no están disponibles.':'City boundaries could not be loaded. District charts and maps are unavailable.'
  })
  window.addEventListener('courtslanguagechange',()=>{
    $('total').textContent=fmt(total)
    renderDots(); renderSportRank(); renderColorLegend(); renderStacked(); renderStackLegend(); renderMatrix()
    // Keep the existing photographs mounted when changing the editorial language.
    Array.from($('rare').children).forEach((article,i)=>{
      const g=rare[i], img=article.querySelector('img')
      img.alt=(I.lang==='es-ES'?'Vista aérea de ':'Aerial view of ')+display(g.sport)+' · '+display(g.color)
      article.querySelector('h4').textContent=display(g.sport)+' / '+display(g.color)
      article.querySelector('p').innerHTML=displayCount(g.count)+'<br>'+(I.lang==='es-ES'?'En toda la colección: ':'Across the collection: ')+pct(g.count)+'<br>'+(I.lang==='es-ES'?'Dentro de este deporte: ':'Within this sport: ')+D.percent(g.count/sportCounts.get(g.sport))
      article.lastElementChild.textContent=I.lang==='es-ES'?'Explorar combinación ↗':'Explore combination ↗'
    })
    for (const select of [$('distance-sport'),orientationSelect,compositeSelect]) {
      for (const option of select.options) {
        const value=option.value
        option.textContent=value ? display(value) : tr('allSports')
      }
    }
    histogram(); orientation(); showComposite(); renderGeoStatus()
    if(districts.length) renderDistricts()
    if(mapsDrawn) spatialMaps()
    $('stack-readout').textContent=window.statsCopy.t('segment')
  })
})()
