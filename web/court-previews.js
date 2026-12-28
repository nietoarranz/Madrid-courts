(() => {
  const index = window.courtHoverSprites
  const columns = 16
  const pageSize = columns * columns

  function cell(name) {
    const position = index[name]
    if (position === undefined) return null
    const local = position % pageSize
    return {page: Math.floor(position / pageSize), column: local % columns, row: Math.floor(local / columns)}
  }

  function sheets(directory, width, height) {
    const pages = new Map()
    const readyPages = new Map()
    const url = page => directory + '/' + page + '.webp'

    function load(page, priority = 'auto') {
      if (!pages.has(page)) {
        const image = new Image()
        image.fetchPriority = priority
        image.src = url(page)
        const ready = image.decode().then(() => {
          readyPages.set(page, image)
          return image
        })
        pages.set(page, {image, ready})
        ready.catch(() => pages.delete(page))
      }
      const entry = pages.get(page)
      if (priority !== 'low') entry.image.fetchPriority = priority
      return entry.ready
    }

    async function warm(names) {
      const pending = new Set()
      for (const name of names) {
        const sprite = cell(name)
        if (sprite) pending.add(sprite.page)
      }
      const queue = pending.values()
      async function worker() {
        for (const page of queue) {
          await load(page, 'low').catch(() => {})
        }
      }
      await Promise.all(Array.from({length: 4}, worker))
    }

    return {cell, columns, width, height, url, load, warm, ready: page => readyPages.get(page)}
  }

  const small = sheets('hover-sprites', 48, 36)
  const palette = sheets('palette-sprites', 96, 72)
  function preview(name) {
    const sprite = cell(name)
    if (!sprite) return null
    const tier = palette.ready(sprite.page) ? palette : small
    const image = tier.ready(sprite.page)
    if (!image) return null
    const canvas = document.createElement('canvas')
    canvas.width = tier.width
    canvas.height = tier.height
    const ctx = canvas.getContext('2d')
    const {width, height} = tier
    ctx.drawImage(image, sprite.column * width, sprite.row * height, width, height, 0, 0, width, height)
    return canvas.toDataURL()
  }

  window.courtPreviews = {...small, palette, preview}
})()
