(() => {
  const I = window.courtsI18n
  const en = {
    heading:'The colours of sport in the city.', subtitle:'Madrid through its courts.', census:'Courts and pitches',
    collection:'The collection', dots:'Each dot represents one court.', groupDots:'Group dots', censusInstruction:'Select an option below to highlight the entries.', censusSports:'Sports', censusDistricts:'Districts',
    sports:'Sports', games:'The games we play.', sportsDesc:"A breakdown of Madrid's courts and pitches by sport.",
    sportChart:'Courts by sport', sportTicks:'Each line represents 5 courts.', singleTick:'Each line represents one court.', colors:'Colour', colorHeading:'The colours of Madrid.',
    colorDesc:"A look at the city's sporting surfaces through colour.", palette:"Madrid's colour palette",
    paletteDesc:'Each line represents a court.', paletteAria:'Distribution of court colours',
    eachColor:'What colour is each sport?', eachColorDesc:'Each bar shows the colour breakdown of a sport.',
    segment:'Hover over a segment to see its breakdown.', matrix:'Sport × colour',
    matrixDesc:'The larger the circle, the more courts share that combination of sport and colour.',
    circle:'', geography:'Geography', city:'The shape of the city.',
    geoDesc:'How courts are distributed across Madrid, from its neighbourhoods to its outer edges.',
    districtChart:'Courts by district', neighborhoodChart:'A closer look at the selected district', districtSports:'Sports in the selected district', profiles:'District profiles',
    distance:'From kilometre zero', distanceDesc:'Straight-line distance from Puerta del Sol, grouped into one-kilometre intervals.',
    maps:'The geography of each sport', mapsDesc:'Each map uses the same scale and extent, making it easier to compare where different sports are played.',
    discoveries:'Discoveries', beyond:'Beyond the ordinary.', discoveriesDesc:'A closer look at the shapes, colours and unexpected patterns within the collection.',
    average:'The average court', averageDesc:'Satellite images are aligned using OpenStreetMap court boundaries, scaled to a common size and blended into a single composite. Only unedited crops with a stable court axis and boundaries contained within the image are included.',
    compositeAria:'Composite of aligned court images', unusual:'The unusual ones',
    unusualDesc:'Some combinations of sport and colour are more unusual than others. These are among the least common in the collection.',
    rareLink:'Explore the rarest courts', orientation:'Which way do courts face?',
    orientationDesc:'Court orientation is measured along its longest axis. Opposite directions are treated as equivalent.',
    sourceStart:'Madrid Courts catalogue. Court geometries © ', osm:'OpenStreetMap contributors',
    admin:'Administrative boundaries © Madrid City Council, ', populationSource:'Population figures © ',
    cityCouncil:'Madrid City Council', ortho:'Orthophotos © Madrid City Council and the Community of Madrid · ',
    method:'Each record represents one court or pitch. For multi-sport courts, the first listed sport is used for statistical classification. Records without valid coordinates are excluded from geographical analyses. '
  }
  const es = {
    heading:'Los colores del deporte en la ciudad.', subtitle:'Madrid a través de sus pistas.', census:'Pistas deportivas',
    collection:'La colección', dots:'Cada punto representa una pista.', groupDots:'Agrupar puntos', censusInstruction:'Selecciona una opción para destacar las pistas.', censusSports:'Deportes', censusDistricts:'Distritos',
    sports:'Deportes', games:'A qué jugamos.', sportsDesc:'Las pistas de Madrid, clasificadas según el deporte al que están destinadas.',
    sportChart:'Pistas por deporte', sportTicks:'Cada línea representa 5 pistas.', singleTick:'Cada línea representa una pista.', colors:'Color', colorHeading:'Los colores de Madrid.',
    colorDesc:'Una mirada al paisaje deportivo de la ciudad a través del color.', palette:'La paleta de Madrid',
    paletteDesc:'Cada línea representa una pista.', paletteAria:'Distribución de colores de las pistas',
    eachColor:'¿De qué color es cada deporte?', eachColorDesc:'Cada barra muestra la proporción de colores de un deporte.',
    segment:'Pasa el cursor sobre un segmento para ver su detalle.', matrix:'Deporte × color',
    matrixDesc:'Cuanto mayor es el círculo, más pistas comparten esa combinación de deporte y color.',
    circle:'', geography:'Geografía', city:'La forma de la ciudad.',
    geoDesc:'Cómo se distribuyen las pistas por Madrid, desde el centro hasta la periferia.',
    districtChart:'Pistas por distrito', neighborhoodChart:'Una mirada al distrito seleccionado', districtSports:'Deportes del distrito seleccionado', profiles:'El perfil de cada distrito',
    distance:'Desde el kilómetro cero', distanceDesc:'Distancia en línea recta desde la Puerta del Sol, agrupada en intervalos de un kilómetro.',
    maps:'La geografía de cada deporte', mapsDesc:'Todos los mapas muestran la misma extensión y escala para facilitar la comparación entre deportes.',
    discoveries:'Descubrimientos', beyond:'Fuera de lo común.', discoveriesDesc:'Una mirada a las formas, los colores y los patrones más inesperados de la colección.',
    average:'La pista media', averageDesc:'Las imágenes de satélite se alinean a partir de los contornos de las pistas en OpenStreetMap, se ajustan a un tamaño común y se superponen para crear una imagen compuesta. Solo se incluyen los recortes sin editar con un eje estable y los contornos dentro de la imagen.',
    compositeAria:'Composición de imágenes de pistas alineadas', unusual:'Las menos habituales',
    unusualDesc:'Algunas combinaciones de deporte y color son menos habituales que otras. Estas se encuentran entre las menos frecuentes de la colección.',
    rareLink:'Explorar las pistas menos comunes', orientation:'¿Hacia dónde se orientan las pistas?',
    orientationDesc:'La orientación de cada pista se mide a partir de su eje longitudinal. Las direcciones opuestas se consideran equivalentes.',
    sourceStart:'Catálogo de Madrid Courts. Geometrías de las pistas © ', osm:'colaboradores de OpenStreetMap',
    admin:'Límites administrativos © Ayuntamiento de Madrid, ', populationSource:'Cifras de población © ',
    cityCouncil:'Ayuntamiento de Madrid', ortho:'Ortofotos © Ayuntamiento de Madrid y Comunidad de Madrid · ',
    method:'Cada registro representa una pista deportiva. En las pistas multideporte se utiliza el primer deporte registrado para su clasificación estadística. Los registros sin coordenadas válidas se excluyen de los análisis geográficos. '
  }
  const translations = { 'en-GB':en, 'es-ES':es }
  const t = key => translations[I.lang][key] ?? en[key]
  const selectors = {
    '.intro h1':'heading','.intro p':'subtitle','.census-number small':'census',
    '#census-title':'collection','#census-instruction':'censusInstruction','#census-sports-title':'censusSports','#census-districts-title':'censusDistricts',
    '#sport-rank':'',
  }
  const nodes = []
  const bind = (selector,key) => document.querySelectorAll(selector).forEach(el => nodes.push([el,key]))
  for (const [selector,key] of Object.entries(selectors)) if(key) bind(selector,key)
  const chapters = [...document.querySelectorAll('.chapter')]
  const figures = [...document.querySelectorAll('.atlas .figure')]
  const chapterKeys = [['sports','games','sportsDesc'],['colors','colorHeading','colorDesc'],['geography','city','geoDesc']]
  chapters.forEach((el,i) => ['h2','p'].forEach((sel,j) => nodes.push([el.querySelector(sel),chapterKeys[i][j+1]])))
  const figureKeys = {
    'Fig. 01':['collection','dots'],
    'Fig. 02':['sportChart','sportTicks'], 'Fig. 03':['palette','paletteDesc'],
    'Fig. 04':['eachColor','eachColorDesc'], 'Fig. 05':['matrix','matrixDesc','circle'],
    'Fig. 06a':['districtChart'], 'Fig. 06b':['neighborhoodChart'],
    'Fig. 06c':['districtSports'], 'Fig. 07':['maps','mapsDesc']
  }
  figures.forEach(el => {
    const keys=figureKeys[el.querySelector('.eyebrow')?.textContent.trim()]
    if(!keys) return
    const h=el.querySelector('.figure-head h3')
    if(h) nodes.push([h,keys[0]])
    el.querySelectorAll('.figure-head p').forEach((p,j)=>{if(keys[j+1])nodes.push([p,keys[j+1]])})
  })
  document.querySelectorAll('.page-nav a').forEach((el,i)=>nodes.push([el,['grid','map','stats'][i],true]))
  document.querySelectorAll('.atlas .micro:not(#geometry-summary):not(#stack-readout):not(#geo-status):not(#composite-caption), .atlas .switches button, .text-link').forEach(el=>{
    const key = ({'Group by':'group','Sport':'sport','Colour':'colour','District':'district','Measure':'measure','Total':'total','Per km²':'area','Per 10,000 residents':'population','Each dot represents one court.':'dots','Explore the rarest courts':'rareLink'})[el.textContent.trim()]
    if(key && !nodes.some(([n])=>n===el)) nodes.push([el,key,true])
  })
  function refresh() {
    for(const [el,key,shared] of nodes) if(el) el.textContent = shared ? I.t(key) : t(key)
    document.querySelector('.page-nav').setAttribute('aria-label',I.t('views'))
    document.querySelector('#fingerprint').setAttribute('aria-label',t('paletteAria'))
    const footer=document.querySelector('.atlas footer')
    footer.innerHTML = t('sourceStart')+'<a href="https://www.openstreetmap.org/copyright">'+t('osm')+'</a>. '+t('admin')+
      '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. '+t('populationSource')+
      '<a href="https://datos.madrid.es/dataset/300557-0-poblacion-distrito-barrio">'+t('cityCouncil')+'</a>, CC BY 4.0. '+t('ortho')+
      '<a href="https://pnoa.ign.es/">PNOA / IGN</a>.<p></p>'
    const p=document.createElement('p'); p.textContent=t('method')
    const a=document.createElement('a'); a.href='atlas-data/README.md'; a.textContent=I.t('sources'); p.append(a)
    footer.append(p)
  }
  window.statsCopy = {t,refresh}
  refresh()
  window.addEventListener('courtslanguagechange',refresh)
})()
