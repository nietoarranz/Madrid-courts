(() => {
  const I = window.courtsI18n
  const dialog = document.createElement('dialog')
  dialog.className = 'about-dialog'
  dialog.setAttribute('aria-labelledby', 'about-title')
  const internalLink = (href, content) =>
    `<a href="${href}" data-about-navigation>${content}<span class="about-arrow" aria-hidden="true">→</span></a>`
  const perspective = (href, title, description) => internalLink(href,
    `<span><strong data-copy="${title}"></strong><span data-copy="${description}"></span></span>`)
  dialog.innerHTML = `
    <header class="about-header">
      <span>Madrid Atlas 001</span>
      <button class="gallery-control" type="button" data-close autofocus>
        <span data-copy="close"></span> <span aria-hidden="true">×</span>
      </button>
    </header>
    <div class="about-content">
      <div>
        <h1 id="about-title" data-copy="about"></h1>
        <p data-copy="aboutIntro"></p>
        <p data-copy="aboutChapter"></p>
      </div>
      <section>
        <h2 id="about-perspectives" data-copy="aboutPerspectives"></h2>
        <nav class="about-perspectives" aria-labelledby="about-perspectives">
          ${perspective('explorar.html', 'grid', 'aboutGrid')}
          ${perspective('mapa-fotos.html', 'map', 'aboutMap')}
          ${perspective('estadisticas.html', 'stats', 'aboutStats')}
        </nav>
      </section>
      <section>
        <h2 data-copy="aboutAuthorTitle"></h2>
        <p data-copy="aboutAuthor"></p>
        <a class="about-text-link" href="https://nietoarranz.com" target="_blank" rel="noopener noreferrer" data-author-link>
          nietoarranz.com <span aria-hidden="true">↗</span>
        </a>
      </section>
      <section>
        <h2 data-copy="aboutCredits"></h2>
        <div class="about-legal">
          <p data-credit="aboutGeometry"></p>
          <p data-credit="aboutData"></p>
          <p data-credit="aboutImagery"></p>
          <p data-credit="aboutBasemap"></p>
          <p data-credit="aboutPrivacy"></p>
        </div>
        <div class="about-text-link">
          ${internalLink('estadisticas.html#sources', '<span data-copy="sources"></span> ')}
        </div>
      </section>
    </div>`
  const creditLinks = {
    osm: ['https://www.openstreetmap.org/copyright', 'aboutOsm'],
    odbl: ['https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL'],
    boundaries: ['https://datos.madrid.es/dataset/900012-0-limites-administrativos-mapas', 'aboutBoundaries'],
    population: ['https://datos.madrid.es/dataset/300557-0-poblacion-distrito-barrio', 'aboutPopulation'],
    cc: ['https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'],
    city: ['https://geoportal.madrid.es/IDEAM_WBGEOPORTAL/dataset.iam?id=SPA_28079_SERVICIO_ORTOFOTO_2024_3_20_VC', 'aboutCity'],
    community: ['https://geoportal.madrid.es/IDEAM_WBGEOPORTAL/dataset.iam?id=555821cd-9c3f-4043-87ed-2f3c002c2f22', 'aboutCommunity'],
    pnoa: ['https://pnoa.ign.es/', 'PNOA / IGN'],
    pnoaTerms: ['https://centrodedescargas.cnig.es/CentroDescargas/ortofotos-historicas-pnoa', 'aboutPnoaTerms'],
    mapbox: ['https://www.mapbox.com/about/maps/', 'Mapbox'],
    privacy: ['https://www.mapbox.com/legal/privacy', 'aboutPrivacyLink']
  }
  function refreshCredits(paragraph) {
    const parts = I.t(paragraph.dataset.credit).split(/\{(\w+)\}/)
    paragraph.replaceChildren(...parts.map((part, index) => {
      if (index % 2 === 0) return part
      const [href, label] = creditLinks[part]
      const link = document.createElement('a')
      link.href = href
      link.textContent = I.t(label)
      return link
    }))
  }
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
    dialog.querySelectorAll('[data-copy]').forEach(node => node.textContent = I.t(node.dataset.copy))
    dialog.querySelectorAll('[data-credit]').forEach(refreshCredits)
    dialog.querySelector('[data-author-link]').setAttribute('aria-label', I.t('aboutAuthorLink'))
    document.querySelectorAll('[data-about]').forEach(el => el.textContent = I.t('about'))
    document.querySelectorAll('[data-language]').forEach(el => {
      el.textContent = I.lang === 'en-GB' ? 'EN' : 'ES'
      el.setAttribute('aria-label',I.t('switch'))
    })
  }
  document.addEventListener('click', event => {
    if (event.target.closest('[data-menu-toggle]')) syncMenu(!menuOpen, menuOpen)
    if (event.target.closest('[data-about]') && !dialog.open) {
      dialog.showModal()
      dialog.scrollTop = 0
    }
    if (event.target === dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close()
    }
    if (event.target.closest('.about-dialog [data-close], .about-dialog [data-about-navigation]')) dialog.close()
    if (event.target.closest('[data-language]')) I.toggle()
  })
  window.addEventListener('courtslanguagechange',refresh)
  refresh()
})()
