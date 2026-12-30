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
  browser = await chromium.launch({
    channel: process.env.CV_TEST_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 880 }, hasTouch: true })
  if (file) await page.context().setOffline(true)
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 260))
  })
  const shot = async (name) => {
    if (process.env.CV_GUIDE_SHOTS)
      await page.screenshot({ path: `standalone/${name}.png`, fullPage: true })
  }
  const label = (text) =>
    ['每天第一节课从哪里出发？', '上课地标', '重复'].includes(text)
      ? page.getByRole('combobox', { name: text, exact: true })
      : page.getByLabel(text, { exact: true })
  const click = async (name) => page.getByRole('button', { name, exact: true }).click()
  const fit = async (name) => {
    for (const width of [320, 390, 760, 820, 1280]) {
      await page.setViewportSize({ width, height: 880 })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${name}-${width}`,
      )
      if (width === 390 || width === 1280) await shot(`${name}-${width}`)
    }
  }
  await page.goto(base)
  await page.getByRole('link', { name: '我的课表', exact: true }).click()
  await label('每天第一节课从哪里出发？').selectOption('dorm8')
  const date = await label('查看日期').inputValue()
  await click('添加课程')
  await label('课程名称').fill('数据结构')
  await label('上课地标').selectOption('teaching8')
  await label('教室号').fill('302')
  await label('开始时间').fill('09:00')
  await label('结束时间').fill('10:00')
  await label('重复').selectOption('1')
  const later = new Date(Date.parse(date) + 28 * 86400000).toISOString().slice(0, 10)
  await label('重复至（含当天）').fill(later)
  await click('保存课程')
  await page.locator('.transfer').waitFor()
  await click('添加课程')
  await label('课程名称').fill('大学英语')
  await label('上课地标').selectOption('foreign')
  await label('开始时间').fill('09:30')
  await label('结束时间').fill('11:45')
  await click('保存课程')
  assert.match(await page.getByRole('alert').innerText(), /冲突/)
  await label('开始时间').fill('10:01')
  await click('保存课程')
  await page.reload()
  await page.locator('.transfer strong').waitFor()
  await fit('CampusVerse-Classes')
  await click('下一周')
  await page.locator('.lesson').filter({ hasText: '大学英语' }).waitFor({ state: 'detached' })
  assert.equal(await page.locator('.lesson').count(), 1)
  await click('导入 Excel 或粘贴课表 ↗')
  await label('课表内容').fill('实验课\t' + later + '\t14:00\t15:00\t九教')
  await click('确认添加 1 门课')
  await page.locator('.lesson h2').filter({ hasText: '实验课' }).waitFor()
  await page.goto(base)
  await page.locator('.study-desk').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await fit('CampusVerse-Today')
  const search = label('校园搜索')
  await search.fill('今天有哪些课')
  assert.match(await page.locator('.quick-hits').innerText(), /数据结构.*大学英语/s)
  await search.fill('从八区到立德楼顺路吃饭')
  await page.locator('.quick-hits a').first().click()
  assert.equal(await label('路线起点').inputValue(), 'dorm8')
  assert.equal(await label('路线终点').inputValue(), 'lide')
  await label('途经点 1').waitFor()
  await click('骑行')
  await page.getByLabel('添加途经点').selectOption('pavilion')
  await label('途经点 2').waitFor()
  const estimate = await page.locator('.route-estimate').innerText()
  await page.locator('.route-preview').click()
  await page.locator('.trail-pin').nth(3).waitFor()
  const info = await page.locator('.trail-toolbar strong').innerText()
  assert.ok(estimate.includes(info.split(' · ')[0]), estimate + info)
  await page.waitForTimeout(3500)
  await shot('CampusVerse-3D-Trail')
  await click('沿线预览')
  await page.waitForTimeout(2300)
  await click('暂停预览')
  await page.locator('.trail-console nav button').last().click()
  await page.setViewportSize({ width: 360, height: 800 })
  await click('全程')
  await page.waitForTimeout(2500)
  await shot('CampusVerse-3D-Mobile')
  await page.getByText('二维路线').click()
  assert.equal(await label('途经点 2').inputValue(), 'pavilion')
  assert.equal(await page.locator('.route-estimate').innerText(), estimate)
  await page.goto(base + 'map')
  await label('画质').selectOption('low')
  await page.reload()
  assert.equal(await label('画质').inputValue(), 'low')
  await label('画质').selectOption('auto')
  await label('搜索校园地点').fill('８号教学楼')
  assert.equal(await page.locator('.place-button strong').innerText(), '第八教学楼')
  await label('校园主题图层').selectOption({ label: '摄影取景' })
  assert.equal(await page.locator('.place-button').count(), 8)
  await label('搜索校园地点').fill('月湖桥')
  await page.locator('.place-button').click()
  await page.locator('.map-detail').waitFor()
  const mapSearch = label('搜索校园地点')
  await mapSearch.fill('八教')
  await page.locator('.map-places.searching').waitFor()
  assert.equal(await page.locator('.map-detail').count(), 0)
  await click('搜全校')
  assert.equal(await mapSearch.inputValue(), '八教')
  assert.equal(await page.locator('.place-button strong').innerText(), '第八教学楼')
  await mapSearch.press('Enter')
  await page.locator('.map-detail h2').filter({hasText:'第八教学楼'}).waitFor()
  await mapSearch.fill('图书馆')
  await mapSearch.press('Enter')
  assert.equal(await page.locator('.place-button').count(), 2)
  assert.equal(await page.locator('.map-detail').count(), 0)
  await mapSearch.press('Escape')
  assert.equal(await mapSearch.inputValue(), '')
  await page.locator('.scene-label').first().waitFor()
  await page.waitForTimeout(1300)
  for (let i = 0; i < 5; i++) await click('放大')
  await page.locator('.scene-label[data-kind="教学科研"]').first().waitFor()
  await shot('CampusVerse-MapClose')
  assert.deepEqual(errors, [])
  console.log(
    'PASS recurring lessons, conflict checks, route estimates, assistant, 2D/3D preview and map layers',
  )
} finally {
  await browser?.close()
  await server?.close()
}
