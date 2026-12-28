(() => {
  let openDropdown
  let nextId = 0

  window.createEditorialDropdown = function (trigger, { placement = 'auto' } = {}) {
    const id = 'editorial-dropdown-' + ++nextId
    const panel = document.createElement('div')
    panel.className = 'editorial-dropdown'
    panel.popover = 'manual'
    const title = document.createElement('h2')
    title.id = id + '-title'
    const list = document.createElement('div')
    list.id = id
    list.className = 'editorial-dropdown-options'
    list.setAttribute('role', 'listbox')
    list.setAttribute('aria-labelledby', title.id)
    panel.append(title, list)
    trigger.after(panel)
    trigger.setAttribute('aria-haspopup', 'listbox')
    trigger.setAttribute('aria-controls', list.id)
    trigger.setAttribute('aria-expanded', 'false')

    const viewport = window.visualViewport
    let settings, rows, listeners

    function position() {
      const margin = 12
      const gap = 10
      const left = (viewport?.offsetLeft || 0) + margin
      const top = (viewport?.offsetTop || 0) + margin
      const right = left + (viewport?.width || document.documentElement.clientWidth) - 2 * margin
      const bottom = top + (viewport?.height || document.documentElement.clientHeight) - 2 * margin
      const anchor = trigger.getBoundingClientRect()
      if (anchor.bottom < top || anchor.top > bottom || anchor.right < left || anchor.left > right) {
        close()
        return
      }

      panel.style.setProperty('--dropdown-viewport-width', (right - left) + 'px')
      const above = Math.max(0, anchor.top - gap - top)
      const below = Math.max(0, bottom - anchor.bottom - gap)
      const frameHeight = panel.offsetHeight - list.clientHeight
      const firstRowHeight = rows[0]?.offsetHeight || 0
      const fullHeight = frameHeight + list.scrollHeight
      const upwards = placement === 'up'
        ? above >= frameHeight + firstRowHeight || above >= below
        : fullHeight > below && above > below
      panel.style.maxHeight = (upwards ? above : below) + 'px'

      const x = Math.max(left, Math.min(anchor.left, right - panel.offsetWidth))
      const y = upwards ? anchor.top - gap - panel.offsetHeight : anchor.bottom + gap
      panel.style.left = x + 'px'
      panel.style.top = y + 'px'
    }

    function focusRow(row) {
      if (!row) return
      row.focus({ preventScroll: true })
      const option = row.getBoundingClientRect()
      const visible = list.getBoundingClientRect()
      if (option.top < visible.top) list.scrollTop += option.top - visible.top
      if (option.bottom > visible.bottom) list.scrollTop += option.bottom - visible.bottom
    }

    function close(restoreFocus = false) {
      if (!listeners) return
      listeners.abort()
      listeners = null
      openDropdown = null
      trigger.setAttribute('aria-expanded', 'false')
      panel.hidePopover()
      if (restoreFocus) trigger.focus({ preventScroll: true })
    }

    function open(preferLast = false) {
      if (listeners || !rows.length) return
      openDropdown?.()
      openDropdown = close
      listeners = new AbortController()
      const { signal } = listeners
      trigger.setAttribute('aria-expanded', 'true')
      panel.showPopover()
      position()
      if (signal.aborted) return
      list.scrollTop = 0
      const available = rows.filter(row => row.getAttribute('aria-disabled') !== 'true')
      focusRow(available.find(row => row.dataset.value === settings.value) ||
        (preferLast ? available.at(-1) : available[0]))

      function dismissOutside(event) {
        if (!panel.contains(event.target) && !trigger.contains(event.target)) close()
      }
      document.addEventListener('pointerdown', dismissOutside, { capture: true, signal })
      document.addEventListener('focusin', dismissOutside, { signal })
      window.addEventListener('resize', position, { signal })
      window.addEventListener('scroll', event => {
        if (event.target !== list) position()
      }, { capture: true, signal })
      viewport?.addEventListener('resize', position, { signal })
      viewport?.addEventListener('scroll', position, { signal })
      trigger.closest('.app-footer')?.addEventListener('transitionend', position, { signal })
    }

    function choose(row) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return
      close(true)
      if (row.dataset.value !== settings.value) settings.onChange(row.dataset.value)
    }

    function toggle() {
      if (listeners) close(true)
      else open()
    }

    function onKey(event) {
      const { key } = event
      if (key === 'Escape' && listeners) {
        event.preventDefault()
        event.stopPropagation()
        close(true)
      } else if (key === 'Tab' && listeners) {
        // Resume the page's tab order from the trigger.
        close(true)
      } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
        if (!listeners && (key === 'Home' || key === 'End')) return
        event.preventDefault()
        if (!listeners) {
          open(key === 'ArrowUp')
          return
        }
        const available = rows.filter(row => row.getAttribute('aria-disabled') !== 'true')
        const index = available.indexOf(document.activeElement)
        if (key === 'Home') focusRow(available[0])
        else if (key === 'End') focusRow(available.at(-1))
        else if (key === 'ArrowUp') focusRow(index < 0 ? available.at(-1) : available[Math.max(0, index - 1)])
        else focusRow(available[Math.min(available.length - 1, index + 1)])
      } else if ((key === 'Enter' || key === ' ') && list.contains(event.target)) {
        event.preventDefault()
        choose(event.target.closest('[role="option"]'))
      }
    }

    trigger.addEventListener('click', toggle)
    trigger.addEventListener('keydown', onKey)
    panel.addEventListener('keydown', onKey)
    list.addEventListener('click', event => choose(event.target.closest('[role="option"]')))

    return {
      update(config) {
        settings = config
        const { heading, options, value, triggerText } = config
        const selected = options.find(([key]) => key === value)?.[1]
        const label = triggerText ?? selected ?? heading
        trigger.textContent = label
        trigger.setAttribute('aria-label', [...new Set([heading, label, selected].filter(Boolean))].join(': '))
        title.textContent = heading
        const focused = list.contains(document.activeElement) ? document.activeElement.dataset.value : undefined
        rows = options.map(([key, text, { swatch, disabled } = {}]) => {
          const row = document.createElement('div')
          row.className = 'editorial-dropdown-option'
          row.dataset.value = key
          row.setAttribute('role', 'option')
          row.setAttribute('aria-selected', String(key === value))
          if (disabled) row.setAttribute('aria-disabled', 'true')
          row.tabIndex = -1
          if (swatch) {
            const chip = document.createElement('span')
            chip.className = 'editorial-dropdown-swatch'
            chip.setAttribute('aria-hidden', 'true')
            chip.style.backgroundColor = swatch
            row.append(chip)
          }
          row.append(text)
          if (key === value) {
            const check = document.createElement('span')
            check.className = 'editorial-dropdown-check'
            check.setAttribute('aria-hidden', 'true')
            check.textContent = '✓'
            row.append(check)
          }
          return row
        })
        list.replaceChildren(...rows)
        if (listeners) {
          position()
          focusRow(rows.find(row => row.dataset.value === focused))
        }
      },
      destroy() {
        close()
        panel.remove()
        trigger.removeEventListener('click', toggle)
        trigger.removeEventListener('keydown', onKey)
      }
    }
  }
})()
