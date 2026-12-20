// Run after npm run build. Use an isolated browser with no stored favorites.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = process.env.CV_FOOD_URL ? null : await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const base = process.env.CV_FOOD_URL || server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '#/food?place=dining2')
  const cards = page.locator('.food-card')
  const filters = page.locator('.food-filters')
  const search = page.getByLabel('搜索美食')
  const draw = page.locator('.food-location button')
  const chosen = page.locator('.food-choice')
  await cards.first().waitFor()
  const total = await cards.count()
  assert.ok(total >= 25)
  assert.match(await cards.first().innerText(), /二至坊/)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 680, 681, 761, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth ||
      [...document.querySelectorAll('.food-filters button,.food-card')].some(el => el.scrollWidth > el.clientWidth),
    )
    assert.equal(overflow, false, `${width}px overflow`)
  }
  await cards.first().getByLabel('收藏二至坊').click()
  await page.reload()
  await filters.getByText('收藏 1').click()
  assert.equal(await cards.count(), 1)
  const seen = new Set()
  for (let i = 0; i < 4; i++) {
    await draw.click()
    seen.add(await chosen.locator('strong').last().innerText())
  }
  assert.equal(seen.size, 4)
  await filters.getByText('收藏 1').click()
  await filters.getByText('甜品茶饮').click()
  await search.fill('锦熙楼')
  assert.equal(await cards.count(), 1)
  await cards.getByText('波霸奶茶').click()
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await cards.getByText('复制美团搜索词').click()
  assert.match(await cards.locator('.food-keyword').innerText(), /手动复制.*\n.*一点点 锦熙楼 波霸奶茶/)
  await filters.getByText('全部').click()
  await search.fill('八区 牛杂')
  await draw.click()
  assert.match(await chosen.innerText(), /牛杂米粉/)
  assert.match(await chosen.innerText(), /负一楼/)
  await chosen.getByRole('link').click()
  const nearby = page.locator('.map-food')
  await nearby.waitFor()
  assert.equal(await nearby.locator('span').count(), 3)
  assert.match(await nearby.innerText(), /八珍楼/)
  await nearby.click()
  assert.equal(await page.getByLabel('选择出发地标').inputValue(), 'dining8')
  await cards.first().getByRole('link').click()
  await page.locator('.walk-entry:enabled').click()
  await page.locator('.walk-primary').click()
  await page.locator('.life-open').click()
  await page.locator('.walk-life').getByText('美食', { exact:true }).click()
  const rows = page.locator('.walk-food')
  assert.equal(await rows.count(), total)
  await page.getByLabel('搜索附近美食').fill('二楼 螺蛳粉')
  assert.equal(await rows.count(), 1)
  assert.match(await rows.innerText(), /二至坊/)
  await rows.getByRole('button').click()
  assert.match(await page.locator('.walk-guide').innerText(), /二至坊/)
  assert.deepEqual(errors, [])
  console.log(`PASS ${total} food cards, responsive layouts, favorites, dish selection, map and walk directions`)
} finally {
  await browser?.close()
  await server?.close()
}
