/* Shared editorial language state. Catalogue values are always kept as identifiers. */
(() => {
  const en = {
    views:'Views', stats:'Stats', map:'Map', grid:'Grid', about:'About', close:'Close', menu:'Menu',
    switch:'Switch language to Spanish', sortColor:'Order by Colour', sortRarity:'Order by Rarity',
    sport:'Sport', colour:'Colour', district:'District', neighbourhood:'Neighbourhood', group:'Group by',
    allSports:'All sports', allColours:'All colours', clear:'Clear filters', loading:'Loading…',
    empty:'No results', unknown:'Unknown', noData:'No data', unavailable:'Not available',
    viewMap:'View on map', total:'Total', measure:'Measure', area:'Per km²', population:'Per 10,000 residents',
    sources:'Sources and methodology', title:'Stats · Madrid Courts', mapTitle:'Map · Madrid Courts', gridTitle:'Grid · Madrid Courts',
    aboutTitle:'About Madrid Courts', aboutIntro:'An independent photographic catalogue of Madrid’s courts and pitches, seen from above.',
    aboutExplore:'Explore the photographs in the Grid or Map, or visit Stats for the patterns in the published catalogue.',
    aboutCredit:'Orthophotos © Madrid City Council and the Community of Madrid · PNOA / IGN. Map © Mapbox © OpenStreetMap contributors.',
    gallery:'Infinite court gallery. Use arrow keys to pan.', viewCourt:'View court', court:'Court',
    aerial:'Aerial view', surface:'Surface', year:'Photo year', coordinates:'Coordinates',
    noPhotos:'No photographs match these filters.', geoError:'City boundaries could not be loaded.',
    geoLoading:'Loading city boundaries…', mapLabel:'Court map', retry:'Try again',
    webgl:'Mapbox requires WebGL. Enable graphics acceleration to view the map.',
    geoFilters:'Geographical filters could not be loaded.', slowMap:'The map style is taking longer to load. You can try again.',
    tokenError:'Mapbox could not access this map. Check that the public token is configured and allows this URL and style.',
    mapError:'The map style could not be loaded. You can try again.'
  }
  const es = {
    views:'Vistas', stats:'Estadísticas', map:'Mapa', grid:'Cuadrícula', about:'Acerca de', close:'Cerrar', menu:'Menú',
    switch:'Cambiar idioma a inglés', sortColor:'Ordenar por color', sortRarity:'Ordenar por rareza',
    sport:'Deporte', colour:'Color', district:'Distrito', neighbourhood:'Barrio', group:'Agrupar por',
    allSports:'Todos los deportes', allColours:'Todos los colores', clear:'Restablecer filtros', loading:'Cargando…',
    empty:'Sin resultados', unknown:'Desconocido', noData:'Sin datos', unavailable:'No disponible',
    viewMap:'Ver en el mapa', total:'Total', measure:'Medida', area:'Por km²', population:'Por 10.000 habitantes',
    sources:'Fuentes y metodología', title:'Estadísticas · Madrid Courts', mapTitle:'Mapa · Madrid Courts', gridTitle:'Cuadrícula · Madrid Courts',
    aboutTitle:'Acerca de Madrid Courts', aboutIntro:'Un catálogo fotográfico independiente de las pistas deportivas de Madrid, vistas desde arriba.',
    aboutExplore:'Explora las fotografías en Cuadrícula o Mapa, o visita Estadísticas para descubrir los patrones del catálogo publicado.',
    aboutCredit:'Ortofotos © Ayuntamiento de Madrid y Comunidad de Madrid · PNOA / IGN. Mapa © Mapbox © colaboradores de OpenStreetMap.',
    gallery:'Galería infinita de pistas. Usa las flechas para desplazarte.', viewCourt:'Ver pista', court:'Pista',
    aerial:'Vista aérea', surface:'Superficie', year:'Año de la foto', coordinates:'Coordenadas',
    noPhotos:'No hay fotografías que coincidan con estos filtros.', geoError:'No se han podido cargar los límites de la ciudad.',
    geoLoading:'Cargando los límites de la ciudad…', mapLabel:'Mapa de pistas', retry:'Reintentar',
    webgl:'Mapbox requiere WebGL. Activa la aceleración gráfica para ver el mapa.',
    geoFilters:'No se han podido cargar los filtros geográficos.', slowMap:'El estilo del mapa está tardando en cargar. Puedes volver a intentarlo.',
    tokenError:'Mapbox no ha podido acceder al mapa. Comprueba que el token público esté configurado y permita esta URL y este estilo.',
    mapError:'No se ha podido cargar el estilo del mapa. Puedes volver a intentarlo.'
  }
  const storageKey = 'madrid-courts:language'
  let lang = 'en-GB'
  try { const saved = localStorage.getItem(storageKey); if (saved === 'es-ES' || saved === 'en-GB') lang = saved } catch {}
  const dictionaries = { 'en-GB':en, 'es-ES':es }
  const t = key => dictionaries[lang][key] ?? en[key] ?? key
  const number = (n, options = {}) => new Intl.NumberFormat(lang,{useGrouping:'always',...options}).format(n)
  const plural = (n, one, many) => new Intl.PluralRules(lang).select(n) === 'one' ? one : many
  const count = (n, one, many) => number(n)+' '+plural(n,one,many)
  function apply() {
    document.documentElement.lang = lang
    const page = location.pathname.endsWith('estadisticas.html') ? 'title' : location.pathname.endsWith('mapa-fotos.html') ? 'mapTitle' : 'gridTitle'
    document.title = t(page)
  }
  function toggle() {
    lang = lang === 'en-GB' ? 'es-ES' : 'en-GB'
    try { localStorage.setItem(storageKey,lang) } catch {}
    apply()
    window.dispatchEvent(new Event('courtslanguagechange'))
  }
  window.courtsI18n = { t, number, plural, count, toggle, get lang(){return lang}, dictionaries }
  apply()
})()
