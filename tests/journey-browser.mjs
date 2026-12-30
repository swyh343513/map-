// Browser acceptance for the map-based stamp book, multi-stop routes and scenic export.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const file = process.env.CV_JOURNEY_FILE
const server = file
  ? null
  : await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const base = (file ? pathToFileURL(resolve(file)).href : server.resolvedUrls.local[0]) + '#/'
let browser
try {
  browser = await chromium.launch({
    channel: process.env.CV_TEST_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, hasTouch: true })
  if (file) await page.context().setOffline(true)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const shot = async (name) => {
    if (process.env.CV_GUIDE_SHOTS)
      await page.screenshot({ path: `standalone/${name}.png`, fullPage: true })
  }
  await page.goto(base)
  await page.locator('.journal').waitFor()
  await page.evaluate(() => localStorage.setItem('campus-stamps-v1', '[0,1,2,3,4,5,6,7]'))
  await page.getByRole('link', { name: /探索打卡/ }).click()
  assert.equal(await page.locator('.stamp-count strong').innerText(), '8')
  await page.locator('.passport section a').click()
  await page.locator('.scenic-open:enabled').waitFor()
  assert.equal(await page.locator('.map-detail h2').first().innerText(), '涵虚阁')
  assert.doesNotMatch(
    await page.locator('.campus-map').innerText(),
    /人物漫游|照片生成学生形象|换装|第一人称/,
  )
  assert.equal(await page.locator('.campus-map a[href="#/explore"]').count(), 1)
  const stamp = page.locator('.stamp-collect')
  await stamp.click()
  assert.ok(await stamp.isDisabled())
  await page.locator('.trip-save button').click()
  await page.locator('.stamp-action button').last().filter({ hasText: '下一枚' }).waitFor()
  await page.waitForTimeout(1500)
  await shot('CampusVerse-Map')
  await page.locator('.scenic-open').click()
  await page.getByLabel('切换校园季节').selectOption('winter')
  await page.locator('.campus-map.scenic[data-season=winter]').waitFor()
  await page.waitForTimeout(900)
  const pending = page.waitForEvent('download')
  await page.locator('.postcard-save').click()
  const card = await pending
  assert.match(card.suggestedFilename(), /^科大明信片-涵虚阁-winter/)
  const bytes = await readFile(await card.path())
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
  assert.ok(bytes.length > 50000)
  if (process.env.CV_GUIDE_SHOTS) await card.saveAs('standalone/CampusVerse-Postcard.png')
  await page.keyboard.press('Escape')
  await page.getByText('下一枚 · 桃花园 →').click()
  await page.locator('.trip-save button').click()
  await page.locator('.trip-save a').click()
  assert.equal(await page.locator('.stamp-count strong').innerText(), '9')
  await page.reload()
  await page.locator('.trip-pins').waitFor()
  assert.equal(await page.locator('.trip-pins a').count(), 2)
  await page.getByLabel('上移桃花园').click()
  await shot('CampusVerse-Explore')
  await page.getByText('规划整条路线').click()
  assert.equal(await page.getByLabel('路线起点').inputValue(), 'peach-garden')
  for (const [i, id] of ['lake', 'lide', 'library', 'south'].entries()) {
    await page.getByLabel('添加途经点').selectOption(id)
    await page
      .locator('.route-legs li')
      .nth(i + 1)
      .waitFor({ timeout: 5000 })
  }
  assert.equal(await page.locator('.route-legs li').count(), 5)
  assert.equal(await page.getByLabel('添加途经点').count(), 0)
  await page.getByLabel('交换起终点').click()
  await page.waitForURL(/from=pavilion/)
  await page.reload()
  assert.equal(await page.getByLabel('路线起点').inputValue(), 'pavilion')
  assert.equal(await page.getByLabel('途经点 1', { exact: true }).inputValue(), 'south')
  await page.getByLabel('移除途经点 1').click()
  await page.getByLabel('移除途经点 1').click()
  await page.waitForURL(/via=lide%2Clake/)
  await page.locator('.route-legs li').nth(3).waitFor({ state: 'detached' })
  await shot('CampusVerse-Trail')
  if (file) {
    await page.getByText('路线描述').click()
    assert.match(
      await page.locator('.route-page p[role=status]').innerText(),
      /涵虚阁 → 立德楼 → 月湖 → 桃花园/,
    )
  }
  await page.setViewportSize({ width: 320, height: 760 })
  await page.locator('.route-choices a').click()
  await shot('CampusVerse-Explore-Mobile')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await page.locator('.trip-pins a').first().click()
  await page.locator('.scenic-open:enabled').waitFor()
  await page.waitForTimeout(1200)
  await shot('CampusVerse-Map-Mobile')
  assert.ok(await page.locator('.map-detail').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.locator('.scenic-open').click()
  assert.ok(
    await page
      .locator('.scenic-bar')
      .evaluate((el) => el.getBoundingClientRect().width <= innerWidth),
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS virtual stamps and legacy progress, itinerary order, multi-stop routes, postcard download, mobile controls',
  )
} finally {
  await browser?.close()
  await server?.close()
}
