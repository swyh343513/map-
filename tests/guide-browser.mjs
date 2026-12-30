import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const base = server.resolvedUrls.local[0] + '#/'
  const fit = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    if (process.env.CV_GUIDE_SHOTS)
      await page.screenshot({ path: `tmp/${name}-wide.png`, fullPage: true })
    for (const width of [320, 390, 760, 761, 820, 1024, 1280]) {
      await page.setViewportSize({ width, height: 920 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        `${name} overflow at ${width}`,
      )
      if (width === 390 && process.env.CV_GUIDE_SHOTS)
        await page.screenshot({ path: `tmp/${name}-narrow.png`, fullPage: true })
    }
  }
  await page.goto(base)
  const search = page.getByLabel('校园搜索')
  await search.waitFor()
  await fit('home')
  await search.fill('从北区图书馆到立德楼')
  await search.press('Enter')
  await page.locator('.route-drawing').waitFor()
  assert.equal(await page.getByLabel('路线起点').inputValue(), 'north-library')
  await page.getByLabel('交换起终点').click()
  await page.waitForFunction(
    () => document.querySelector('[aria-label="路线终点"]')?.value === 'north-library',
  )
  assert.equal(await page.getByLabel('路线终点').inputValue(), 'north-library')
  await page.getByText('骑行', { exact: true }).click()
  await page.reload()
  assert.match(await page.locator('.route-estimate').innerText(), /骑行约/)
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.getByText('分享路线').click()
  assert.match(
    await page.locator('.route-page p[role=status]').innerText(),
    /from=lide&to=north-library&mode=bike/,
  )
  await fit('route')
  await page.getByText('终点附近吃什么 →').click()
  assert.equal(await page.getByLabel('选择出发地标').inputValue(), 'north-library')
  await page.locator('.dish-tags').getByText('米饭').click()
  await page.getByText('生成三日餐单').click()
  await page.reload()
  await page.locator('.menu-paper').waitFor()
  assert.equal(await page.locator('.menu-paper a').count(), 3)
  await fit('food')
  await page.goto(base + 'guide')
  const task = page.getByRole('checkbox').first()
  await task.check()
  await page.reload()
  assert.ok(await task.isChecked())
  await fit('guide')
  assert.equal(await page.locator('.trails a:visible').count(), 0)
  await page.locator('.trails summary').first().click()
  assert.equal(await page.locator('.trails a:visible').count(), 4)
  await page.locator('.paper-list a').click()
  await page.getByLabel('搜索服务地点').fill('医院')
  assert.equal(await page.locator('.service-results article').count(), 2)
  await fit('services')
  await page.goto(base)
  await search.fill('看看八一')
  await search.press('Enter')
  assert.equal(await page.locator('.pet-profile h2').innerText(), '八一')
  await page.locator('.pet-profile').getByText('本机关注').click()
  await page.reload()
  await page.locator('.pet-profile').getByText('已关注').waitFor()
  await page.locator('.pet-profile').getByText('八戒').click()
  assert.equal(await page.locator('.pet-profile h2').innerText(), '八戒')
  await fit('pet')
  await page.goto(base)
  await search.waitFor()
  const guestEntry = page.locator('.guest-enter')
  if (await guestEntry.count()) {
    await guestEntry.click()
    await page.getByText('游客登录 · 立即体验').click()
    await page.getByLabel('游客个人中心').waitFor()
    await page.goto(base)
    await search.fill('想看看妹妹')
    await search.press('Enter')
    assert.equal(await page.locator('.pet-profile h2').innerText(), '妹妹')
    await page.reload()
    await page.locator('.guest-enter').waitFor()
    assert.equal(await page.getByLabel('游客个人中心').count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS guide browser search, routes, meal plan, checklist, services, pet follows and responsive layouts',
  )
} finally {
  await browser?.close()
  await server.close()
}
