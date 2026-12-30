import { readFile, mkdir, writeFile, rm } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from 'node:crypto'
import { promisify } from 'node:util'
export const digest = (v) => createHash('sha256').update(v).digest('hex')
export function check(ok, message = '没有权限', status = 403) {
  if (!ok) throw Object.assign(Error(message), { status })
}
export function field(v, n, min = 0) {
  const s = typeof v === 'string' ? v.trim() : ''
  check(s.length >= min && s.length <= n, '请检查输入长度', 400)
  return s
}
export const env = process.env
export const isolated = env.CV_TEST === '1' && env.NODE_ENV !== 'production'
const dir = env.CV_TEST_DIR
let engine, store
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
}
if (isolated) {
  check(dir && dir.includes('cv-test-'))
  const { PGlite } = await import('@electric-sql/pglite')
  await mkdir(dir, { recursive: true })
  engine = await PGlite.create(join(dir, 'db'))
  if (
    !(await engine.query("select to_regclass('cv_private.config') present"))
      .rows[0].present
  ) {
    await engine.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text unique,pass bytea);
 create function auth.uid() returns uuid language sql as $$select null::uuid$$;
 create table storage.objects(bucket_id text,name text,owner_id text);
 alter table storage.objects enable row level security;`)
    for (const name of [
      '01-campus',
      '02-profiles',
      '03-review',
      '04-community',
      '05-cat-names',
      '06-dog-names',
    ])
      await engine.exec(
        await readFile(
          new URL('../docs/supabase/' + name + '.sql', import.meta.url),
          'utf8',
        ),
      )
  }
  await engine.exec(await readFile(new URL('../docs/supabase/07-personal.sql', import.meta.url), 'utf8'))
} else {
  const { Pool } = await import('pg')
  check(
    env.CV_DATABASE_URL &&
      env.CV_STORAGE_KEY &&
      env.VITE_SUPABASE_URL &&
      env.VITE_SUPABASE_ANON_KEY,
    '缺少社区服务器配置',
  )
  engine = new Pool({
    connectionString: env.CV_DATABASE_URL,
    ssl: { rejectUnauthorized: true },
    max: 8,
  })
  store = createClient(
    env.VITE_SUPABASE_URL,
    env.CV_STORAGE_KEY,
    options,
  ).storage.from('cv-photos')
}
function client(conn) {
  const all = async (sql, ...args) => (await conn.query(sql, args)).rows
  const one = async (...args) => (await all(...args))[0]
  return { one, all }
}
export async function tx(fn) {
  async function work(c) {
    await c.query('set local search_path=cv_private,public')
    return fn(client(c))
  }
  if (isolated) return engine.transaction(work)
  const c = await engine.connect()
  try {
    await c.query('begin')
    const result = await work(c)
    await c.query('commit')
    return result
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
export async function file(path, op, bytes) {
  check(/^[a-f0-9-]+\/[a-f0-9-]+\/(thumb|full)\.(webp|jpg|png)$/.test(path))
  if (isolated) {
    const f = join(dir, 'files', path)
    if (op === 'delete') return rm(f, { force: true })
    if (op === 'put') {
      await mkdir(dirname(f), { recursive: true })
      return writeFile(f, bytes, { flag: 'wx' })
    }
    return readFile(f)
  }
  const { error, data } = await (op === 'put'
    ? store.upload(path, bytes, {
        contentType: 'image/webp',
        cacheControl: '0',
      })
    : op === 'delete'
      ? store.remove([path])
      : store.download(path))
  if (error) throw error
  if (!op) return Buffer.from(await data.arrayBuffer())
}
export async function identity(b, staff) {
  const email = field(b.email, 254, 5).toLowerCase(),
    password = b.password
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), '请输入有效邮箱', 400)
  const action = b.action || 'login'
  check(
    ['login', 'register', 'verify', 'forgot', 'reset'].includes(action) &&
      (!staff || action === 'login'),
  )
  if (action === 'register') {
    field(b.name, 20, 1)
    check(b.agree, '请同意协议', 400)
  }
  if (['register', 'reset'].includes(action))
    check(
      typeof password === 'string' &&
        password.length >= 10 &&
        password.length <= 128 &&
        /[a-zA-Z]/.test(password) &&
        /\d/.test(password),
      '密码需包含字母和数字，长度10至128位',
      400,
    )
  if (isolated) {
    check(
      email.endsWith('@example.test') && ['register', 'login'].includes(action),
      '隔离环境仅接受 example.test 测试邮箱，邮件验证需连接 Supabase',
      400,
    )
    const hash = await promisify(scrypt)(field(password, 128, 1), email, 64)
    return tx(async ({ one }) => {
      const row = await one('select * from auth.users where email=$1', email)
      if (action === 'register') {
        check(!row, '邮箱已注册', 409)
        return one(
          'insert into auth.users values($1,$2,$3) returning id',
          randomUUID(),
          email,
          hash,
        )
      }
      check(row && timingSafeEqual(row.pass, hash), '邮箱或密码不正确', 401)
      return { id: row.id }
    })
  }
  const auth = createClient(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_ANON_KEY,
    options,
  ).auth
  if (action === 'login')
    check(
      typeof password === 'string' &&
        password.length > 0 &&
        password.length <= 128,
      '请填写密码',
      400,
    )
  const { data, error } = await (action === 'register'
    ? auth.signUp({ email, password, options: { data: { nickname: b.name } } })
    : action === 'forgot'
      ? auth.resetPasswordForEmail(email)
      : ['verify', 'reset'].includes(action)
        ? auth.verifyOtp({
            email,
            token: field(b.code, 12, 6),
            type: action === 'reset' ? 'recovery' : 'email',
          })
        : auth.signInWithPassword({ email, password }))
  check(
    !error,
    error?.status === 429
      ? '操作频繁，请稍后再试'
      : '验证失败，请检查邮箱、密码或验证码',
    400,
  )
  if (action === 'forgot' || (action === 'register' && !data.session))
    return { sent: true }
  check(data.user?.email_confirmed_at, '请先验证邮箱')
  const factor = data.user.factors?.find(
    (f) => f.factor_type === 'totp' && f.status === 'verified',
  )
  if (factor) {
    check(
      b.totp &&
        !(
          await auth.mfa.challengeAndVerify({
            factorId: factor.id,
            code: b.totp,
          })
        ).error,
      '请填写有效的动态验证码',
      401,
    )
  } else if (staff) check(false, '请先在个人中心绑定动态验证器')
  if (action === 'reset') {
    check(!(await auth.updateUser({ password })).error, '修改密码失败', 400)
    await tx((d) => d.all('delete from sessions where uid=$1', data.user.id))
  }
  return { id: data.user.id, name: data.user.user_metadata?.nickname, auth }
}
export const token = () => randomBytes(32).toString('hex')
export const close = () => (isolated ? engine.close() : engine.end())
