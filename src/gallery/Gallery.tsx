import {titleFace} from './titleFace'
import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { places } from '../scene/campus'
import { api, image, tags } from './api'
import Upload from './Upload'
import { managed } from './mode'
import { Access, Enroll } from './Access'
import { db } from '../db'
import CatAlbumLink from '../cats/CatAlbumLink'
import './gallery.css'

const CampusFilm=lazy(()=>import('./CampusFilm'))
function FilmPreview(){
  const [open,setOpen]=useState(false)
  return <details className="cv-film-toggle" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>四季取景 · 展开 3D 校园胶片</summary>
    {open&&<Suspense fallback={<p>正在展开胶片…</p>}><CampusFilm/></Suspense>}
  </details>
}
const nameOf = (id: string) => places.find((p) => p.id === id)?.name
type Row = Record<string, any>
const Context = createContext({
  message: '',
  me: {} as Row,
  version: 0,
  post: async (path: string, data: Row) => false,
  open: (p: Row) => {},
  locate: (id: string) => {},
  author: (id: string) => {},
})
function useData(path: string, version: number) {
  const [data, set] = useState<any>(),
    [error, say] = useState('')
  useEffect(() => {
    set(undefined)
  }, [path])
  useEffect(() => {
    let live = true
    say('')
    if (path)
      api(path)
        .then((d) => {
          if (live) set(d)
        })
        .catch((e) => {
          if (live) say(e.message)
        })
    return () => {
      live = false
    }
  }, [path, version])
  return { data, error }
}
function Tabs({
  items,
  value,
  set,
}: {
  items: string[]
  value: string
  set: (v: string) => void
}) {
  return (
    <div className="cv-row">
      {items.map((t) => (
        <button key={t} aria-pressed={value === t} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
function Actions({ p, note = false }: { p: Row; note?: boolean }) {
  const { me, post } = useContext(Context)
  const key = note ? { note: p.id } : { photo: p.id }
  const own = me.id === p.uid
  return (
    <div className="cv-row">
      <button
        className={p.liked ? 'cv-heart' : ''}
        disabled={own}
        onClick={() => post('like', { ...key, on: !p.liked })}
      >
        {p.liked ? '♥' : '♡'} {p.likes}
      </button>
      {!own && (
        <button
          onClick={() => {
            const reason = prompt('举报原因（如侵犯肖像权或隐私）')
            if (reason) post('report', { ...key, reason })
          }}
        >
          举报
        </button>
      )}
      {own && !note && p.status !== 'hidden' && (
        <button
          onClick={() => {
            const description = prompt(
              '编辑描述，修改后按当前规则重新审核',
              p.description,
            )
            if (description !== null)
              post('edit', {
                ...key,
                description,
                title: prompt('作品标题', p.title) || p.title,
              })
          }}
        >
          编辑
        </button>
      )}
      {own && (
        <button
          onClick={() => confirm('确定永久删除？') && post('remove', key)}
        >
          删除
        </button>
      )}
    </div>
  )
}
function Notes({
  place,
  photo,
  parent,
  mine = false,
}: {
  place?: string
  photo?: string
  parent?: string
  mine?: boolean
}) {
  const { post, version, locate, open } = useContext(Context)
  const [sort, order] = useState('最新'),
    [page, turn] = useState(0),
    [expanded, toggle] = useState('')
  const { data, error } = useData(
    'notes?' +
      new URLSearchParams({
        sort,
        offset: String(page * 12),
        ...(mine
          ? { mine: '1' }
          : parent
            ? { parent }
            : photo
              ? { photo }
              : { place: place! }),
      }),
    version,
  )
  return (
    <div className="cv-notes">
      {!mine && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            if (
              await post('note', {
                place,
                photo,
                parent,
                body: new FormData(form).get('body'),
              })
            ) {
              form.reset()
              turn(0)
              order('最新')
            }
          }}
        >
          <textarea
            name="body"
            required
            maxLength={300}
            placeholder="分享你在这里的校园记忆……"
          />
          <button className="cv-primary">{parent ? '回复' : '发表'}</button>
        </form>
      )}
      {!parent && (
        <Tabs
          items={['最新', '热门']}
          value={sort}
          set={(v) => {
            order(v)
            turn(0)
          }}
        />
      )}
      {error}
      {data?.map((p: Row) => (
        <section key={p.id}>
          <strong>
            {p.avatar} {p.name}
          </strong>{' '}
          <small className="numeric">{new Date(p.time).toLocaleString()}</small>
          <p>
            {p.recipient && '回复 ' + p.recipient + ' · '}
            {p.body}
          </p>
          {parent && (
            <button
              onClick={() => {
                const body = prompt('回复 ' + p.name)
                if (body) post('note', { parent: p.id, photo, place, body })
              }}
            >
              回复
            </button>
          )}
          <Actions p={p} note />
          {mine ? (
            <button
              onClick={() =>
                p.photo
                  ? api('photos?id=' + p.photo).then(
                      (d) => d.items[0] && open(d.items[0]),
                    )
                  : locate(p.place)
              }
            >
              查看原处
            </button>
          ) : (
            !parent && (
              <>
                <button onClick={() => toggle(expanded === p.id ? '' : p.id)}>
                  {expanded === p.id ? '收起' : '回复'} · {p.replies}
                </button>
                {expanded === p.id && (
                  <Notes parent={p.id} photo={photo} place={place} />
                )}
              </>
            )
          )}
        </section>
      ))}
      {!data?.length && !error && <small>还没有留言</small>}
      <Pages page={page} turn={turn} more={data?.length === 12} />
    </div>
  )
}
function Pages({
  page,
  turn,
  more,
}: {
  page: number
  turn: (p: number) => void
  more: boolean
}) {
  return (
    <div className="cv-row">
      {page > 0 && <button onClick={() => turn(page - 1)}>上一页</button>}
      {more && <button onClick={() => turn(page + 1)}>下一页</button>}
    </div>
  )
}
function Card({ p }: { p: Row }) {
  const { open, post, me, locate, author } = useContext(Context)
  return (
    <article className="cv-card">
      <button className="cv-art" onClick={() => open(p)}>
        <img loading="lazy" src={image(p.id)} alt={p.title} />
        <b className={titleFace(p.title)}>{p.title}</b>
      </button>
      <button onClick={() => locate(p.place)}>{nameOf(p.place)}</button>
      <button onClick={() => author(p.uid)}>
        {p.avatar} {p.name}
      </button>
      {p.status === 'approved' ? (
        <div className="cv-row">
          <button
            disabled={me.id === p.uid}
            className={p.liked ? 'cv-heart' : ''}
            onClick={() => post('like', { photo: p.id, on: !p.liked })}
          >
            {p.liked ? '♥' : '♡'} {p.likes}
          </button>
          <button onClick={() => open(p)}>留言 {p.comments}</button>
        </div>
      ) : (
        <small>
          {
            { pending: '待审核', hidden: '已隐藏', rejected: '已退回' }[
              String(p.status)
            ]
          }
        </small>
      )}
    </article>
  )
}
function Viewer({
  initial,
  items,
  close,
}: {
  initial: Row
  items: Row[]
  close: () => void
}) {
  const { message, post, version, locate, author } = useContext(Context)
  const [active, set] = useState(initial)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const { data } = useData(
    active.status === 'approved' ? 'photos?id=' + active.id : '',
    version,
  )
  useEffect(() => {
    if (data?.total === 0) close()
  }, [data])
  const p = data?.items?.[0]?.id === active.id ? data.items[0] : active
  const i = items.findIndex((t) => t.id === p.id)
  const slide = (n: number) => {
    if (i >= 0 && items[i + n]) set(items[i + n])
  }
  const touch = useRef({ x: 0, y: 0, d: 0, t: 0 })
  const [scale, zoom] = useState(1)
  useEffect(() => {
    zoom(1)
    dialog.current!.scrollTop = 0
  }, [active.id])
  const dist = (t: React.TouchList) =>
    Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
  return (
    <dialog
      ref={dialog}
      className="cv-view"
      onCancel={close}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLTextAreaElement) return
        if (e.key === 'ArrowLeft') slide(-1)
        if (e.key === 'ArrowRight') slide(1)
      }}
    >
      <div className="cv-row cv-sticky">
        <button onClick={close}>× 关闭</button>
        <button disabled={i < 1} onClick={() => slide(-1)}>
          上一张
        </button>
        <button
          disabled={i < 0 || i === items.length - 1}
          onClick={() => slide(1)}
        >
          下一张
        </button>
        <button onClick={() => zoom(scale === 1 ? 2 : 1)}>
          {scale === 1 ? '放大' : '还原'}
        </button>
      </div>
      <div
        style={{
          overflow: 'auto',
          touchAction: scale > 1 ? 'pan-x pan-y' : 'pan-y',
        }}
        onTouchStart={(e) => {
          const t = e.touches,
            a = touch.current
          a.x = t[0].clientX
          a.y = t[0].clientY
          a.d = t.length > 1 ? dist(t) / scale : 0
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && touch.current.d)
            zoom(Math.max(1, Math.min(4, dist(e.touches) / touch.current.d)))
        }}
        onTouchEnd={(e) => {
          const a = touch.current,
            t = e.changedTouches[0]
          if (a.d || scale !== 1) return
          const dx = t.clientX - a.x,
            dy = t.clientY - a.y
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy))
            slide(dx < 0 ? 1 : -1)
          else if (Math.hypot(dx, dy) < 10) {
            if (Date.now() - a.t < 320 && !p.liked)
              post('like', { photo: p.id, on: true })
            a.t = Date.now()
          }
        }}
      >
        <img
          style={{
            width: 100 * scale + '%',
            maxWidth: 'none',
            maxHeight: 60 * scale + 'dvh',
            objectFit: 'contain',
          }}
          src={image(p.id, true)}
          alt={p.title}
        />
      </div>
      <div role="status">{message}</div>
      <h2 className={titleFace(p.title)}>{p.title}</h2>
      <button
        onClick={() => {
          close()
          locate(p.place)
        }}
      >
        {nameOf(p.place)} ↗
      </button>
      <button
        onClick={() => {
          close()
          author(p.uid)
        }}
      >
        {p.avatar} {p.name}
      </button>{' '}
      {p.taken}
      <p>{p.description}</p>
      <small>{p.tags}</small>
      {p.catName && <Link to={`/cats?cat=${encodeURIComponent(p.catName)}`}>查看「{p.catName}」的相册 ↗</Link>}
      {p.dogName && <Link to={`/dogs?dog=${encodeURIComponent(p.dogName)}`}>查看「{p.dogName}」的相册 ↗</Link>}
      {p.reason && <p>处理原因 · {p.reason}</p>}
      <Actions p={p} />
      {p.status === 'approved' && <Notes key={p.id} photo={p.id} />}
    </dialog>
  )
}
function Rank() {
  const { version, open, author, locate } = useContext(Context)
  const [kind, choose] = useState('照片'),
    [period, when] = useState('总')
  const { data, error } = useData(
    'rank?kind=' + kind + '&period=' + period,
    version,
  )
  return (
    <section>
      <h2>科大光影榜</h2>
      <Tabs
        items={['照片', '地标', '达人', '夜景', '四季']}
        value={kind}
        set={(k) => {
          choose(k)
          when(k === '四季' ? '春' : '总')
        }}
      />
      <Tabs
        value={period}
        set={when}
        items={
          kind === '四季'
            ? ['春', '夏', '秋', '冬']
            : kind === '夜景'
              ? ['月', '总']
              : kind === '照片'
                ? ['日', '周', '月', '总']
                : ['日', '周', '月', '总']
        }
      />
      <p>
        北京时间，周一开始计周。按期内仍有效的获赞数排序，四季按拍摄季节统计。地标热度按期内发布数、获赞数和去重互动人数加权。同分按编号升序。
      </p>
      {error}
      {data?.length === 0 && '本期暂无作品'}
      {data?.map((e: Row, i: number) => (
        <button
          className="cv-rank"
          key={e.id}
          onClick={() =>
            kind === '地标'
              ? locate(e.id)
              : kind === '达人'
                ? author(e.id)
                : open(e.cover)
          }
        >
          <b>{['🥇', '🥈', '🥉'][i] || i + 1}</b>
          {e.cover && (
            <img width="64" loading="lazy" src={image(e.cover.id)} alt="" />
          )}
          <span>
            {kind === '地标'
              ? nameOf(e.id)
              : kind === '达人'
                ? e.cover.avatar + e.cover.name
                : <span className={titleFace(e.cover.title)}>{e.cover.title}</span>}
            <br />
            <small>
              {['地标', '达人'].includes(kind)
                ? e.count + ' 张 · 共 ' + e.likes + ' 赞'
                : nameOf(e.cover.place) +
                  ' · ' +
                  e.cover.avatar +
                  e.cover.name +
                  ' · 留言 ' +
                  e.cover.comments}
            </small>
          </span>
          <b>{e.score}</b>
        </button>
      ))}
    </section>
  )
}
function Profile() {
  const { me, post, locate } = useContext(Context)
  const n = me.places.length
  return (
    <section>
      <h2>
        {me.avatar} {me.name}
      </h2>
      <p>
        发布 {me.photos} 张 · 收获 {me.likes} 赞 · 点亮 {n}/{places.length} 处
      </p>
      <small>账户 ID · {me.id}</small>
      <form
        className="cv-form"
        onSubmit={(e) => {
          e.preventDefault()
          post('profile', Object.fromEntries(new FormData(e.currentTarget)))
        }}
      >
        <input
          name="avatar"
          aria-label="头像表情"
          defaultValue={me.avatar}
          maxLength={8}
          required
        />
        <input
          name="name"
          aria-label="昵称"
          defaultValue={me.name}
          maxLength={20}
          required
        />
        <input
          name="bio"
          placeholder="个性签名"
          defaultValue={me.bio}
          maxLength={120}
        />
        <button>保存资料</button>
        <button
          type="button"
          onClick={async () => {
            await db?.auth.signOut()
            await post('logout', {})
          }}
        >
          退出登录
        </button>
      </form>
      {managed && !me.isolated && <Enroll />}
    </section>
  )
}
function Personal({ tab }: { tab: string }) {
  const { me, version, post, locate, open } = useContext(Context)
  const [page, turn] = useState(0)
  const { data } = useData(
    tab === '消息通知' ? 'messages?offset=' + page * 50 : '',
    version,
  )
  if (!me.id) return null
  if (tab === '消息通知')
    return (
      <section>
        <button onClick={() => post('read', {})}>全部已读 · {me.unread}</button>
        {data?.map((m: Row) => (
          <p key={m.id}>
            {m.seen ? '' : '🔔 '}
            {m.body} · {new Date(m.created).toLocaleString()}{' '}
            {m.photo && (
              <button
                onClick={() =>
                  api('photos?id=' + m.photo).then(
                    (d) => d.items[0] && open(d.items[0]),
                  )
                }
              >
                作品
              </button>
            )}
          </p>
        ))}
        <Pages page={page} turn={turn} more={data?.length === 50} />
      </section>
    )
  if (tab === '我的成就')
    return (
      <div className="cv-row">
        {me.badges.map((b: Row) => (
          <article key={b.name} className="cv-badge">
            <b>
              {b.date ? '🏅' : '○'} {b.name}
            </b>
            <p>
              当前 {b.value} / {b.need}
            </p>
            <progress value={b.value} max={b.need} />
            <small>
              {b.date
                ? '首次获得 ' + new Date(b.date).toLocaleDateString()
                : '还未获得'}
            </small>
          </article>
        ))}
      </div>
    )
  if (tab === '我的足迹')
    return (
      <section>
        <h3>探索进度 {Math.round((100 * me.places.length) / me.total)}%</h3>
        <div className="cv-row">
          {places.map((p) => {
            const f = me.footprints.find((a: Row) => a.place === p.id)
            return (
              <button
                key={p.id}
                aria-pressed={!!f}
                onClick={() => locate(p.id)}
              >
                {f ? '✦ ' : '○ '}
                {p.name} {f && new Date(f.first).toLocaleDateString()}
              </button>
            )
          })}
        </div>
      </section>
    )
  return null
}

