import React, { useEffect, useRef, useState } from 'react'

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

export function TextSelect({ label, value, onChange, options }) {
  label=t(label)
  return <label className="text-control" data-active={!!value && value !== 'random'}>
    <span>{value && value !== 'random' && label !== 'Order by Colour'
      ? (options.find(([key]) => key === value)?.[1] || value) : label}</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>
}

export function filterOptions() {
  const photos = window.pistasGalleryPhotos
  const sorted = values => [...new Set(values)].sort((a,b) => window.courtsCopy.label(a).localeCompare(window.courtsCopy.label(b), window.courtsI18n.lang))
  return {
    sports: sorted(photos.flatMap(p => p.sp)).map(v => [v,window.courtsCopy.label(v)]),
    colors: sorted(photos.map(p => p.color)).map(v => [v,window.courtsCopy.label(v)])
  }
}

export function PhotoDetails({ selected, onClose }) {
  useLanguage()
  const dialog = useRef(null)
  useEffect(() => {
    if (selected && !dialog.current.open) dialog.current.showModal()
  }, [selected])
  const fields = selected ? [
    [t('sport'), selected.sp.map(window.courtsCopy.label).join(' · ')],
    [t('surface'), window.courtsCopy.label(selected.s)],
    [t('year'), selected.year],
    [t('coordinates'), selected.coord?.replace(',', ', ') || t('noData')]
  ] : []
  const attrs = selected ? window.pistasGalleryAttributes(selected) : {}
  return <dialog ref={dialog} className="photo-details" aria-labelledby="detail-title"
    onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
    {selected && <>
      <div className="detail-head">
        <h2 id="detail-title">{attrs.name || t('court')} / {selected.number}</h2>
        <button className="gallery-control" onClick={() => dialog.current.close()}>{t('close')} ×</button>
      </div>
      <img className="detail-photo" src={'hd/' + selected.n + '.webp'}
        alt={t('aerial')+' · ' + selected.sp.map(window.courtsCopy.label).join(', ')} />
      <dl>
        {fields.map(([label, value], index) => <React.Fragment key={label}>
          <div><dt>{label}</dt><dd>{value}</dd></div>
          {index === 0 && <div>
            <dt>{t('colour')}</dt>
            <dd className="detail-color">
              <span className="color-swatch" style={{ backgroundColor: selected.hex }} aria-hidden="true" />
              <span>{window.courtsCopy.label(selected.color)} · {selected.hex || t('noData')}</span>
            </dd>
          </div>}
        </React.Fragment>)}
      </dl>
      <a className="maps-button" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(selected.coord)}
        target="_blank" rel="noopener noreferrer">Google Maps ↗</a>
    </>}
  </dialog>
}
