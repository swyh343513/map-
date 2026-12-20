// Build first. Community writes are confined to a new, isolated test server.
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const target = process.env.CV_CATS_PREVIEW
const shots = ['nap', 'paws'].map(name => resolve(`src/cats/photos/${name}.webp`))
let server, browser
try {
  if (!target) {
    Object.assign(process.env, {
      GALLERY_DIR: mkdtempSync(join(tmpdir(), 'cv-cats-')), GALLERY_REVIEW: 'on',
      VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', PORT: '0', NODE_ENV: 'test',
    })
    server = (await import('../server/index.mjs')).server
    if (!server.listening) await new Promise(ok => server.once('listening', ok))
  }
  const base = target || `http://127.0.0.1:${server.address().port}/`
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport:{width:1280,height:880}, hasTouch:true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const cards = page.locator('.cat-card')
  const button = name => page.getByRole('button', {name,exact:true})
  const upload = page.locator('.cat-upload')
  const picker = upload.locator('input[multiple]')
  const fit = async () => assert.equal(await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth), false)
  if (server) {
    const response = await page.request.post(base + 'api/auth', {
      headers:{'X-Campus':'gallery'}, data:{login:'catstudent',password:'only-for-this-test',register:true},
    })
    assert.ok(response.ok())
  }
  await page.goto(base + '#/photos')
  await page.locator('.cat-album-link').click()
  await button('示范照片').click()
  assert.equal(await cards.count(), 7)
  await cards.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  await cards.first().getByRole('button').click()
  await button('下一张').click()
  assert.match(await page.locator('.cat-view').innerText(), /碰个爪吧/)
  await page.keyboard.press('ArrowLeft')
  assert.match(await page.locator('.cat-view').innerText(), /躺平/)
  await page.keyboard.press('Escape')
  await page.locator('.cat-view').waitFor({ state:'detached' })
  await button('上传猫咪照片').click()
  if (target) await upload.getByText(/仅保存在当前浏览器/).waitFor()
  await picker.setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')})
  await upload.getByText(/请选择 JPG/).waitFor()
  await picker.setInputFiles(shots)
  assert.equal(await upload.locator('img').count(), 2)
  await upload.getByText('移除').last().click()
  await upload.locator('[name=location]').fill('明湖')
  await upload.locator('[name=title]').fill('猫咪相册测试')
  await upload.locator('[name=description]').fill('一只三花正在午睡')
  for (const width of [320,360,390,760,761,1024,1280]) {
    await page.setViewportSize({width,height:840})
    await fit()
  }
  if (server) {
    await upload.getByLabel(/我拥有发布权/).check()
    await button('提交 1 张照片').click()
    await cards.getByText(/待审核/).waitFor()
    const auth = { 'X-Campus':'gallery' }
    const guest = await browser.newPage()
    await guest.goto(base + '#/cats')
    await guest.getByRole('button',{name:'同学投稿'}).click()
    await guest.getByText(/还没有公开投稿/).waitFor()
    const mine = await (await page.request.get(base+'api/photos?mode=mine')).json()
    assert.equal(mine.items[0].tags,'校园猫咪')
    assert.equal(mine.items[0].place,'minghu')
    const photo = mine.items[0].id
    assert.equal((await guest.request.get(base+'api/image/'+photo)).status(),404)
    const mod = await browser.newContext()
    const account = await mod.request.post(base+'api/auth',{headers:auth,
      data:{login:'reviewer',password:'only-for-this-test',register:true}})
    process.env.GALLERY_ADMINS = (await account.json()).id
    const approve = await mod.request.post(base+'api/moderate',{headers:auth,data:{photo,action:'approved'}})
    assert.ok(approve.ok())
    await guest.reload()
    await guest.locator('.cat-card').getByText('猫咪相册测试').waitFor()
    await guest.locator('.cat-card').first().locator('img').evaluate(img => img.decode())
    await guest.goto(base+'#/photos')
    await guest.locator('.cv-card').getByText('猫咪相册测试').waitFor()
    console.log('PASS community login, cat tag, pending isolation, approval and both public galleries')
  } else {
    await button('保存到本机 1 张照片').click()
    await cards.getByText('仅本机可见').waitFor()
    await page.reload()
    await button('我的照片').click()
    await button('查看猫咪相册测试').click()
    await page.locator('.cat-view img').evaluate(img => img.decode())
    await button('关闭大图').click()
    page.once('dialog', dialog => dialog.accept())
    await button('删除猫咪相册测试').click()
    await page.getByText(/已从本机相册删除/).waitFor()
    await button('全部').click()
    assert.equal(await cards.count(),7)
    console.log('PASS private photo persistence, detail and deletion')
  }
  const trial = await browser.newPage({viewport:{width:320,height:880}})
  await trial.goto(base + '#/cats')
  await trial.locator('.guest-enter').click()
  await trial.getByText('游客登录 · 立即体验').click()
  const requests = []
  trial.on('request', request => {
    if (request.url().includes('/api/')) requests.push(request.url())
  })
  await trial.getByText('上传猫咪照片').click()
  await trial.locator('.cat-upload input[multiple]').setInputFiles(shots[1])
  await trial.locator('.cat-upload [name=title]').fill('游客的猫咪')
  await trial.locator('.cat-upload [name=location]').fill('明湖')
  await trial.getByText('加入游客相册 1 张照片').click()
  await trial.locator('.cat-card').getByText('游客的猫咪').waitFor()
  assert.ok(await trial.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await trial.locator('.cat-actions a').click()
  await trial.locator('.guest-card').getByText('游客的猫咪').waitFor()
  assert.deepEqual(requests,[])
  await trial.locator('.cat-album-link').click()
  await trial.locator('.cat-card').getByText('游客的猫咪').waitFor()
  await trial.reload()
  await trial.locator('.cat-card').first().waitFor()
  assert.equal(await trial.getByText('游客的猫咪').count(),0)
  console.log('PASS guest album sync, session isolation and reload')
  assert.deepEqual(errors,[])
  console.log('PASS 7 sample images, gallery entry, viewer, multi-selection, 320–1280px')
} finally {
  await browser?.close()
  server?.close()
}