export default function Gallery({
  place = '',
  children,
  initial = '',
  focus,
  account = false,
  preview = '',
}: {
  place?: string
  children?: ReactNode
  initial?: string
  focus?: (id: string) => void
  account?: boolean
  preview?: string
}) {
  const navigate = useNavigate()
  const [tab, choose] = useState(
    initial ||
      (managed && account
        ? '推荐'
        : place
          ? '地标介绍'
          : account
            ? '我的作品'
            : '推荐'),
  )
  const [page, turn] = useState(0),
    [sort, order] = useState('推荐'),
    [version, refresh] = useState(0)
  const [msg, say] = useState(''),
    [active, open] = useState<Row | null>(null),
    [author, setAuthor] = useState('')
  const [filter, change] = useState<Row>({}),
    [upload, toggle] = useState(false)
  const pending = useRef(false)
  const { data: me = {}, error } = useData('me', version)
  const renew = () => refresh((v) => v + 1)
  useEffect(() => {
    const update = () => {
      if (!document.hidden) renew()
    }
    window.addEventListener('cv-session', update)
    window.addEventListener('focus', update)
    const timer = setInterval(update, 30000)
    return () => {
      window.removeEventListener('cv-session', update)
      clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])
  useEffect(() => {
    if (preview)
      api('photos?id=' + preview)
        .then((d) => open(d.items[0]))
        .catch((e) => say(e.message))
  }, [preview])
  useEffect(() => {
    if (!db || me.id || !me.email) return
    db.auth.getSession().then(({ data }) => {
      if (data.session)
        api('auth', { access: data.session.access_token })
          .then(renew)
          .catch((e) => say(e.message))
    })
  }, [me.email, me.id])
  const mode =
    (
      {
        我的作品: 'mine',
        我的点赞: 'liked',

        精选: 'featured',
      } as Row
    )[tab] || ''
  const intro = tab === '地标介绍'
  const list = ![
    '校园点评',
    '我的评论',
    '排行榜',
    '我的足迹',
    '我的成就',
    '消息通知',
    '账户设置',
  ].includes(tab)
  const { data, error: problem } = useData(
    list
      ? 'photos?' +
          new URLSearchParams({
            ...filter,
            place: place || filter.place || '',
            offset: String(page * 16),
            author,
            sort,
            mode,
          })
      : '',
    version,
  )
  function select(v: string) {
    choose(v)
    turn(0)
    setAuthor('')
    say('')
    toggle(false)
    change(
      ['夜景', '毕业季'].includes(v)
        ? { tag: v }
        : v === '校园四季'
          ? { season: '春' }
          : {},
    )
    order(['最新', '热门'].includes(v) ? v : '推荐')
  }
  async function post(path: string, body: Row) {
    if (pending.current) return false
    if (!me.id && path !== 'auth') {
      if (managed) window.dispatchEvent(new Event('cv-login'))
      say('请先登录')
      return false
    }
    pending.current = true
    try {
      const result = await api(path, body)
      if (['remove', 'moderate', 'edit', 'logout'].includes(path)) open(null)
      if (path === 'logout') {
        select('推荐')
        window.dispatchEvent(new Event('cv-session'))
      }
      if (path === 'auth' && account && !upload) select('我的作品')
      say(
        path === 'report'
          ? '已收到举报'
          : path === 'profile'
            ? '资料已保存'
            : result.status === 'pending'
              ? '修改已送审'
              : '',
      )
      renew()
      return true
    } catch (e) {
      if (managed && String(e).includes('登录'))
        window.dispatchEvent(new Event('cv-login'))
      say(String(e))
      renew()
      return false
    } finally {
      pending.current = false
    }
  }
  function locate(id: string) {
    if (focus) focus(id)
    else navigate('/map?place=' + encodeURIComponent(id))
  }
  const items = data?.items || []
  const filterBy = (key: string, v: string) => {
    turn(0)
    change({ ...filter, [key]: v })
  }
  let night = false
  try {
    night = !place && localStorage.getItem('campus-night') === '1'
  } catch {}
  return (
    <Context.Provider
      value={{
        message: msg,
        me,
        post,
        version,
        open,
        locate,
        author: (id) => {
          select('公开作品')
          setAuthor(id)
        },
      }}
    >
      <div className={place ? 'cv' : 'cv photo-page'} data-dark={night}>
        {!place && (
          <>
            <div className="eyebrow">CAMPUSVERSE · 校园相册</div>
            <h1>{account ? '个人中心' : '科大光影'}</h1>
            {!account && <><FilmPreview/><CatAlbumLink/></>}
            {me.id && managed && (
              <p>
                {me.avatar} {me.name} · 发布 {me.photos} 张 · {me.likes} 赞 ·{' '}
                {me.places.length} 处足迹 · {me.unread} 条未读消息 ·{' '}
                {me.badges.filter((x: Row) => x.date).length} 枚徽章 · 注册于{' '}
                {new Date(me.created_at).toLocaleDateString()}
              </p>
            )}
            {me.id && ((account && !managed) || tab === '账户设置') && (
              <Profile />
            )}
          </>
        )}
        <Tabs
          items={
            place
              ? ['地标介绍', '光影相册', '校园点评']
              : [
                  '推荐',
                  '最新',
                  '热门',
                  '夜景',
                  '校园四季',
                  '毕业季',
                  '精选',
                  '排行榜',
                  ...(me.id ? ['我的作品', '我的点赞', '我的评论'] : []),
                  ...(me.id && managed
                    ? ['我的足迹', '我的成就', '消息通知', '账户设置']
                    : []),
                ]
          }
          value={tab}
          set={select}
        />
        {intro && children}
        {author && data?.author && (
          <article className="cv-case">
            <h2 className="user-name">
              {data.author.avatar} {data.author.nickname}
            </h2>
            <p>{data.author.bio}</p>
            <small>
              {data.total} 张公开作品 · {data.totalLikes} 赞
            </small>
          </article>
        )}
        <div role="status">{error || problem || msg}</div>
        {active && (
          <Viewer initial={active} items={items} close={() => open(null)} />
        )}
        {!intro && !me.id && !error && (
          <>
            {managed ? (
              account ? (
                <Access done={renew} />
              ) : (
                <button
                  onClick={() => window.dispatchEvent(new Event('cv-login'))}
                >
                  登录或注册
                </button>
              )
            ) : me.email ? (
              <Link to="/account">邮箱登录</Link>
            ) : (
              <details open={account || upload}>
                <summary>登录 / 注册后参与互动</summary>
                <form
                  className="cv-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    post('auth', {
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                      register:
                        (e.nativeEvent as SubmitEvent).submitter?.id ===
                        'register',
                    })
                  }}
                >
                  <input
                    name="login"
                    placeholder="用户名（至少3个字符）"
                    minLength={3}
                    required
                  />
                  <input
                    type="password"
                    name="password"
                    placeholder="密码（至少10位）"
                    minLength={10}
                    required
                  />
                  <button>登录</button>
                  <button id="register">注册</button>
                </form>
              </details>
            )}
          </>
        )}
        {!place && me.id && (
          <Link to={account ? '/photos' : '/account'}>
            {account ? '浏览校园相册' : '我的主页与足迹 ↗'}
          </Link>
        )}
        {place && <Link to="/photos">全校光影广场 ↗</Link>}
        {list && (
          <>
            <div className="cv-row">
              <button
                className="cv-primary"
                onClick={() => {
                  if (intro) choose('光影相册')
                  if (managed && !me.id)
                    window.dispatchEvent(new Event('cv-login'))
                  toggle(!upload)
                }}
              >
                {upload ? '收起上传' : '📷 上传我的照片'}
              </button>
              {intro && (
                <button onClick={() => select('光影相册')}>查看全部照片</button>
              )}
            </div>
            {upload && me.id && (
              <Upload
                place={place}
                done={(s) => {
                  toggle(false)
                  say(s)
                  renew()
                }}
              />
            )}
            {!intro && (
              <>
                <div className="cv-row">
                  {!place && (
                    <>
                      <input
                        type="search"
                        list="cv-options"
                        placeholder="搜索地标"
                        key={tab}
                        onChange={(e) =>
                          filterBy(
                            'place',
                            e.target.value
                              ? places.find((p) => p.name === e.target.value)
                                  ?.id || '_'
                              : '',
                          )
                        }
                      />
                      <datalist id="cv-options">
                        {places.map((p) => (
                          <option key={p.id}>{p.name}</option>
                        ))}
                      </datalist>
                    </>
                  )}
                  <select
                    aria-label="排序"
                    value={sort}
                    onChange={(e) => {
                      order(e.target.value)
                      turn(0)
                    }}
                  >
                    {['推荐', '最新', '热门', '评论', '本周'].map((v, i) => (
                      <option key={v} value={v}>
                        {
                          [
                            '推荐',
                            '最新上传',
                            '最多点赞',
                            '最多评论',
                            '本周热门',
                          ][i]
                        }
                      </option>
                    ))}
                  </select>
                  <select
                    value={filter.tag || ''}
                    onChange={(e) => filterBy('tag', e.target.value)}
                  >
                    <option value="">全部标签</option>
                    {tags.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    aria-label="拍摄年份"
                    placeholder="拍摄年份"
                    min={1800}
                    max={new Date().getFullYear()}
                    value={filter.year || ''}
                    onChange={(e) => filterBy('year', e.target.value)}
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="最低赞数"
                    value={filter.min || ''}
                    onChange={(e) => filterBy('min', e.target.value)}
                  />
                </div>
                <Tabs
                  items={['四季', '春', '夏', '秋', '冬']}
                  value={filter.season || '四季'}
                  set={(s) => filterBy('season', s === '四季' ? '' : s)}
                />
                {author && (
                  <button onClick={() => select(place ? '光影相册' : '推荐')}>
                    × {items[0]?.name} 的公开作品
                  </button>
                )}
              </>
            )}
            {data && (
              <>
                <p>
                  已收录 {data.total} 张校园照片 · {data.totalLikes} 赞{' '}
                  {place ? '· ' + data.reviews + ' 点评' : ''}
                </p>
                {data.total === 0 && (
                  <p>
                    {place
                      ? '这里还没有人留下照片，成为第一个记录它的人吧！'
                      : '暂无符合条件的照片'}
                  </p>
                )}
                <div className="cv-grid">
                  {items.slice(0, intro ? 4 : 16).map((p: Row) => (
                    <Card key={p.id} p={p} />
                  ))}
                </div>
                {!intro && (
                  <Pages
                    page={page}
                    turn={turn}
                    more={(page + 1) * 16 < data.total}
                  />
                )}
              </>
            )}
          </>
        )}
        {tab === '排行榜' && <Rank />}
        {tab === '校园点评' && <Notes place={place} />}
        {tab === '我的评论' && <Notes mine />}
        {managed && me.id && <Personal tab={tab} />}
      </div>
    </Context.Provider>
  )
}
