import tileKeys from './map-tile-data.js'
import { createPhotoFootprint, photoCenter } from './map-footprint.js'

const MEDIUM_ZOOM = 14.25
const HIGH_ZOOM = 17
const CITY_ZOOM = 9
const CITY_DETAIL_ZOOM = 12
const FILTERED_MIN_SIZE = 10
const BUFFER = 256
const MAX_LOADS = 8

function extent(corners) {
  const lng = corners.map(point => point[0])
  const lat = corners.map(point => point[1])
  return {
    west: Math.min(...lng), south: Math.min(...lat),
    east: Math.max(...lng), north: Math.max(...lat)
  }
}

function intersects(a, b) {
  return a.west <= b.east && a.east >= b.west && a.south <= b.north && a.north >= b.south
}

function overviewTiles() {
  const levels = new Map()
  for (const key of tileKeys) {
    const url = 'map-tiles/' + key + '.webp?v=aligned-crops'
    const [zoom, x, y] = key.split('/').map(Number)
    const n = 2 ** zoom
    const longitude = col => col / n * 360 - 180
    const latitude = row => Math.atan(Math.sinh(Math.PI * (1 - 2 * row / n))) * 180 / Math.PI
    const west = longitude(x), east = longitude(x + 1)
    const north = latitude(y), south = latitude(y + 1)
    const corners = [[west, north], [east, north], [east, south], [west, south]]
    if (!levels.has(zoom)) levels.set(zoom, [])
    levels.get(zoom).push({ url, corners, bounds: { west, east, north, south } })
  }
  return levels
}

function contains(point, corners) {
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    const cross = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x)
    if (Math.abs(cross) < .001) continue
    if (sign && Math.sign(cross) !== sign) return false
    sign = Math.sign(cross)
  }
  return true
}

