import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { places } from '../scene/campus'
import { Access } from './Access'
import { api as nodeApi } from './api'
import { lazy, Suspense } from 'react'
const pages = location.hostname.endsWith('.github.io')
const api = pages
  ? async (path: string, body?: unknown) =>
      (await import('./PagesStaff')).pagesApi(path, body)
  : nodeApi
const StaffLogin = lazy(() =>
  import('./PagesStaff').then((m) => ({ default: m.StaffLogin })),
)
const StaffImage = lazy(() =>
  import('./PagesStaff').then((m) => ({ default: m.StaffImage })),
)
type Row = Record<string, any>
const states: Row = {
  pending: '待审核',
  approved: '已通过',
  rejected: '未通过',
  hidden: '已下架',
}
const reasons = [
  '与校园主题无关',
  '图片内容不合适',
  '图片过于模糊',
  '重复上传',
  '存在个人隐私问题',
  '涉嫌侵犯他人作品权益',
  '所属地标选择错误',
  '其他原因',
]
export default function Review() {
  const nav = useNavigate(),
    login = useLocation().pathname === '/review/login'
  const [desk, set] = useState<Row>(),
    [tab, choose] = useState('desk'),
    [filter, change] = useState({ place: '', status: 'pending', date: '' }),
    [offset, page] = useState(0)
  const [data, fill] = useState<any>(),
    [msg, say] = useState(''),
    [tick, update] = useState(0),
    [large, open] = useState(''),
    [busy, lock] = useState(false)
  useEffect(() => {
    if (login) {
      set(undefined)
      fill(undefined)
      return
    }
    let live = true
    async function load() {
      try {
        const result = await api(
          'review/desk?' +
            new URLSearchParams({ ...filter, offset: String(offset) }),
        )
        const extra =
          tab === 'desk'
            ? null
            : await api('review/' + tab + '?offset=' + offset)
        if (live) {
          set(result)
          fill(extra)
        }
      } catch (e) {
        if (live) {
          say(String(e))
          set(undefined)
          fill(undefined)
          nav('/review/login', { replace: true })
        }
      }
    }
    load()
    const t = setInterval(load, 15000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [tab, filter, tick, offset, login])
  async function send(path: string, b: Row) {
    if (busy) return
    lock(true)
    try {
      await api('review/' + path, b)
      say('已处理')
      open('')
    } catch (e) {
      say(String(e))
    } finally {
      lock(false)
      update((x) => x + 1)
    }
  }
  function reset(k: string) {
    fill(undefined)
    choose(k)
    page(0)
    say('')
  }
  return (
    <main className="cv photo-page cv-desk">
      <small>CAMPUSVERSE · 内容管理</small>
      <h1>科大光影 · 审核中心</h1>
      <p role="status">{msg}</p>
      {login && pages ? (
        <Suspense>
          <StaffLogin
            done={() => {
              reset('desk')
              nav('/review/dashboard', { replace: true })
            }}
          />
        </Suspense>
      ) : login ? (
        <Access
          staff
          done={() => {
            reset('desk')
            nav('/review/dashboard', { replace: true })
          }}
        />
      ) : !desk ? (
        <p>正在验证访问权限…</p>
      ) : (
        <>
          <div className="cv-row">
            {Object.entries({
              added: '今日新增',
              pending: '待审核',
              approved: '今日通过',
              rejected: '今日拒绝',
              reports: '待处理举报',
              published: '已发布',
              users: '注册用户',
            }).map(
              ([k, v]) =>
                desk[k] != null && (
                  <span className="cv-badge" key={k}>
                    {v} <b>{desk[k]}</b>
                  </span>
                ),
            )}
          </div>
          <div className="cv-row">
            {Object.entries({
              desk: '照片队列',
              reports: '举报处理',
              log: '审核日志',
              ...(desk.role === 'admin' ? { admin: '用户与规则' } : {}),
            }).map(([k, v]) => (
              <button aria-pressed={tab === k} key={k} onClick={() => reset(k)}>
                {v}
              </button>
            ))}
            <button onClick={() => update((x) => x + 1)}>刷新</button>
            <button
              onClick={() =>
                api('review/logout', {}).finally(() => nav('/review/login'))
              }
            >
              退出
            </button>
          </div>
          {tab === 'desk' && (
            <>
              <div className="cv-row">
                <select
                  aria-label="状态"
                  value={filter.status}
                  onChange={(e) => {
                    change({ ...filter, status: e.target.value })
                    page(0)
                  }}
                >
                  {Object.keys(states).map((k) => (
                    <option value={k} key={k}>
                      {states[k]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="地标"
                  value={filter.place}
                  onChange={(e) => {
                    change({ ...filter, place: e.target.value })
                    page(0)
                  }}
                >
                  <option value="">所有地标</option>
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="上传日期"
                  value={filter.date}
                  onChange={(e) => {
                    change({ ...filter, date: e.target.value })
                    page(0)
                  }}
                />
              </div>
              {!desk.items.length && <p>当前筛选条件下暂无照片</p>}
              {desk.items.map((p: Row) => (
                <article className="cv-case" key={p.id}>
                  <button onClick={() => open(large === p.id ? '' : p.id)}>
                    {pages ? (
                      <Suspense>
                        <StaffImage
                          width={large === p.id ? 900 : 240}
                          path={large === p.id ? p.image_path : p.thumb_path}
                          alt={p.title}
                        />
                      </Suspense>
                    ) : (
                      <img
                        loading="lazy"
                        width={large === p.id ? 900 : 240}
                        alt={p.title}
                        src={
                          '/api/review/image/' +
                          p.id +
                          (large === p.id ? '?large=1' : '')
                        }
                      />
                    )}
                  </button>
                  <h3>
                    {p.title} · {states[p.status]}
                  </h3>
                  {p.catName && <p>校园猫咪 · {p.catName}</p>}
                  {p.dogName && <p>校园小狗 · {p.dogName}</p>}
                  <p>
                    {p.name} · {places.find((x) => x.id === p.place)?.name} ·{' '}
                    {new Date(p.time).toLocaleString()}
                  </p>
                  <p>
                    {p.description} {p.reason}
                  </p>
                  {p.status === 'approved' && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        send('feature', { photo: p.id, revision: p.revision })
                      }
                    >
                      {p.featured ? '取消精选' : '设为精选'}
                    </button>
                  )}
                  <form
                    className="cv-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const action = (
                        (e.nativeEvent as SubmitEvent)
                          .submitter as HTMLButtonElement
                      ).value
                      const reason = String(
                        new FormData(e.currentTarget).get('reason'),
                      ).trim()
                      if (!action || (!reason && action !== 'approved'))
                        return say('请填写原因')
                      send('decision', {
                        photo: p.id,
                        action,
                        reason,
                        revision: p.revision,
                      })
                    }}
                  >
                    <input
                      list="reasons"
                      name="reason"
                      placeholder="选择原因或填写自定义意见"
                      maxLength={240}
                    />
                    <div className="cv-row">
                      {Object.entries({
                        approved: '通过',
                        rejected: '拒绝发布',
                        hidden: '下架',
                      }).map(
                        ([k, v]) =>
                          p.status !== k && (
                            <button
                              disabled={busy}
                              key={k}
                              value={k}
                              className={k === 'approved' ? 'cv-primary' : ''}
                            >
                              {v}
                            </button>
                          ),
                      )}
                    </div>
                  </form>
                </article>
              ))}
              <datalist id="reasons">
                {reasons.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </datalist>
            </>
          )}
          {tab === 'reports' &&
            data?.map((item: Row) => (
              <article key={item.id} className="cv-case">
                {item.photo_id &&
                  (pages ? (
                    <Suspense>
                      <StaffImage
                        width={240}
                        path={item.thumb_path}
                        alt="举报照片"
                      />
                    </Suspense>
                  ) : (
                    <img
                      width={240}
                      src={'/api/review/image/' + item.photo_id}
                    />
                  ))}
                <h3>{item.title || item.body}</h3>
                <p>{item.reason}</p>
                {Object.entries({
                  dismiss: '忽略',
                  hide: '隐藏',
                  ...(item.comment_id ? { delete: '删除评论' } : {}),
                  ...(!item.escalation ? { escalate: '提交管理员' } : {}),
                }).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() =>
                      send('resolve', {
                        action: k,
                        id: item.id,
                        revision: item.revision,
                        reason: item.reason,
                      })
                    }
                  >
                    {v}
                  </button>
                ))}
              </article>
            ))}
          {tab === 'log' &&
            data?.map((x: Row) => (
              <p key={x.id}>
                {new Date(x.created).toLocaleString()} · {x.actor} · {x.target}{' '}
                · {x.before_state} → {x.action} {x.reason}
              </p>
            ))}
          {tab === 'admin' && data && (
            <>
              {data.members.map((m: Row) => (
                <p key={m.id}>
                  {m.nickname} · {m.id} · {m.role}
                  {m.role !== 'admin' && (
                    <>
                      <button
                        onClick={() =>
                          send('admin', {
                            action: m.role === 'user' ? 'grant' : 'revoke',
                            uid: m.id,
                          })
                        }
                      >
                        {m.role === 'user' ? '授予审核' : '取消审核'}
                      </button>
                      <button
                        onClick={() =>
                          send('admin', {
                            action: m.suspended ? 'restore' : 'suspend',
                            uid: m.id,
                          })
                        }
                      >
                        {m.suspended ? '恢复' : '停用'}
                      </button>
                    </>
                  )}
                </p>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  send('admin', {
                    action: 'config',
                    weights: f.getAll('weight').map(Number),
                    goals: [...f.getAll('goal').map(Number), 1],
                  })
                }}
              >
                <h3>热度权重与徽章门槛</h3>
                {[
                  ...['发布', '点赞', '互动人数'],
                  ...data.rules.slice(0, -1).map((r: any[]) => r[0]),
                ].map((name, i) => (
                  <label key={name}>
                    {name}
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      required
                      name={i < 3 ? 'weight' : 'goal'}
                      defaultValue={
                        i < 3 ? data.weights[i] : data.rules[i - 3][2]
                      }
                    />
                  </label>
                ))}
                <button>保存规则</button>
              </form>
            </>
          )}
          {offset > 0 && <button onClick={() => page(0)}>第一页</button>}
          {((tab === 'desk' && desk.items.length === 16) ||
            (tab === 'log' && data?.length === 100) ||
            (tab === 'admin' && data?.members.length === 100)) && (
            <button onClick={() => page(offset + (tab === 'desk' ? 16 : 100))}>
              下一页
            </button>
          )}
        </>
      )}
    </main>
  )
}
