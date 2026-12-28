import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import ThiingsGrid from './ThiingsGrid'
import { PageNav, PageFooter, FooterDropdown, filterOptions, PhotoDetails, useLanguage } from './shared'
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

const GridPhoto = memo(function GridPhoto({photo, visible, previewsReady, label, onSelect}) {
  const [loaded, setLoaded] = useState(false)
  const previews = window.courtPreviews
  const cell = previewsReady && !loaded && previews.cell(photo.n)
  const sheet = cell && previews.ready(cell.page)
  const percentage = index => index * 100 / (previews.columns - 1) + '%'
  return <button className="grid-photo" type="button" aria-label={label}
    tabIndex={visible ? 0 : -1}
    onPointerEnter={event => {
      if (event.pointerType === 'mouse') window.courtDetailPhoto.hint(photo.n)
    }}
    onPointerLeave={() => window.courtDetailPhoto.hint()}
    onClick={event => onSelect({photo, image: event.currentTarget.querySelector('img')})}>
    {sheet && <span className="grid-photo-preview" aria-hidden="true" style={{
      backgroundImage: 'url(' + previews.url(cell.page) + ')',
      backgroundSize: (previews.columns * 100) + '%',
      backgroundPosition: percentage(cell.column) + ' ' + percentage(cell.row)
    }} />}
    <img src={'mini/' + encodeURIComponent(photo.n) + '.webp'} alt="" draggable={false}
      decoding="async" fetchPriority={visible ? 'auto' : 'low'}
      onLoad={() => setLoaded(true)} className={loaded ? 'loaded' : undefined} />
  </button>
})

function Gallery() {
  const lang=useLanguage()
  const t=window.courtsI18n.t
  const [query] = useState(() => new URLSearchParams(location.search))
  const [order, setOrder] = useState(() => query.get('sort') === 'color' ? 'color' : 'random')
  const [sport, setSport] = useState(() => query.get('sport') || '')
  const [color, setColor] = useState(() => query.get('color') || '')
  const [district, setDistrict] = useState(() => query.get('district') || '')
  const [neighborhood, setNeighborhood] = useState(() => query.get('neighborhood') || '')
  const [locations, setLocations] = useState(null)
  const [geoError, setGeoError] = useState(false)
  const [selected, setSelected] = useState(() => {
    const photo = window.pistasGalleryPhotos.find(p => p.n === query.get('court'))
    return photo ? {photo} : null
  })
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
    const columns = width >= 1200 ? 12 : width >= 900 ? 9 : width >= 600 ? 7 : width >= 375 ? 4 : 3
    return Math.min(210, Math.round(width / columns))
  }
  const [size, setSize] = useState(getSize)
  const gridRef = useRef(null)
  const [random] = useState(() => shuffle(window.pistasGalleryPhotos))
  const [previewsReady, setPreviewsReady] = useState(false)
  const gesture = useRef(null)
  const options = useMemo(filterOptions, [lang])
  const filtered = useMemo(() => random.filter(photo =>
    (!sport || (primaryOnly ? window.atlasData.primary(photo) === sport : photo.sp.includes(sport))) &&
    (!color || photo.color === color) &&
    (!district || (locations?.get(photo.n)?.district || window.atlasData.unknown) === district && !!locations) &&
    (!neighborhood || locations?.get(photo.n)?.neighborhood === neighborhood)
  ), [random, sport, color, district, neighborhood, locations, primaryOnly])
  const photos = useMemo(() => order === 'color' ? [...filtered].sort((a, b) => {
    const x = colorPosition(a.hex), y = colorPosition(b.hex)
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || Number(a.n) - Number(b.n)
  }) : filtered, [filtered, order])

  useEffect(() => {
    if (!window.courtPreviews) return
    let active = true
    // Let the first screen's thumbnails start before warming low-priority sheets.
    const timer = setTimeout(() => {
      window.courtPreviews.warm(random.map(photo => photo.n)).then(() => {
        if (active) setPreviewsReady(true)
      })
    }, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [random])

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
  const mapQuery = new URLSearchParams(filters)
  if (selected) mapQuery.set('court', selected.photo.n)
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
        renderItem={({ gridIndex, visible }) => {
          const photo = photos[gridIndex % photos.length]
          return <GridPhoto key={photo.n} photo={photo} visible={visible} previewsReady={previewsReady}
            label={t('viewCourt')+' ' + photo.number} onSelect={setSelected} />
        }} /> : <p className="empty">{geoError ? t('geoError') : (district || neighborhood) && !locations ? t('geoLoading') : t('noPhotos')}</p>}
    </main>
    <PageFooter>
      <button className="gallery-control" type="button" aria-pressed={order === 'color'}
        onClick={() => setOrder(current => current === 'color' ? 'random' : 'color')}>
        {t('sortColor')}
      </button>
      <FooterDropdown label="sport" value={sport} onChange={setSport}
        options={[['',t('allSports')], ...options.sports]} />
      <FooterDropdown label="colour" value={color} onChange={setColor}
        options={[['',t('allColours')], ...options.colors]} />
      {(sport || color || district || neighborhood) && <button className="gallery-control" type="button"
        onClick={() => { setSport(''); setColor(''); setDistrict(''); setNeighborhood('') }}>{t('clear')}</button>}
    </PageFooter>
    <PhotoDetails selected={selected} onClose={() => setSelected(null)} mapHref={'mapa-fotos.html?' + mapQuery} />
  </>
}

const gridRoot = document.getElementById('gallery-root')
const mapRoot = document.getElementById('map-root')
if (gridRoot) createRoot(gridRoot).render(<Gallery />)
if (mapRoot) createRoot(mapRoot).render(<MapPage />)
