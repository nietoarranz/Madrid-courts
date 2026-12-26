(() => {
  const I = window.courtsI18n
  const dialog = document.createElement('dialog')
  dialog.className = 'about-dialog'
  dialog.setAttribute('aria-labelledby', 'about-title')
  dialog.innerHTML = `<div class="detail-head"><h2 id="about-title"></h2>
    <button class="gallery-control" type="button" data-close></button></div><p></p><p></p><p></p>`
  document.body.append(dialog)
  const mobile = window.matchMedia('(max-width: 600px)')
  let menuOpen = false
  function prepareMenu() {
    const header = document.querySelector('.app-header')
    const panel = document.querySelector('.app-footer')
    if (!header || !panel) return false
    panel.id = 'mobile-panel'
    let toggle = document.querySelector('[data-menu-toggle]')
    if (!toggle) {
      toggle = document.createElement('button')
      toggle.type = 'button'
      toggle.className = 'mobile-menu-toggle'
      toggle.setAttribute('data-menu-toggle', '')
      toggle.setAttribute('aria-controls', 'mobile-panel')
    }
    toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="12" x2="19" y2="12"/></svg>'
    document.body.append(toggle)
    return true
  }
  function syncMenu(open = menuOpen, restoreFocus = false) {
    const toggle = document.querySelector('[data-menu-toggle]')
    const panel = document.getElementById('mobile-panel')
    menuOpen = Boolean(open && mobile.matches && toggle && panel)
    document.body.classList.toggle('mobile-menu-open', menuOpen)
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(menuOpen))
      toggle.setAttribute('aria-label', I.t(menuOpen ? 'close' : 'menu'))
    }
    if (panel) panel.inert = mobile.matches && !menuOpen
    if (restoreFocus && mobile.matches) toggle?.focus()
  }
  if (prepareMenu()) syncMenu()
  else {
    const observer = new MutationObserver(() => {
      if (prepareMenu()) { syncMenu(); observer.disconnect() }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }
  mobile.addEventListener('change', () => syncMenu(false))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuOpen && !document.querySelector('dialog[open]')) syncMenu(false, true)
  })
  function refresh() {
    document.querySelector('[data-menu-toggle]')?.setAttribute('aria-label', I.t(menuOpen ? 'close' : 'menu'))
    dialog.querySelector('h2').textContent = I.t('aboutTitle')
    dialog.querySelector('button').textContent = I.t('close')
    dialog.querySelectorAll('p').forEach((p,i) => p.textContent = I.t(['aboutIntro','aboutExplore','aboutCredit'][i]))
    document.querySelectorAll('[data-about]').forEach(el => el.textContent = I.t('about'))
    document.querySelectorAll('[data-language]').forEach(el => {
      el.textContent = I.lang === 'en-GB' ? 'EN' : 'ES'
      el.setAttribute('aria-label',I.t('switch'))
    })
  }
  document.addEventListener('click', event => {
    if (event.target.closest('[data-menu-toggle]')) syncMenu(!menuOpen, menuOpen)
    if (event.target.closest('[data-about]')) dialog.showModal()
    if (event.target.closest('[data-close]') || event.target === dialog) dialog.close()
    if (event.target.closest('[data-language]')) I.toggle()
  })
  window.addEventListener('courtslanguagechange',refresh)
  refresh()
})()
