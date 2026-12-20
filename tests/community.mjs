import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import sharp from 'sharp'
import { places } from '../src/scene/campus.ts'
const dir = mkdtempSync('node_modules/test-gallery-')
Object.assign(process.env, {
  PORT: '0',
  GALLERY_UPLOADS_PER_MINUTE: '110',
  VITE_SUPABASE_ANON_KEY: '',
  GALLERY_DIR: dir,
  GALLERY_REVIEW: 'on',
  VITE_SUPABASE_URL: '',
})
const { server } = await import('../server/index.mjs')
await new Promise((ok) =>
  server.listening ? ok() : server.once('listening', ok),
)
const base = 'http://127.0.0.1:' + server.address().port + '/api/'
function client() {
  let cookie = ''
  return async (path, body, code = 200) => {
    const form = body instanceof FormData
    const res = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        cookie,
        'X-Campus': 'gallery',
        ...(!form ? { 'content-type': 'application/json' } : {}),
      },
      body: form ? body : JSON.stringify(body),
    })
    if (res.headers.has('set-cookie'))
      cookie = res.headers.get('set-cookie').split(';')[0]
    if (res.status !== code)
      throw Error(path + ' ' + res.status + ' ' + (await res.text()))
    return res.headers.get('content-type').includes('image')
      ? Buffer.from(await res.arrayBuffer())
      : res.json()
  }
}
try {
  const a = client(),
    b = client(),
    guest = client(),
    mod = client()
  const register = (c, login) =>
    c('auth', { login, password: 'gallery-tests-only', register: true })
  await register(a, 'alice')
  await register(b, 'bob')
  process.env.GALLERY_ADMINS = (await register(mod, 'moderator')).id
  const pic = await sharp({
    create: { width: 700, height: 400, channels: 3, background: 'green' },
  })
    .jpeg()
    .toBuffer()
  const put = (data, place) => {
    const fd = new FormData()
    for (const [k, v] of Object.entries({
      place,
      tags: '夜景',
      rights: 'yes',
      taken: '2025-03-12',
      title: '湖岸',
    }))
      fd.set(k, v)
    fd.set('image', new Blob([data], { type: 'image/jpeg' }), 'pic.jpg')
    return fd
  }
  await a('upload', put('not image', 'lake'), 400)
  const { id: photo } = await a('upload', put(pic, 'lake'))
  assert.equal((await guest('photos')).total, 0)
  await guest('image/' + photo, undefined, 404)
  await b('moderate', { photo, action: 'approved' }, 403)
  await mod('moderate', { photo, action: 'approved' })
  assert.equal(
    (await sharp(await guest('image/' + photo)).metadata()).width,
    480,
  )
  assert.equal((await guest('photos?year=2025&season=春')).total, 1)
  await b('edit', { photo, description: 'abc' }, 403)
  await b('remove', { photo }, 403)
  for (const on of [true, true, false, true]) {
    await b('like', { photo, on })
    assert.equal((await a('photos')).items[0].likes, +on)
  }
  const { id: note } = await b('note', { photo, body: '好美' })
  await a('note', { photo, parent: note, body: '谢谢' })
  await a('like', { note, on: true })
  await b('note', { place: 'lake', body: '风景很好' })
  await b('report', { photo, reason: '测试' })
  assert.equal((await mod('reports')).length, 1)
  assert.equal((await guest('notes?photo=' + photo))[0].replies, 1)
  assert.equal((await guest('notes?parent=' + note)).length, 1)
  for (const kind of ['地标', '达人', '照片', '夜景', '四季'])
    assert.equal(
      (
        await guest(
          'rank?kind=' + kind + '&period=' + (kind === '四季' ? '春' : '周'),
        )
      )[0].score,
      kind === '地标' ? 3 : 1,
    )
  assert.equal((await a('me')).night, 1)
  await mod('moderate', { photo, action: 'hidden' })
  assert.equal((await guest('rank?kind=照片&period=周')).length, 0)
  assert.equal((await guest('notes?photo=' + photo)).length, 0)
  await a('remove', { photo })
  assert.equal((await a('photos?mode=mine')).total, 0)
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
  for (const p of places) {
    const row = await a('upload', put(pic, p.id))
    await mod('moderate', { photo: row.id, action: 'approved' })
    assert.equal(
      (await guest('photos?place=' + encodeURIComponent(p.id))).items[0].id,
      row.id,
    )
  }
  assert.equal((await guest('stats')).length, places.length)
  assert.equal((await a('me')).places.length, places.length)
  console.log('community passed', places.length)
  if (process.argv.includes('--preview'))
    await new Promise((ok) => setTimeout(ok, 240000))
} finally {
  await new Promise((ok) => server.close(ok))
  rmSync(dir, { recursive: true, force: true })
}
