(() => {
  const index = window.courtHoverSprites
  const columns = 16, width = 48, height = 36
  const pageSize = columns * columns
  const pages = new Map()
  const readyPages = new Map()
  const url = page => 'hover-sprites/' + page + '.webp'

  function cell(name) {
    const position = index[name]
    if (position === undefined) return null
    const local = position % pageSize
    return {page: Math.floor(position / pageSize), column: local % columns, row: Math.floor(local / columns)}
  }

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

  window.courtPreviews = {cell, columns, width, height, url, load, warm, ready: page => readyPages.get(page)}
})()
