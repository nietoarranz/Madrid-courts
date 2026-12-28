const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
let playwright
try { playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright') }
catch { playwright = require('/private/tmp/madrid-build/node_modules/playwright') }

const url = name => pathToFileURL(path.join(__dirname, name)).href
const viewports = [{ width: 1280, height: 800 }, { width: 768, height: 600 }, { width: 375, height: 460 }]

async function checkPanel(page, trigger, heading) {
  const panel = page.locator('.editorial-dropdown:popover-open')
  await panel.getByRole('heading', { name: heading, exact: true }).waitFor()
  assert.equal(await panel.count(), 1)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  const box = await panel.boundingBox()
  const viewport = page.viewportSize()
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height)
  const list = panel.getByRole('listbox', { name: heading, exact: true })
  assert.equal(await list.getByRole('option', { selected: true }).count(), 1)
  return panel
}

async function toggleLanguage(page, mobile) {
  const menu = page.locator('[data-menu-toggle]')
  if (mobile && await menu.getAttribute('aria-expanded') === 'false') await menu.click()
  await page.locator('[data-language]').click()
}

;(async () => {
  const browser = await playwright.chromium.launch()
  try {
    for (const viewport of viewports) {
      const mobile = viewport.width < 600
      const context = await browser.newContext({ viewport, hasTouch: mobile, reducedMotion: 'reduce' })
      const page = await context.newPage()
      page.setDefaultTimeout(7500)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      for (const name of ['explorar.html', 'mapa-fotos.html']) {
        await page.goto(url(name))
        const triggers = page.locator('.app-footer button[aria-haspopup="listbox"]')
        const sport = triggers.first()
        const colour = triggers.last()
        if (mobile) await page.locator('[data-menu-toggle]').tap()
        if (name === 'explorar.html') {
          const order = page.getByRole('button', { name: 'Order by Colour', exact: true })
          assert.equal(await order.getAttribute('aria-pressed'), 'false')
          await order.click()
          assert.equal(await order.getAttribute('aria-pressed'), 'true')
          assert.equal(await page.locator('.editorial-dropdown:popover-open').count(), 0)
          await order.click()
          assert.equal(await order.getAttribute('aria-pressed'), 'false')
        }
        await sport.click()
        const sports = await checkPanel(page, sport, 'Sport')
        if (!mobile) {
          const anchor = await sport.boundingBox()
          const panel = await sports.boundingBox()
          assert.ok(Math.abs(anchor.y - panel.y - panel.height - 10) < 1)
        }
        await page.keyboard.press('End')
        if (mobile) {
          const options = sports.getByRole('listbox')
          assert.ok(await options.evaluate(el => el.scrollTop > 0))
          assert.ok((await sports.getByRole('option').first().boundingBox()).height >= 44)
          assert.ok(await sports.getByRole('heading').isVisible())
        }
        await page.keyboard.press('Escape')
        assert.equal(await sport.getAttribute('aria-expanded'), 'false')
        assert.ok(await sport.evaluate(el => el === document.activeElement))
        if (mobile) assert.equal(await page.locator('[data-menu-toggle]').getAttribute('aria-expanded'), 'true')

        await sport.press('ArrowDown')
        await checkPanel(page, sport, 'Sport')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        assert.equal(await sport.getAttribute('data-active'), 'true')
        assert.equal(await sport.getAttribute('aria-expanded'), 'false')

        await colour.click()
        const colours = await checkPanel(page, colour, 'Colour')
        assert.equal(await colours.getByRole('option', { name: 'All colours' }).locator('.editorial-dropdown-swatch').count(), 0)
        const option = colours.getByRole('option').nth(1)
        assert.ok(await option.locator('.editorial-dropdown-swatch').evaluate(el => el.style.backgroundColor.length > 0))
        const value = await option.getAttribute('data-value')
        // Select through whitespace on the far edge of the option.
        const { width, height } = await option.boundingBox()
        await option.click({ position: { x: width - 3, y: height / 2 } })
        assert.equal(await colour.getAttribute('aria-expanded'), 'false')
        if (name === 'mapa-fotos.html') assert.equal(new URL(page.url()).searchParams.get('color'), value)
        await toggleLanguage(page, mobile)
        assert.equal(await page.locator('html').getAttribute('lang'), 'es-ES')
        await colour.click()
        const colores = await checkPanel(page, colour, 'Color')
        assert.equal(await colores.getByRole('option', { selected: true }).getAttribute('data-value'), value)
        await page.keyboard.press('Tab')
        assert.equal(await colour.getAttribute('aria-expanded'), 'false')
        if (name === 'explorar.html') {
          await page.locator('[data-about]').click()
          assert.equal(await page.locator('.about-dialog h1').textContent(), 'Acerca de')
          await page.locator('[data-close]').click()
        }
        await toggleLanguage(page, mobile)
      }

      await page.goto(url('estadisticas.html'))
      await page.waitForSelector('#district-rank .rank-row')
      const measure = page.locator('#metric-controls')
      await measure.click()
      const panel = await checkPanel(page, measure, 'Measure')
      assert.equal(await panel.getByRole('option').count(), 3)
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press(' ')
      assert.equal(await measure.textContent(), 'Per km²')
      assert.match(await page.locator('#district-rank .rank-value').first().textContent(), /km²/)
      await toggleLanguage(page, mobile)
      assert.equal(await page.locator('.atlas h1').textContent(), 'Los colores del deporte en la ciudad.')
      if (mobile) await page.locator('[data-menu-toggle]').tap()
      await measure.click()
      const metrics = await checkPanel(page, measure, 'Medida')
      assert.equal(await metrics.getByRole('option', { selected: true }).getAttribute('data-value'), 'area')
      await measure.click()
      assert.equal(await measure.getAttribute('aria-expanded'), 'false')
      await measure.click()
      await page.locator('.app-header').click({ position: { x: 4, y: 4 } })
      assert.equal(await measure.getAttribute('aria-expanded'), 'false')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.deepEqual(errors, [])
      await context.close()
    }
  } finally {
    await browser.close()
  }
  console.log('Dropdown and localisation browser checks passed')
})().catch(error => { console.error(error); process.exitCode = 1 })
