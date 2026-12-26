(() => {
  const I=window.courtsI18n
  const en={
    'Aerial archive':'Aerial archive','Explore photographs':'Explore photographs','Administration':'Administration',
    'Madrid from above':'Madrid from above','Court number':'Court number','Clear filters':'Clear filters',
    'List':'List','Map':'Map','Sort by':'Sort by','Original order':'Original order','View all in Madrid':'View all in Madrid',
    'No courts match these filters. Try another combination.':'No courts match these filters. Try another combination.',
    'Close':'Close','View on map':'View on map','Download photo':'Download photo','All record details':'All record details',
    'Enlarge or reduce photo':'Enlarge or reduce photo','Court aligned vertically':'Court aligned vertically',
    'Aerial image of the surrounding area with the court highlighted':'Aerial image of the surrounding area with the court highlighted',
    'Search by court number':'Search by court number','Map of sports courts in Madrid':'Map of sports courts in Madrid',
    'The street map could not be loaded. Check your internet connection.':'The street map could not be loaded. Check your internet connection.',
    'Court number field':'Court number','Type':'Type','Sport':'Sport','Surface':'Surface','Colour':'Colour','Lighting':'Lighting',
    'Access':'Access','Photo year':'Photo year','Resolution':'Resolution','Coordinates':'Coordinates','Coordinates (approximate)':'Coordinates (approximate)',
    'Address':'Address','Name':'Name','Street':'Street','Street number':'Street number','Postcode':'Postcode','City':'City',
    'Capture number':'Capture number','Court':'Court','Colour tone':'Colour tone','OpenStreetMap reference':'OpenStreetMap reference',
    'Surrounding image file':'Surrounding image file','Resolution (cm/pixel)':'Resolution (cm/pixel)','Width (px)':'Width (px)','Height (px)':'Height (px)',
    'Outline':'Outline','Multiple outlines':'Multiple outlines','Ascending':'Ascending','Descending':'Descending',
    'Select a point for details or zoom in to see the photographs.':'Select a point for details or zoom in to see the photographs.',
    'Select a court to open its details. Points indicate locations without outlines.':'Select a court to open its details. Points indicate locations without outlines.',
    'The measurements or photograph do not confirm the use of this facility.':'The measurements or photograph do not confirm the use of this facility.',
    'Madrid City Council':'Madrid City Council','Community of Madrid':'Community of Madrid','Surrounding imagery PNOA / IGN':'Surrounding imagery PNOA / IGN',
    'Mapbox could not be loaded. Check the connection and map style access.':'Mapbox could not be loaded. Check the connection and map style access.',
    'Mapbox requires WebGL 2. Open the page in a browser with graphics acceleration.':'Mapbox requires WebGL 2. Open the page in a browser with graphics acceleration.',
    'One outline covers several courts or a large area. The photo shows its centre.':'One outline covers several courts or a large area. The photo shows its centre.',
    'The roof obscures the playing surface.':'The roof obscures the playing surface.',
    'OpenStreetMap records several uses or a multi-sport court.':'OpenStreetMap records several uses or a multi-sport court.',
    'OpenStreetMap has no outline. The image shows the area around the point.':'OpenStreetMap has no outline. The image shows the area around the point.',
    'Surrounding imagery © ':'Surrounding imagery © ','Image crops © ':'Image crops © ','Madrid City Council 2024':'Madrid City Council 2024','Community of Madrid 2025':'Community of Madrid 2025',
    'Data © OpenStreetMap contributors':'Data © OpenStreetMap contributors'
  }
  const es={
    'Aerial archive':'Archivo aéreo','Explore photographs':'Explorar fotografías','Administration':'Administración',
    'Madrid from above':'Madrid desde el aire','Court number':'Número de pista','Clear filters':'Restablecer filtros',
    'List':'Lista','Map':'Mapa','Sort by':'Ordenar por','Original order':'Orden original','View all in Madrid':'Ver todas en Madrid',
    'No courts match these filters. Try another combination.':'Ninguna pista coincide con estos filtros. Prueba otra combinación.',
    'Close':'Cerrar','View on map':'Ver en el mapa','Download photo':'Descargar foto','All record details':'Todos los datos del registro',
    'Enlarge or reduce photo':'Ampliar o reducir la foto','Court aligned vertically':'Pista alineada en vertical',
    'Aerial image of the surrounding area with the court highlighted':'Imagen aérea del entorno con la pista destacada',
    'Search by court number':'Buscar por número de pista','Map of sports courts in Madrid':'Mapa de pistas deportivas de Madrid',
    'The street map could not be loaded. Check your internet connection.':'No se ha podido cargar el mapa. Comprueba tu conexión a internet.',
    'Type':'Tipo','Sport':'Deporte','Surface':'Superficie','Colour':'Color','Lighting':'Iluminación',
    'Access':'Acceso','Photo year':'Año de la foto','Resolution':'Resolución','Coordinates':'Coordenadas','Coordinates (approximate)':'Coordenadas (aproximadas)',
    'Address':'Dirección','Name':'Nombre','Street':'Calle','Street number':'Número','Postcode':'Código postal','City':'Ciudad',
    'Capture number':'Número de captura','Court':'Pista','Colour tone':'Tono de color','OpenStreetMap reference':'Referencia de OpenStreetMap',
    'Surrounding image file':'Archivo de imagen del entorno','Resolution (cm/pixel)':'Resolución (cm/píxel)','Width (px)':'Ancho (px)','Height (px)':'Alto (px)',
    'Outline':'Contorno','Multiple outlines':'Varios contornos','Ascending':'Ascendente','Descending':'Descendente',
    'Select a point for details or zoom in to see the photographs.':'Selecciona un punto para ver sus datos o acércate para ver las fotografías.',
    'Select a court to open its details. Points indicate locations without outlines.':'Selecciona una pista para ver sus datos. Los puntos indican ubicaciones sin contorno.',
    'The measurements or photograph do not confirm the use of this facility.':'Las medidas o la fotografía no permiten confirmar el uso de esta instalación.',
    'Madrid City Council':'Ayuntamiento de Madrid','Community of Madrid':'Comunidad de Madrid','Surrounding imagery PNOA / IGN':'Imagen del entorno PNOA / IGN',
    'Mapbox could not be loaded. Check the connection and map style access.':'No se ha podido cargar Mapbox. Comprueba la conexión y el acceso al estilo del mapa.',
    'Mapbox requires WebGL 2. Open the page in a browser with graphics acceleration.':'Mapbox requiere WebGL 2. Abre la página en un navegador con aceleración gráfica.',
    'One outline covers several courts or a large area. The photo shows its centre.':'Un contorno abarca varias pistas o una zona amplia. La foto muestra su centro.',
    'The roof obscures the playing surface.':'La cubierta oculta la superficie de juego.',
    'OpenStreetMap records several uses or a multi-sport court.':'OpenStreetMap indica varios usos o una pista multideporte.',
    'OpenStreetMap has no outline. The image shows the area around the point.':'OpenStreetMap no tiene un contorno. La imagen muestra el entorno del punto.',
    'Surrounding imagery © ':'Imágenes del entorno © ','Image crops © ':'Recortes de imagen © ','Madrid City Council 2024':'Ayuntamiento de Madrid 2024','Community of Madrid 2025':'Comunidad de Madrid 2025',
    'Data © OpenStreetMap contributors':'Datos © colaboradores de OpenStreetMap'
  }
  const label = key => {
    const source=Object.keys(es).find(k=>es[k]===key) ?? key
    return (I.lang==='es-ES'?es:en)[source] ?? key
  }
  function refresh(){
    document.querySelectorAll('[data-archive-text]').forEach(el=>el.textContent=label(el.dataset.archiveText))
    document.querySelectorAll('[data-archive-aria]').forEach(el=>el.setAttribute('aria-label',label(el.dataset.archiveAria)))
    document.querySelector('#numero').placeholder=label('Court number')
    document.title=I.lang==='es-ES'?'Madrid Courts · Archivo aéreo':'Madrid Courts · Aerial archive'
  }
  window.archiveCopy={label,refresh}
  window.addEventListener('courtslanguagechange',refresh)
  refresh()
})()
