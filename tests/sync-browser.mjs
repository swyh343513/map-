import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdtempSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { animals, foods } from '../src/guide/directory.ts'

Object.assign(process.env, {
  CV_TEST: '1',
  NODE_ENV: 'test',
  PORT: '0',
  CAMPUS_AI_ENDPOINT: '',
  CV_TEST_DIR: mkdtempSync(join(tmpdir(), 'cv-test-sync-')),
  CV_WEB: resolve('standalone/community-site'),
})
const { server } = await import('../server/community.mjs')
const { close } = await import('../server/community-db.mjs')
if (!server.listening) await new Promise((ok) => server.once('listening', ok))
const base = 'http://127.0.0.1:' + server.address().port + '/'
const password = 'Campus9' + randomUUID()
const errors = []
const pages = []
let browser
const button = (p, name) => p.getByRole('button', { name, exact: true })
const panel = (p) => p.locator('.record-sync')
const status = (p, re) => panel(p).getByRole('status').filter({ hasText: re }).waitFor()
const records = async (p) => {
  await p.goto(base + '#/account?view=local')
  await panel(p).waitFor()
}
async function device(width) {
  const p = await browser.newPage({ viewport: { width, height: 850 } })
  pages.push(p)
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(base + '#/account')
  return p
}
async function login(p, register = false, user = 'alice') {
  await p.goto(base + '#/account?view=album')
  const form = p.locator('.cv-access')
  if (register) {
    await button(p, '注册账号').click()
    await form.getByLabel('昵称', { exact: true }).fill(user)
    await form.getByLabel('确认密码').fill(password)
    await form.getByLabel(/我同意/).check()
  }
  await form.getByLabel('邮箱地址').fill(user + '@example.test')
  await form.getByLabel('密码', { exact: true }).fill(password)
  await button(form, register ? '注册' : '登录').click()
  await p.getByText('我的作品', { exact: true }).first().waitFor()
  await records(p)
}
async function accept(p, name) {
  p.once('dialog', (d) => d.accept())
  await button(p, name).click()
}
async function add(p, title) {
  await p.getByLabel('事项名称').fill(title)
  await button(p, '添加').click()
  await p.getByLabel('完成' + title).waitFor()
}
const serverCopy = async (p) => (await p.request.get(base + 'api/personal')).json()
try {
  browser = await chromium.launch({ channel: process.env.CV_TEST_CHANNEL || 'chrome' })
  const a = await device(390),
    b = await device(1280)
  await a.evaluate(
    ({ food, pet }) => {
      localStorage.setItem('cv-trip-v1', '["east","lake"]')
      localStorage.setItem('campus-stamps-v1', '[1,2]')
      localStorage.setItem('cv-pet-follows-v1', JSON.stringify([pet]))
      localStorage.setItem('campusverse-food-favorites-v1', JSON.stringify([food]))
      localStorage.setItem('cv-profile-v1', JSON.stringify({ origin: 'lake', bike: true }))
    },
    { food: foods[0].id, pet: animals[0].id },
  )
  await a.goto(base + '#/schedule')
  await add(a, '本机计划')
  await login(a, true)
  await status(a, /未开启/)
  assert.equal((await serverCopy(a)).version, 0)
  a.once('dialog', (d) => d.dismiss())
  await button(a, '上传本机并开启同步').click()
  assert.equal((await serverCopy(a)).version, 0)
  await accept(a, '上传本机并开启同步')
  await status(a, /已同步/)
  const first = await serverCopy(a)
  assert.equal(first.snapshot.book.tasks[0].title, '本机计划')
  assert.deepEqual(first.snapshot.stops, ['east', 'lake'])
  assert.deepEqual(first.snapshot.stamps, [1, 2])
  assert.equal(first.snapshot.profile.bike, true)
  assert.equal(first.snapshot.follows[0], animals[0].id)
  assert.equal(first.snapshot.favorites[0], foods[0].id)
  await login(b)
  await accept(b, '使用云端记录')
  await status(b, /已同步/)
  await b.reload()
  await status(b, /已同步/)
  for (const p of [a, b]) {
    await p.goto(base + '#/schedule')
    await p.getByLabel('完成本机计划').waitFor()
  }
  await b.context().setOffline(true)
  await add(b, '离线修改')
  await b.getByText(/网络暂不可用/).waitFor()
  await add(a, '手机修改')
  await records(a)
  await status(a, /已同步/)
  await b.context().setOffline(false)
  await records(b)
  await status(b, /都有修改/)
  assert.match(
    await b.locator('.record-diff').innerText(),
    /本机新增或不同：待办：离线修改.*云端新增或不同：待办：手机修改/s,
  )
  assert.equal((await serverCopy(b)).snapshot.book.tasks[1].title, '手机修改')
  if (process.env.CV_GUIDE_SHOTS)
    await b.screenshot({ path: 'standalone/CampusVerse-SyncConflict.png' })
  await accept(b, '保留云端版本')
  await status(b, /已同步/)
  await b.goto(base + '#/schedule')
  await b.getByLabel('完成手机修改').waitFor()
  assert.equal(await b.getByLabel('完成离线修改').count(), 0)
  await add(b, '电脑计划')
  await records(b)
  await status(b, /已同步/)
  await button(a, '立即同步').click()
  await status(a, /已同步/)
  await panel(a)
    .getByText(/已同步/)
    .waitFor()
  for (const width of [320, 390, 760, 1280]) {
    await a.setViewportSize({ width, height: 850 })
    assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390 && process.env.CV_GUIDE_SHOTS)
      await a.screenshot({ path: 'standalone/CampusVerse-Sync.png' })
  }
  await a.goto(base + '#/schedule')
  await a.getByLabel('完成电脑计划').waitFor()
  // Preserve this device's version on a second conflict, then pull it on the peer.
  await b.goto(base + '#/schedule')
  await b.context().setOffline(true)
  await b.getByLabel('完成电脑计划').check()
  await b.getByText(/网络暂不可用/).waitFor()
  await a.getByLabel('完成手机修改').check()
  await records(a)
  await status(a, /已同步/)
  await b.context().setOffline(false)
  await records(b)
  await status(b, /都有修改/)
  await accept(b, '保留本机版本')
  await status(b, /已同步/)
  assert.deepEqual(
    (await serverCopy(a)).snapshot.book.tasks.map((t) => t.done),
    [false, false, true],
  )
  await button(a, '立即同步').click()
  await status(a, /已同步/)
  await a.goto(base + '#/account?view=album')
  await button(a, '账户设置').click()
  await button(a, '退出登录').click()
  await a.locator('.cv-access').waitFor()
  await login(a, true, 'bob')
  await status(a, /未开启/)
  assert.equal((await serverCopy(a)).version, 0)
  await a.goto(base + '#/schedule')
  await a.getByLabel('完成本机计划').waitFor()
  assert.equal(await a.getByLabel('完成电脑计划').count(), 0)
  await accept(b, '关闭此设备同步')
  await status(b, /未开启/)
  assert.equal((await serverCopy(b)).snapshot.book.tasks.length, 3)
  await b.goto(base + '#/schedule')
  await b.getByLabel('事项名称').waitFor()
  assert.equal(await b.locator('.assignment').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS explicit consent, two devices, offline edit conflict, logout, account isolation, unlink and responsive layout',
  )
} catch (e) {
  for (const p of pages) console.log((await p.locator('body').innerText()).slice(0, 550))
  console.log(errors)
  throw e
} finally {
  await browser?.close()
  server.close()
  await close()
}
