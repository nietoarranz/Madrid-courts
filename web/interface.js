(() => {
  const I = window.courtsI18n
  const dialog = document.createElement('dialog')
  dialog.className = 'about-dialog'
  dialog.setAttribute('aria-labelledby', 'about-title')
  dialog.innerHTML = `<div class="detail-head"><h2 id="about-title"></h2>
    <button class="gallery-control" type="button" data-close></button></div><p></p><p></p><p></p>`
  document.body.append(dialog)
  function refresh() {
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
    if (event.target.closest('[data-about]')) dialog.showModal()
    if (event.target.closest('[data-close]') || event.target === dialog) dialog.close()
    if (event.target.closest('[data-language]')) I.toggle()
  })
  window.addEventListener('courtslanguagechange',refresh)
  refresh()
})()
