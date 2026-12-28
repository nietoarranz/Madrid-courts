(() => {
  const root = document.documentElement
  const overlay = document.getElementById('site-intro')
  const video = document.getElementById('site-intro-video')
  const skip = document.getElementById('site-intro-skip')
  const gallery = document.getElementById('gallery-root')
  if (!root.classList.contains('intro-pending') || !overlay || !video) return

  let finishing = false
  let startupTimer
  let maximumTimer
  let fadeTimer
  function remove() {
    clearTimeout(fadeTimer)
    root.classList.remove('intro-pending')
    if (gallery) gallery.inert = false
    overlay.remove()
    video.pause()
    video.removeAttribute('src')
    video.load()
    document.removeEventListener('keydown', onKey)
  }
  function onKey(event) {
    if (event.key === 'Escape') finish()
  }
  function finish() {
    if (finishing) return
    finishing = true
    clearTimeout(startupTimer)
    clearTimeout(maximumTimer)
    overlay.addEventListener('transitionend', event => {
      if (event.target === overlay && event.propertyName === 'opacity') remove()
    }, {once: true})
    overlay.classList.add('is-fading')
    fadeTimer = setTimeout(remove, 1000)
  }

  video.muted = true
  video.playsInline = true
  if (gallery) gallery.inert = true
  skip?.addEventListener('click', finish)
  document.addEventListener('keydown', onKey)
  video.addEventListener('playing', () => clearTimeout(startupTimer), {once: true})
  video.addEventListener('ended', finish, {once: true})
  video.addEventListener('error', finish, {once: true})
  startupTimer = setTimeout(finish, 10000)
  maximumTimer = setTimeout(finish, 45000)
  // Choose once at startup so resizing never restarts the film.
  const largeScreen = window.matchMedia('(min-width: 900px)').matches
  video.src = largeScreen
    ? 'intro/madrid-courts-laptop.mp4?v=4'
    : 'intro/madrid-courts.mp4?v=7'
  try {
    video.play()?.catch(finish)
  } catch {
    finish()
  }
})()
