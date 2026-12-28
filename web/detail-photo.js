(() => {
  const upgrades = new Map()
  const active = new WeakMap()
  let hintTimer
  let preloading = false
  const path = (tier, name) => tier + '/' + encodeURIComponent(name) + '.webp'

  function loadHD(name, priority) {
    if (!upgrades.has(name)) {
      const image = new Image()
      image.fetchPriority = priority
      image.src = path('hd', name)
      const ready = image.decode()
      upgrades.set(name, {image, ready})
      ready.catch(() => upgrades.delete(name))
      if (upgrades.size > 8) upgrades.delete(upgrades.keys().next().value)
    }
    const entry = upgrades.get(name)
    if (priority === 'high') entry.image.fetchPriority = priority
    return entry
  }

  function hint(name) {
    clearTimeout(hintTimer)
    if (!name) return
    hintTimer = setTimeout(() => {
      if (preloading || upgrades.has(name)) return
      preloading = true
      loadHD(name, 'low').ready.catch(() => {}).finally(() => { preloading = false })
    }, 140)
  }

  function render(target, name, existing) {
    const token = {}
    active.set(target, token)
    target.style.removeProperty('--detail-photo-ratio')
    const setImage = image => {
      target.style.setProperty('--detail-photo-ratio', image.naturalWidth / image.naturalHeight)
      target.src = image.src
    }
    const {image, ready} = loadHD(name, 'high')
    if (image.complete && image.naturalWidth) {
      setImage(image)
      return
    }
    const mini = path('mini', name)
    if (existing?.complete && existing.naturalWidth) {
      setImage(existing)
    } else {
      const sprite = window.courtPreviews?.preview(name)
      target.src = sprite || mini
      if (sprite) {
        const thumbnail = new Image()
        thumbnail.src = mini
        thumbnail.decode().then(() => {
          if (active.get(target) === token && target.src !== image.src) setImage(thumbnail)
        }).catch(() => {})
      }
    }
    ready.then(() => {
      if (active.get(target) === token) setImage(image)
    }).catch(() => {})
  }

  window.courtDetailPhoto = {hint, render, hd: name => path('hd', name)}
})()
