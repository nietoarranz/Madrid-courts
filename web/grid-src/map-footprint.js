const UTM = '+proj=utm +zone=30 +ellps=GRS80 +units=m'

export function photoCenter(photo) {
  return photo.coord.split(',').map(Number).reverse()
}

export function createPhotoFootprint(proj4, frames) {
  const projection = proj4('EPSG:4326', UTM)
  return photo => {
    const frame = frames[photo.n]
    const [frameX, frameY, angle = 0, frameWidth, frameHeight] = frame || []
    let [x, y] = projection.forward(photoCenter(photo))
    let width = photo.W ? photo.W * photo.cm / 100 : 16
    let height = photo.H ? photo.H * photo.cm / 100 : 32
    if (frame && !photo.imageGeometryEdited) {
      const [tileX, tileY] = photo.t.split('.')[0].split('-').map(Number)
      x = tileX + (frameX - 500) * .15
      y = tileY - (frameY - 500) * .15
      width = frameWidth * .15
      height = frameHeight * .15
    }
    const radians = angle * Math.PI / 180
    const cos = Math.cos(radians), sin = Math.sin(radians)
    // The crop angle is measured in image space, where Y increases southward.
    return [[-width/2, -height/2], [width/2, -height/2], [width/2, height/2], [-width/2, height/2]]
      .map(([dx, dy]) => projection.inverse([
        x + dx * cos - dy * sin,
        y - dx * sin - dy * cos
      ]))
  }
}
