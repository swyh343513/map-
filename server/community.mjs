import { aiEnabled, understand } from './assistant.mjs'
import { decodeSnapshot } from '../src/guide/personal.ts'
import express from 'express'
import multer from 'multer'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import { petNameOf, pets, nameHint } from '../src/cats/names.ts'
import { petNames, petUpdates } from './pet-updates.mjs'
import {
  tx,
  digest,
  token,
  identity,
  field,
  env,
  check,
  file,
  isolated,
} from './community-db.mjs'
const app = express(),
  api = express.Router()
app.disable('x-powered-by')
if (env.GALLERY_PROXY === 'loopback') app.set('trust proxy', 'loopback')
app.use('/api', api)
const limits = {
  personal: 30,
  assistant: 6,
  minute: 10,
  hour: 30,
  day: 100,
  parallel: 2,
  network: 300,
  auth: 15,
  note: 20,
  like: 90,
}
async function rate(d, key, n, seconds = 60) {
  await d.all('select pg_advisory_xact_lock(hashtext($1))', key)
  const row = await d.one(
    'select count(*)::int n,ceil(extract(epoch from min(at_time)-now()))::int wait from limits where scope=$1 and at_time>now()-make_interval(secs=>$2)',
    key,
    seconds,
  )
  check(
    row.n < n,
    '操作有点频繁啦，约 ' +
      Math.max(1, seconds + (row.wait || 0)) +
      ' 秒后再试',
    429,
  )
  await d.all('insert into limits(scope) values($1)', key)
}
const tell = (d, uid, body, photo = null) =>
  d.all(
    'insert into messages(uid,body,photo) values($1,$2,$3)',
    uid,
    body,
    photo,
  )
