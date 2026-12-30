import express from 'express'
import multer from 'multer'
import { rateLimit } from 'express-rate-limit'
import { DatabaseSync } from 'node:sqlite'
import {
  randomUUID as uuid,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} from 'node:crypto'
import { promisify } from 'node:util'
import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { places } from '../src/scene/campus.ts'
import { petNameOf, pets, nameHint } from '../src/cats/names.ts'
import { petNames, petUpdates } from './pet-updates.mjs'
import sharp from 'sharp'

const env = process.env
const app = express(),
  api = express.Router()
if (env.GALLERY_PROXY === 'loopback') app.set('trust proxy', 'loopback')
if (Boolean(env.VITE_SUPABASE_URL) !== Boolean(env.VITE_SUPABASE_ANON_KEY))
  throw Error('请同时配置 Supabase URL 与公开密钥')
const dir = env.GALLERY_DIR || '.env.gallery'
mkdirSync(dir, { recursive: true })
function removeImages(id) {
  for (const suffix of ['-sm', '-lg'])
    rmSync(dir + '/' + id + suffix + '.webp', { force: true })
}
const db = new DatabaseSync(dir + '/gallery.sqlite')
db.exec(readFileSync(new URL('./001.sql', import.meta.url), 'utf8'))
const run = (sql, ...args) => db.prepare(sql).run(...args)
const one = (sql, ...args) => db.prepare(sql).get(...args)
const all = (sql, ...args) => db.prepare(sql).all(...args)
if (!all('PRAGMA table_info(photos)').some(column => column.name === 'catName'))
  db.exec('ALTER TABLE photos ADD COLUMN catName TEXT')
if (!all('PRAGMA table_info(photos)').some(column => column.name === 'dogName'))
  db.exec('ALTER TABLE photos ADD COLUMN dogName TEXT')
const check = (ok, message = '没有权限', status = 403) => {
  if (!ok) throw Object.assign(new Error(message), { codeHTTP: status })
}
const field = (value, n, min = 0) => {
  const s = typeof value === 'string' ? value.trim() : ''
  check(s.length >= min && s.length <= n, '请检查字段长度', 400)
  return s
}
const placeIds = new Set(places.map((p) => p.id))
const valid = (id) => placeIds.has(id)
const digest = (s) => createHash('sha256').update(s).digest('hex')
const admin = (id) => !!id && (env.GALLERY_ADMINS || '').split(',').includes(id)
const status = () => (env.GALLERY_REVIEW === 'off' ? 'approved' : 'pending')
const cache = new Map()
const limit = (max) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    message: { error: '操作频繁，请稍后再试' },
  })
