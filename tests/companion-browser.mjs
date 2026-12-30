import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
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
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error' && /WebGL|Shader Error/.test(e.text())) {
      console.log(e.text().slice(0, 350))
      errors.push(e.text().slice(0, 150))
    }
  })
  const label = (text) => page.getByLabel(text, { exact: true })
  const click = async (name) => page.getByRole('button', { name, exact: true }).last().click()
  const shot = async (name) => {
    if (process.env.CV_GUIDE_SHOTS)
      await page.screenshot({ path: `standalone/CampusVerse-${name}.png` })
  }
  async function fit(name) {
    for (const width of [320, 390, 760, 820, 1280]) {
      await page.setViewportSize({ width, height: 860 })
      if (name === 'Profile') {
        assert.ok(
          await page
            .locator('.preference-sheet')
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
          `preference dialog overflow at ${width}`,
        )
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        `${name} overflow at ${width}`,
      )
      if (width === 390 || width === 1280) await shot(name + '-' + width)
    }
  }
  await page.goto(base)
  await click('我的偏好')
  await click('新生')
  await click('美食')
  await click('摄影')
  await click('骑行')
  await label('常用出发地').selectOption('dorm8')
  await label('偏好菜品').selectOption('粉面')
  await fit('Profile')
  await click('保存偏好')
  await page.reload()
  await page.locator('.personal-rail summary').click()
  assert.match(await label('为我推荐').innerText(), /报到准备清单.*湖畔取景路线/s)
  await page.getByRole('link', { name: '问科小游' }).click()
  await click('上课前吃饭')
  const answer = page.locator('.chat-answer').last()
  assert.match(await answer.innerText(), /八区生活区.*立德楼.*骑行.*14:00.*建议.*离开食堂/s)
  const url = async () => answer.locator('a').first().getAttribute('href')
  const initial = await url()
  assert.match(initial, /from=dorm8&to=lide&mode=bike&via=/)
  await answer.locator('summary').click()
  const alternatives = answer.locator('.plan-comparison a')
  assert.equal(await alternatives.count(), 3)
  assert.doesNotMatch(await alternatives.first().getAttribute('href'), /via=/)
  assert.match(await alternatives.nth(1).innerText(), /当前.*共约.*前出发/)
  await answer.locator('summary').click()
  await click('换一家')
  assert.notEqual(await url(), initial)
  await click('改成步行')
  assert.match(await url(), /mode=walk/)
  await click('用餐预留 15 分钟')
  assert.match(await answer.innerText(), /按 15 分钟/)
  await fit('Companion')
  await click('直接去')
  assert.doesNotMatch(await url(), /via=/)
  await answer.locator('a').nth(1).click()
  await label('路线起点').waitFor()
  await page.goBack()
  await answer.waitFor()
  assert.equal(await page.locator('.chat-answer').count(), 5)
  await click('清空对话')
  await page.locator('.chat-intro').waitFor()
  await label('给科小游发消息').fill('明天早上8:30到八教')
  await click('发送')
  assert.match(await answer.innerText(), /八区生活区.*第八教学楼.*08:30/s)
  await page.goto(base + 'food')
  await label('选择出发地标').waitFor()
  assert.equal(await label('选择出发地标').inputValue(), 'dorm8')
  await click('不限')
  await click('生成七日餐单')
  assert.equal(await page.locator('.menu-paper a').count(), 7)
  await page.goto(base + 'schedule')
  await label('事项类型').selectOption('考试')
  await label('事项名称').fill('期末高数')
  await click('添加')
  const task = label('完成期末高数')
  await page
    .getByText(/就在今天/)
    .first()
    .waitFor()
  const download = page.waitForEvent('download')
  await click('导出学习备份')
  const path = await (await download).path()
  await task.check()
  assert.ok(await task.isChecked())
  page.once('dialog', (d) => d.accept())
  await label('选择学习备份').setInputFiles({
    name: 'study.json',
    mimeType: 'application/json',
    buffer: await readFile(path),
  })
  await page.getByText('学习备份已恢复。').waitFor()
  await page.reload()
  assert.equal(await task.isChecked(), false)
  await task.scrollIntoViewIfNeeded()
  await shot('StudyNotes')
  await page.goto(base + 'assistant')
  await label('给科小游发消息').fill('考试')
  await click('发送')
  await answer.getByText(/期末高数/).waitFor()
  const ask = async (q) => {
    await label('给科小游发消息').fill(q)
    await click('发送')
  }
  await ask('明天有考试吗？')
  assert.doesNotMatch(await answer.innerText(), /期末高数/)
  await ask('今天有什么安排？')
  assert.match(await answer.innerText(), /期末高数/)
  await ask('八教附近哪个食堂最近？')
  assert.match(await answer.innerText(), /第八教学楼.*最近的食堂.*米.*分钟/s)
  assert.match(await url(), /from=teaching8&to=dining\d&mode=bike/)
  await ask('走路呢？')
  assert.match(await url(), /from=teaching8&to=dining\d&mode=walk/)
  const nearest = await url()
  await click('换一个')
  assert.notEqual(await url(), nearest)
  await ask('图书馆附近的校门')
  await click('从北图出发')
  assert.match(await url(), /from=north-library&to=/)
  await click('拍校园')
  await answer.locator('a').first().click()
  await label('模拟天气').waitFor()
  await page.waitForTimeout(1300)
  await label('模拟时段').selectOption('sunset')
  await label('模拟天气').selectOption('rain')
  await click('开始航拍')
  await page.waitForTimeout(3500)
  await click('暂停航拍')
  await page
    .locator('.studio-tools')
    .getByText(/已暂停/)
    .waitFor()
  await shot('Aerial')
  await label('模拟天气').selectOption('snow')
  await label('模拟时段').selectOption('dawn')
  await page.setViewportSize({ width: 320, height: 730 })
  await page.waitForTimeout(1900)
  const fitTools = await page.evaluate(() => {
    const boxes = ['.sky-selectors', '.season-picker', '.aerial-tools', '.scenic-bar'].map((s) =>
      document.querySelector(s).getBoundingClientRect(),
    )
    return (
      boxes.every((b) => b.left >= 0 && b.right <= innerWidth + 1) &&
      boxes[0].right <= boxes[1].left
    )
  })
  assert.ok(fitTools)
  await shot('Aerial-Mobile')
  await click('继续航拍')
  await page.waitForTimeout(950)
  await click('结束航拍')
  await label('航拍线路').selectOption('1')
  await click('开始航拍')
  await page.waitForTimeout(2000)
  const waiting = page.waitForEvent('download')
  await click('存明信片')
  const image = await waiting
  assert.match(image.suggestedFilename(), /清晨/)
  if (process.env.CV_GUIDE_SHOTS) await image.saveAs('standalone/CampusVerse-Snow-Card.png')
  await click('退出观景')
  await page.locator('.scenic-open').waitFor()
  assert.equal(await page.locator('.campus-map').getAttribute('data-weather'), 'season')
  assert.deepEqual(errors, [])
  console.log(
    'PASS preferences, local conversation and follow-ups, study tasks and backup, seven meals, weather and aerial studio, mobile and postcard',
  )
} finally {
  await browser?.close()
  await server?.close()
}
