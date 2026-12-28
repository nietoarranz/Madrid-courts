/* Shared editorial language state. Catalogue values are always kept as identifiers. */
(() => {
  const en = {
    views:'Views', stats:'Stats', map:'Map', grid:'Grid', about:'About', close:'Close', menu:'Menu',
    switch:'Switch language to Spanish', sortColor:'Order by Colour', sortRarity:'Order by Rarity',
    sport:'Sport', colour:'Colour', district:'District', neighbourhood:'Neighbourhood', group:'Group by',
    allSports:'All sports', allColours:'All colours', clear:'Clear filters', loading:'Loading…',
    empty:'No results', unknown:'Unknown', noData:'No data', unavailable:'Not available',
    viewMap:'View on map', openGoogleMaps:'Open in Google Maps',
    copyCoordinates:'Copy coordinates', coordinatesCopied:'Coordinates copied.',
    coordinatesCopyFailed:'Could not copy coordinates.',
    total:'Total', measure:'Measure', area:'Per km²', population:'Per 10,000 residents',
    sources:'Sources and methodology', title:'Stats · Madrid Courts', mapTitle:'Map · Madrid Courts', gridTitle:'Grid · Madrid Courts',
    aboutIntro:"Madrid Courts is an independent visual study of Madrid's sports courts, exploring the city's colours, geometry and sporting landscape from above.",
    aboutChapter:'The first chapter of Madrid Atlas, a series of visual studies exploring the city from different perspectives.',
    aboutPerspectives:'Three perspectives',
    aboutGrid:"A photographic collection of the city's courts, organised by sport and colour.",
    aboutMap:'Discover the courts in their geographical context across Madrid.',
    aboutStats:'Explore the numbers, colours and patterns behind the collection.',
    aboutAuthorTitle:'About the author',
    aboutAuthor:'Created by Enrique Nieto Arranz, a product designer based in Madrid with a background in computer engineering and an interest in photography, data visualisation and urban spaces.',
    aboutAuthorLink:'nietoarranz.com (opens in a new tab)',
    aboutCredits:'Sources and credits',
    aboutGeometry:'Court geometries © {osm} ({odbl}).',
    aboutOsm:'OpenStreetMap contributors',
    aboutData:'{boundaries} and {population} © Madrid City Council ({cc}).',
    aboutBoundaries:'Administrative boundaries',
    aboutPopulation:'Population figures',
    aboutImagery:'Orthophotos © {city}, {community} and {pnoa} ({pnoaTerms}).',
    aboutPnoaTerms:'PNOA licence and attribution',
    aboutCity:'Madrid City Council',
    aboutCommunity:'the Community of Madrid',
    aboutBasemap:'Basemap © {mapbox} © {osm}.',
    aboutPrivacy:'The map connects to Mapbox, which may receive your IP address and information about your browser and use of the map. See the {privacy}. Your language preference is stored in this browser.',
    aboutPrivacyLink:'Mapbox privacy policy',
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
    viewMap:'Ver en el mapa', openGoogleMaps:'Abrir en Google Maps',
    copyCoordinates:'Copiar coordenadas', coordinatesCopied:'Coordenadas copiadas.',
    coordinatesCopyFailed:'No se han podido copiar las coordenadas.',
    total:'Total', measure:'Medida', area:'Por km²', population:'Por 10.000 habitantes',
    sources:'Fuentes y metodología', title:'Estadísticas · Madrid Courts', mapTitle:'Mapa · Madrid Courts', gridTitle:'Cuadrícula · Madrid Courts',
    aboutIntro:'Madrid Courts es un estudio visual independiente de las pistas deportivas de Madrid que explora los colores, la geometría y el paisaje deportivo de la ciudad desde el aire.',
    aboutChapter:'El primer capítulo de Madrid Atlas, una serie de estudios visuales que exploran la ciudad desde distintas perspectivas.',
    aboutPerspectives:'Tres perspectivas',
    aboutGrid:'Una colección fotográfica de las pistas de la ciudad, organizada por deporte y color.',
    aboutMap:'Descubre las pistas en su contexto geográfico dentro de Madrid.',
    aboutStats:'Explora las cifras, los colores y los patrones que esconde la colección.',
    aboutAuthorTitle:'Sobre el autor',
    aboutAuthor:'Creado por Enrique Nieto Arranz, diseñador de producto afincado en Madrid, con formación en ingeniería informática e interés por la fotografía, la visualización de datos y los espacios urbanos.',
    aboutAuthorLink:'nietoarranz.com (se abre en una pestaña nueva)',
    aboutCredits:'Fuentes y créditos',
    aboutGeometry:'Geometrías de las pistas © {osm} ({odbl}).',
    aboutOsm:'colaboradores de OpenStreetMap',
    aboutData:'{boundaries} y {population} © Ayuntamiento de Madrid ({cc}).',
    aboutBoundaries:'Límites administrativos',
    aboutPopulation:'cifras de población',
    aboutImagery:'Ortofotos © {city}, {community} y {pnoa} ({pnoaTerms}).',
    aboutPnoaTerms:'licencia y atribución del PNOA',
    aboutCity:'Ayuntamiento de Madrid',
    aboutCommunity:'Comunidad de Madrid',
    aboutBasemap:'Mapa base © {mapbox} © {osm}.',
    aboutPrivacy:'El mapa se conecta a Mapbox, que puede recibir tu dirección IP e información sobre tu navegador y el uso del mapa. Consulta la {privacy}. La preferencia de idioma se guarda en este navegador.',
    aboutPrivacyLink:'política de privacidad de Mapbox',
    gallery:'Galería infinita de pistas. Usa las flechas para desplazarte.', viewCourt:'Ver pista', court:'Pista',
    aerial:'Vista aérea', surface:'Superficie', year:'Año de la fotografía', coordinates:'Coordenadas',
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
    document.title = 'Madrid Courts'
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
