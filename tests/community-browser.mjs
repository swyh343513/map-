// Run only against a new local database and a fresh browser profile.
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright'
import sharp from 'sharp'
const temp = mkdtempSync(join(tmpdir(), 'cv-test-browser-'))
Object.assign(process.env, {
  CV_TEST: '1',
  CV_TEST_DIR: temp,
  NODE_ENV: 'test',
  PORT: '0',
})
const { server } = await import('../server/community.mjs')
const db = await import('../server/community-db.mjs')
const { demoReviewer } = await import('../scripts/demo-reviewer.mjs')
if (!server.listening) await new Promise((ok) => server.once('listening', ok))
const base = 'http://127.0.0.1:' + server.address().port + '/#/'
const pass = 'Test1' + randomUUID()
let browser
async function launch() {
  return chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
}
const txt = (p, s) => p.getByText(s, { exact: true })
const wait = (p, s) => txt(p, s).first().waitFor()
const click = (p, s) => txt(p, s).first().click()
async function register(p, name) {
  await p.goto(base + 'account')
  await click(p, '注册账号')
  await p.getByLabel('昵称', { exact: true }).fill(name)
  await p.getByLabel('邮箱地址').fill(name + '@example.test')
  await p.getByLabel('密码', { exact: true }).fill(pass)
  await p.getByLabel('确认密码').fill(pass)
  await p.getByLabel(/我同意/).check()
  await click(p, '注册')
  await wait(p, '我的作品')
  assert.equal(await p.getByText(/审核中心|举报处理|授予审核/).count(), 0)
}
async function upload(p, title, dog = false) {
  await click(p, '📷 上传我的照片')
  await p.getByPlaceholder('搜索并选择地标').fill('明湖')
  const buffer = await sharp({
    create: { width: 810, height: 450, channels: 3, background: '#658e96' },
  })
    .png()
    .toBuffer()
  await p
    .locator('input[type=file][multiple]')
    .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer })
  await p.getByPlaceholder('作品标题').fill(title)
  await p.getByLabel(dog ? '校园小狗' : '校园猫咪', { exact: true }).check()
  await p.getByLabel(dog ? '小狗名字' : '猫咪名字', { exact: true }).fill(dog ? '小熊' : '妹妹')
  await p.getByLabel(/我拥有发布权/).check()
  await click(p, '提交 1 张照片')
  await p.getByText(/照片上传成功/).waitFor()
}
async function layout(p, name) {
  const [w, sw] = await p.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ])
  console.log(name, w, sw)
  assert.ok(sw <= w + 1)
}
let a, b, c
try {
  browser = await launch()
  const page = async (width, height) => {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(5000)
    p.on('pageerror', (e) => console.log(e.message.slice(0, 100)))
    return p
  }
  a = await page(390, 844)
  b = await page(412, 915)
  c = await page(844, 390)
  await register(a, 'alice')
  await register(b, 'bob')
  await register(c, 'reviewer')
  await layout(a, 'account')
  await assert.rejects(demoReviewer({isolated:false},'reviewer@example.test'))
  await assert.rejects(demoReviewer(db,'missing@example.test'))
  await demoReviewer(db,'reviewer@example.test')
  await upload(a, '明湖测试')
  await click(a, '我的作品')
  await wait(a, '待审核')
  await b.goto(base + 'photos')
  await b.getByText(/暂无符合/).waitFor()
  await c.goto(base + 'review/login')
  await c.getByLabel('邮箱地址').fill('reviewer@example.test')
  await c.getByLabel('密码', { exact: true }).fill(pass)
  await click(c, '登录')
  await wait(c, '通过')
  await layout(c, 'review')
  await click(c, '通过')
  await wait(c, '已处理')
  await b.reload()
  await wait(b, '明湖测试')
  await layout(b, 'gallery')
  await b.locator('.cat-album-link').click()
  await b.locator('.cat-card').getByText('明湖测试').waitFor()
  await b.locator('.cat-roster').getByRole('button', {name:/妹妹.*3 张/}).click()
  await b.locator('.pet-profile').getByText(/1 位同学记录/).waitFor()
  await b.locator('.pet-timeline').getByText('明湖测试').waitFor()
  assert.equal(await b.locator('.cat-card').count(),3)
  await b.locator('.pet-profile button[aria-pressed=false]').click()
  await click(b,'关注动态')
  await b.locator('.pet-updates li button').first().click()
  const discussion = b.locator('.pet-discussion')
  await discussion.getByText('♡ 0').click()
  await discussion.getByText('♥ 1').waitFor()
  await discussion.locator('textarea').fill('在明湖边偶遇了妹妹')
  await b.keyboard.press('ArrowLeft')
  await discussion.getByText('发表').click()
  await discussion.getByText('在明湖边偶遇了妹妹').waitFor()
  await b.locator('.cat-close').click()
  await b.goto(base + 'photos')
  await wait(b, '明湖测试')
  await click(b, '♥ 1')
  await click(b, '♡ 0')
  await wait(b, '♥ 1')
  await click(b, '明湖测试')
  await wait(b, '在明湖边偶遇了妹妹')
  await b.locator('dialog textarea').fill('明湖真美')
  await click(b, '发表')
  await wait(b, '明湖真美')
  await a.reload()
  await click(a, '消息通知')
  await a.getByText(/评论了/).first().waitFor()
  await click(a, '我的作品')
  await click(a, '明湖测试')
  await a.getByText(/回复 ·/).first().click()
  await a.locator('dialog textarea').last().fill('谢谢你')
  await a
    .locator('dialog')
    .getByRole('button', { name: '回复', exact: true })
    .click()
  await b.reload()
  await click(b, '我的评论')
  await b.goto(base + 'account')
  await click(b, '消息通知')
  await b.getByText(/谢谢你/).waitFor()
  await click(a, '× 关闭')
  await click(a, '我的足迹')
  await a.getByText(/✦ 明湖/).waitFor()
  await layout(a, 'footprints')
  await click(a, '我的成就')
  await a.getByText(/初识科大/).waitFor()
  await click(a, '排行榜')
  await wait(a, '科大光影榜')
  await b.goto(base + 'photos')
  await upload(b, '第二张', true)
  const mine = await (await b.request.get(new URL('/api/photos?dogs=1&mode=mine&dogName=小熊',base).href)).json()
  assert.deepEqual(mine.groups,[{dogName:'小熊',count:1}])
  await click(c, '刷新')
  await c.getByRole('heading', { name: '第二张 · 待审核' }).waitFor()
  await c.getByPlaceholder(/选择原因/).fill('图片过于模糊')
  await click(c, '拒绝发布')
  await c.getByText(/暂无照片/).waitFor()
  await b.reload()
  await click(b, '我的作品')
  await click(b, '第二张')
  await b
    .locator('dialog')
    .getByText(/图片过于模糊/)
    .waitFor()
  await b.goto(base + 'cats?cat=妹妹')
  await click(b,'记录偶遇')
  const form = b.locator('.cat-upload')
  assert.equal(await form.locator('[name=catName]').inputValue(),'妹妹')
  await form.locator('[name=location]').fill('明湖')
  await form.locator('[name=taken]').fill('2025-05-01')
  await form.locator('[name=title]').fill('午后的妹妹')
  await form.locator('[name=description]').fill('下课路上，刚好遇见它在树下乘凉。')
  await form.locator('input[multiple]').setInputFiles('src/cats/photos/mei-mei-01.webp')
  await form.getByLabel(/我拥有发布权/).check()
  await click(b,'提交 1 张照片')
  await b.locator('.cat-card').getByText(/待审核/).waitFor()
  await b.locator('.cat-image').click()
  assert.equal(await discussion.count(),0)
  await b.locator('.cat-close').click()
  await b.locator('.cat-tabs').getByText('全部',{exact:true}).click()
  await click(b,'关注动态')
  await b.locator('.pet-updates li').first().waitFor()
  assert.equal(await b.locator('.pet-updates li').count(),1)
  await click(c,'刷新')
  await c.getByRole('heading', { name: '午后的妹妹 · 待审核' }).waitFor()
  await click(c,'通过')
  await c.getByText(/暂无照片/).waitFor()
  await b.locator('.pet-updates').getByText('刷新').click()
  await b.locator('.pet-updates').getByText(/午后的妹妹/).waitFor()
  await b.reload()
  await b.locator('.pet-profile').getByText(/2 位同学记录/).waitFor()
  await wait(b,'最近拍摄 · 2025-05-01')
  assert.equal(await b.locator('.pet-timeline strong').first().innerText(),'午后的妹妹')
  await b.locator('.pet-timeline .cat-image').first().click()
  assert.ok(await discussion.getByText('♡ 0').isDisabled())
  await b.locator('.cat-close').click()
  await layout(b, 'pet journal')
  await b.locator('.pet-profile').evaluate(el=>el.scrollIntoView({block:'start'}))
  await b.screenshot({path:'standalone/CampusVerse-PetJournal.png'})
  await b.goto(base+'dogs?dog=小熊')
  await b.locator('.pet-profile button[aria-pressed=false]').click()
  await click(b,'关注动态')
  await b.locator('.pet-updates li').nth(1).waitFor()
  assert.equal(await b.locator('.pet-updates li').count(),2)
  assert.equal(await b.locator('.pet-updates').getByText(/第二张/).count(),0)
  await b.locator('.pet-updates li').first().getByRole('button').click()
  await discussion.locator('textarea').waitFor()
  await b.screenshot({path:'standalone/CampusVerse-PetDiscussion.png'})
  await demoReviewer(db,'reviewer@example.test',true)
  assert.equal((await c.request.get(new URL('/api/review/desk',base).href)).status(),403)
  console.log('shared comments, follows across species, pending isolation and two-student journal passed')
  console.log('browser flow passed')
} catch (e) {
  for (const p of [a, b, c])
    if (p) console.log((await p.locator('body').innerText()).slice(0, 320))
  throw e
} finally {
  if (browser) await browser.close()

  server.close()
  await db.close()
}
