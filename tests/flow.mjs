import assert from 'node:assert/strict'
import sharp from 'sharp'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
Object.assign(process.env, {
  CV_TEST: '1',
  CAMPUS_AI_ENDPOINT: '',
  CV_TEST_DIR: mkdtempSync(join(tmpdir(), 'cv-test-')),
  PORT: '0',
  NODE_ENV: 'test',
})
const { server } = await import('../server/community.mjs')
const { tx, close } = await import('../server/community-db.mjs')
await new Promise((ok) =>
  server.listening ? ok() : server.once('listening', ok),
)
function session() {
  const cookies = new Map()
  return async (path, b, expected = 200) => {
    const form = b instanceof FormData
    const res = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      {
        headers: {
          cookie: [...cookies.values()].join('; '),
          'X-Campus': 'gallery',
          ...(!form ? { 'content-type': 'application/json' } : {}),
        },
        method: b ? 'POST' : 'GET',
        body: !b ? undefined : form ? b : JSON.stringify(b),
      },
    )
    const cookie = res.headers.get('set-cookie')?.split(';')[0]
    if (cookie) cookies.set(cookie.split('=')[0], cookie)
    const result = res.headers.get('content-type')?.includes('json')
      ? await res.json()
      : Buffer.from(await res.arrayBuffer())
    assert.equal(
      res.status,
      expected,
      path + ' ' + JSON.stringify(result).slice(0, 120),
    )
    return result
  }
}
const a = session(),
  b = session(),
  c = session(),
  visitor = session(),
  other = session()