const staffRole = (m) => m && ['reviewer', 'admin'].includes(m.role)
const smallBody = express.json({ limit: '20kb' })
api.use((q, r, next) => q.path === '/personal' ? next() : smallBody(q, r, next), async (q, r, next) => {
  r.set('Cache-Control', 'private,no-store')
  q.staff = q.path.startsWith('/review/')
  q.key = q.staff ? 'cv_staff' : 'cv_student'
  if (q.method !== 'GET')
    check(
      q.get('X-Campus') === 'gallery' &&
        (!q.get('origin') || new URL(q.get('origin')).host === q.get('host')),
    )
  q.hash = digest(
    q.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(q.key + '='))
      ?.slice(q.key.length + 1) || '',
  )
  q.ipkey = digest(q.ip)
  if (q.path === '/auth' || q.path === '/review/auth') return next()
  q.member = await tx((d) =>
    d.one(
      'select m.* from sessions s join members m on m.id=s.uid where token=$1 and staff=$2 and expires>now() and not suspended',
      q.hash,
      q.staff,
    ),
  )
  q.uid = q.member?.id || null
  if (q.staff) check(staffRole(q.member), '没有审核权限')
  if (q.method === 'POST') {
    check(q.uid, '请先登录', 401)
    await tx((d) => rate(d, q.uid + q.path, limits[q.path.slice(1)] || 60))
  }
  next()
})
// Require a student session even for reads. Never use the submitted owner to
// select a row; it only guards against switching accounts in another tab.
api.get('/personal', async (q, r) => {
  check(q.uid, '请先登录', 401)
  const known = q.query.owner === q.uid ? String(q.query.version || '') : ''
  const row = await tx(d => d.one(
    `select version, updated, case when version::text <> $2 then snapshot end as snapshot
       from personal_records where uid=$1`, q.uid, known,
  ))
  r.json({owner:q.uid, name:q.member.nickname, isolated, version:0, updated:null, snapshot:null, ...row})
})
api.post('/personal', express.json({limit: '2100kb'}), async (q, r) => {
  const {owner, version, snapshot} = q.body ?? {}
  check(owner === q.uid, '登录账号已变更，请刷新页面', 403)
  check(Number.isSafeInteger(version) && version >= 0 && version < 2147483647, '版本无效', 400)
  const clean = decodeSnapshot(snapshot)
  check(clean, '个人记录格式不正确或课程时间冲突', 400)
  const json = JSON.stringify(clean)
  check(Buffer.byteLength(json) <= 2 * 1024 * 1024, '个人记录超过 2 MB', 413)
  // Compare and write in one statement, including simultaneous first uploads.
  const row = await tx(d => version === 0
    ? d.one(`insert into personal_records(uid,version,snapshot) values($1,1,$2::jsonb)
             on conflict (uid) do nothing returning version,updated`, q.uid, json)
    : d.one(`update personal_records set snapshot=$2::jsonb,version=version+1,updated=now()
             where uid=$1 and version=$3 returning version,updated`, q.uid, json, version))
  check(row, '其他设备已更新，请先核对两个版本', 409)
  r.json({owner:q.uid,...row})
})
api.post('/assistant', async (q, r) => {
  check(aiEnabled(env), '未配置在线助手', 503)
  const question = field(q.body?.question, 80, 1)
  await tx(d => rate(d, 'assistant-day:' + q.uid, 60, 86400))
  try {
    r.json({ query: await understand(question, env) })
  } catch {
    r.status(503).json({ error: '在线助手暂不可用' })
  }
})
api.post(['/auth', '/review/auth'], async (q, r) => {
  const b = q.body
  await tx(async (d) => {
    await rate(d, 'login' + q.ipkey, 120)
    await rate(
      d,
      'email' + digest(String(b.email).trim().toLowerCase()),
      limits.auth,
    )
  })
  const who = await identity(b, q.staff)
  if (who.sent) return r.json({ sent: true })
  const raw = token(),
    ttl = q.staff ? 3600 : 604800
  await tx(async (d) => {
    await d.all(
      'insert into cv_profiles(id,nickname) values($1,$2) on conflict do nothing',
      who.id,
      field(who.name || b.name || '科大同学', 30, 1),
    )
    const m = await d.one('select * from members where id=$1', who.id)
    check(!m.suspended && (!q.staff || staffRole(m)))
    await d.all('delete from sessions where token=$1 or expires<now()', q.hash)
    await d.all(
      'insert into sessions values($1,$2,$3,now()+make_interval(secs=>$4))',
      digest(raw),
      who.id,
      q.staff,
      ttl,
    )
  })
  r.cookie(q.key, raw, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ttl * 1000,
  }).json({ id: who.id })
})
api.post('/factor', async (q, r) => {
  check(!isolated, '隔离测试未启用 Supabase MFA')
  const { id, auth } = await identity(
    { email: q.body.email, password: q.body.password },
    false,
  )
  check(id === q.uid)
  if (q.body.factor) {
    const { error } = await auth.mfa.challengeAndVerify({
      factorId: q.body.factor,
      code: q.body.code,
    })
    check(!error, '动态码无效')
    return r.json({ ok: true })
  }
  const { data, error } = await auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'Campus ' + Date.now(),
  })
  check(!error, '绑定失败')
  r.json({ id: data.id, qr: data.totp.qr_code })
})
const offset = (v) => Math.min(100000, Math.max(0, parseInt(v) || 0))
const route = (method, path, fn) =>
  api[method](path, async (q, r) => {
    const result = await tx(async (d) => {
      if (q.staff) {
        const m = await d.one(
          'select * from members where id=$1 and not suspended',
          q.uid,
        )
        check(staffRole(m))
        q.admin = m.role === 'admin'
      }
      return fn(d, q, q.method === 'GET' ? q.query : q.body, q.uid)
    })
    if (method === 'post') rankings.clear()
    if (path.endsWith('/logout')) r.clearCookie(q.key)
    r.json(result || {})
  })
const get = (...a) => route('get', ...a),
  post = (...a) => route('post', ...a)
for (const path of ['/logout', '/review/logout'])
  post(path, async (d, q) => {
    await d.all('delete from sessions where token=$1', q.hash)
  })
