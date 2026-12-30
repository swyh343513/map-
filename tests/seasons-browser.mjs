// Run after npm run build. Only uses a fresh browser context and a local preview.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { campusSeason } from '../src/seasons.ts'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.CV_TEST_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1280, height: 820 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const base = server.resolvedUrls.local[0] + '#/'
  const map = page.locator('.campus-map')
  const picker = page.getByLabel('切换校园季节')
  const storage = (key) => page.evaluate((k) => localStorage.getItem(k), key)
  await page.goto(base)
  assert.equal(await page.locator('.journal').getAttribute('data-season'), campusSeason())
  await page.locator('.season-strip button').first().click()
  await page.goto(base + 'photos')
  await page.locator('.photo-page').waitFor()
  const toggle = page.locator('.cv-film-toggle summary')
  if (await toggle.count()) await toggle.click()
  const film = page.locator('.cv-film')
  await film.waitFor()
  assert.equal(await film.locator('img').count(), 6)
  await film.locator('img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
  await film.locator('a[href*="place=library"]').click()
  await page.locator('.scenic-open:enabled').waitFor()
  assert.equal(await map.getAttribute('data-season'), 'summer')
  assert.equal(await map.getAttribute('data-night'), 'true')
  assert.equal(await storage('campus-season-v1'), 'spring')
  assert.equal(await storage('campus-night'), null)

  // Switching in scenic mode should not reopen a dismissed landmark or lose the other override.
  await page.locator('.detail-close').click()
  await page.locator('.scenic-open').click()
  for (const season of ['autumn', 'spring', 'summer', 'winter']) {
    await picker.selectOption(season)
    // Clearing a film preview updates the URL in a React Router transition.
    await page.locator(`.campus-map[data-season="${season}"]`).waitFor({timeout:5000})
    assert.equal(await map.getAttribute('data-season'), season)
    assert.equal(await map.getAttribute('data-night'), 'true')
  }
  await page.keyboard.press('Escape')
  await page.locator('.map-environment .time-toggle').click()
  await page.locator('.campus-map[data-night="false"]').waitFor({timeout:5000})
  assert.equal(await page.locator('.map-detail').count(), 0)
  await page.reload()
  assert.equal(await map.getAttribute('data-season'), 'winter')
  assert.equal(await map.getAttribute('data-night'), 'false')
  await picker.selectOption('auto')
  assert.equal(await map.getAttribute('data-season'), campusSeason())
  await page.evaluate(() => document.fonts.ready)

  for (const width of [320, 360, 390, 760, 761, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 820 })
    const overlap = await page.evaluate(() => {
      const controls = document.querySelectorAll(
        '.map-heading,.map-regions,.map-search,.map-environment,.season-picker,.passport-link,.map-tour-button,.map-editor-toggle',
      )
      const boxes = [...controls].map((el) => el.getBoundingClientRect())
      for (const [i, a] of boxes.entries()) {
        for (let j = i + 1; j < boxes.length; j++) {
          const b = boxes[j]
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
            return [controls[i].className, controls[j].className]
        }
      }
      return null
    })
    assert.equal(overlap, null, `${width}px: ${overlap}`)
  }
  assert.deepEqual(errors, [])
  console.log('PASS seasonal film links, saved preferences, scenic mode and responsive controls')
} finally {
  await browser?.close()
  await server.close()
}
