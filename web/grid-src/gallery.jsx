import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import ThiingsGrid from './ThiingsGrid'
import { PageNav, PageFooter, TextSelect, PhotoDetails, useLanguage } from './shared'
import MapPage from './map-page'

function colorPosition(hex) {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '')
  if (!match) return [2, 0, 0]
  const [r, g, b] = match.slice(1).map(value => parseInt(value, 16) / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min
  if (delta < 0.075) return [1, 0, max]
  let hue = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return [0, (hue * 60 + 360) % 360, max]
}

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function Gallery() {
  const lang=useLanguage()
  const t=window.courtsI18n.t
  const [query] = useState(() => new URLSearchParams(location.search))
  const [order, setOrder] = useState(() => ['color','rarity'].includes(query.get('sort')) ? query.get('sort') : 'random')
  const [sport, setSport] = useState(() => query.get('sport') || '')
  const [color, setColor] = useState(() => query.get('color') || '')
  const [district, setDistrict] = useState(() => query.get('district') || '')
  const [neighborhood, setNeighborhood] = useState(() => query.get('neighborhood') || '')
  const [locations, setLocations] = useState(null)
  const [geoError, setGeoError] = useState(false)
  const [selected, setSelected] = useState(() => window.pistasGalleryPhotos.find(p => p.n === query.get('court')) || null)
  useEffect(() => {
    if (!district && !neighborhood) return
    let cancelled = false
    window.atlasData.geo().then(([d,n,c]) => {
      if (!cancelled) setLocations(new Map(window.atlasData.locate(window.atlasData.records(window.pistasGalleryPhotos),d,n,c)
        .map(r => [r.photo.n,r])))
    }).catch(() => { if (!cancelled) setGeoError(true) })
    return () => { cancelled = true }
  }, [district, neighborhood])
  const primaryOnly = query.get('primary') === '1'
  const getSize = () => {
    const width = window.innerWidth
    const columns = width >= 1200 ? 8 : width >= 900 ? 6 : width >= 600 ? 5 : width >= 375 ? 3 : 2
    return Math.min(290, Math.round(width / columns))
  }
  const [size, setSize] = useState(getSize)
  const gridRef = useRef(null)
  const [random] = useState(() => shuffle(window.pistasGalleryPhotos))
  const gesture = useRef(null)
  const sports = useMemo(() => [...new Set(random.flatMap(photo => photo.sp))]
    .sort((a, b) => window.courtsCopy.label(a).localeCompare(window.courtsCopy.label(b), lang)), [random,lang])
  const colors = useMemo(() => [...new Set(random.map(photo => photo.color))]
    .sort((a, b) => window.courtsCopy.label(a).localeCompare(window.courtsCopy.label(b), lang)), [random,lang])
  const filtered = useMemo(() => random.filter(photo =>
    (!sport || (primaryOnly ? window.atlasData.primary(photo) === sport : photo.sp.includes(sport))) &&
    (!color || photo.color === color) &&
    (!district || (locations?.get(photo.n)?.district || window.atlasData.unknown) === district && !!locations) &&
    (!neighborhood || locations?.get(photo.n)?.neighborhood === neighborhood)
  ), [random, sport, color, district, neighborhood, locations, primaryOnly])
  const rarity = useMemo(() => {
    const counts = new Map()
    for (const p of random) {
      const key = JSON.stringify([window.atlasData.primary(p),p.color])
      counts.set(key,(counts.get(key)||0)+1)
    }
    return p => counts.get(JSON.stringify([window.atlasData.primary(p),p.color]))
  }, [random])
  const photos = useMemo(() => order === 'color' ? [...filtered].sort((a, b) => {
    const x = colorPosition(a.hex), y = colorPosition(b.hex)
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || Number(a.n) - Number(b.n)
  }) : order === 'rarity' ? [...filtered].sort((a,b) => rarity(a)-rarity(b) || Number(a.n)-Number(b.n)) : filtered,
  [filtered, order, rarity])

  useEffect(() => {
    const resize = () => setSize(getSize())
    const move = event => {
      const current = gesture.current
      if (!current || current.id !== event.pointerId) return
      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 6) current.moved = true
    }
    const end = event => {
      move(event)
      if (event.type === 'pointercancel' && gesture.current?.id === event.pointerId) {
        gesture.current.moved = true
      }
    }
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', end, true)
    window.addEventListener('pointercancel', end, true)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', end, true)
      window.removeEventListener('pointercancel', end, true)
    }
  }, [])

  const filters = new URLSearchParams(Object.entries({sport,color,district,neighborhood,primary:primaryOnly ? '1' : ''}).filter(([,v])=>v)).toString()
  return <>
    <PageNav active="grid" filters={filters} />
    <main ref={gridRef} tabIndex={0} aria-label={t('gallery')}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return
        const directions = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }
        const direction = directions[event.key]
        if (direction) {
          event.preventDefault()
          gridRef.current.querySelector('.thiings-layer')?.dispatchEvent(new WheelEvent('wheel', {
            deltaX: direction[0] * size, deltaY: direction[1] * size, bubbles: true, cancelable: true
          }))
        }
      }}
      className="grid-shell fit-images"
      onPointerDownCapture={event => {
        if (event.isPrimary && event.button === 0) {
          gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
        }
      }}
      onClickCapture={event => {
        if (event.detail !== 0 && gesture.current?.moved) {
          event.preventDefault()
          event.stopPropagation()
        }
        gesture.current = null
      }}>
      {photos.length > 0 ? <ThiingsGrid key={order + '|' + sport + '|' + color + '|' + district + '|' + neighborhood} gridSize={size} gridHeight={2 * (size - 40) + 40}
        initialPosition={{ x: size / 2, y: -size * .43 }}
        className="thiings-layer"
        renderItem={({ gridIndex }) => {
          const photo = photos[gridIndex % photos.length]
          return <button className="grid-photo" type="button" aria-label={t('viewCourt')+' ' + photo.number}
            onClick={() => setSelected(photo)}>
            <img src={'mini/' + photo.n + '.webp'} alt="" draggable={false} decoding="async" />
          </button>
        }} /> : <p className="empty">{geoError ? t('geoError') : (district || neighborhood) && !locations ? t('geoLoading') : t('noPhotos')}</p>}
    </main>
    <PageFooter>
      <button className="gallery-control" type="button" aria-pressed={order === 'color'}
        onClick={() => setOrder(current => current === 'color' ? 'random' : 'color')}>
        {t('sortColor')}
      </button>
      <button className="gallery-control" type="button" aria-pressed={order === 'rarity'}
        onClick={() => setOrder(current => current === 'rarity' ? 'random' : 'rarity')}>{t('sortRarity')}</button>
      <TextSelect label="sport"  value={sport} onChange={setSport} options={[['',t('allSports')], ...sports.map(v => [v,window.courtsCopy.label(v)])]} />
      <TextSelect label="colour" value={color} onChange={setColor} options={[['',t('allColours')], ...colors.map(v => [v,window.courtsCopy.label(v)])]} />
      {(sport || color || district || neighborhood) && <button className="gallery-control" type="button"
        onClick={() => { setSport(''); setColor(''); setDistrict(''); setNeighborhood('') }}>{t('clear')}</button>}
    </PageFooter>
    <PhotoDetails selected={selected} onClose={() => setSelected(null)} />
  </>
}

const gridRoot = document.getElementById('gallery-root')
const mapRoot = document.getElementById('map-root')
if (gridRoot) createRoot(gridRoot).render(<Gallery />)
if (mapRoot) createRoot(mapRoot).render(<MapPage />)
