(() => {
  const I = window.courtsI18n
  const tr = I.t
  const D = window.atlasData
  const sprites = window.courtPreviews
  const rows = D.records(window.pistasGalleryPhotos)
  const sports = D.group(rows,'sport'), colors = D.colors(rows)
  const total = rows.length
  const display = v => window.courtsCopy.label(v)
  const fmt = n => D.number.format(n)
  const displayCount = n => I.count(n, I.lang==='es-ES'?'pista':'court', I.lang==='es-ES'?'pistas':'courts')
  const pct = n => D.percent(total ? n/total : 0)
  const $ = id => document.getElementById(id)
  const desktopClicks = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 801px)')
  function mapHash(points) {
    const header = document.querySelector('.app-header')?.offsetHeight || 60
    const footer = document.querySelector('.stats-footer')?.offsetHeight || 60
    return D.mapCamera(points || [],window.innerWidth,window.innerHeight-header-footer)
  }
  function areaPoints(district, neighborhood) {
    const feature = neighborhood
      ? neighborhoods.find(f=>f.properties.NOMDIS===district && f.properties.NOMBRE===neighborhood)
      : districts.find(f=>f.properties.NOMBRE===district)
    return feature ? D.polygons(feature.geometry).flat(2) : []
  }
  const courtPoints = items => items.filter(r=>r.coord).map(r=>[r.coord[1],r.coord[0]])
  function openFiltered(view, filters, points) {
    const query = new URLSearchParams(Object.entries(filters).filter(([,value]) => value))
    if (filters.sport) query.set('primary','1')
    location.href = (view === 'grid' ? 'explorar.html' : 'mapa-fotos.html') + (query.size ? '?' + query : '') + (view === 'map' ? mapHash(points) : '')
  }
  let detailDialog = null
  function openCourt(row) {
    if (!row) return
    const photo = row.photo
    hideDotPreview()
    hideStackPreview()
    if (!detailDialog) {
      detailDialog = document.createElement('dialog')
      detailDialog.className = 'photo-details'
      detailDialog.setAttribute('aria-labelledby','stats-detail-title')
      document.body.append(detailDialog)
      detailDialog.addEventListener('click', event => {
        if (event.target !== detailDialog) return
        const rect = detailDialog.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) detailDialog.close()
      })
    }
    const label = key => esc(I.t(key))
    const coordinates = row.coord?.join(', ')
    const mapQuery = new URLSearchParams({court:photo.n})
    const googleQuery = new URLSearchParams({api:'1',map_action:'map',center:photo.coord || '',zoom:'19',basemap:'satellite'})
    detailDialog.innerHTML = '<div class="detail-layout"><header class="detail-heading"><h2 id="stats-detail-title">'+esc(photo.number || photo.n)+'</h2><button class="detail-close" type="button">'+label('close')+'</button></header>'+
      '<img class="detail-photo" alt="'+label('aerial')+'">'+
      '<dl class="detail-metadata"><div><dt>'+label('sport')+'</dt><dd>'+esc(photo.sp.map(display).join(' · ') || I.t('noData'))+'</dd></div>'+
      '<div><dt>'+label('colour')+'</dt><dd class="detail-color">'+swatch(photo.hex)+' '+esc(display(photo.color))+' '+esc(photo.hex || '')+'</dd></div>'+
      '<div><dt>'+label('year')+'</dt><dd>'+esc(photo.year || I.t('noData'))+'</dd></div>'+
      '<div><dt>'+label('coordinates')+'</dt><dd>'+(coordinates ? '<button class="detail-coordinates" type="button" title="'+label('copyCoordinates')+'">'+esc(coordinates)+'</button><span class="detail-copy-status" role="status"></span>' : label('noData'))+'</dd></div></dl>'+
      (coordinates ? '<div class="detail-actions"><a class="detail-action detail-action-primary" href="mapa-fotos.html?'+esc(mapQuery.toString())+'">'+label('viewMap')+' →</a><a class="detail-action" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/@?'+esc(googleQuery.toString())+'">'+label('openGoogleMaps')+' ↗</a></div>' : '')+'</div>'
    detailDialog.querySelector('.detail-close').onclick = () => detailDialog.close()
    const copy = detailDialog.querySelector('.detail-coordinates')
    if (copy) copy.onclick = async () => {
      let status
      try { await navigator.clipboard.writeText(coordinates); status = 'coordinatesCopied' }
      catch { status = 'coordinatesCopyFailed' }
      detailDialog.querySelector('.detail-copy-status').textContent = I.t(status)
    }
    window.courtDetailPhoto.render(detailDialog.querySelector('.detail-photo'), photo.n, paletteImages.get(photo.n))
    detailDialog.showModal()
    detailDialog.scrollTop = 0
  }
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const legendItem = (content, title = '') => '<span class="legend-item" title="'+esc(title)+'">'+content+'</span>'
  const swatch = hex => '<i class="swatch" aria-hidden="true" style="background:'+ (D.hexRGB(hex) ? hex : 'transparent') +'"></i>'
  const colorHex = new Map(colors.map(g => [g.name,g.hex]))
  const shades = ['#222222','#666666','#888888','#444444','#a1a1a1','#333333','#757575']
  const sportShade = new Map(sports.map((g,i) => [g.name,shades[i%shades.length]]))
  const shade = (key,name) => key === 'color' ? colorHex.get(name) || '#aaa' : sportShade.get(name) || '#777'
  $('total').textContent = fmt(total)
  let districts = [], neighborhoods = [], city = null
  const selectedSports=new Set(), censusDistricts=new Set()
  let dotLayout=null
  const matchesCensus = row => (!selectedSports.size || selectedSports.has(row.sport)) &&
    (!censusDistricts.size || censusDistricts.has(row.district))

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
    const cols = Math.max(1,Math.floor(width/step))
    const radius = Math.min(step*.32,width/2)
    const stepX = cols > 1 ? (width-2*radius)/(cols-1) : 0
    const rowCount = Math.max(1,Math.ceil(total/cols))
    const height = (rowCount-1)*step+2*radius
    const ctx = canvasSize(canvas,width,height)
    let i=0
    const points = []
    dotLayout = { cols,step,stepX,radius,width,points }
    for (const g of colors) {
      for (const row of g.items) {
        const x=cols > 1 ? radius+(i%cols)*stepX : width/2, y=radius+Math.floor(i/cols)*step
        points.push({row,x,y})
        const matches=matchesCensus(row)
        ctx.fillStyle = matches ? (D.hexRGB(row.photo.hex) ? row.photo.hex : g.hex || '#aaa') : '#dedede'
        ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2); ctx.fill(); i++
      }
    }
  }
  function renderCensusFilters() {
    const buttons=(items,key,selected)=>items.map(name=>'<button type="button" data-census-'+key+'="'+esc(name)+'" aria-pressed="'+String(selected.has(name))+'">'+esc(display(name))+'</button>').join('')
    $('census-sports').innerHTML=buttons(sports.map(s=>s.name),'sport',selectedSports)
    $('census-districts').innerHTML=buttons(districts.map(d=>d.properties.NOMBRE).sort((a,b)=>a.localeCompare(b,'en-GB')),'district',censusDistricts)
  }
  function renderDots() {
    $('dots').setAttribute('aria-label',I.lang==='es-ES' ? 'Censo de '+displayCount(total)+' por color.' : 'Census of '+displayCount(total)+' by colour.')
    drawDots()
    renderCensusFilters()
  }
  function hitDot(e) {
    if (!dotLayout) return null
    const {cols,step,stepX,radius,points} = dotLayout, rect = $('dots').getBoundingClientRect()
    const col = stepX ? Math.max(0,Math.min(cols-1,Math.round((e.clientX-rect.left-radius)/stepX))) : 0
    const row = Math.max(0,Math.round((e.clientY-rect.top-radius)/step))
    const index=row*cols+col
    if (index >= points.length) return col === (points.length-1)%cols+1 && row === Math.floor((points.length-1)/cols) ? points.at(-1) : null
    return points[index] || null
  }
  const dotWrap = $('dots').parentElement, dotHighlight = $('dot-highlight')
  function hideDotPreview() {
    dotHighlight.hidden = true
    hidePalettePreview()
  }
  dotWrap.addEventListener('click', e => {
    if (!desktopClicks.matches || e.pointerType === 'touch' || e.target !== $('dots')) return
    const point = hitDot(e)
    if (point && matchesCensus(point.row)) openCourt(point.row)
  })
  dotWrap.addEventListener('pointermove',e => {
    if (e.pointerType === 'touch') return
    const point=hitDot(e)
    if (!point || !matchesCensus(point.row)) { hideDotPreview(); return }
    const canvasRect=$('dots').getBoundingClientRect(), wrapRect=dotWrap.getBoundingClientRect()
    const size=dotLayout.step*.9
    Object.assign(dotHighlight.style,{left:(canvasRect.left-wrapRect.left+point.x)+'px',
      top:(canvasRect.top-wrapRect.top+point.y)+'px',width:size+'px',height:size+'px'})
    dotHighlight.hidden=false
    showPalettePreview(point.row,e.clientX,e.clientY)
  })
  dotWrap.addEventListener('pointerleave',hideDotPreview)
  window.addEventListener('scroll',hideDotPreview,{passive:true})
  window.addEventListener('blur',hideDotPreview)

  function bindCensusFilter(id,key) {
    $(id).addEventListener('click',e=>{
      const button=e.target.closest('button')
      if (!button) return
      const value=button.getAttribute('data-census-'+key)
      const selected=key==='sport' ? selectedSports : censusDistricts
      if (selected.has(value)) selected.delete(value)
      else selected.add(value)
      button.setAttribute('aria-pressed',String(selected.has(value)))
      hideDotPreview()
      drawDots()
    })
  }
  bindCensusFilter('census-sports','sport')
  bindCensusFilter('census-districts','district')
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
    const marks = filters?.sport || filters?.ticks ? courtTicks(filters?.tickValue ?? value,filters?.tickMax ?? max,filters?.unit ?? 5) : rungs(value,max)
    const previewIndex = filters?.sport ? combo.length+sports.findIndex(s=>s.name===filters.sport) : filters?.previewIndex ?? null
    const attrs = previewIndex===null ? '' : ' tabindex="0" data-combo="'+previewIndex+'" aria-label="'+esc(display(name)+' · '+label)+'"'
    const selection = filters?.district ? ' role="button" data-district="'+esc(filters.district)+'" aria-pressed="'+String(filters.district===selectedDistrict)+'"' : ''
    return '<div class="rank-row"'+attrs+selection+'>'+'<span class="rank-name">'+esc(display(name))+'</span>'+marks+'<span class="rank-value">'+esc(label)+'</span></div>'
  }
  function courtTicks(value,max,unit=5) {
    const ticks = n => Array.from({length:Math.floor(n)},(_,i)=>'M'+(i*6+1.5)+' 3v18').join('')
    const scale=Math.max(1,Math.ceil(max/unit))
    return '<svg class="rungs court-ticks" viewBox="0 0 '+(scale*6)+' 24" preserveAspectRatio="none" aria-hidden="true">'+
      '<path d="'+ticks(scale)+'" stroke="#ddd" stroke-width="3"/>'+
      '<path d="'+ticks(Math.ceil(value/unit))+'" stroke="#222" stroke-width="3"/></svg>'
  }
  const mobileSportChart = window.matchMedia('(max-width:600px)')
  mobileSportChart.addEventListener('change',renderSportRank)
  function renderSportRank() {
  const unit = mobileSportChart.matches ? 10 : 5
  $('sport-tick-caption').textContent = I.lang==='es-ES'
    ? 'Cada línea representa '+unit+' pistas.'
    : 'Each line represents '+unit+' courts.'
  $('sport-rank').style.setProperty('--court-ticks-width',Math.max(1,Math.ceil((sports[0]?.count || 0)/unit))*6+'px')
  $('sport-rank').innerHTML = sports.map(g => rankRow(g.name,g.count,sports[0]?.count || 0,fmt(g.count)+' · '+pct(g.count),{sport:g.name,unit})).join('')
  }

  let fingerprintRows = []
  function drawFingerprint() {
    const canvas=$('fingerprint'), width=Math.max(1,canvas.clientWidth), height=110
    const ctx=canvasSize(canvas,width,height)
    let i=0
    fingerprintRows = []
    for (const g of colors) for (const r of [...g.items].sort((a,b) => {
      const x=D.hue(a.photo.hex), y=D.hue(b.photo.hex)
      return x[0]-y[0] || x[1]-y[1] || x[2]-y[2] || x[3]-y[3]
    })) {
      fingerprintRows.push(r)
      const x=i++*width/Math.max(1,total)
      ctx.fillStyle=D.hexRGB(r.photo.hex) ? r.photo.hex : g.hex || '#aaa'
      ctx.fillRect(x,0,Math.max(.4,width/Math.max(1,total)*.84),height)
    }
  }
  const fingerprint = $('fingerprint'), preview = $('palette-preview')
  const paletteSprite = document.createElement('canvas')
  paletteSprite.setAttribute('aria-hidden','true')
  const spriteContext = paletteSprite.getContext('2d')
  const paletteImages = new Map()
  let paletteRequest = null, detailTimer = 0, detailLoading = false
  let paletteTouch = null
  function displayPaletteImage(node) {
    if (preview.firstChild !== node) preview.replaceChildren(node)
    preview.hidden = false
  }
  function schedulePaletteDetail(delay = 120) {
    clearTimeout(detailTimer)
    detailTimer = setTimeout(async () => {
      detailTimer = 0
      const request = paletteRequest
      if (!request || detailLoading) return
      const name = request.row.photo.n
      if (paletteImages.has(name)) return
      detailLoading = true
      const image = new Image()
      image.alt = ''
      image.src = 'mini/'+encodeURIComponent(name)+'.webp'
      try {
        await image.decode()
        paletteImages.set(name,image)
        if (paletteImages.size > 80) paletteImages.delete(paletteImages.keys().next().value)
        if (paletteRequest?.row.photo.n === name) displayPaletteImage(image)
      } catch {
        // Keep the sprite visible if the individual thumbnail is unavailable.
      } finally {
        detailLoading = false
        if (paletteRequest && paletteRequest !== request && !detailTimer) schedulePaletteDetail(0)
      }
    }, delay)
  }
  function showPalettePreview(row,x,y,source = 'dots') {
    preview.style.left = x+'px'
    preview.style.top = y+'px'
    if (paletteRequest?.row === row && paletteRequest.source === source) return
    const request = paletteRequest = {row,source}
    const name = row.photo.n
    clearTimeout(detailTimer)
    if (paletteImages.has(name)) {
      displayPaletteImage(paletteImages.get(name))
      return
    }
    const tier = source === 'fingerprint' ? sprites.palette : sprites
    const sprite = tier.cell(name)
    function draw(image, {width,height}) {
      if (paletteRequest !== request || paletteImages.has(name)) return
      if (paletteSprite.width !== width || paletteSprite.height !== height) {
        paletteSprite.width = width
        paletteSprite.height = height
      }
      spriteContext.clearRect(0,0,width,height)
      spriteContext.drawImage(image,sprite.column*width,sprite.row*height,width,height,0,0,width,height)
      displayPaletteImage(paletteSprite)
    }
    const sheet = sprite && tier.ready(sprite.page)
    if (sheet) draw(sheet,tier)
    else {
      const fallback = sprite && sprites.ready(sprite.page)
      if (fallback) draw(fallback,sprites)
      else preview.hidden = true
      if (sprite) tier.load(sprite.page,'high').then(image=>draw(image,tier)).catch(()=>{})
    }
    schedulePaletteDetail(sprite ? 120 : 0)
  }
  function movePalettePreview(e) {
    const rect = fingerprint.getBoundingClientRect()
    const index = Math.min(fingerprintRows.length-1, Math.max(0,
      Math.floor((e.clientX-rect.left)/rect.width*fingerprintRows.length)))
    const row = fingerprintRows[index]
    if (!row) return
    if (e.pointerType === 'touch') {
      const halfHeight=preview.offsetHeight/2 || 90
      const halfWidth=preview.offsetWidth/2 || Math.min(120,(window.innerWidth-16)/2)
      const x=Math.max(halfWidth+8,Math.min(window.innerWidth-halfWidth-8,e.clientX))
      showPalettePreview(row,x,Math.max(halfHeight+8,e.clientY-halfHeight-24),'fingerprint')
    } else showPalettePreview(row,e.clientX,e.clientY,'fingerprint')
  }
  fingerprint.addEventListener('click', e => {
    if (!desktopClicks.matches || e.pointerType === 'touch') return
    if (paletteRequest?.source === 'fingerprint') openCourt(paletteRequest.row)
  })
  fingerprint.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch') movePalettePreview(e)
  })
  fingerprint.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return
    paletteTouch = e.pointerId
    fingerprint.setPointerCapture(e.pointerId)
    movePalettePreview(e)
  })
  fingerprint.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && e.pointerId !== paletteTouch) return
    movePalettePreview(e)
  })
  const hidePalettePreview = () => {
    clearTimeout(detailTimer)
    preview.hidden = true
    paletteRequest = null
  }
  function endPaletteTouch(e) {
    if (e.pointerId !== paletteTouch) return
    paletteTouch = null
    hidePalettePreview()
  }
  fingerprint.addEventListener('pointerup',endPaletteTouch)
  fingerprint.addEventListener('pointercancel',endPaletteTouch)
  fingerprint.addEventListener('lostpointercapture',endPaletteTouch)
  fingerprint.addEventListener('pointerleave', hidePalettePreview)
  window.addEventListener('scroll', hidePalettePreview, {passive:true})
  window.addEventListener('blur', hidePalettePreview)
  function warmPalette() {
    sprites.palette.warm(fingerprintRows.map(row=>row.photo.n))
  }
  if ('IntersectionObserver' in window) {
    const paletteObserver = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {
        paletteObserver.disconnect()
        warmPalette()
      }
    },{rootMargin:'800px'})
    paletteObserver.observe(fingerprint)
  } else window.addEventListener('load',warmPalette,{once:true})
  const combo = D.combinations(rows)
  const previewGroups = [...combo,...sports]
  const geographicPreviews = new Map()
  function geographicPreview(key,items) {
    if (!items.length) return null
    if (!geographicPreviews.has(key)) {
      geographicPreviews.set(key,previewGroups.length)
      previewGroups.push({items})
    } else previewGroups[geographicPreviews.get(key)]={items}
    return geographicPreviews.get(key)
  }
  function setTickWidth(id,max,unit=5) {
    $(id).style.setProperty('--court-ticks-width',Math.max(1,Math.ceil(max/unit))*6+'px')
  }
  renderSportRank()
  const comboIndex = new Map(combo.map((g,i)=>[JSON.stringify([g.sport,g.color]),i]))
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
      const index = sport ? comboIndex.get(JSON.stringify([sport,g.name])) : undefined
      return '<span style="'+style+'" title="'+esc(title)+'"'+(index===undefined ? '' :
        ' tabindex="0" data-combo="'+index+'" aria-label="'+esc(display(sport)+' · '+title)+'"')+
        ' data-readout="'+esc((sport ? display(sport)+' · ' : '')+title)+'"></span>'
    }).join('')+'</div>'
  }
  function renderStacked() {
  $('stacked').innerHTML=sports.map(s => {
    const parts=colors.map(c=>({name:c.name,count:count(s.name,c.name)}))
    return '<div class="stack-row"><span class="stack-label">'+esc(display(s.name))+'</span>'+stackedBar(parts,'color',colors,s.name)+'</div>'
  }).join('')
  }
  renderStacked()

  const stackPreview = $('stack-preview')
  const previewCache = new Map()
  const previewLayouts = new WeakMap()
  const detailImages = new Map()
  function loadDetailImage(name) {
    if (!detailImages.has(name)) {
      const image = new Image()
      image.src = 'mini/'+encodeURIComponent(name)+'.webp'
      const ready = image.decode().then(()=>image)
      detailImages.set(name,ready)
      ready.catch(()=>detailImages.delete(name))
      if (detailImages.size>80) detailImages.delete(detailImages.keys().next().value)
    }
    return detailImages.get(name)
  }
  const previewDiameter = () => Math.max(20,Math.min(560,window.innerWidth*.75,window.innerHeight*.7))
  async function renderPreview(index, diameter, ratio) {
    const key = index+':'+diameter+':'+ratio
    if (previewCache.has(key)) return previewCache.get(key)
    const job = (async ()=>{
      const items = previewGroups[index].items
      const detailed = items.length <= 15
      const details = detailed ? await Promise.all(items.map(item=>loadDetailImage(item.photo.n))) : null
      const pages = new Map()
      for (const item of detailed ? [] : items) {
        const sprite = sprites.cell(item.photo.n)
        if (sprite && !pages.has(sprite.page)) pages.set(sprite.page,sprites.load(sprite.page))
      }
      await Promise.all(pages.values())
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = Math.round(diameter*ratio)
      const ctx = canvas.getContext('2d')
      ctx.scale(ratio,ratio)
      const radius=diameter/2
      const width=Math.min(120,diameter*.76/Math.sqrt(items.length)), height=width*3/4
      const spread=Math.max(0,radius-Math.hypot(width,height)/2)
      const layout = []
      items.forEach((item,i)=>{
        const angle=i*Math.PI*(3-Math.sqrt(5))
        const distance=spread*Math.sqrt((i+.5)/items.length)
        const x=radius+Math.cos(angle)*distance-width/2
        const y=radius+Math.sin(angle)*distance-height/2
        const delay=80*i/Math.max(1,items.length-1)
        if (detailed) {
          const image=details[i], sw=image.naturalWidth, sh=image.naturalHeight
          const scale=Math.min(width/sw,height/sh)
          const w=sw*scale, h=sh*scale, dx=x+(width-w)/2, dy=y+(height-h)/2
          layout.push({image,sx:0,sy:0,sw,sh,x:dx,y:dy,width:w,height:h,delay})
          ctx.drawImage(image,0,0,sw,sh,dx,dy,w,h)
        } else {
          const sprite=sprites.cell(item.photo.n)
          if (!sprite) return
          const {width:sw,height:sh}=sprites
          const image=sprites.ready(sprite.page), sx=sprite.column*sw, sy=sprite.row*sh
          layout.push({image,sx,sy,sw,sh,x,y,width,height,delay})
          ctx.drawImage(image,sx,sy,sw,sh,x,y,width,height)
        }
      })
      previewLayouts.set(canvas,{layout,diameter,ratio})
      return canvas
    })()
    previewCache.set(key,job)
    // Keep a bounded number of rendered compositions in memory.
    if (previewCache.size>12) previewCache.delete(previewCache.keys().next().value)
    job.catch(()=>previewCache.delete(key))
    return job
  }
  // Prepare the largest groups ahead of hover, one at a time.
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
  const frequentGroups = previewGroups.map((g,i)=>({i,count:g.count})).sort((a,b)=>b.count-a.count).slice(0,6)
  function warmPreviews() {
    const next = frequentGroups.shift()
    if (!next) return
    renderPreview(next.i,previewDiameter(),ratio).catch(()=>{}).finally(()=>{
      if ('requestIdleCallback' in window) window.requestIdleCallback(warmPreviews,{timeout:2000})
      else setTimeout(warmPreviews,150)
    })
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(warmPreviews,{timeout:2000})
  else setTimeout(warmPreviews,500)
  let activeSegment = null, touchSegment = null, lastPointerType = '', animationFrame = 0
  document.addEventListener('pointerdown',e=>{
    lastPointerType=e.pointerType
    if (e.pointerType==='touch' && touchSegment && !touchSegment.contains(e.target)) hideStackPreview()
  },true)
  document.addEventListener('keydown',()=>{ lastPointerType='' },true)
  function animatePreview(finalCanvas, segment) {
    cancelAnimationFrame(animationFrame)
    const data=previewLayouts.get(finalCanvas)
    if (!data || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stackPreview.replaceChildren(finalCanvas)
      stackPreview.hidden=false
      return
    }
    const {layout,diameter,ratio}=data
    const canvas=document.createElement('canvas')
    canvas.width=finalCanvas.width
    canvas.height=finalCanvas.height
    const ctx=canvas.getContext('2d')
    ctx.scale(ratio,ratio)
    stackPreview.replaceChildren(canvas)
    stackPreview.hidden=false
    let start=null
    function frame(time) {
      if (activeSegment!==segment) return
      if (start===null) start=time
      const elapsed=time-start
      if (elapsed>=420) {
        stackPreview.replaceChildren(finalCanvas)
        animationFrame=0
        return
      }
      ctx.clearRect(0,0,diameter,diameter)
      const center=diameter/2
      for (const item of layout) {
        const progress=Math.max(0,Math.min(1,(elapsed-item.delay)/340))
        if (!progress) continue
        const scale=1-Math.pow(1-progress,3)
        const x=center+(item.x+item.width/2-center)*scale-item.width*scale/2
        const y=center+(item.y+item.height/2-center)*scale-item.height*scale/2
        ctx.drawImage(item.image,item.sx,item.sy,item.sw,item.sh,x,y,item.width*scale,item.height*scale)
      }
      animationFrame=requestAnimationFrame(frame)
    }
    animationFrame=requestAnimationFrame(frame)
  }
  function hideStackPreview() {
    touchSegment?.classList.remove('touch-active')
    touchSegment=null
    if (!activeSegment) return
    cancelAnimationFrame(animationFrame)
    animationFrame=0
    activeSegment = null
    stackPreview.hidden = true
    stackPreview.replaceChildren()
  }
  function showStackPreview(segment) {
    if (!segment?.dataset.combo || segment===activeSegment) return
    const items = previewGroups[Number(segment.dataset.combo)]?.items
    if (!items?.length) return
    activeSegment = segment
    if (segment.dataset.readout) $('stack-readout').textContent = segment.dataset.readout
    const diameter=previewDiameter()
    const radius=diameter/2
    const rect=segment.getBoundingClientRect()
    const centerX=rect.left+rect.width/2, centerY=rect.top+rect.height/2
    const left=Math.max(4,Math.min(centerX-radius,window.innerWidth-diameter-4))
    const top=Math.max(4,Math.min(centerY-radius,window.innerHeight-diameter-4))
    Object.assign(stackPreview.style,{left:left+'px',top:top+'px',width:diameter+'px',height:diameter+'px'})
    stackPreview.hidden=true
    renderPreview(Number(segment.dataset.combo),diameter,ratio).then(canvas=>{
      if (activeSegment!==segment) return
      animatePreview(canvas,segment)
    }).catch(()=>{})
  }
  function bindCourtPreview(container) {
    container.addEventListener('pointerover',e=>{
      if (e.pointerType!=='touch') showStackPreview(e.target.closest('[data-combo]'))
    })
    container.addEventListener('pointerout',e=>{
      if (e.pointerType==='touch') return
      if (activeSegment && container.contains(activeSegment) && !activeSegment.contains(e.relatedTarget)) hideStackPreview()
    })
    container.addEventListener('click',e=>{
      if (lastPointerType!=='touch') return
      const segment=e.target.closest('[data-combo]')
      if (!segment) return
      if (touchSegment===segment) { hideStackPreview(); return }
      touchSegment?.classList.remove('touch-active')
      touchSegment=segment
      segment.classList.add('touch-active')
      showStackPreview(segment)
    })
    container.addEventListener('focusin',e=>{
      if (lastPointerType!=='touch') showStackPreview(e.target.closest('[data-combo]'))
    })
    container.addEventListener('focusout',()=>{
      if (!touchSegment && container.contains(activeSegment)) hideStackPreview()
    })
  }
  bindCourtPreview($('stacked'))
  bindCourtPreview($('matrix'))
  bindCourtPreview($('sport-rank'))
  bindCourtPreview($('district-rank'))
  bindCourtPreview($('neighborhood-rank'))
  bindCourtPreview($('district-sports'))

  function chartDestination(target) {
    const segment = target.closest('[data-combo]')
    if (!segment) return
    const index = Number(segment.dataset.combo)
    if (segment.closest('#sport-rank')) {
      const sport = sports[index-combo.length]?.name
      if (sport) openFiltered('grid',{sport})
    } else if (segment.closest('#stacked, #matrix')) {
      const group = combo[index]
      if (group) openFiltered('grid',{sport:group.sport,color:group.color})
    } else if (segment.closest('#neighborhood-rank')) {
      if (segment.dataset.groupName) openFiltered('map',{district:selectedDistrict,neighborhood:segment.dataset.groupName},areaPoints(selectedDistrict,segment.dataset.groupName))
    } else if (segment.closest('#district-sports')) {
      if (segment.dataset.groupName) openFiltered('map',{district:selectedDistrict,sport:segment.dataset.groupName},areaPoints(selectedDistrict))
    }
  }
  for (const id of ['sport-rank','stacked','matrix','neighborhood-rank','district-sports']) {
    $(id).addEventListener('click', e => {
      if (desktopClicks.matches && e.pointerType !== 'touch') chartDestination(e.target)
    })
    $(id).addEventListener('keydown', e => {
      if (desktopClicks.matches && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        chartDestination(e.target)
      }
    })
  }
  window.addEventListener('scroll',hideStackPreview,{passive:true})
  window.addEventListener('resize',hideStackPreview)
  window.addEventListener('blur',hideStackPreview)
  function renderStackLegend() {
  $('stack-legend').innerHTML=colors.map(g=>legendItem(swatch(g.hex)+' '+esc(display(g.name)))).join('')
  }
  renderStackLegend()

  const maxCombo=Math.max(1,...combo.map(g=>g.count))
  function renderMatrix() {
  $('matrix').innerHTML='<table class="matrix-table"><thead><tr><th>'+tr('sport')+'</th>'+colors.map(c=>'<th scope="col">'+swatch(c.hex)+'<br><span class="matrix-column-label">'+esc(display(c.name))+'</span></th>').join('')+'</tr></thead><tbody>'+
    sports.map(s=>'<tr><th scope="row">'+esc(display(s.name))+'</th>'+colors.map(c=>{
      const n=count(s.name,c.name), label=display(s.name)+' · '+display(c.name)+' · '+fmt(n)+' · '+pct(n)
      const index=comboIndex.get(JSON.stringify([s.name,c.name]))
      return '<td>'+(n ? '<span class="bubble-link" tabindex="0" data-combo="'+index+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"><i class="bubble" style="width:'+(36*Math.sqrt(n/maxCombo))+'px;height:'+(36*Math.sqrt(n/maxCombo))+'px"></i></span>' : '')+'</td>'
    }).join('')+'</tr>').join('')+'</tbody></table>'

  }
  renderMatrix()

  let metric='count', population=null, selectedDistrict=null, districtData=[]
  function renderDistricts() {
    const data=districts.map(f=>{
      const name=f.properties.NOMBRE, items=rows.filter(r=>r.district===name)
      return {name,items,count:items.length,area:Number(f.properties.Shape__Area)/1e6,pop:population?.districts[f.properties.COD_DIS]}
    })
    const val=d=>metric==='area' ? d.count/d.area : metric==='population' ? d.count/d.pop*10000 : d.count
    const ranked=data.filter(d=>Number.isFinite(val(d))).sort((a,b)=>val(b)-val(a))
    const max=Math.max(1,...ranked.map(val))
    districtData=data
    if (!selectedDistrict || !data.some(d=>d.name===selectedDistrict)) selectedDistrict=ranked[0]?.name
    const unit = mobileSportChart.matches ? 10 : 5
    const tickMax=metric==='count' ? max : 500
    setTickWidth('district-rank',tickMax,unit)
    $('district-tick-caption').textContent=metric==='count'
      ? (I.lang==='es-ES'?'Cada línea representa '+unit+' pistas.':'Each line represents '+unit+' courts.')
      : (I.lang==='es-ES'?'Las líneas muestran los valores relativos del indicador seleccionado.':'Lines show relative values for the selected measure.')
    $('district-rank').innerHTML=ranked.map(d=>rankRow(d.name,val(d),max,
      metric==='area' || metric==='population' ? I.number(val(d),{maximumFractionDigits:2})+(metric==='area'?' / km²':I.lang==='es-ES'?' / 10.000 habitantes':' / 10,000 residents') : fmt(d.count)+' · '+pct(d.count),
      {ticks:true,unit,district:d.name,tickValue:metric==='count' ? d.count : val(d)/max*tickMax,tickMax,
        previewIndex:geographicPreview('district:'+d.name,d.items)})).join('')
    renderSelectedDistrict()
  }
  function circleColumns(container, groups, prefix) {
    const max=Math.max(1,...groups.map(g=>g.items.length))
    $(container).innerHTML=groups.map(g=>{
      const count=g.items.length, size=80*Math.sqrt(count/max)
      const index=geographicPreview(prefix+':'+g.name,g.items)
      const attrs=index===null ? '' : ' tabindex="0" data-combo="'+index+'" data-group-name="'+esc(g.name)+'"'
      return '<div class="circle-column"'+attrs+'><div class="circle-space"><i style="width:'+size+'px;height:'+size+'px"></i></div><span>'+esc(display(g.name))+'</span><small>'+fmt(count)+'</small></div>'
    }).join('')
  }
  function renderSelectedDistrict() {
    const district=selectedDistrict
    if (!district) return
    const selected=districtData.find(d=>d.name===district)
    if (!selected) return
    $('selected-district-label').textContent=display(district)+' · '+displayCount(selected.count)
    $('selected-sports-label').textContent=display(district)
    const barrios=neighborhoods.filter(f=>f.properties.NOMDIS===district).map(f=>({
      name:f.properties.NOMBRE,items:selected.items.filter(r=>r.neighborhood===f.properties.NOMBRE)
    })).sort((a,b)=>a.name.localeCompare(b.name,'en-GB'))
    const games=sports.map(s=>({name:s.name,items:selected.items.filter(r=>r.sport===s.name)}))
      .filter(s=>s.items.length).sort((a,b)=>b.items.length-a.items.length)
    circleColumns('neighborhood-rank',barrios,'barrios:'+district)
    circleColumns('district-sports',games,'sports:'+district)
  }
  function selectDistrict(row) {
    if (!row?.dataset.district || selectedDistrict===row.dataset.district) return
    selectedDistrict=row.dataset.district
    $('district-rank').querySelectorAll('[data-district]').forEach(el=>
      el.setAttribute('aria-pressed',String(el.dataset.district===selectedDistrict)))
    renderSelectedDistrict()
  }
  $('district-rank').addEventListener('click',e=>selectDistrict(e.target.closest('[data-district]')))
  $('district-rank').addEventListener('keydown',e=>{
    if (e.key==='Enter' || e.key===' ') {
      const row=e.target.closest('[data-district]')
      if (row) { e.preventDefault(); selectDistrict(row) }
    }
  })
  const metricDropdown = window.createEditorialDropdown($('metric-controls'))
  function updateMetricDropdown() {
    metricDropdown.update({
      heading: tr('measure'),
      value: metric,
      options: [['count', tr('total')], ['area', tr('area')], ['population', tr('population'), { disabled: !population }]],
      onChange(value) {
        metric = value
        updateMetricDropdown()
        if (districts.length) renderDistricts()
      }
    })
  }
  updateMetricDropdown()
  D.metadata().then(data=>{
    population=data.population
    updateMetricDropdown()
    if(districts.length) renderDistricts()
  }).catch(()=>{})
  mobileSportChart.addEventListener('change',()=>{ if (districts.length) renderDistricts() })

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
    $('maps').innerHTML=mapGroups.map(g=>'<article class="map-cell"><a class="map-chart-link" data-map-sport="'+esc(g === mapGroups[0] ? '' : g.name)+'" data-href="'+esc('mapa-fotos.html'+(g === mapGroups[0] ? '' : '?'+new URLSearchParams({sport:g.name,primary:'1'})))+'"><h4>'+esc(display(g.name))+'</h4><svg viewBox="0 0 300 300" role="img" aria-label="'+esc(display(g.name))+(I.lang==='es-ES'?' en Madrid':' in Madrid')+'"><use href="#city-outline" fill="none" stroke="#777777" stroke-width="1"/>'+
      g.items.filter(r=>r.coord).map(r=>{
        const [x,y]=project([r.coord[1],r.coord[0]])
        return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="1.25" fill="#222222"/>'
      }).join('')+'</svg><p>'+displayCount(g.items.filter(r=>r.location==='inside').length)+(I.lang==='es-ES'?' dentro de la ciudad':' within the city')+'</p></a></article>').join('')
    $('maps').querySelectorAll('.map-chart-link').forEach((link,i) => {
      link.dataset.href += mapHash(courtPoints(mapGroups[i].items))
    })
    syncDesktopLinks()
  }
  function syncDesktopLinks() {
    document.querySelectorAll('.map-chart-link').forEach(link => {
      if (desktopClicks.matches) {
        link.href = link.dataset.href
      } else {
        link.removeAttribute('href')
      }
    })
  }
  $('maps').addEventListener('click', event => {
    if (event.pointerType === 'touch' && event.target.closest('.map-chart-link')) event.preventDefault()
  })
  desktopClicks.addEventListener('change',syncDesktopLinks)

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
  D.geo().then(([d,n,c])=>{
    districts=d.features; neighborhoods=n.features; city=c
    D.locate(rows,d,n,c)
    renderCensusFilters()
    renderDistricts()
    if ('IntersectionObserver' in window) {
      const mapsObserver=new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)){mapsObserver.disconnect();spatialMaps()}
      },{rootMargin:'500px'})
      mapsObserver.observe($('maps'))
    } else spatialMaps()
  }).catch(error=>{
    console.error(error)
    $('geo-status').hidden=false
    $('geo-status').textContent=I.lang==='es-ES'?'No se han podido cargar los límites de la ciudad. Los gráficos de distritos y los mapas no están disponibles.':'City boundaries could not be loaded. District charts and maps are unavailable.'
  })
  window.addEventListener('courtslanguagechange',()=>{
    hideStackPreview()
    updateMetricDropdown()
    $('total').textContent=fmt(total)
    renderDots(); renderSportRank(); renderStacked(); renderStackLegend(); renderMatrix()
    if(mapsDrawn) spatialMaps()
    if(districts.length) renderDistricts()
    $('stack-readout').textContent=window.statsCopy.t('segment')
  })
})()
