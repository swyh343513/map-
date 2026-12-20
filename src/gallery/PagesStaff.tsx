import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

// Public browser key only. The database checks the role and AAL on each call.
const client = createClient(
  import.meta.env.VITE_SUPABASE_URL ||
    'https://bbujwjutociflayxgjnt.supabase.co',
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_AXPuNl7Z8K4RkUDxajvUCw_7JVlPwQU',
  {
    auth: {
      storageKey: 'campus-staff',
      storage: sessionStorage,
      detectSessionInUrl: false,
    },
  },
)
const { auth } = client
export async function pagesApi(path: string, body?: unknown) {
  if (path === 'review/logout') {
    await auth.signOut({ scope: 'local' })
    return {}
  }
  const [op, search] = path.slice(7).split('?')
  const { data, error } = await client.rpc('cv_staff', {
    op,
    args: body || Object.fromEntries(new URLSearchParams(search)),
  })
  if (error)
    throw Error(
      error.code === '42501' ? '请使用有权限的账号完成动态验证' : error.message,
    )
  return data
}
export function StaffImage({
  path,
  alt,
  width,
}: {
  path: string
  alt: string
  width: number
}) {
  const [src, set] = useState('')
  useEffect(() => {
    let alive = true,
      url = ''
    set('')
    client.storage
      .from('cv-photos')
      .download(path)
      .then(({ data }) => {
        if (alive && data) {
          url = URL.createObjectURL(data)
          set(url)
        }
      })
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [path])
  return src ? <img src={src} width={width} alt={alt} /> : <span>{alt}</span>
}
export function StaffLogin({ done }: { done: () => void }) {
  const [busy, lock] = useState(false),
    [msg, say] = useState(''),
    [factor, set] = useState<{ id: string; qr?: string }>()
  return (
    <form
      className="cv-form cv-access"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const f = new FormData(e.currentTarget)
        lock(true)
        say('')
        try {
          if (!factor) {
            const { error } = await auth.signInWithPassword({
              email: String(f.get('email')).trim(),
              password: String(f.get('password')),
            })
            if (error) throw Error('登录失败，请检查邮箱和密码')
            const role = await client.rpc('cv_staff_role')
            if (role.error || !role.data) {
              await auth.signOut({ scope: 'local' })
              throw Error(
                role.error
                  ? '无法核实管理权限，请稍后再试'
                  : '此账号没有后台权限',
              )
            }
            const factors = await auth.mfa.listFactors()
            if (factors.error) throw factors.error
            const active = factors.data.totp[0]
            if (active) set({ id: active.id })
            else {
              const enroll = await auth.mfa.enroll({
                factorType: 'totp',
                friendlyName: '校园后台 ' + Date.now(),
              })
              if (enroll.error) throw enroll.error
              set({ id: enroll.data.id, qr: enroll.data.totp.qr_code })
            }
          } else {
            const { error } = await auth.mfa.challengeAndVerify({
              factorId: factor.id,
              code: String(f.get('code')).trim(),
            })
            if (error) throw Error('请检查验证器动态码和手机时间')
            await pagesApi('review/desk')
            done()
          }
        } catch (err) {
          say(String(err))
        } finally {
          lock(false)
        }
      }}
    >
      <h2>管理员与审核员登录</h2>
      {!factor ? (
        <>
          <label>
            邮箱地址
            <input autoComplete="username" type="email" required name="email" />
          </label>
          <label>
            登录密码
            <input
              autoComplete="current-password"
              type="password"
              required
              name="password"
            />
          </label>
        </>
      ) : (
        <>
          {factor.qr && (
            <>
              <p>
                首次使用，请在手机验证器中扫描二维码并妥善保管。请勿分享二维码。
              </p>
              <img width="200" alt="绑定验证器" src={factor.qr} />
            </>
          )}
          <label>
            六位动态验证码
            <input
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
            />
          </label>
          <button
            type="button"
            onClick={() => {
              set(undefined)
              auth.signOut({ scope: 'local' })
            }}
          >
            返回登录
          </button>
        </>
      )}
      <p role="status">{msg}</p>
      <button className="cv-primary" disabled={busy}>
        {busy ? '验证中…' : factor ? '验证并进入后台' : '登录'}
      </button>
    </form>
  )
}
