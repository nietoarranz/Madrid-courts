(() => {
  const root = document.documentElement
  const overlay = document.getElementById('site-intro')
  const video = document.getElementById('site-intro-video')
  if (!root.classList.contains('intro-pending') || !overlay || !video) return

  let finishing = false
  let startupTimer
  let maximumTimer
  let fadeTimer
  function remove() {
    clearTimeout(fadeTimer)
    root.classList.remove('intro-pending')
    overlay.remove()
    video.pause()
    video.removeAttribute('src')
    video.load()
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
  video.addEventListener('playing', () => clearTimeout(startupTimer), {once: true})
  video.addEventListener('ended', finish, {once: true})
  video.addEventListener('error', finish, {once: true})
  startupTimer = setTimeout(finish, 10000)
  maximumTimer = setTimeout(finish, 45000)
  video.src = 'intro/madrid-courts.mp4?v=2'
  try {
    video.play()?.catch(finish)
  } catch {
    finish()
  }
})()
