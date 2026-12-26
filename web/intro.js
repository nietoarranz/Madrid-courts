// Play once per browser on the home page. Storage failures leave the atlas accessible.
(() => {
  const overlay = document.getElementById('site-intro')
  const video = document.getElementById('site-intro-video')
  const skip = document.getElementById('site-intro-skip')
  const gallery = document.getElementById('gallery-root')
  if (!overlay || !video || !skip || !gallery) return
  if (new URLSearchParams(location.search).has('court')) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const key = 'madrid-courts:intro-seen:v1'
  try {
    if (localStorage.getItem(key)) return
    // Record the attempt immediately so a reload or skip does not replay it.
    localStorage.setItem(key, '1')
  } catch { return }

  let finished = false
  let startupTimer
  let maximumTimer
  function finish() {
    if (finished) return
    finished = true
    clearTimeout(startupTimer)
    clearTimeout(maximumTimer)
    overlay.hidden = true
    gallery.inert = false
    video.pause()
    video.removeAttribute('src')
    video.load()
    document.removeEventListener('keydown', onKey)
    if (document.activeElement === skip) {
      gallery.tabIndex = -1
      gallery.focus({preventScroll: true})
    }
  }
  function onKey(event) {
    if (event.key === 'Escape') finish()
  }
  skip.textContent = localStorageLanguage() === 'es-ES' ? 'Saltar intro' : 'Skip intro'
  function localStorageLanguage() {
    try { return localStorage.getItem('madrid-courts:language') } catch { return null }
  }
  skip.addEventListener('click', finish)
  video.addEventListener('ended', finish)
  video.addEventListener('error', finish)
  video.addEventListener('playing', () => clearTimeout(startupTimer), {once:true})
  document.addEventListener('keydown', onKey)
  overlay.hidden = false
  gallery.inert = true
  skip.focus({preventScroll:true})
  video.muted = true
  video.playsInline = true
  video.src = 'intro/madrid-courts.mp4'
  startupTimer = setTimeout(finish, 8000)
  maximumTimer = setTimeout(finish, 30000)
  try {
    const playback = video.play()
    if (playback) playback.catch(finish)
  } catch { finish() }
})()
