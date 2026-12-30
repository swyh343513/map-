import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const file = process.env.CV_JOURNEY_FILE
const server = file
  ? null
  : await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const base = (file ? pathToFileURL(resolve(file)).href : server.resolvedUrls.local[0]) + '#/'
let browser
try {
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
  const page = await browser.newPage({ hasTouch: true })
  if (file) await page.context().setOffline(true)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7500)
  await page.goto(base)
  const search = page.getByLabel('校园搜索')
  await search.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const shot = async (name) => {
    if (process.env.CV_GUIDE_SHOTS)
      await page.screenshot({ path: `standalone/CampusVerse-${name}.png` })
  }
  const nav = page.getByRole('navigation', { name: '主导航' })
  for (const width of [1280, 1024, 761, 760, 390, 320]) {
    await page.setViewportSize({ width, height: width > 760 ? 880 : 820 })
    if (width !== 1024) await shot('Home-' + width)
    assert.deepEqual(
      await nav.getByRole('link').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href'))),
      ['#/', '#/map', '#/route', '#/schedule', '#/food'],
    )
    const links = await page
      .locator('main a:visible, .main-nav a:visible')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')))
    assert.equal(links.length, new Set(links).size)
    assert.equal(await page.locator('.campus-index a:visible').count(), 6)
    assert.equal(await page.locator('.study-desk').count(), 0)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `overflow ${width}`,
    )
    const blocked = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'header a, header button, .campus-index a,.open-chat, .season-strip button',
        ),
      ]
        .filter((el) => {
          const b = el.getBoundingClientRect()
          return (
            !b.width ||
            !el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))
          )
        })
        .map((el) => el.outerHTML.slice(0, 99)),
    )
    if (blocked.length) errors.push({ width, blocked })
  }
  await page.setViewportSize({ width: 375, height: 667 })
  await nav.getByRole('link', { name: '校园美食' }).click()
  await page.locator('.food-page').waitFor()
  await nav.getByRole('link', { name: '首页' }).click()
  await search.fill('考试')
  await search.press('Enter')
  await page.locator('.learning-notes').waitFor()
  await page.waitForFunction(
    () => document.querySelector('.learning-notes').getBoundingClientRect().top < innerHeight - 130,
  )
  await nav.getByRole('link', { name: '首页' }).click()
  await page.getByRole('link', { name: /校园萌宠/ }).click()
  const species = page.getByRole('navigation', { name: '校园萌宠' })
  await species.getByRole('link', { name: '小狗' }).click()
  await page.locator('[data-pet=dog]').waitFor()
  await species.getByRole('link', { name: '猫咪' }).click()
  await page.locator('[data-pet=cat]').waitFor()
  await nav.getByRole('link', { name: '首页' }).click()
  for (const [term, url] of Object.entries({
    航拍: 'map?view=scenic',
    个人中心: 'account',
    备份: 'schedule?section=backup',
    猫咪: 'cats',
    小狗: 'dogs',
    明信片: 'map?view=scenic',
    新生: 'guide',
    餐单: 'food',
    地图: 'map',
    相册: 'photos',
    集章: 'explore',
  })) {
    await search.fill(term)
    assert.equal(await page.locator('.quick-hits a').first().getAttribute('href'), '#/' + url, term)
  }
  await search.press('Escape')
  await page.getByRole('link', { name: '问科小游' }).click()
  await page.locator('.chat-intro').waitFor()
  assert.equal(await page.getByRole('button', { name: '我的偏好' }).count(), 1)
  assert.deepEqual(errors, [])
  console.log(
    'PASS unified navigation, visible targets on 6 widths, task jumps, feature search and pet switch',
  )
} finally {
  await browser?.close()
  await server?.close()
}
