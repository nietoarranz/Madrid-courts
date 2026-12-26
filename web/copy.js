// Display labels only. Catalogue values and URL parameters remain unchanged.
const courtsCopy = (() => {
  const labels = {
    'Hockey':'Hockey','Rugby':'Rugby','Tenis':'Tennis','Fútbol sala':'Futsal','Baloncesto':'Basketball','Balonmano':'Handball',
    'Fútbol':'Football','Pádel':'Padel','Béisbol':'Baseball','Vóley playa':'Beach volleyball',
    'Pelota':'Pelota','Voleibol':'Volleyball','Multideporte':'Multi-sport','Hockey sobre patines':'Roller hockey',
    'Skate':'Skateboarding','Sin identificar':'Unidentified','Hockey hierba':'Field hockey',
    'Rugby XV':'Rugby union','Hípica':'Equestrian','Atletismo':'Athletics','Fútbol americano':'American football',
    'Rugby XIII':'Rugby league','Tiro con arco':'Archery','Juegos de bolas':'Boules games',
    'Patinaje en línea':'Inline skating','Ciclismo':'Cycling','Raqueta':'Racket sports','Petanca':'Pétanque',
    'Bolos sobre césped':'Lawn bowls','Tenis de mesa':'Table tennis','Escalada':'Climbing','Patinaje':'Skating',
    'Croquet':'Croquet','Squash':'Squash','Frontón':'Basque pelota','Bádminton':'Badminton',
    'Fútbol australiano':'Australian rules football','Ajedrez':'Chess','Tiro':'Shooting','Karting':'Karting',
    'Pickleball':'Pickleball','Gimnasia':'Gymnastics','Tauromaquia':'Bullfighting','BMX':'BMX',
    'Kayak polo':'Canoe polo','Fitness':'Fitness','Minifútbol':'Mini football','Boxeo':'Boxing',
    'Esgrima':'Fencing','Esgrima histórica':'Historical fencing',
    'Ocre':'Ochre','Rojo':'Red','Azul':'Blue','Malva':'Mauve','Verde':'Green','Neutro':'Neutral',
    'Sin clasificar':'Unclassified','Sin datos':'No data','Tierra batida':'Clay','Caucho':'Rubber',
    'Hormigón':'Concrete','Acrílico':'Acrylic','Asfalto':'Asphalt','Tartán':'Track surface',
    'Césped artificial':'Artificial turf','Pavimento':'Paving','Hierba':'Grass','Arena':'Sand',
    'Suelo natural':'Natural ground','Tierra':'Earth','Adoquín con césped':'Grass pavers',
    'Grava fina':'Fine gravel','Compactado':'Compacted ground','Losas de hormigón':'Concrete slabs',
    'Adoquines':'Cobblestones','Sin pavimentar':'Unpaved',
    'Pista':'Court','Por verificar':'To be verified','Cubierta':'Covered','Recinto':'Grounds',
    'Punto':'Point','Con luz':'Floodlit','Sin luz':'Unlit','Clientes':'Customers','Público':'Public',
    'Privado':'Private','Con permiso':'By permission','Restringido':'Restricted','Tolerado':'Tolerated',
    'Sin distrito':'No district'
  }
  const spanish = { ...Object.fromEntries(Object.keys(labels).map(key=>[key,key])), 'Sin identificar':'Desconocido','Sin clasificar':'Desconocido','Sin distrito':'Sin distrito','Multideporte':'Multideporte','Paddle tennis':'Pádel'}
  const label = value => value == null || value === '' ? window.courtsI18n.t('noData') :
    window.courtsI18n.lang === 'es-ES' ? spanish[value] ?? String(value) : labels[value] ?? String(value)
  const count = (n, singular, plural = singular + 's') => window.courtsI18n.count(n,singular,plural)
  return { label, count, labels }
})()
if (typeof window !== 'undefined') window.courtsCopy = courtsCopy