async function stats(d, id, award = false) {
  const s = await d.one(
    "select count(*)::int photos,coalesce(sum(likes),0)::int likes,count(distinct nullif(season,''))::int seasons,count(*) filter(where tags like '%夜景%')::int night from cards where uid=$1 and status='approved'",
    id,
  )
  const footprints = await d.all(
    "select place,min(published) first from cards where uid=$1 and status='approved' group by place order by first",
    id,
  )
  const { rules, total } = await d.one(
    'select rules,(select count(*)::int from cv_landmarks) total from config',
  )
  const earned = await d.all('select * from badges where uid=$1', id)
  const badges = []
  for (const [name, key, goal] of rules) {
    const value = key === 'places' ? footprints.length : s[key],
      need = goal || total
    let date = earned.find((x) => x.name === name)?.earned
    if (award && !date && value >= need) {
      date = (
        await d.one(
          'insert into badges(uid,name) values($1,$2) on conflict do nothing returning earned',
          id,
          name,
        )
      )?.earned
      if (date) await tell(d, id, '获得成就 · ' + name)
    }
    badges.push({ name, value, need, date })
  }
  return {
    ...s,
    footprints,
    places: footprints.map((x) => x.place),
    badges,
    total,
  }
}
get('/me', async (d, q, b, id) => {
  if (!id) return { isolated }
  const { nickname: name, avatar, bio, created_at } = q.member
  return {
    isolated,
    assistant: aiEnabled(env),
    name,
    id,
    avatar,
    bio,
    created_at,
    ...(await stats(d, id, true)),
    ...(await d.one(
      'select count(*)::int unread from messages where uid=$1 and not seen',
      id,
    )),
  }
})
post('/profile', async (d, q, b, id) => {
  await d.all(
    'update cv_profiles set nickname=$1,avatar=$2,bio=$3 where id=$4',
    field(b.name, 20, 1),
    field(b.avatar, 8, 1),
    field(b.bio, 120),
    id,
  )
})
get('/messages', async (d, q, b, id) => {
  check(id)
  return d.all(
    'select * from messages where uid=$1 order by id desc limit 50 offset $2',
    id,
    offset(b.offset),
  )
})
post('/read', async (d, q, b, id) => {
  await d.all('update messages set seen=true where uid=$1', id)
})
const upload = multer({
  limits: { files: 1, fileSize: 15 * 1024 ** 2, fields: 16, fieldSize: 4096 },
})
api.post(
  '/upload',
  async (q, r, next) => {
    await tx(async (d) => {
      await rate(d, 'network' + q.ipkey, limits.network)
      for (const [key, seconds] of [
        ['minute', 60],
        ['hour', 3600],
        ['day', 86400],
      ])
        await rate(d, key + q.uid, limits[key], seconds)
      const { n } = await d.one(
        "select count(*)::int n from jobs where uid=$1 and not done and started>now()-interval '5 minutes'",
        q.uid,
      )
      check(n < limits.parallel, '请等待上一批上传完成', 429)
      q.job = randomUUID()
      await d.all('insert into jobs(id,uid) values($1,$2)', q.job, q.uid)
    })
    r.once('close', () =>
      tx((d) => d.all('update jobs set done=true where id=$1', q.job)).catch(
        console.error,
      ),
    )
    next()
  },
  upload.single('image'),
  async (q, r) => {
    const { place, rights, taken, tags } = q.body
    check(
      q.file &&
        rights === 'yes' &&
        (await tx((d) =>
          d.one('select id from cv_landmarks where id=$1', place),
        )),
      '请选择地标并确认发布权',
      400,
    )
    const title = field(q.body.title, 60, 1),
      description = field(q.body.description, 500)
    const labels = field(tags, 120).split(/\s+/).filter(Boolean)
    const catName = labels.includes(pets.cat.tag) ? petNameOf(q.body.catName) : null
    const dogName = labels.includes(pets.dog.tag) ? petNameOf(q.body.dogName) : null
    check(catName !== '', nameHint('cat'), 400)
    check(dogName !== '', nameHint('dog'), 400)
    check(!catName || !dogName, '每批照片请选择一个动物相册', 400)
    check(
      !taken ||
        (/^\d{4}-\d\d-\d\d$/.test(taken) &&
          Date.parse(taken) <= Date.now() + 28800000 &&
          new Date(taken).toISOString().slice(0, 10) === taken),
      '拍摄日期不正确',
      400,
    )
    let full, thumb
    try {
      const img = sharp(q.file.buffer, {
        limitInputPixels: 50000000,
        failOn: 'warning',
      })
      const meta = await img.metadata()
      if (
        !['jpeg', 'png', 'webp'].includes(meta.format) ||
        q.file.mimetype !== 'image/' + meta.format ||
        meta.pages > 1 ||
        Math.max(meta.width, meta.height) > 16000
      )
        throw Error()
      full = await img
        .rotate()
        .resize(2400, 2400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 87 })
        .toBuffer()
      thumb = await sharp(full)
        .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer()
    } catch {
      check(false, '图片无效或超过5000万像素，HEIC 请转 JPG', 400)
    }
    const hash = digest(full),
      root = q.uid + '/' + q.job + '/',
      large = root + 'full.webp',
      small = root + 'thumb.webp'
    await tx(async (d) => {
      await d.all('select pg_advisory_xact_lock(hashtext($1))', q.uid)
      check(
        !(await d.one(
          "select id from jobs where uid=$1 and hash=$2 and started>now()-interval '2 minutes'",
          q.uid,
          hash,
        )),
        '两分钟内请勿重复上传同一图片',
        409,
      )
      await d.all('update jobs set hash=$1 where id=$2', hash, q.job)
    })
    try {
      await file(large, 'put', full)
      await file(small, 'put', thumb)
      await tx((d) =>
        d.all(
          'insert into cv_photos(id,user_id,landmark_id,title,description,taken_on,tags,image_path,thumb_path,cat_name,dog_name) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
          q.job,
          q.uid,
          place,
          title,
          description,
          taken || null,
          labels,
          large,
          small,
          catName,
          dogName,
        ),
      )
    } catch (e) {
      await tx(async (d) => {
        if (!(await d.one('select id from cv_photos where id=$1', q.job))) {
          await d.all(
            'insert into cleanup values($1),($2) on conflict do nothing',
            large,
            small,
          )
          await d.all('update jobs set hash=null where id=$1', q.job)
        }
      })
      throw e
    }
    rankings.clear()
    r.json({ id: q.job, status: 'pending' })
  },
)
api.get(['/image/:id', '/review/image/:id'], async (q, r) => {
  const p = await tx((d) =>
    d.one(
      "select image_path,thumb_path from cv_photos where id=$1 and (status='approved' or user_id=$2 or $3)",
      q.params.id,
      q.uid,
      q.staff,
    ),
  )
  check(p, '照片不可用', 404)
  r.type('webp').send(await file(q.query.large ? p.image_path : p.thumb_path))
})
get('/stats', (d) =>
  d.all(
    "select place,count(*)::int total,(array_agg(id order by likes desc,id))[1] cover from cards where status='approved' group by place",
  ),
)
get('/pet-updates', d => d.all(petUpdates(i => '$' + i), ...petNames))
get('/photos', async (d, q, b, id) => {
  const args = [id],
    where = []
  const add = (expr, value) => where.push(expr + '$' + args.push(value))
  if (b.mode === 'mine') {
    check(id)
    where.push('uid=$1')
  } else where.push("status='approved'")
  if (b.mode === 'liked') {
    check(id)
    where.push('liked')
  }
  if (b.mode === 'featured') where.push('featured')
  for (const [k, v] of Object.entries({
    place: b.place,
    id: b.id,
    uid: b.author,
    season: b.season,
    'left(taken,4)': b.year,
  }))
    if (v) add(k + '=', v)
  if (b.tag) add('tags like ', '%' + b.tag + '%')
  if (b.min) add('likes>=', +b.min || 0)
  const order =
    new Map([
      ['推荐', 'featured desc,likes desc,'],
      ['热门', 'likes desc,'],
      ['评论', 'comments desc,'],
      ['本周', 'weekly desc,'],
    ]).get(b.sort) || ''
  const from =
    ` from (select c.*,exists(select from cv_photo_likes where user_id=$1 and photo_id=c.id) liked,
 (select count(*) from cv_photo_likes where photo_id=c.id and created_at>=date_trunc('week',now(),'Asia/Shanghai')) weekly from cards c) x where `
  let groups
  if (b.cats === '1' || b.dogs === '1') {
    const field = b.dogs === '1' ? 'dogName' : 'catName'
    where.push(`"${field}" is not null and "${field}" <> ''`)
    groups = await d.all(
      `select "${field}",count(*)::int count` + from + where.join(' and ') + ` group by "${field}" order by "${field}"`,
      ...args,
    )
    if (b[field]) add(`"${field}"=`, petNameOf(b[field]))
  }
  const sql = from + where.join(' and ')
  const journal = groups && b.sort === '偶遇' && !b.mode
  const items = await d.all(
    'select *' +
      sql +
      ' order by ' +
      (journal ? 'taken desc,' : order) +
      ' time desc,id limit 16 offset ' +
      offset(b.offset),
    ...args,
  )
  return {
    items,
    groups,
    author: b.author
      ? await d.one(
          'select nickname,avatar,bio from cv_profiles where id=$1',
          b.author,
        )
      : null,
    ...(await d.one(
      'select count(*)::int total,coalesce(sum(likes),0)::int "totalLikes"' +
        (journal ? ',count(distinct uid)::int contributors,max(taken) latest' : '') +
        sql,
      ...args,
    )),
    ...(await d.one(
      'select count(*)::int reviews from notes where place=$1',
      b.place || '',
    )),
  }
})
async function target(d, b) {
  check(!!b.photo !== !!b.note)
  const row = b.photo
    ? await d.one(
        "select user_id uid,title from cv_photos where id=$1 and status='approved' for share",
        b.photo,
      )
    : await d.one('select * from notes where id=$1', b.note)
  check(row, '内容不可用')
  return row
}
post('/like', async (d, q, b, id) => {
  const row = await target(d, b)
  check(row.uid !== id)
  const [table, col] = b.photo
    ? ['cv_photo_likes', 'photo_id']
    : ['cv_comment_likes', 'comment_id']
  const changed = await d.one(
    b.on
      ? 'insert into ' +
          table +
          '(user_id,' +
          col +
          ') values($1,$2) on conflict do nothing returning 1'
      : 'delete from ' +
          table +
          ' where user_id=$1 and ' +
          col +
          '=$2 returning 1',
    id,
    b.photo || b.note,
  )
  if (changed && b.on && b.photo) {
    await tell(
      d,
      row.uid,
      q.member.nickname + ' 赞了《' + row.title + '》',
      b.photo,
    )
    await stats(d, row.uid, true)
  }
})
post('/note', async (d, q, b, id) => {
  const text = field(b.body, 300, 1),
    photo = b.photo || null,
    place = b.place || null
  check(!!photo !== !!place)
  const p = photo ? await target(d, { photo }) : null
  await d.all('select pg_advisory_xact_lock(hashtext($1))', id)
  check(
    !(await d.one(
      "select id from cv_comments where body=$1 and user_id=$2 and created_at>now()-interval '30 seconds'",
      text,
      id,
    )),
    '请勿重复发送',
    429,
  )
  const parent = b.parent ? await target(d, { note: b.parent }) : null
  if (parent) check(parent.photo === photo && parent.place === place)
  const row = await d.one(
    'insert into cv_comments(user_id,body,photo_id,landmark_id,parent_id,reply_to) values($1,$2,$3,$4,$5,$6) returning id',
    id,
    text,
    photo,
    place,
    parent?.parent || parent?.id || null,
    parent?.id || null,
  )
  if (parent && parent.uid !== id)
    await tell(d, parent.uid, q.member.nickname + ' 回复了你：' + text, photo)
  if (p && p.uid !== id && p.uid !== parent?.uid)
    await tell(
      d,
      p.uid,
      q.member.nickname + ' 评论了《' + p.title + '》：' + text,
      photo,
    )
  return row
})
get('/notes', (d, q, b, id) => {
  if (b.mine) check(id)
  const clause = b.mine
    ? 'n.uid=$2'
    : b.parent
      ? 'parent=$2'
      : b.photo
        ? 'photo=$2 and parent is null'
        : 'place=$2 and parent is null'
  return d.all(
    `select n.*,u.nickname name,u.avatar,(select nickname from cv_profiles join cv_comments c on c.user_id=cv_profiles.id where c.id=n.reply_to) recipient,
 (select count(*)::int from cv_comment_likes where comment_id=n.id) likes,exists(select from cv_comment_likes where comment_id=n.id and user_id=$1) liked,
 (select count(*)::int from notes where parent=n.id) replies from notes n join cv_profiles u on n.uid=u.id where ` +
      clause +
      ' order by ' +
      (b.sort === '热门' ? 'likes desc,' : '') +
      'n.time desc,n.id limit 12 offset $3',
    id,
    b.mine ? id : b.parent || b.photo || b.place,
    offset(b.offset),
  )
})
post('/edit', async (d, q, b, id) => {
  check(
    await d.one(
      "update cv_photos set description=$1,title=coalesce($4,title),status='pending',featured=false,reason='',revision=revision+1 where id=$2 and user_id=$3 and status!='hidden' returning id",
      field(b.description, 500),
      b.photo,
      id,
      b.title ? field(b.title, 60, 1) : null,
    ),
  )
  return { status: 'pending' }
})
post('/remove', async (d, q, b, id) => {
  if (b.photo) {
    const row = await d.one(
      'delete from cv_photos where id=$1 and user_id=$2 returning image_path,thumb_path',
      b.photo,
      id,
    )
    check(row)
    await d.all(
      'insert into cleanup values($1),($2) on conflict do nothing',
      row.image_path,
      row.thumb_path,
    )
  } else
    check(
      await d.one(
        "update cv_comments set hidden=true,body='已删除' where id=$1 and user_id=$2 returning id",
        b.note,
        id,
      ),
    )
})
post('/report', async (d, q, b, id) => {
  await target(d, b)
  await d.all(
    'insert into cv_reports(user_id,photo_id,comment_id,reason) values($1,$2,$3,$4)',
    id,
    b.photo || null,
    b.note || null,
    field(b.reason, 200, 1),
  )
})
const audit = (d, id, target, before, action, reason = '') =>
  d.all(
    'insert into audit(actor,target,before_state,action,reason) values($1,$2,$3,$4,$5)',
    id,
    target,
    before,
    action,
    reason,
  )
