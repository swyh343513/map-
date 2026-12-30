import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { readFile } from 'node:fs/promises'

// Mock only the XML parts consumed by the browser, with non-default sheet id,
// mixed string storage, numeric dates and times, and an omitted teacher column.
function fixture(mac = false, formula = false) {
  const serial =
    (Date.parse('2027-03-01') - Date.parse(mac ? '1904-01-01' : '1899-12-30')) / 86400000
  const inline = (ref, s) => `<c r="${ref}" t="inlineStr"><is><t>${s}</t></is></c>`
  const numeric = (ref, n) => `<c r="${ref}"><v>${n}</v></c>`
  return Buffer.from(
    zipSync({
      'xl/workbook.xml': strToU8(
        `<workbook xmlns:r="urn:rel"><workbookPr date1904="${Number(mac)}"/><sheets><sheet name="春季课表" r:id="rId8"/></sheets></workbook>`,
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        `<Relationships><Relationship Id="rId8" Target="/xl/worksheets/sheet8.xml"/></Relationships>`,
      ),
      'xl/sharedStrings.xml': strToU8('<sst><si><t>数据结构</t></si></sst>'),
      'xl/worksheets/sheet8.xml': strToU8(`<worksheet><sheetData>
      <row>${inline('A1', '课程名称')}${inline('B1', '首次日期')}${inline('C1', '开始时间')}${inline('D1', '结束时间')}${inline('E1', '上课地标')}</row>
      <row><c r="A2" t="s">${formula ? '<f>1+1</f>' : ''}<v>0</v></c>${numeric('B2', serial)}${numeric('C2', 8 / 24)}${numeric('D2', 9.5 / 24)}${inline('E2', '第8教学楼')}${numeric('F2', 302)}${inline('H2', '每周')}${numeric('I2', serial + 28)}</row>
      </sheetData></worksheet>`),
    }),
  )
}
const file = process.env.CV_JOURNEY_FILE
const server = file
  ? null
  : await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const base = (file ? pathToFileURL(resolve(file)).href : server.resolvedUrls.local[0]) + '#/'
let browser
try {
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(8000)
  if (file) await page.context().setOffline(true)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const label = (name) => page.getByLabel(name, { exact: true })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const upload = (buffer) =>
    label('选择 Excel 课表').setInputFiles({
      name: 'mock.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer,
    })
  const fit = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 760, 820, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => window.scrollTo(0, 0))
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('dialog[open],.date-route form,.month-days')].every(
              (el) => el.scrollWidth <= el.clientWidth + 1,
            ),
        ),
        name + width,
      )
      if (process.env.CV_GUIDE_SHOTS && [390, 1280].includes(width))
        await page.screenshot({
          path: `standalone/CampusVerse-${name}-${width}.png`,
          fullPage: name !== 'Excel',
        })
    }
  }
  await page.goto(base + 'schedule?section=import')
  await upload(Buffer.from('invalid file'))
  await page.getByText(/无法读取工作表/).waitFor()
  await upload(fixture(false, true))
  await page.getByText(/替换为普通值/).waitFor()
  await upload(fixture())
  const preview = page.locator('dialog ol')
  assert.match(
    await preview.innerText(),
    /数据结构.*第八教学楼 302.*2027-03-01 08:00–09:30.*每周.*2027-03-29/s,
  )
  assert.equal(await page.evaluate(() => localStorage.getItem('cv-classes-v1')), null)
  await fit('Excel')
  await click('确认添加 1 门课')
  await click('导入 Excel 或粘贴课表 ↗')
  await upload(fixture(true))
  await page.getByText(/时间冲突/).waitFor()
  assert.ok(await page.locator('dialog .ink-link').isDisabled())
  await click('关闭表单')
  await click('切换月视图')
  await label('事项类型').selectOption('考试')
  await label('事项名称').fill('英语口试')
  await click('添加')
  await page.getByRole('button', { name: /2027-03-01.*1 节课.*1 项待办/ }).waitFor()
  await click('下一月')
  const waitValue = (name, value) =>
    page.waitForFunction(
      ([key, expected]) => document.querySelector(`[aria-label="${key}"]`)?.value === expected,
      [name, value],
    )
  await waitValue('查看日期', '2027-04-01')
  assert.equal(await label('查看日期').inputValue(), '2027-04-01')
  await click('上一月')
  await waitValue('查看日期', '2027-03-01')
  await page.getByText('安排路线 ↗').click()
  await label('路线起点').selectOption('north')
  await page.waitForURL(/from=north&/)
  await label('路线终点').selectOption('south')
  await page.waitForURL(/to=south&/)
  await label('添加途经点').selectOption('library')
  await waitValue('途经点 1', 'library')
  await label('添加途经点').selectOption('north-library')
  await click('优化途经顺序')
  await waitValue('途经点 1', 'north-library')
  assert.equal(await label('途经点 1').inputValue(), 'north-library')
  assert.equal(await label('路线起点').inputValue(), 'north')
  assert.equal(await label('路线终点').inputValue(), 'south')
  await click('撤销排序')
  await waitValue('途经点 1', 'library')
  assert.equal(await label('途经点 1').inputValue(), 'library')
  await click('优化途经顺序')
  await waitValue('途经点 1', 'north-library')
  assert.match(await page.locator('.route-estimate').innerText(), /步行约.*骑行约/s)
  await label('出发日期').waitFor()
  assert.equal(await label('出发日期').inputValue(), '2027-03-01')
  await label('出发时间').fill('08:15')
  await page.getByText(/与「数据结构」上课时间重叠/).waitFor()
  page.once('dialog', (d) => d.dismiss())
  await click('加入日历')
  await label('出发时间').fill('12:00')
  await fit('RoutePlan')
  await click('加入日历')
  await page.getByText(/已安排 · 查看当天日历/).click()
  await page.locator('.outing-row').waitFor()
  await page.reload()
  await page.getByRole('button', { name: /2027-03-01.*1 节课.*1 项待办.*1 条行程/ }).waitFor()
  assert.match(await page.locator('.outing-row').innerText(), /12:00.*北区图书馆.*南区图书馆/s)
  await fit('Calendar')
  const download = page.waitForEvent('download')
  await click('导出学习备份')
  const buffer = await readFile(await (await download).path())
  assert.equal(JSON.parse(buffer).book.outings.length, 1)
  page.once('dialog', (d) => d.accept())
  await click('移除行程 12:00')
  await page.locator('.outing-row').waitFor({ state: 'detached' })
  page.once('dialog', (d) => d.accept())
  await label('选择学习备份').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer,
  })
  await page.locator('.outing-row').waitFor()
  await page.getByRole('button', { name: /2027-03-08.*1 节课/ }).click()
  await waitValue('查看日期', '2027-03-08')
  assert.equal(await page.locator('.outing-row,.assignment').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS Excel preview, date formats, conflicts, route optimization and undo, calendar, backup and responsive layout',
  )
} finally {
  await browser?.close()
  await server?.close()
}
