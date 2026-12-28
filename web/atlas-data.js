// Shared by the atlas and the archive. One record per visible capture number.
const atlasData = (() => {
  const unknown = 'Sin clasificar'
  const sol = [40.41694, -3.70353]
  const number = { format: n => typeof window !== 'undefined' && window.courtsI18n ? window.courtsI18n.number(n) : new Intl.NumberFormat('en-GB').format(n) }
  const percent = n => { const es = typeof window !== 'undefined' && window.courtsI18n?.lang === 'es-ES'; const value = (typeof window !== 'undefined' && window.courtsI18n ? window.courtsI18n.number : (v,o)=>new Intl.NumberFormat('en-GB',o).format(v))(n > 0 && n < 0.001 ? 0.1 : n * 100,{maximumFractionDigits:1}); return (n > 0 && n < 0.001 ? '<' : '')+value+(es ? ' %' : '%') }
  function coord(value) {
    if (typeof value !== 'string') return null
    const parts = value.split(',')
    if (parts.length !== 2 || parts.some(p => !p.trim())) return null
    const [lat, lon] = parts.map(Number)
    return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [lat, lon] : null
  }
  function distance(a, b = sol) {
    const rad = Math.PI / 180
    const h = Math.sin((a[0]-b[0])*rad/2)**2 + Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((a[1]-b[1])*rad/2)**2
    return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, h)))
  }
  function primary(p) { return p.sp?.find(s => typeof s === 'string' && s.trim()) || unknown }
  function records(photos) {
    const seen = new Set()
    return photos.filter(p => p && p.n != null && !seen.has(String(p.n)) && seen.add(String(p.n)))
      .map(p => ({ photo: p, sport: primary(p), color: typeof p.color === 'string' && p.color.trim() ? p.color : unknown,
        coord: coord(p.coord), district: null, neighborhood: null }))
  }
  function inRing(x, y, ring) {
    let inside = false
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j]
      if ((yi > y) !== (yj > y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) inside = !inside
    }
    return inside
  }
  function polygons(g) { return g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [] }
  function contains(g, c) {
    if (!c) return false
    const [lat, lon] = c
    return polygons(g).some(rings => inRing(lon, lat, rings[0]) && !rings.slice(1).some(r => inRing(lon, lat, r)))
  }
  function locate(rows, districts, neighborhoods, city) {
    const prepare = collection => collection.features.map(f => {
      const points = polygons(f.geometry).flat(2)
      const xs = points.map(p => p[0]), ys = points.map(p => p[1])
      return { f, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
    })
    const ds = prepare(districts), ns = prepare(neighborhoods)
    const find = (features, c) => features.find(({f,box:[a,b,d,e]}) =>
      c && c[1]>=a && c[0]>=b && c[1]<=d && c[0]<=e && contains(f.geometry,c))?.f
    for (const r of rows) {
      const d = find(ds, r.coord), n = find(ns, r.coord)
      r.district = d?.properties.NOMBRE || null
      r.neighborhood = n?.properties.NOMBRE || null
      r.location = !r.coord ? 'invalid' : contains(city.features[0].geometry, r.coord) ? 'inside' : 'outside'
    }
    return rows
  }
  // Mapbox uses a 512-pixel Mercator world at zoom zero.
  function mapCamera(points, width, height, padding = 48, maxZoom = 16) {
    const valid = points.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    if (!valid.length) return ''
    const project = ([lon,lat]) => {
      const sin = Math.sin(Math.max(-85.051129,Math.min(85.051129,lat))*Math.PI/180)
      return [(lon+180)/360, .5-Math.log((1+sin)/(1-sin))/(4*Math.PI)]
    }
    const projected = valid.map(project)
    const xs=projected.map(p=>p[0]), ys=projected.map(p=>p[1])
    const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys)
    const x=(left+right)/2, y=(top+bottom)/2
    const scale=Math.min(Math.max(1,width-2*padding)/(right-left || 1e-12),
      Math.max(1,height-2*padding)/(bottom-top || 1e-12))
    const zoom=Math.max(0,Math.min(maxZoom,Math.log2(scale/512)))
    const lat=Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI, lon=x*360-180
    return '#'+zoom.toFixed(2)+'/'+lat.toFixed(6)+'/'+lon.toFixed(6)
  }
  function group(rows, key) {
    const groups = new Map()
    for (const r of rows) {
      const k = r[key] || unknown
      if (!groups.has(k)) groups.set(k, [])
      groups.get(k).push(r)
    }
    return [...groups].map(([name, items]) => ({ name, items, count: items.length }))
      .sort((a,b) => b.count-a.count || a.name.localeCompare(b.name,'en-GB'))
  }
  function hexRGB(hex) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '')
    return m ? m.slice(1).map(v => parseInt(v,16)) : null
  }
  function representative(rows) {
    const rgb = rows.map(r => hexRGB(r.photo.hex)).filter(Boolean)
    if (!rgb.length) return null
    // Mean of the actual recorded tones in this named colour category.
    return '#' + [0,1,2].map(i => Math.round(rgb.reduce((s,v) => s+v[i],0)/rgb.length).toString(16).padStart(2,'0')).join('')
  }
  function hue(hex) {
    const rgb = hexRGB(hex)
    if (!rgb) return [2,0,0,0]
    const [r,g,b] = rgb.map(x => x/255), max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min
    const l=(max+min)/2, s=d ? d/(1-Math.abs(2*l-1)) : 0
    const h=d ? 60*((max===r ? (g-b)/d : max===g ? (b-r)/d+2 : (r-g)/d+4)+6)%360 : 0
    return [s < .09 ? 1 : 0,h,s,l]
  }
  function colors(rows) {
    return group(rows,'color').map(g => ({...g, hex: representative(g.items)})).sort((a,b) => {
      const x=hue(a.hex), y=hue(b.hex)
      return x[0]-y[0] || x[1]-y[1] || x[2]-y[2] || x[3]-y[3]
    })
  }
  function combinations(rows) {
    const map = new Map()
    for (const r of rows) {
      const k = JSON.stringify([r.sport,r.color])
      if (!map.has(k)) map.set(k,{sport:r.sport,color:r.color,items:[],count:0})
      const g=map.get(k); g.items.push(r); g.count++
    }
    return [...map.values()].sort((a,b) => a.count-b.count || a.sport.localeCompare(b.sport,'en-GB') || a.color.localeCompare(b.color,'en-GB'))
  }
  // Classic scripts also load from file://, where fetch of local JSON is blocked.
  const scripts = new Map()
  function loadData(name, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName])
    if (!scripts.has(name)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = new URL('atlas-data/'+name+'.js', document.baseURI).href
        script.onload = () => {
          script.remove()
          if (window[globalName]) resolve(window[globalName])
          else reject(Error('Data unavailable: '+name))
        }
        script.onerror = () => { script.remove(); reject(Error('Could not load '+name)) }
        document.head.appendChild(script)
      }).catch(error => { scripts.delete(name); throw error })
      scripts.set(name, promise)
    }
    return scripts.get(name)
  }
  const geo = () => loadData('geography', 'atlasGeography')
  const metadata = () => loadData('metadata', 'atlasMetadata')
  function archive(filters = {}) {
    const q = new URLSearchParams(Object.entries(filters).filter(([,v]) => v))
    return 'explorar.html' + (q.size ? '?' + q.toString() : '')
  }
  async function filterPhotos(photos, query) {
    const sport=query.get('sport'), color=query.get('color'), district=query.get('district'), neighborhood=query.get('neighborhood')
    let filtered=photos.filter(p=>(!sport || (query.get('primary')==='1' ? primary(p)===sport : p.sp.includes(sport))) && (!color || p.color===color))
    if (district || neighborhood) {
      const [d,n,c]=await geo()
      filtered=locate(records(filtered),d,n,c).filter(r=>(!district || (r.district || unknown)===district) && (!neighborhood || r.neighborhood===neighborhood)).map(r=>r.photo)
    }
    return filtered
  }
  return { unknown, sol, number, percent, coord, distance, primary, records, polygons, contains, locate, group, hexRGB,
    representative, hue, colors, combinations, mapCamera, geo, metadata, archive, filterPhotos }
})()
if (typeof window !== 'undefined') window.atlasData = atlasData
if (typeof module !== 'undefined') module.exports = atlasData
