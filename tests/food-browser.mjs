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
  // Search updates the URL first; wait for the filtered list to render.
  async function searchForOne(query, dish) {
    await search.fill(query)
    if (dish) await cards.getByRole('button', {name: dish, pressed: true, exact: true}).waitFor()
    await cards.nth(1).waitFor({state: 'detached'})
    await cards.first().waitFor()
  }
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
  await searchForOne('锦熙楼')
  assert.equal(await cards.count(), 1)
  await cards.getByText('波霸奶茶').click()
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await cards.getByText('复制美团搜索词').click()
  assert.match(await cards.locator('.food-keyword').innerText(), /手动复制.*\n.*一点点 锦熙楼 波霸奶茶/)
  await filters.getByText('全部').click()
  await searchForOne('八区 牛杂', '牛杂米粉')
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
  await page.locator('.map-detail .route-links a').last().click()
  assert.equal(await page.getByLabel('路线起点').inputValue(),'dining8')
  await page.getByLabel('路线终点').selectOption('dining2')
  await page.getByText('终点附近吃什么 →').click()
  await searchForOne('二楼 螺蛳粉', '螺王王螺蛳粉')
  assert.equal(await cards.count(), 1)
  assert.match(await cards.innerText(), /二至坊/)
  assert.match(await cards.locator('.food-price').innerText(), /2025.12.*11 元/)
  await search.fill('北门 青藤椒')
  await page.locator('.food-archive').getByText('恰恰烤鱼').waitFor()
  assert.ok(await draw.isDisabled())
  assert.ok(await page.getByText('生成三日餐单').isDisabled())
  await searchForOne('木耳肉丝河粉', '木耳肉丝河粉')
  assert.match(await cards.locator('.food-evidence').innerText(), /湖南科技大学新闻网/)
  await cards.getByText('复制美团搜索词').click()
  assert.match(await cards.locator('.food-keyword').innerText(),/八珍楼 木耳肉丝河粉/)
  await searchForOne('锦熙楼 阿华田', '阿华田')
  assert.ok(await draw.isEnabled())
  await draw.click()
  assert.match(await chosen.innerText(), /阿华田/)
  assert.deepEqual(errors, [])
  console.log(`PASS ${total} food cards, responsive layouts, favorites, dish selection, map and route directions`)
} finally {
  await browser?.close()
  await server?.close()
}