async function decide(d, id, b) {
  check(['approved', 'hidden', 'rejected'].includes(b.action))
  const reason = field(b.reason, 240, b.action === 'approved' ? 0 : 1)
  const prev = await d.one(
    'select status from cv_photos where id=$1 for update',
    b.photo,
  )
  check(prev && prev.status !== b.action, '状态已变更', 409)
  const row = await d.one(
    "update cv_photos set status=$1,reason=$2,revision=revision+1,published_at=case when $1='approved' then coalesce(published_at,now()) else published_at end where id=$3 and revision=$4 returning user_id,title",
    b.action,
    reason,
    b.photo,
    b.revision,
  )
  check(row, '作品已变更，请刷新', 409)
  await audit(d, id, b.photo, prev.status, b.action, reason)
  await tell(
    d,
    row.user_id,
    '《' +
      row.title +
      '》' +
      { approved: '已通过', hidden: '已下架', rejected: '未通过' }[b.action] +
      ' ' +
      reason,
    b.photo,
  )
  if (b.action === 'approved') await stats(d, row.user_id, true)
}
post('/review/decision', (d, q, b, id) => decide(d, id, b))
get('/review/desk', async (d, q, b, id) => {
  const today = "date_trunc('day',now(),'Asia/Shanghai')"
  return {
    role: q.member.role,
    ...(await d.one(`select count(*) filter(where time>=${today}) added,count(*) filter(where status='pending') pending,
 count(*) filter(where status='approved') published,(select count(*) from cv_reports where resolved_at is null) reports,
 (select count(*) from audit where action='approved' and created>=${today}) approved,
 (select count(*) from audit where action='rejected' and created>=${today}) rejected from cards`)),
    ...(q.admin ? await d.one('select count(*) users from cv_profiles') : {}),
    items: await d.all(
      "select * from cards where status=$1 and ($2='' or place=$2) and ($3='' or to_char(time at time zone 'Asia/Shanghai','YYYY-MM-DD')=$3) order by time desc,id limit 16 offset $4",
      b.status || 'pending',
      b.place || '',
      b.date || '',
      offset(b.offset),
    ),
  }
})
post('/review/feature', async (d, q, b, id) => {
  const p = await d.one(
    "update cv_photos set featured=not featured,revision=revision+1 where id=$1 and revision=$2 and status='approved' returning featured",
    b.photo,
    b.revision,
  )
  check(p, '作品已变更，请刷新', 409)
  await audit(d, id, b.photo, 'approved', p.featured ? 'feature' : 'unfeature')
})
get('/review/log', (d, q, b, id) =>
  d.all(
    'select * from audit where actor=$1 or $2 order by id desc limit 100 offset $3',
    id,
    q.admin,
    offset(b.offset),
  ),
)
get('/review/reports', (d, q) =>
  d.all(
    'select r.id,r.reason,r.comment_id,r.photo_id,r.escalation,p.title,p.revision,c.body from cv_reports r left join cv_photos p on p.id=r.photo_id left join cv_comments c on c.id=r.comment_id where resolved_at is null and (not r.escalation or $1) order by r.created_at limit 100',
    q.admin,
  ),
)
post('/review/resolve', async (d, q, b, id) => {
  const row = await d.one(
    'select * from cv_reports where id=$1 and resolved_at is null for update',
    b.id,
  )
  check(row && (!row.escalation || q.admin))
  check(['dismiss', 'escalate', 'hide', 'delete'].includes(b.action))
  if (b.action === 'hide' || b.action === 'delete') {
    if (row.photo_id)
      await decide(d, id, {
        photo: row.photo_id,
        revision: b.revision,
        reason: field(b.reason, 200, 1),
        action: 'hidden',
      })
    else
      await d.all(
        "update cv_comments set hidden=true,body=case when $1 then '已删除' else body end where id=$2",
        b.action === 'delete',
        row.comment_id,
      )
  }
  await d.all(
    b.action === 'escalate'
      ? 'update cv_reports set escalation=true where id=$1'
      : 'update cv_reports set resolved_at=now() where id=$1',
    b.id,
  )
  await audit(d, id, b.id, 'report', b.action)
})
get('/review/admin', async (d, q, b) => {
  check(q.admin)
  return {
    members: await d.all(
      'select id,nickname,role,suspended from members order by created_at desc,id limit 100 offset $1',
      offset(b.offset),
    ),
    ...(await d.one('select * from config')),
  }
})
post('/review/admin', async (d, q, b, id) => {
  check(q.admin)
  if (b.action === 'config') {
    const c = await d.one('select * from config')
    check(
      b.weights?.length === 3 &&
        b.goals?.length === c.rules.length &&
        [...b.weights, ...b.goals].every(
          (x) => Number.isInteger(x) && x >= 1 && x <= 10000,
        ),
    )
    c.rules.slice(0, -1).forEach((x, i) => (x[2] = b.goals[i]))
    await d.all(
      'update config set weights=$1,rules=$2',
      JSON.stringify(b.weights),
      JSON.stringify(c.rules),
    )
    return audit(d, id, id, 'config', 'config', JSON.stringify(b.weights))
  }
  const m = await d.one('select * from members where id=$1', b.uid)
  check(
    m &&
      m.role !== 'admin' &&
      ['grant', 'revoke', 'suspend', 'restore'].includes(b.action),
  )
  if (b.action === 'grant')
    await d.all(
      'insert into cv_reviewers values($1) on conflict do nothing',
      m.id,
    )
  else if (b.action === 'revoke')
    await d.all('delete from cv_reviewers where user_id=$1', m.id)
  else
    await d.all(
      'update cv_profiles set suspended=$1 where id=$2',
      b.action === 'suspend',
      m.id,
    )
  await d.all('delete from sessions where uid=$1', m.id)
  await audit(d, id, m.id, m.role, b.action)
})
const rankings = new Map()
get('/rank', async (d, q, { kind, period }) => {
  const unit = new Map([
    ['日', 'day'],
    ['周', 'week'],
    ['月', 'month'],
  ]).get(period)
  const start = unit
    ? (await d.one("select date_trunc($1,now(),'Asia/Shanghai') t", unit)).t
    : new Date(0)
  const { weights: w } = await d.one('select weights from config')
  check(
    ['照片', '达人', '地标', '夜景', '四季'].includes(kind) &&
      ['周', '月', '日', '总', '春', '夏', '秋', '冬'].includes(period),
  )
  const stamp = await d.one(
    'select coalesce(sum(revision),0) rev,count(*) n from cv_photos',
  )
  const key = [kind, period, start.getTime(), stamp.rev, stamp.n, w].join('/')
  const cached = rankings.get(key)
  if (cached && cached.until > Date.now()) return cached.data
  const rows = await d.all(
    "select c.*,(select count(*)::int from cv_photo_likes where photo_id=c.id and user_id<>c.uid and created_at>=$1) score from cards c where status='approved' order by score desc,likes desc,id",
    start,
  )
  const groups = new Map()
  for (const p of rows) {
    if (
      (kind === '夜景' && !p.tags.includes('夜景')) ||
      (kind === '四季' && p.season !== period)
    )
      continue
    const id = kind === '地标' ? p.place : kind === '达人' ? p.uid : p.id
    const e = groups.get(id) || { id, cover: p, count: 0, score: 0, likes: 0 }
    e.count++
    e.likes += p.likes
    e.score +=
      kind === '地标'
        ? Number(new Date(p.published) >= start) * w[0] + p.score * w[1]
        : p.score
    groups.set(id, e)
  }
  if (kind === '地标')
    for (const v of await d.all(
      `select place,count(distinct uid)::int n from (
 select coalesce(n.place,p.landmark_id) place,n.uid from notes n left join cv_photos p on n.photo=p.id where n.time>=$1
 union select p.landmark_id,l.user_id from cv_photo_likes l join cv_photos p on p.id=l.photo_id where p.status='approved' and l.created_at>=$1 and p.user_id<>l.user_id
 ) x group by place`,
      start,
    )) {
      const e = groups.get(v.place) || {
        id: v.place,
        count: 0,
        score: 0,
        likes: 0,
      }
      e.score += v.n * w[2]
      groups.set(v.place, e)
    }
  const data = [...groups.values()]
    .filter((e) => e.score)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 50)
  if (rankings.size > 80) rankings.clear()
  rankings.set(key, { data, until: Date.now() + 3000 })
  return data
})
async function clean() {
  const paths = await tx(async (d) => {
    await d.all("delete from limits where at_time<now()-interval '1 day'")
    await d.all('delete from sessions where expires<now()')
    const old = await d.all(
      "delete from jobs where started<now()-interval '1 hour' and not exists(select from cv_photos p where p.id=jobs.id) returning id,uid",
    )
    for (const job of old)
      for (const name of ['thumb', 'full'])
        await d.all(
          'insert into cleanup values($1) on conflict do nothing',
          job.uid + '/' + job.id + '/' + name + '.webp',
        )
    await d.all("delete from jobs where started<now()-interval '1 hour'")
    return d.all('select path from cleanup limit 40')
  })
  for (const { path } of paths) {
    await file(path, 'delete')
    await tx((d) => d.all('delete from cleanup where path=$1', path))
  }
}
setInterval(
  () => clean().catch(() => console.warn('图片清理将在下一轮重试')),
  60000,
).unref()
api.use((err, q, r, next) => {
  if (!err.status) console.warn(err.code, err.message.slice(0, 160))
  r.status(err.status || 400).json({
    error: err.status
      ? err.message
      : err.code === 'LIMIT_FILE_SIZE'
        ? '单张不能超过15MB'
        : '服务请求失败，请检查输入',
  })
})
app.use(express.static(env.CV_WEB || 'dist'))
if (isolated) app.use(express.static('public'))
app.get(['/review/login', '/review/dashboard'], (q, r) =>
  r.redirect('/#' + q.path),
)
export const server = app.listen(Number(env.PORT || 8787), '127.0.0.1', () =>
  console.log('Campus http://127.0.0.1:' + server.address().port),
)