export function installMapImagery(map, photos, open, filtered, getHighlightedCourt, visibleArea) {
  const footprint = createPhotoFootprint(window.proj4, window.pistasCropFrames || {})
  const records = photos.map(photo => {
    const corners = footprint(photo)
    return {
      photo, center: photoCenter(photo), corners, bounds: extent(corners),
      medium: 'mini/' + photo.n + '.webp', high: 'hd/' + photo.n + '.webp'
    }
  })
  const tiles = filtered ? new Map() : overviewTiles()
  const city = tiles.get(CITY_ZOOM) || []
  const cityDetail = tiles.get(CITY_DETAIL_ZOOM) || []
  const overlay = document.createElement('canvas')
  overlay.className = 'map-photo-layer'
  overlay.setAttribute('aria-hidden', 'true')
  map.getCanvasContainer().append(overlay)
  const context = overlay.getContext('2d')
  const images = new Map()
  const pending = new Map()
  const retryAfter = new Map()
  let queue = [], nearby = [], previousTileZoom, ready = false, timer = null, dragging = false

  let highlighted, highlightCorners

  const overviewZoom = () => Math.max(CITY_ZOOM, Math.min(14, Math.floor(map.getZoom())))
  const viewport = (margin = 0) => {
    const canvas = map.getCanvas()
    const width = visibleArea.clientWidth, height = visibleArea.clientHeight
    const x = (canvas.clientWidth - width) / 2, y = (canvas.clientHeight - height) / 2
    return extent([[x - margin, y - margin], [x + width + margin, y - margin],
      [x + width + margin, y + height + margin], [x - margin, y + height + margin]].map(point => {
      const { lng, lat } = map.unproject(point)
      return [lng, lat]
    }))
  }

  function cancel(url, image) {
    pending.delete(url)
    image.onload = image.onerror = null
    image.removeAttribute('src')
  }

  function loadNext() {
    while (ready && pending.size < MAX_LOADS && queue.length) {
      const url = queue.shift()
      const image = new Image()
      pending.set(url, image)
      const finish = loaded => {
        pending.delete(url)
        if (loaded) {
          images.set(url, image)
          map.triggerRepaint()
        } else {
          retryAfter.set(url, Date.now() + 10000)
        }
        loadNext()
      }
      image.onload = () => finish(true)
      image.onerror = () => finish(false)
      image.src = url
    }
  }

  function refresh() {
    clearTimeout(timer)
    timer = null
    if (!ready) return

    const zoom = map.getZoom()
    const view = viewport(filtered && zoom < MEDIUM_ZOOM ? FILTERED_MIN_SIZE : 0)
    const buffered = viewport(BUFFER)
    const tileZoom = overviewZoom()
    const overview = (tiles.get(tileZoom) || []).filter(tile => intersects(tile.bounds, buffered))
    const overviewVisible = overview.filter(tile => intersects(tile.bounds, view))
    nearby = zoom >= MEDIUM_ZOOM || filtered
      ? records.filter(record => intersects(record.bounds, buffered))
      : []

    const visible = nearby.filter(record => intersects(record.bounds, view))
    const high = zoom >= HIGH_ZOOM ? visible.map(record => record.high) : []
    const wanted = new Set([
      ...city.map(tile => tile.url),
      ...overviewVisible.map(tile => tile.url),
      ...visible.map(record => record.medium),
      ...cityDetail.map(tile => tile.url),
      ...high,
      ...overview.map(tile => tile.url),
      ...nearby.map(record => record.medium)
    ])
    // Keep a decoded overview available during changes to the tile zoom.
    const retain = new Set(wanted)
    if (previousTileZoom !== tileZoom) {
      for (const tile of tiles.get(previousTileZoom) || []) {
        if (intersects(tile.bounds, buffered)) retain.add(tile.url)
      }
    }
    for (const [url, image] of pending) {
      if (!wanted.has(url)) cancel(url, image)
    }
    for (const url of images.keys()) {
      if (!retain.has(url)) images.delete(url)
    }
    const now = Date.now()
    for (const [url, time] of retryAfter) {
      if (time <= now) retryAfter.delete(url)
    }
    queue = [...wanted].filter(url => !images.has(url) && !pending.has(url) && !retryAfter.has(url))
    loadNext()
    map.triggerRepaint()
  }

  function schedule() {
    if (ready && timer === null) timer = setTimeout(refresh, 60)
  }

  function draw(image, corners, replace = false, minSize = 0) {
    const a = map.project(corners[0])
    const b = map.project(corners[1])
    const d = map.project(corners[3])
    // A flat Mercator camera maps the crop's axes to these two screen vectors.
    context.save()
    if (minSize) {
      const length = Math.max(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(d.x - a.x, d.y - a.y))
      const scale = Math.max(1, minSize / Math.max(length, .001))
      const centerX = (b.x + d.x) / 2, centerY = (b.y + d.y) / 2
      context.translate(centerX, centerY)
      context.scale(scale, scale)
      context.translate(-centerX, -centerY)
    }
    context.transform(b.x - a.x, b.y - a.y, d.x - a.x, d.y - a.y, a.x, a.y)
    if (replace) context.clearRect(0, 0, 1, 1)
    context.drawImage(image, 0, 0, 1, 1)
    context.restore()
  }

  function drawOverview(view) {
    const zoom = overviewZoom()
    const visible = (tiles.get(zoom) || []).filter(tile => intersects(tile.bounds, view))
    if (visible.every(tile => images.has(tile.url))) {
      if (visible.length) previousTileZoom = zoom
      for (const tile of visible) draw(images.get(tile.url), tile.corners)
      return
    }

    // Cover the whole city while the viewport's sharper tiles are loading.
    drawCachedTiles(city, view)
    if (zoom === CITY_ZOOM) return

    if (zoom > CITY_DETAIL_ZOOM) drawCachedTiles(cityDetail, view, true)
    const fallbackZoom = zoom > CITY_DETAIL_ZOOM ? CITY_DETAIL_ZOOM : CITY_ZOOM
    if (previousTileZoom > fallbackZoom && previousTileZoom !== zoom) {
      drawCachedTiles(tiles.get(previousTileZoom), view, true)
    }
    drawCachedTiles(visible, view, true)
  }

  function drawCachedTiles(candidates, view, replace = false) {
    for (const tile of candidates) {
      const image = images.get(tile.url)
      if (image && intersects(tile.bounds, view)) draw(image, tile.corners, replace)
    }
  }

  function drawHighlight() {
    const photo = getHighlightedCourt()
    if (!photo) return
    if (highlighted !== photo) {
      highlighted = photo
      highlightCorners = footprint(photo)
    }

    context.beginPath()
    for (const [index, corner] of highlightCorners.entries()) {
      const { x, y } = map.project(corner)
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
    context.lineWidth = 5
    context.strokeStyle = '#fff'
    context.stroke()
    context.lineWidth = 2
    context.strokeStyle = '#111'
    context.stroke()
  }

  function render() {
    if (!ready) return
    const canvas = map.getCanvas()
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    if (overlay.width !== canvas.width) overlay.width = canvas.width
    if (overlay.height !== canvas.height) overlay.height = canvas.height
    context.setTransform(overlay.width / width, 0, 0, overlay.height / height, 0, 0)
    context.clearRect(0, 0, width, height)
    const zoom = map.getZoom()
    const minSize = filtered && zoom < MEDIUM_ZOOM ? FILTERED_MIN_SIZE : 0
    const view = viewport(minSize)
    if (!filtered) drawOverview(view)
    if (zoom >= MEDIUM_ZOOM || filtered) {
      for (const record of nearby) {
        if (!intersects(record.bounds, view)) continue
        const image = (zoom >= HIGH_ZOOM && images.get(record.high)) || images.get(record.medium)
        if (image) draw(image, record.corners, false, minSize)
      }
    }
    drawHighlight()
  }

  function click(event) {
    if (dragging) return
    let best = null, distance = Infinity
    const zoom = map.getZoom()
    for (const record of records) {
      const point = map.project(record.center)
      const d = Math.hypot(point.x - event.point.x, point.y - event.point.y)
      const hasPhoto = zoom >= MEDIUM_ZOOM &&
        (images.has(record.medium) || (zoom >= HIGH_ZOOM && images.has(record.high)))
      const hit = hasPhoto
        ? contains(event.point, record.corners.map(corner => map.project(corner)))
        : d < 14
      if (hit && d < distance) {
        best = record
        distance = d
      }
    }
    if (best) open({photo: best.photo, image: images.get(best.high) || images.get(best.medium)})
  }

  function startDrag() { dragging = true }
  function startPress() { dragging = false }
  function load() {
    if (ready) return
    ready = true
    refresh()
  }

  const handlers = {
    'style.load': load, load, render, move: schedule, zoomend: refresh, moveend: refresh,
    resize: refresh, dragstart: startDrag, mousedown: startPress, touchstart: startPress, click
  }
  for (const [event, handler] of Object.entries(handlers)) map.on(event, handler)
  if (map.isStyleLoaded()) load()
  return () => {
    ready = false
    clearTimeout(timer)
    for (const [event, handler] of Object.entries(handlers)) map.off(event, handler)
    for (const [url, image] of pending) cancel(url, image)
    images.clear()
    overlay.remove()
  }
}