const info = (name) => ({
  email: name + '@example.test',
  name,
  password: 't9' + name + secret,
  agree: true,
})
const secret = randomUUID()
const register = (u, n) => u('auth', { ...info(n), action: 'register' })
async function image(color) {
  const fd = new FormData()
  const bytes = await sharp({
    create: { width: 810, height: 450, channels: 3, background: color },
  })
    .jpeg()
    .toBuffer()
  fd.set('image', new Blob([bytes], { type: 'image/jpeg' }), 'test.jpg')
  for (const [k, v] of Object.entries({
    place: 'minghu',
    title: '明湖 · 合成测试',
    rights: 'yes',
    tags: '夜景',
  }))
    fd.set(k, v)
  return fd
}
try {
  const A = await register(a, 'alice'),
    B = await register(b, 'bob'),
    C = await register(c, 'reviewer')
  await tx((d) => d.all('insert into cv_reviewers values($1)', C.id))
  await c('review/auth', info('reviewer'))
  await a('review/auth', info('alice'), 403)
  await b('review/desk', null, 403)
  assert.equal((await c('me')).role, undefined)
  assert.equal((await a('me')).assistant,false)
  await visitor('personal', null, 401)
  await visitor('personal', {}, 401)
  const {readProfile} = await import('../src/guide/profile.ts')
  const snapshot = {
    format:'campus-personal-1',profile:readProfile(null),
    book:{origin:'library',courses:[],tasks:[]},stops:['east','lake'],stamps:[0],favorites:[],follows:[],
  }
  const first = {owner:A.id,version:0,snapshot}
  assert.equal((await a('personal')).version,0)
  await b('personal',first,403)
  await a('personal',{...first,snapshot:{...snapshot,stops:['invalid']}},400)
  const saved = await a('personal',{...first,snapshot:{...snapshot,privateText:'x'.repeat(25000)}})
  assert.equal(saved.version,1)
  assert.deepEqual((await a('personal')).snapshot,snapshot)
  assert.equal((await a(`personal?owner=${A.id}&version=1`)).snapshot,null)
  assert.equal((await b('personal?owner='+A.id)).snapshot,null)
  await a('personal',first,409)
  await other('auth',info('alice'))
  const second = {...first,version:1,snapshot:{...snapshot,stamps:[1,2]}}
  assert.equal((await other('personal',second)).version,2)
  await a('personal',{...first,version:1},409)
  assert.deepEqual((await a('personal')).snapshot.stamps,[1,2])
  await other('logout',{})
  await other('personal',null,401)
  console.log('private records, account separation, version conflicts and logout OK')
  await visitor('assistant',{question:'查课'},401)
  await a('assistant',{question:'查课'},503)
  const kitten = await image('blue')
  kitten.set('tags','夜景 校园猫咪')
  kitten.set('catName','妹妹')
  kitten.set('taken','2025-02-30')
  await a('upload', kitten, 400)
  kitten.set('taken','2025-02-28')
  const { id: photo } = await a('upload', kitten)
  const journal = 'photos?cats=1&catName=妹妹&sort=偶遇'
  assert.deepEqual(await visitor('pet-updates'), [])
  assert.equal((await visitor(journal)).contributors, 0)
  await a('upload', await image('blue'), 409)
  assert.equal((await a('photos?mode=mine')).total, 1)
  assert.equal((await b('photos')).total, 0)
  await b('image/' + photo, null, 404)
  await b('like', { photo, on: true }, 403)
  await b('edit', { photo, description: 'no' }, 403)
  assert.equal((await c('review/desk')).items[0].id, photo)
  const decision = { photo, action: 'approved', revision: 0 }
  await c('review/decision', decision)
  await c(
    'review/decision',
    { ...decision, action: 'hidden', reason: 'race' },
    409,
  )
  assert.equal((await visitor('photos?place=minghu')).total, 1)
  assert.deepEqual((await visitor('pet-updates')).map(p => p.id), [photo])
  assert.equal((await visitor(journal)).latest, '2025-02-28')
  assert.equal((await visitor(journal)).contributors, 1)
  assert.equal((await visitor('photos?dogs=1&dogName=妹妹&sort=偶遇')).total, 0)
  assert.equal(
    (await sharp(await visitor('image/' + photo)).metadata()).width,
    480,
  )
  console.log('registration, review, visibility OK')
  for (const on of [true, true, false, true]) {
    await b('like', { photo, on })
    assert.equal((await a('me')).likes, +on)
  }
  const n = await b('note', { photo, body: '晚霞' })
  await a('note', { photo, parent: n.id, body: '谢谢' })
  await a('like', { note: n.id, on: true })
  assert.equal((await b('notes?parent=' + n.id))[0].recipient, 'bob')
  assert.equal((await a('notes?photo=' + photo))[0].likes, 1)
  assert.ok((await b('messages')).some((m) => m.body.includes('回复')))
  assert.ok((await a('messages')).some((m) => m.body.includes('赞')))
  await a('read', {})
  assert.equal((await a('me')).unread, 0)
  for (const kind of ['照片', '达人', '地标'])
    for (const period of ['日', '周', '月', '总'])
      assert.ok(
        (await a('rank?kind=' + kind + '&period=' + period))[0].score > 0,
      )
  assert.deepEqual((await a('me')).places, ['minghu'])
  console.log('comments, notifications, ranks, footprint OK')
  await c('review/feature', { photo, revision: 1 })
  assert.equal((await visitor('photos?mode=featured')).total, 1)
  const p2 = (await b('upload', await image('orange'))).id
  await c('review/decision', {
    photo: p2,
    revision: 0,
    action: 'rejected',
    reason: '模糊',
  })
  assert.equal((await b('photos?mode=mine')).items[0].reason, '模糊')
  await b('edit', { photo: p2, description: '修正' })
  assert.equal((await b('photos?mode=mine')).items[0].status, 'pending')
  await b('report', { photo, reason: '测试' })
  const report = (await c('review/reports'))[0]
  await c('review/resolve', { ...report, action: 'hide' })
  assert.deepEqual(await visitor('pet-updates'), [])
  assert.equal((await visitor(journal)).contributors, 0)
  assert.equal((await visitor('photos')).total, 0)
  assert.equal((await a('me')).places.length, 0)
  assert.ok((await a('me')).badges[0].date)
  await a('logout', {})
  await other('auth', info('alice'))
  assert.equal((await other('photos?mode=mine')).items[0].id, photo)
  await c('review/admin', null, 403)
  await tx((d) => d.all('delete from cv_reviewers where user_id=$1', C.id))
  await c('review/desk', null, 403)
  const root = session(),
    D = await register(root, 'manager')
  await tx((d) => d.all('insert into cv_admins values($1)', D.id))
  await root('review/auth', info('manager'))
  assert.equal((await root('review/admin')).members.length, 4)
  await root('review/admin', { action: 'grant', uid: C.id })
  await c('review/auth', info('reviewer'))
  assert.equal((await c('review/desk')).role, 'reviewer')
  await root('review/admin', { action: 'revoke', uid: C.id })
  await c('review/desk', null, 403)
  await root('review/admin', { action: 'suspend', uid: B.id })
  await b('like', { photo, on: true }, 401)
  await root('review/admin', { action: 'restore', uid: B.id })
  await b('auth', info('bob'))
  const bad = await image('yellow')
  bad.set('image', new Blob(['bad'], { type: 'image/jpeg' }), 'bad.jpg')
  await b('upload', bad, 400)
  const mismatched = await image('yellow')
  mismatched.set(
    'image',
    new Blob([mismatched.get('image')], { type: 'image/png' }),
    'wrong.png',
  )
  await b('upload', mismatched, 400)
  await b('upload', await image('red'))
  for (let i = 0; i < 6; i++) await b('upload', bad, 400)
  await b('upload', bad, 429)
  const record = await tx((d) =>
    d.one('select count(*)::int n from cv_photos where user_id=$1', B.id),
  )
  assert.equal(record.n, 2)
  console.log(
    'admin access, grant/revoke, suspend/restore, malformed files, MIME and 11th request blocked OK',
  )
  console.log(
    'reject, resubmit, reports, hidden, persistent badges, revocation OK',
  )
} finally {
  server.close()
  await close()
}
