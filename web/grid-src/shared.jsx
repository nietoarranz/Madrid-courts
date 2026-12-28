import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function useLanguage() {
  const [lang,setLang] = useState(window.courtsI18n.lang)
  useEffect(() => {
    const update=()=>setLang(window.courtsI18n.lang)
    window.addEventListener('courtslanguagechange',update)
    return ()=>window.removeEventListener('courtslanguagechange',update)
  },[])
  return lang
}
const t = key => window.courtsI18n.t(key)

export function PageNav({ active, filters = '' }) {
  useLanguage()
  const suffix = filters ? '?' + filters : ''
  return <header className="app-header">
    <a className="wordmark" href="explorar.html">Madrid Courts</a>
    <nav className="page-nav" aria-label={t('views')}>
      <a href={'explorar.html' + suffix} aria-current={active === 'grid' ? 'page' : undefined}>{t('grid')}</a>
      <a href={'mapa-fotos.html' + suffix} aria-current={active === 'map' ? 'page' : undefined}>{t('map')}</a>
      <a href="estadisticas.html" aria-current={active === 'stats' ? 'page' : undefined}>{t('stats')}</a>
    </nav>
  </header>
}

export function PageFooter({ children }) {
  useLanguage()
  return <footer className="app-footer">
    <div className="gallery-controls">{children}</div>
    <div className="footer-end">
      <button className="gallery-control" type="button" data-about>{t('about')}</button>
      <button className="gallery-control" type="button" data-language aria-label={t('switch')}>{window.courtsI18n.lang==='en-GB'?'EN':'ES'}</button>
    </div>
  </footer>
}

export function FooterDropdown({ label, value, onChange, options }) {
  const trigger = useRef(null)
  const dropdown = useRef(null)
  useLayoutEffect(() => {
    dropdown.current = window.createEditorialDropdown(trigger.current, { placement: 'up' })
    return () => dropdown.current.destroy()
  }, [])
  useLayoutEffect(() => {
    const heading = t(label)
    dropdown.current.update({ heading, value, onChange, options, triggerText: value ? undefined : heading })
  })
  return <div className="footer-dropdown">
    <button ref={trigger} className="text-control" type="button" data-active={!!value} />
  </div>
}

export function filterOptions() {
  const photos = window.pistasGalleryPhotos
  const sorted = values => [...new Set(values)].sort((a,b) => window.courtsCopy.label(a).localeCompare(window.courtsCopy.label(b), window.courtsI18n.lang))
  const swatches = new Map(window.atlasData.colors(window.atlasData.records(photos)).map(({ name, hex }) => [name, hex]))
  return {
    sports: sorted(photos.flatMap(p => p.sp)).map(v => [v,window.courtsCopy.label(v)]),
    colors: sorted(photos.map(p => p.color)).map(v => [v,window.courtsCopy.label(v),{ swatch: swatches.get(v) }])
  }
}

export function PhotoDetails({ selected, onClose, mapHref, onLocate }) {
  useLanguage()
  const dialog = useRef(null)
  useLayoutEffect(() => {
    if (selected && !dialog.current.open) {
      dialog.current.showModal()
      dialog.current.scrollTop = 0
    }
  }, [selected])

  return <dialog ref={dialog} className="photo-details" aria-labelledby="detail-title"
    onClose={onClose}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        dialog.current.close()
      }
    }}>
    {selected && <CourtEntry key={selected.photo.n} photo={selected.photo} preview={selected.image} mapHref={mapHref}
      close={() => dialog.current.close()} onLocate={onLocate} />}
  </dialog>
}

function CourtEntry({ photo, preview, close, mapHref, onLocate }) {
  const [copyStatus, setCopyStatus] = useState('')
  const image = useRef(null)
  useLayoutEffect(() => {
    window.courtDetailPhoto.render(image.current, photo.n, preview)
  }, [photo.n, preview])
  const sports = photo.sp.map(window.courtsCopy.label)
  const coordinates = photo.coord?.split(',').map(value => value.trim()).join(', ')
  const googleMapsQuery = new URLSearchParams({
    api: '1', map_action: 'map', center: photo.coord, zoom: '19', basemap: 'satellite'
  })

  async function copyCoordinates() {
    try {
      await navigator.clipboard.writeText(coordinates)
      setCopyStatus('coordinatesCopied')
    } catch {
      setCopyStatus('coordinatesCopyFailed')
    }
  }

  return <div className="detail-layout">
    <header className="detail-heading">
      <h2 id="detail-title">{photo.number}</h2>
      <button className="detail-close" type="button" onClick={close}>{t('close')}</button>
    </header>
    <img ref={image} className="detail-photo"
      alt={[t('aerial'), ...sports].join(' · ')} />
    <dl className="detail-metadata">
      <div>
        <dt>{t('sport')}</dt>
        <dd>{sports.join(' · ') || t('noData')}</dd>
      </div>
      <div>
        <dt>{t('colour')}</dt>
        <dd className="detail-color">
          <span className="color-swatch" style={{ backgroundColor: photo.hex }} aria-hidden="true" />
          <span>{window.courtsCopy.label(photo.color)}</span>
          <span>{photo.hex?.toUpperCase() || t('noData')}</span>
        </dd>
      </div>
      <div>
        <dt>{t('year')}</dt>
        <dd>{photo.year || t('noData')}</dd>
      </div>
      <div>
        <dt>{t('coordinates')}</dt>
        <dd>
          {coordinates ? <button className="detail-coordinates" type="button" onClick={copyCoordinates}
            title={t('copyCoordinates')}>{coordinates}</button> : t('noData')}
          <span className="detail-copy-status" role="status">{copyStatus && t(copyStatus)}</span>
        </dd>
      </div>
    </dl>
    {coordinates && <div className="detail-actions">
      {onLocate
        ? <button className="detail-action detail-action-primary" type="button" onClick={() => {
          close()
          onLocate(photo)
        }}>{t('viewMap')} <ActionArrow /></button>
        : <a className="detail-action detail-action-primary" href={mapHref} onClick={event => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close()
        }}>{t('viewMap')} <ActionArrow /></a>}
      <a className="detail-action" href={'https://www.google.com/maps/@?' + googleMapsQuery}
        target="_blank" rel="noopener noreferrer">{t('openGoogleMaps')} <ActionArrow external /></a>
    </div>}
  </div>
}

function ActionArrow({ external }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
    <path d={external ? 'M6 18 18 6 M8 6h10v10' : 'M3 12h17 M13 5l7 7-7 7'} />
  </svg>
}
