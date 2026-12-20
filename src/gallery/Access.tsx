import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import './gallery.css'
import './community.css'
export function Access({
  staff = false,
  done,
}: {
  staff?: boolean
  done: () => void
}) {
  const [local, setLocal] = useState(false)
  useEffect(() => {
    if (!staff)
      api('me')
        .then((x) => setLocal(!!x.isolated))
        .catch(() => {})
  }, [staff])
  const [mode, switchTo] = useState('login'),
    [email, address] = useState(''),
    [message, say] = useState(''),
    [busy, lock] = useState(false)
  const reg = mode === 'register',
    password = !['verify', 'forgot'].includes(mode)
  return (
    <form
      className="cv-form cv-access"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const body = Object.fromEntries(new FormData(e.currentTarget))
        if ((reg || mode === 'reset') && body.confirm !== body.password)
          return say('两次输入的密码不一致')
        lock(true)
        say('')
        try {
          const result = await api(staff ? 'review/auth' : 'auth', {
            ...body,
            action: mode,
          })
          if (result.sent) {
            switchTo(reg ? 'verify' : 'reset')
            say('请查看邮箱中的验证码。如已注册，请直接登录。')
          } else {
            window.dispatchEvent(new Event('cv-session'))
            done()
          }
        } catch (e) {
          say(String(e))
        } finally {
          lock(false)
        }
      }}
    >
      <h2>
        {staff
          ? '审核员登录'
          : (
              {
                register: '创建校园账号',
                verify: '验证邮箱',
                reset: '设置新密码',
                forgot: '找回密码',
                login: '欢迎回来',
              } as Record<string, string>
            )[mode]}
      </h2>
      {local && (
        <p>
          本地测试 · 请用昵称@example.test
          注册。请勿输入真实邮箱密码。此处不发送邮件。
        </p>
      )}
      {reg && (
        <label>
          昵称
          <input required name="name" maxLength={20} />
        </label>
      )}
      <label>
        邮箱地址
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => address(e.target.value)}
        />
      </label>
      {['verify', 'reset'].includes(mode) && (
        <label>
          邮箱验证码
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        </label>
      )}
      {password && (
        <label>
          密码
          <input
            type="password"
            required
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            name="password"
            minLength={mode === 'login' ? 1 : 10}
            maxLength={128}
            placeholder={
              mode === 'login' ? '请输入密码' : '至少 10 位，包含字母和数字'
            }
          />
        </label>
      )}
      {(reg || mode === 'reset') && (
        <label>
          确认密码
          <input
            required
            name="confirm"
            type="password"
            autoComplete="new-password"
          />
        </label>
      )}
      {(mode === 'login' || mode === 'reset') && (
        <details open={staff}>
          <summary>动态验证器</summary>
          <input
            aria-label="动态验证码"
            name="totp"
            inputMode="numeric"
            placeholder="已绑定时填写六位动态码"
          />
        </details>
      )}
      {reg && (
        <>
          <details>
            <summary>用户协议与隐私政策</summary>
            <p>
              请仅发布有授权的校园作品，尊重他人肖像与隐私。邮箱用于身份验证与找回密码。昵称、头像、公开作品和留言对访客可见。待审照片仅供本人和审核人员查看。系统保存互动、审核记录和限流所需的网络标识摘要，不采集
              GPS。可在个人中心修改资料或删除作品。
            </p>
          </details>
          <label>
            <input required type="checkbox" name="agree" />{' '}
            我同意用户协议及隐私政策
          </label>
        </>
      )}
      <p role="status">{message}</p>
      <button disabled={busy} className="cv-primary">
        {busy
          ? '提交中…'
          : reg
            ? '注册'
            : mode === 'login'
              ? '登录'
              : mode === 'forgot'
                ? '发送验证码'
                : '确认'}
      </button>
      {!staff && (
        <div className="cv-row">
          {Object.entries({
            login: '返回登录',
            register: '注册账号',
            forgot: '忘记密码',
            verify: '已有验证码',
          }).map(
            ([k, v]) =>
              mode !== k &&
              (!local || ['login', 'register'].includes(k)) && (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    say('')
                    switchTo(k)
                  }}
                >
                  {v}
                </button>
              ),
          )}
        </div>
      )}
    </form>
  )
}
export function Entry({ map = false }: { map?: boolean }) {
  const [me, set] = useState<any>({}),
    [show, open] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const update = () =>
      api('me')
        .then(set)
        .catch(() => set({}))
    const login = () => open(true)
    update()
    window.addEventListener('cv-login', login)
    window.addEventListener('cv-session', update)
    window.addEventListener('focus', update)
    return () => {
      window.removeEventListener('cv-login', login)
      window.removeEventListener('cv-session', update)
      window.removeEventListener('focus', update)
    }
  }, [])
  useEffect(() => {
    if (show) dialog.current?.showModal()
  }, [show])
  return (
    <>
      {map && (
        <button
          title="个人中心"
          aria-label="个人中心"
          onClick={() => (me.id ? (location.hash = '/account') : open(true))}
        >
          {me.avatar || '👤'}
        </button>
      )}
      {show && (
        <dialog className="cv cv-auth" ref={dialog} onClose={() => open(false)}>
          <button style={{ float: 'right' }} onClick={() => open(false)}>
            关闭
          </button>
          <Access done={() => open(false)} />
        </dialog>
      )}
    </>
  )
}
export function Enroll() {
  const [factor, set] = useState<any>(),
    [msg, say] = useState('')
  return (
    <details>
      <summary>账户安全 · 绑定动态验证器</summary>
      <form
        className="cv-form"
        method="post"
        onSubmit={async (e) => {
          e.preventDefault()
          const body = Object.fromEntries(new FormData(e.currentTarget))
          try {
            const result = await api('factor', { ...body, factor: factor?.id })
            set(result.id ? result : null)
            say(
              result.id
                ? '在验证器中扫描此二维码，输入六位码。'
                : '已绑定，下次登录请填写动态码',
            )
          } catch (e) {
            say(String(e))
          }
        }}
      >
        <input required name="email" type="email" placeholder="再次确认邮箱" />
        <input
          required
          name="password"
          type="password"
          placeholder="当前密码"
        />
        {factor && (
          <>
            <img src={factor.qr} width={192} alt="绑定二维码" />
            <input required name="code" placeholder="六位动态码" />
          </>
        )}
        <button>{factor ? '验证绑定' : '生成二维码'}</button>
        <p>{msg}</p>
      </form>
    </details>
  )
}
