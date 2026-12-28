import React, { useEffect, useMemo, useRef, useState } from 'react'
import { PageNav, PageFooter, FooterDropdown, filterOptions, PhotoDetails, useLanguage } from './shared'
import { installMapImagery } from './map-imagery'
import { photoCenter } from './map-footprint'

const COURT_ZOOM = 18
const STYLE = 'mapbox://styles/quiquenieto/c58esj410ncluofgr1x1dr1ql'
export default function MapPage() {
  const lang=useLanguage()
  const t=window.courtsI18n.t
  const [filters, setFilters] = useState(() => {
    const incoming=new URLSearchParams(location.search), q=new URLSearchParams()
    for (const key of ['sport','color','district','neighborhood','primary']) if (incoming.get(key)) q.set(key,incoming.get(key))
    return q
  })
  const options = useMemo(filterOptions, [lang])
  const updateFilter = (key, value) => {
    setFilters(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      history.replaceState(null, '', location.pathname + (next.size ? '?' + next : '') + location.hash)
      return next
    })
  }
  const container = useRef(null)
  const mapRef = useRef(null)
  const [linkedCourt] = useState(() => {
    const id = new URLSearchParams(location.search).get('court')
    return window.pistasGalleryPhotos.find(photo => photo.n === id && photo.coord)
  })
  const highlightedCourt = useRef(linkedCourt)

  function locateCourt(photo) {
    highlightedCourt.current = photo
    mapRef.current?.jumpTo({ center: photoCenter(photo), zoom: COURT_ZOOM })
    mapRef.current?.triggerRepaint()
  }
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!window.MAPBOX_PUBLIC_TOKEN?.startsWith('pk.')) {
      setError('tokenError')
      return
    }
    const gl = window.mapboxgl
    if (!gl || !gl.supported()) {
      setError('webgl')
      return
    }
    const focus = highlightedCourt.current
    const map = new gl.Map({
      container: container.current,
      accessToken: window.MAPBOX_PUBLIC_TOKEN,
      style: STYLE,
      center: focus ? photoCenter(focus) : [-3.744, 40.403],
      zoom: focus ? COURT_ZOOM : 14, hash: true, projection: 'mercator',
      minZoom: 9, maxZoom: 21, maxPitch: 0, dragRotate: false, minTileCacheSize: 64,
      attributionControl: false
    })
    mapRef.current = map
    map.touchZoomRotate.disableRotation()
    map.addControl(new gl.AttributionControl({ compact: true,
      customAttribution: 'Orthophotos © Madrid City Council and the Community of Madrid · PNOA / IGN' }), 'bottom-left')
    let cancelled=false, removeLayer=()=>{}
    window.atlasData.filterPhotos(window.pistasGalleryPhotos,filters).then(photos=>{
      if (!cancelled) {
        const filtered = ['sport','color','district','neighborhood'].some(key => filters.has(key))
        removeLayer = installMapImagery(map, photos, setSelected, filtered,
          () => highlightedCourt.current, map.getContainer().parentElement)
      }
    }).catch(()=>{if(!cancelled) setError('geoFilters')})
    let styleLoaded = false
    setError('')
    const timeout = window.setTimeout(() => {
      if (!styleLoaded) setError('slowMap')
    }, 20000)
    map.on('style.load', () => {
      // Keep the provider's geometry and labels while quieting its palette.
      for (const layer of map.getStyle().layers || []) {
        const id = layer.id
        const set = (property, value) => {
          try { map.setPaintProperty(id, property, value) } catch { /* unsupported layer property */ }
        }
        if (layer.type === 'background') set('background-color', '#ffffff')
        if (layer.type === 'fill') {
          const shade = /water|park|landuse|landcover/i.test(id) ? '#e9e9e9'
            : /building/i.test(id) ? '#eeeeee' : '#f7f7f7'
          set('fill-color', shade)
        }
        if (layer.type === 'line') set('line-color', /boundary|admin/i.test(id) ? '#d5d5d5' : '#e1e1e1')
        if (layer.type === 'fill-extrusion') set('fill-extrusion-color', '#e9e9e9')
        if (layer.type === 'symbol') {
          set('text-color', '#858585')
          set('text-halo-color', '#ffffff')
          set('icon-opacity', 0)
          if (/poi|transit|airport|business/i.test(id)) set('text-opacity', 0)
          else set('text-opacity', .8)
        }
      }
      styleLoaded = true
      window.clearTimeout(timeout)
      setError('')
    })
    map.on('load', () => {
      styleLoaded = true
      window.clearTimeout(timeout)
      setError('')
    })
    map.on('error', event => {
      // Tile and photo errors also use Mapbox's error event. They must not
      // report a failure of the entire style after it has loaded.
      const error = event.error
      const message = String(error?.message || '')
      const styleRequest = /(?:api\.mapbox\.com\/styles\/|mapbox:\/\/styles\/)/i.test(message)
      const status = error?.status || error?.statusCode
      if (!styleLoaded && (styleRequest || status === 401 || status === 403)) {
        window.clearTimeout(timeout)
        setError(status === 401 || status === 403
          ? 'tokenError'
          : 'mapError')
      }
    })
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      removeLayer()
      map.remove()
      mapRef.current = null
    }
  }, [attempt,filters])
  return <>
    <PageNav active="map" filters={filters.toString()} />
    <main className="map-canvas" aria-label={t('mapLabel')}>
      <div className="map-surface" ref={container} />
    </main>
    {error && <div className="map-error" role="status">
      <p>{t(error)}</p>
      <button className="gallery-control" onClick={() => setAttempt(value => value + 1)}>{t('retry')}</button>
    </div>}
    <PageFooter>
      <FooterDropdown label="sport" value={filters.get('sport') || ''} onChange={v => updateFilter('sport', v)}
        options={[['',t('allSports')], ...options.sports]} />
      <FooterDropdown label="colour" value={filters.get('color') || ''} onChange={v => updateFilter('color', v)}
        options={[['',t('allColours')], ...options.colors]} />
      {(filters.get('sport') || filters.get('color') || filters.get('district') || filters.get('neighborhood')) &&
        <button className="gallery-control" onClick={() => {
          setFilters(new URLSearchParams())
          history.replaceState(null, '', location.pathname + location.hash)
        }}>{t('clear')}</button>}
    </PageFooter>
    <PhotoDetails selected={selected} onClose={() => setSelected(null)} onLocate={locateCourt} />
  </>
}