app.disable('x-powered-by')
app.use('/api', api)
api.use(express.json({ limit: '16kb' }), limit(600), (q, r, next) => {
  r.set('Cache-Control', 'private,no-store')
  if (q.method !== 'GET') {
    check(
      q.get('X-Campus') === 'gallery' &&
        (!q.get('Origin') || new URL(q.get('Origin')).host === q.get('host')),
    )
    cache.clear()
  }
  q.token = digest(
    q.headers.cookie?.match(/(?:^|; *)cv=([a-f0-9]+)/)?.[1] || '',
  )
  q.uid =
    one(
      'SELECT uid FROM sessions WHERE token=? AND expires>?',
      q.token,
      Date.now(),
    )?.uid || ''
  if (q.method === 'POST' && q.path !== '/auth') check(q.uid, '请先登录', 401)
  next()
})
api.post('/auth', limit(12), async (q, r) => {
  let id = uuid()
  if (env.VITE_SUPABASE_URL) {
    const resp = await fetch(env.VITE_SUPABASE_URL + '/auth/v1/user', {
      headers: {
        apikey: env.VITE_SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + field(q.body.access, 12000, 1),
      },
    })
    check(resp.ok, '邮箱登录已失效', 401)
    id = (await resp.json()).id
    check(id)
    run(
      'INSERT OR IGNORE INTO users(id,login,name) VALUES(?,?,?)',
      id,
      'sb:' + id,
      '同学' + id.slice(0, 5),
    )
  } else {
    const login = field(q.body.login, 24, 3).toLowerCase(),
      pass = q.body.password
    check(
      /^[\p{L}\d_-]+$/u.test(login) &&
        typeof pass === 'string' &&
        pass.length >= 10 &&
        pass.length <= 128,
      '账号限中英文、数字、横线或下划线，密码至少10位',
      400,
    )
    const user = one('SELECT * FROM users WHERE login=?', login)
    id = user?.id || id
    const hash = await promisify(scrypt)(pass, id, 64)
    if (q.body.register) {
      check(
        !user &&
          run(
            'INSERT OR IGNORE INTO users(id,login,password,name) VALUES(?,?,?,?)',
            id,
            login,
            hash.toString('hex'),
            login,
          ).changes,
        '账号已存在',
        409,
      )
    } else
      check(
        user && timingSafeEqual(hash, Buffer.from(user.password, 'hex')),
        '账号或密码有误',
        401,
      )
  }
  const raw = randomBytes(32).toString('hex'),
    ttl = 86400000 * 7
  run('DELETE FROM sessions WHERE expires<=? OR token=?', Date.now(), q.token)
  run('INSERT INTO sessions VALUES(?,?,?)', digest(raw), id, Date.now() + ttl)
  r.cookie('cv', raw, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: ttl,
  }).json({ id })
})
api.post('/logout', (q, r) => {
  run('DELETE FROM sessions WHERE token=?', q.token)
  r.clearCookie('cv').json({})
})
api.get('/me', (q, r) => {
  const id = q.uid
  const profile = one('SELECT id,name,bio,avatar FROM users WHERE id=?', id)
  const stats = one(
    "SELECT count(*) photos,coalesce(sum(likes),0) likes,count(distinct nullif(season,'')) seasons,coalesce(sum(instr(tags,'夜景')>0),0) night FROM cards WHERE uid=? AND status='approved'",
    id,
  )
  r.json({
    ...profile,
    ...stats,
    admin: admin(id),
    email: !!env.VITE_SUPABASE_URL,
    places: all(
      "SELECT DISTINCT place FROM photos WHERE uid=? AND status='approved'",
      id,
    ).map((p) => p.place),
  })
})
api.post('/profile', (q, r) => {
  run(
    'UPDATE users SET name=?,avatar=?,bio=? WHERE id=?',
    field(q.body.name, 20, 1),
    field(q.body.avatar, 8, 1),
    field(q.body.bio, 120),
    q.uid,
  )
  r.json({})
})
const upload = multer({
  limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 12, fieldSize: 4096 },
})
api.post(
  '/upload',
  limit(Number(env.GALLERY_UPLOADS_PER_MINUTE) || 24),
  upload.single('image'),
  async (q, r) => {
    const { place, taken = '', tags = '', rights } = q.body
    const title = field(q.body.title, 60, 1),
      description = field(q.body.description, 500)
    check(
      valid(place) && rights === 'yes' && q.file,
      '请选地标及照片并确认发布权',
      400,
    )
    check(
      !taken ||
        (/^\d{4}-\d\d-\d\d$/.test(taken) &&
          Number.isFinite(Date.parse(taken)) &&
          new Date(taken).toISOString().slice(0, 10) === taken &&
          taken <= new Date(Date.now() + 28800000).toISOString().slice(0, 10)),
      '日期无效',
      400,
    )
    const labels = field(tags, 120).split(/\s+/)
    const catName = labels.includes(pets.cat.tag) ? petNameOf(q.body.catName) : null
    const dogName = labels.includes(pets.dog.tag) ? petNameOf(q.body.dogName) : null
    check(catName !== '', nameHint('cat'), 400)
    check(dogName !== '', nameHint('dog'), 400)
    check(!catName || !dogName, '每批照片请选择一个动物相册', 400)
    const season = taken
      ? '冬冬春春春夏夏夏秋秋秋冬'[+taken.slice(5, 7) - 1]
      : tags.match(/[春夏秋冬]日/)?.[0][0] || ''
    let large, thumb
    try {
      const img = sharp(q.file.buffer, {
        limitInputPixels: 50000000,
        failOn: 'warning',
      })
      const meta = await img.metadata()
      if (
        !['jpeg', 'png', 'webp', 'heif'].includes(meta.format) ||
        meta.pages > 1 ||
        Math.max(meta.width, meta.height) > 16000
      )
        throw Error()
      large = await img
        .rotate()
        .resize(2400, 2400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 87 })
        .toBuffer()
      thumb = await sharp(large)
        .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer()
    } catch {
      check(false, '无法解码或超过5000万像素，HEIC 请先转为 JPG', 400)
    }
    const id = uuid(),
      state = status(),
      time = Date.now()
    db.exec('BEGIN')
    try {
      run(
        'INSERT INTO photos(id,uid,place,title,description,taken,tags,season,status,time,published,catName,dogName) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
        id,
        q.uid,
        place,
        title,
        description,
        taken,
        tags,
        season,
        state,
        time,
        state === 'approved' ? time : null,
        catName,
        dogName,
      )
      writeFileSync(dir + '/' + id + '-sm.webp', thumb)
      writeFileSync(dir + '/' + id + '-lg.webp', large)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      removeImages(id)
      throw e
    }
    cache.clear()
    r.json({ id, status: state })
  },
)
api.get('/image/:id', (q, r) => {
  const row = one(
    "SELECT id FROM photos WHERE id=? AND (status='approved' OR uid=? OR ?)",
    q.params.id,
    q.uid,
    +admin(q.uid),
  )
  check(row, '照片不可用', 404)
  r.type('webp').send(
    readFileSync(
      dir + '/' + row.id + (q.query.large ? '-lg' : '-sm') + '.webp',
    ),
  )
})
const publicPhoto = (id) =>
  one("SELECT * FROM photos WHERE id=? AND status='approved'", id)
