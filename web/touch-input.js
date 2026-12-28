(() => {
  const root = document.documentElement
  window.addEventListener('pointerdown', event => {
    root.classList.toggle('touch-input', event.pointerType === 'touch')
  }, {capture: true, passive: true})
  window.addEventListener('keydown', event => {
    if (!event.metaKey && !event.altKey && !event.ctrlKey) root.classList.remove('touch-input')
  }, true)
})()
