// Build first. Community writes are confined to a new, isolated test server.
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { catalog } from '../src/cats/catalog.ts'
import { dogs, dogPhotos } from '../src/dogs/catalog.ts'

const target = process.env.CV_CATS_PREVIEW
const shots = ['po-ji-pao-01', 'po-ji-pao-02'].map(name => resolve(`src/cats/photos/${name}.webp`))
const photoCount = catalog.reduce((n, cat) => n + cat.titles.length, 0)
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
  const roster = page.locator('.cat-roster')
  const catButton = name => roster.getByRole('button', { name: new RegExp(`^${name}`) })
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
  await button('校园收录').click()
  assert.equal(await cards.count(), photoCount)
  await cards.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  await roster.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  assert.equal(await roster.locator('img').count(), catalog.length)
  for (const cat of catalog) {
    await catButton(cat.name).click()
    await roster.locator('[aria-pressed=true]').filter({hasText:cat.name}).waitFor()
    assert.equal(await cards.count(), cat.titles.length)
    assert.deepEqual(await cards.locator('strong').allTextContents(), cat.titles.map(() => cat.name))
    assert.deepEqual(await cards.evaluateAll(rows => rows.map(row => row.dataset.frame)),
      cat.titles.map((_, i) => `${cat.id}-${String(i+1).padStart(2,'0')}`))
    if (cat.titles.length === 1) {
      await cards.first().getByRole('button').click()
      assert.ok(await button('下一张').isDisabled())
      await button('关闭大图').click()
    }
  }
  await catButton('迫击炮').click()
  await cards.first().getByRole('button').click()
  await button('下一张').click()
  assert.match(await page.locator('.cat-view').innerText(), /迫击炮 · 墙边坐一会儿/)
  await page.keyboard.press('ArrowLeft')
  assert.match(await page.locator('.cat-view').innerText(), /迫击炮 · 趴在瓷砖边/)
  await page.keyboard.press('Escape')
  await page.locator('.cat-view').waitFor({ state:'detached' })
  await button('上传猫咪照片').click()
  const nameField = upload.locator('[name=catName]')
  assert.equal(await nameField.inputValue(), '迫击炮')
  if (target) await upload.getByText(/仅保存在当前浏览器/).waitFor()
  await picker.setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')})
  await upload.getByText(/请选择 JPG/).waitFor()
  await picker.setInputFiles(shots)
  assert.equal(await upload.locator('img').count(), 2)
  await upload.getByText('移除').last().click()
  await upload.locator('[name=location]').fill('明湖')
  await upload.locator('[name=title]').fill('猫咪相册测试')
  await upload.locator('[name=description]').fill('路边偶遇')
  for (const width of [320,360,390,760,761,1024,1280]) {
    await page.setViewportSize({width,height:840})
    await fit()
  }
  if (server) await upload.getByLabel(/我拥有发布权/).check()
  await nameField.fill('　 ')
  await upload.locator('button.cv-primary').click()
  await upload.getByText(/请填写猫咪名字/).waitFor()
  await nameField.fill(' 迫击炮　')
  if (server) {
    await button('提交 1 张照片').click()
    await cards.getByText(/待审核/).waitFor()
    const auth = { 'X-Campus':'gallery' }
    const guest = await browser.newPage()
    await guest.goto(base + '#/cats')
    await guest.getByRole('button',{name:'同学投稿'}).click()
    await guest.getByText(/还没有公开投稿/).waitFor()
    assert.deepEqual((await (await guest.request.get(base+'api/photos?cats=1')).json()).groups,[])
    const unnamed = await page.request.post(base + 'api/upload', {headers:auth,
      multipart:{title:'无名照片',tags:'校园猫咪',rights:'yes',place:'minghu',catName:'　',
        image:{name:'test.webp',mimeType:'image/webp',buffer:Buffer.from('invalid')}}})
    assert.equal(unnamed.status(),400)
    assert.match((await unnamed.json()).error,/猫咪名字/)
    const mine = await (await page.request.get(base+'api/photos?mode=mine')).json()
    assert.equal(mine.items[0].tags,'校园猫咪')
    assert.equal(mine.items[0].catName,'迫击炮')
    assert.equal(mine.items[0].place,'minghu')
    const photo = mine.items[0].id
    assert.equal((await guest.request.get(base+'api/image/'+photo)).status(),404)
    const mod = await browser.newContext()
    const account = await mod.request.post(base+'api/auth',{headers:auth,
      data:{login:'reviewer',password:'only-for-this-test',register:true}})
    process.env.GALLERY_ADMINS = (await account.json()).id
    const approve = await mod.request.post(base+'api/moderate',{headers:auth,data:{photo,action:'approved'}})
    assert.ok(approve.ok())
    assert.deepEqual((await (await guest.request.get(base+'api/pet-updates')).json()).map(p=>p.id),[photo])
    await guest.reload()
    await guest.locator('.cat-card').getByText('猫咪相册测试').waitFor()
    await guest.locator('.cat-roster').getByRole('button',{name:/迫击炮.*3 张/}).click()
    await guest.locator('.cat-card').getByText('猫咪相册测试').waitFor()
    assert.equal(await guest.locator('.cat-card').count(),3)
    await guest.locator('.cat-card').getByText('猫咪相册测试').click()
    await guest.getByText('登录后互动').waitFor()
    assert.equal(await guest.locator('.pet-discussion textarea').count(),0)
    await guest.locator('.cat-close').click()
    await guest.locator('.cat-card').first().locator('img').evaluate(img => img.decode())
    await guest.goto(base+'#/photos')
    await guest.locator('.cv-card').getByText('猫咪相册测试').waitFor()
    // Seed only the isolated database. Include a similar name and a legacy unnamed photo.
    const { DatabaseSync } = await import('node:sqlite')
    const db = new DatabaseSync(join(process.env.GALLERY_DIR,'gallery.sqlite'))
    try {
      const seed = db.prepare(`insert into photos(id,uid,status,tags,title,catName,time)
        select ?,uid,'approved','校园猫咪','小花',?,? from photos where id=?`)
      for (let i=0; i<19; i++)
        seed.run(`test-${i}`,i === 18 ? null : i === 17 ? '小花猫' : '小花',i,photo)
      const group = await (await guest.request.get(base+'api/photos?cats=1&catName=小花&offset=16')).json()
      assert.equal(group.total,17)
      assert.equal(group.items.length,1)
      assert.equal(group.items[0].catName,'小花')
      assert.equal(group.groups.reduce((n, item) => n + item.count, 0),19)
      const journal = await (await guest.request.get(base+'api/photos?cats=1&catName=小花&sort=偶遇&offset=16')).json()
      assert.equal(journal.total,17)
      assert.equal(journal.contributors,1)
      assert.equal(journal.items.length,1)
      assert.deepEqual((await (await guest.request.get(base+'api/pet-updates')).json()).map(p=>p.id),[photo])
    } finally {
      db.prepare('delete from photos where id like ?').run('test-%')
      db.close()
    }
    console.log('PASS community login, cat tag, pending isolation, approval and both public galleries')
  } else {
    await button('保存到本机 1 张照片').click()
    await cards.getByText('仅本机可见').waitFor()
    await page.reload()
    await catButton('迫击炮').getByText('3 张').waitFor()
    assert.equal(await cards.count(),3)
    await button('我的照片').click()
    await button('查看迫击炮 · 猫咪相册测试').click()
    await page.locator('.cat-view img').evaluate(img => img.decode())
    await button('关闭大图').click()
    page.once('dialog', dialog => dialog.accept())
    await button('删除猫咪相册测试').click()
    await page.getByText(/已从本机相册删除/).waitFor()
    await button('全部').click()
    assert.equal(await cards.count(),photoCount)
    console.log('PASS private photo persistence, detail and deletion')
  }
  await page.goto(base + '#/photos')
  await page.locator('.dog-album-link').click()
  await button('校园收录').click()
  assert.equal(await cards.count(),dogPhotos.length)
  assert.equal(await roster.locator('img').count(),dogs.length)
  assert.ok((await page.locator('.cat-tabs small').innerText()).includes(`${dogPhotos.length} 张照片`))
  await page.locator('.cat-book img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  for (const width of [320,390,761,1051,1280]) {
    await page.setViewportSize({width,height:840})
    await fit()
  }
  for (const {name} of dogs) {
    await catButton(name).click()
    await roster.locator('[aria-pressed=true]').filter({hasText:name}).waitFor()
    assert.deepEqual(await cards.evaluateAll(rows => rows.map(row => row.dataset.frame)),
      dogPhotos.filter(photo => photo.names.includes(name)).map(photo => photo.id))
    if (['八戒','八一'].includes(name)) {
      await cards.locator('[alt*="八戒（左） · 八一（右）"]').click()
      await page.locator('.cat-view').getByText(/八戒（左） · 八一（右）/).waitFor()
      await button('关闭大图').click()
    }
  }
  await button('上传小狗照片').click()
  await picker.setInputFiles(resolve('src/dogs/photos/xiao-xiong-02.webp'))
  await upload.locator('[name=location]').fill('明湖')
  await upload.locator('[name=dogName]').fill('迫击炮')
  await upload.locator('[name=title]').fill('同名测试小狗')
  if (server) await upload.getByLabel(/我拥有发布权/).check()
  await upload.locator('button.cv-primary').click()
  await cards.getByText('同名测试小狗').waitFor()
  if (server) {
    const mine = await (await page.request.get(base+'api/photos?mode=mine&dogs=1')).json()
    assert.deepEqual(mine.groups,[{dogName:'迫击炮',count:1}])
    assert.equal(mine.items[0].status,'pending')
    assert.equal(mine.items[0].tags,'校园小狗')
    assert.equal((await (await page.request.get(base+'api/photos?dogs=1')).json()).total,0)
  }
  await page.goto(base+'#/cats?cat=迫击炮')
  await page.locator('[data-pet=cat] .cat-grid[aria-busy=false]').waitFor()
  assert.equal(await cards.getByText('同名测试小狗').count(),0)
  console.log(`PASS ${dogs.length} dogs, ${dogPhotos.length} photos, shared shot, upload and species isolation`)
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
  await trial.locator('.cat-upload [name=catName]').fill('小花')
  await trial.locator('.cat-upload [name=title]').fill('游客的猫咪')
  await trial.locator('.cat-upload [name=location]').fill('明湖')
  await trial.getByText('加入游客相册 1 张照片').click()
  await trial.locator('.cat-card').getByText('游客的猫咪').waitFor()
  assert.ok(await trial.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await trial.locator('.cat-actions a').click()
  await trial.locator('.guest-card').getByText('游客的猫咪').waitFor()
  await trial.getByText('上传我的照片').first().click()
  await trial.locator('form.cv-case input[type=file]').setInputFiles(shots[0])
  await trial.locator('form.cv-case [name=title]').fill('另一张游客照片')
  await trial.getByLabel(/同步到校园猫咪体验相册/).check()
  await trial.locator('form.cv-case [name=catName]').fill('小花')
  await trial.getByRole('button',{name:'发布照片'}).click()
  await trial.locator('.guest-card').getByText('另一张游客照片').waitFor()
  assert.deepEqual(requests,[])
  await trial.locator('.cat-album-link').click()
  await trial.locator('.cat-card').getByText('游客的猫咪').waitFor()
  await trial.locator('.cat-roster').getByRole('button',{name:/小花.*2 张/}).click()
  assert.equal(await trial.locator('.cat-card').count(),2)
  assert.ok(!decodeURIComponent(trial.url()).includes('小花'))
  await trial.reload()
  await trial.locator('.cat-card').first().waitFor()
  assert.equal(await trial.getByText('游客的猫咪').count(),0)
  assert.equal(await trial.locator('.cat-roster').getByText('小花').count(),0)
  console.log('PASS guest album sync, session isolation and reload')
  assert.deepEqual(errors,[])
  console.log(`PASS ${catalog.length} named albums, ${photoCount} photos, name validation, viewer and 320–1280px`)
} finally {
  await browser?.close()
  server?.close()
}