const publicNote = (id) => one('SELECT * FROM visible_notes WHERE id=?', id)
const offset = (x) => Math.min(100000, Math.max(0, parseInt(x) || 0))
function since(period) {
  const d = new Date(Date.now() + 28800000)
  d.setUTCHours(0, 0, 0, 0)
  if (period === '周') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  else if (period === '月') d.setUTCDate(1)
  else if (period !== '日') return 0
  return +d - 28800000
}
api.get('/stats', (q, r) => {
  r.json(
    all(
      "WITH sorted AS (SELECT place,id,likes,row_number() over(partition by place order by featured DESC,likes DESC,time DESC) pos FROM cards WHERE status='approved') SELECT place,count(*) total,sum(likes) likes,max(case when pos=1 then id end) cover FROM sorted GROUP BY place",
    ),
  )
})
api.get('/pet-updates', (q, r) => r.json(all(petUpdates(() => '?'), ...petNames)))
api.get('/photos', (q, r) => {
  const { place, author, tag, season, year, min, sort, mode, id } = q.query
  let where = "status='approved'",
    args = []
  if (mode === 'mine') {
    check(q.uid)
    where = 'uid=?'
    args.push(q.uid)
  }
  if (mode === 'review') {
    check(admin(q.uid))
    where = "status='pending'"
  }
  if (mode === 'liked') {
    check(q.uid)
    where += ' AND liked=1'
  }
  if (mode === 'featured') where += ' AND featured=1'
  for (const [key, v] of [
    ['place', place],
    ['uid', author],
    ['season', season],
    ['substr(taken,1,4)', year],
    ['id', id],
  ]) {
    if (v) {
      where += ' AND ' + key + '=?'
      args.push(v)
    }
  }
  if (tag) {
    where += ' AND instr(tags,?)>0'
    args.push(tag)
  }
  if (min) {
    where += ' AND likes>=?'
    args.push(+min || 0)
  }
  const from =
    ' FROM (SELECT *,EXISTS(SELECT 1 FROM hearts WHERE photo=c.id AND uid=?) liked,(SELECT count(*) FROM hearts WHERE photo=c.id AND time>=?) weekly FROM cards c) WHERE '
  args = [q.uid, since('周'), ...args]
  let groups
  if (q.query.cats === '1' || q.query.dogs === '1') {
    const field = q.query.dogs === '1' ? 'dogName' : 'catName'
    where += ` AND ${field} IS NOT NULL AND ${field}<>''`
    groups = all(
      `SELECT ${field},count(*) count` + from + where + ` GROUP BY ${field} ORDER BY ${field}`,
      ...args,
    )
    if (q.query[field]) {
      where += ` AND ${field}=?`
      args.push(petNameOf(q.query[field]))
    }
  }
  const order =
    new Map([
      ['推荐', 'featured DESC,likes DESC,'],
      ['热门', 'likes DESC,'],
      ['评论', 'comments DESC,'],
      ['本周', 'weekly DESC,'],
    ]).get(sort) || ''
  const sql = from + where
  const journal = groups && sort === '偶遇' && !mode
  const summary = one(
    'SELECT count(*) total,coalesce(sum(likes),0) totalLikes' +
      (journal ? ',count(distinct uid) contributors,max(taken) latest' : '') + sql,
    ...args,
  )
  const reviews = one(
    'SELECT count(*) n FROM visible_notes WHERE place=?',
    place || '',
  ).n
  r.json({
    ...summary,
    groups,
    reviews,
    items: all(
      'SELECT *' +
        sql +
        ' ORDER BY ' +
        (journal ? 'taken DESC,' : order) +
        ' time DESC,id LIMIT 16 OFFSET ?',
      ...args,
      offset(q.query.offset),
    ),
  })
})
api.post('/like', limit(90), (q, r) => {
  const { photo, note, on } = q.body
  const entry = photo ? publicPhoto(photo) : publicNote(note)
  check(entry && entry.uid !== q.uid, '仅可点赞其他人的公开内容')
  if (photo)
    run(
      on
        ? 'INSERT OR IGNORE INTO hearts VALUES(?,?,?)'
        : 'DELETE FROM hearts WHERE uid=? AND photo=?',
      q.uid,
      photo,
      ...(on ? [Date.now()] : []),
    )
  else
    run(
      on
        ? 'INSERT OR IGNORE INTO votes VALUES(?,?)'
        : 'DELETE FROM votes WHERE uid=? AND note=?',
      q.uid,
      note,
    )
  r.json({})
})
api.post('/note', limit(20), (q, r) => {
  const { place = null, photo = null, parent = null } = q.body,
    body = field(q.body.body, 300, 1)
  check(photo ? publicPhoto(photo) && !place : valid(place))
  if (parent) {
    const root = publicNote(parent)
    check(root && !root.parent && root.photo === photo && root.place === place)
  }
  check(
    !one(
      'SELECT id FROM notes WHERE uid=? AND body=? AND time>?',
      q.uid,
      body,
      Date.now() - 30000,
    ),
    '请勿重复发送',
    429,
  )
  const id = uuid()
  run(
    'INSERT INTO notes VALUES(?,?,?,?,?,?,?,0)',
    id,
    q.uid,
    place,
    photo,
    parent,
    body,
    Date.now(),
  )
  r.json({ id })
})
api.get('/notes', (q, r) => {
  const { photo, place, parent, sort, mine } = q.query
  if (mine) check(q.uid)
  const clause = mine
    ? 'n.uid=?'
    : parent
      ? 'parent=?'
      : photo
        ? 'photo=? AND parent IS NULL'
        : 'place=? AND parent IS NULL'
  r.json(
    all(
      'SELECT n.*,u.name,u.avatar,(SELECT count(*) FROM votes WHERE note=n.id) likes,EXISTS(SELECT 1 FROM votes WHERE note=n.id AND uid=?) liked,(SELECT count(*) FROM visible_notes WHERE parent=n.id) replies FROM visible_notes n JOIN users u ON u.id=n.uid WHERE ' +
        clause +
        ' ORDER BY ' +
        (sort === '热门' ? 'likes DESC,' : '') +
        ' n.time DESC,n.id LIMIT 12 OFFSET ?',
      q.uid,
      mine ? q.uid : parent || photo || place || '',
      offset(q.query.offset),
    ),
  )
})
api.post('/edit', (q, r) => {
  const { photo, description } = q.body
  const state = status()
  check(
    run(
      "UPDATE photos SET description=?,status=?,featured=0 WHERE id=? AND uid=? AND status!='hidden'",
      field(description, 500),
      state,
      photo,
      q.uid,
    ).changes,
  )
  r.json({ status: state })
})
api.post('/remove', (q, r) => {
  const { photo, note } = q.body
  check(
    run(
      'DELETE FROM ' +
        (photo ? 'photos' : 'notes') +
        ' WHERE id=? AND (uid=? OR ?)',
      photo || note,
      q.uid,
      +admin(q.uid),
    ).changes,
  )
  if (photo) removeImages(photo)
  r.json({})
})
api.post('/report', limit(8), (q, r) => {
  const { photo = null, note = null, reason } = q.body
  check(photo ? !note && publicPhoto(photo) : publicNote(note))
  run(
    'INSERT INTO reports VALUES(?,?,?,?,?,?)',
    uuid(),
    q.uid,
    photo,
    note,
    field(reason, 200, 1),
    Date.now(),
  )
  r.json({})
})
api.get('/reports', (q, r) => {
  check(admin(q.uid))
  r.json(
    all(
      'SELECT r.*,n.body,p.title FROM reports r LEFT JOIN notes n ON r.note=n.id LEFT JOIN photos p ON r.photo=p.id ORDER BY r.time DESC LIMIT 50',
    ),
  )
})
api.post('/moderate', (q, r) => {
  check(admin(q.uid))
  const { photo, note, report, action } = q.body
  if (action === 'dismiss') run('DELETE FROM reports WHERE id=?', report)
  else if (note)
    run('UPDATE notes SET hidden=? WHERE id=?', +(action !== 'approved'), note)
  else if (action === 'featured')
    run(
      "UPDATE photos SET featured=1-featured WHERE id=? AND status='approved'",
      photo,
    )
  else {
    check(['approved', 'hidden', 'rejected'].includes(action))
    run(
      "UPDATE photos SET status=?,published=CASE WHEN ?='approved' THEN coalesce(published,?) ELSE published END WHERE id=?",
      action,
      action,
      Date.now(),
      photo,
    )
  }
  r.json({})
})
api.get('/rank', (q, r) => {
  const { kind, period } = q.query
  check(
    ['照片', '地标', '达人', '夜景', '四季'].includes(kind) &&
      ['日', '周', '月', '总', '春', '夏', '秋', '冬'].includes(period),
  )
  const start = since(period),
    key = kind + period + start
  const saved = cache.get(key)
  if (saved && saved.until > Date.now()) return r.json(saved.data)
  const works = all(
    "SELECT id,uid,place,name,avatar,tags,season,published,title,comments,likes,status, (SELECT count(*) FROM hearts WHERE photo=c.id AND time>=?) score FROM cards c WHERE status='approved' ORDER BY score DESC,likes DESC,id",
    start,
  )
  const entries = new Map()
  for (const p of works) {
    if (
      (kind === '夜景' && !p.tags.includes('夜景')) ||
      (kind === '四季' && p.season !== period)
    )
      continue
    const id = kind === '地标' ? p.place : kind === '达人' ? p.uid : p.id
    const e = entries.get(id) || { id, cover: p, count: 0, score: 0, likes: 0 }
    e.count++
    e.likes += p.likes
    e.score += p.score + Number(kind === '地标' && p.published >= start)
    entries.set(id, e)
  }
  if (kind === '地标')
    for (const row of all(
      'SELECT place,count(distinct uid) n FROM visible_notes WHERE place IS NOT NULL AND time>=? GROUP BY place',
      start,
    )) {
      const e = entries.get(row.place) || {
        id: row.place,
        count: 0,
        score: 0,
        likes: 0,
      }
      e.score += row.n
      entries.set(row.place, e)
    }
  const data = [...entries.values()]
    .filter((e) => e.score)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 50)
  cache.set(key, { data, until: Date.now() + 30000 })
  r.json(data)
})
api.use((err, q, r, next) => {
  if (!err.codeHTTP) console.error(err.message)
  r.status(err.codeHTTP || 400).json({
    error: err.codeHTTP
      ? err.message
      : err.code === 'LIMIT_FILE_SIZE'
        ? '图片不能超过15MB'
        : '请求失败，请检查输入后重试',
  })
})
if(env.GALLERY_PREVIEW==='1'&&env.NODE_ENV!=='production'){
 app.use(express.static('node_modules/cv-preview'))
 app.use(express.static('public'))
}else app.use(express.static('dist'))
export const server = app.listen(Number(env.PORT ?? 8787), '127.0.0.1', () =>
  console.log('CampusVerse http://127.0.0.1:' + server.address().port),
)
server.on('close', () => db.close())
