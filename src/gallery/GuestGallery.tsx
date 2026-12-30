import {titleFace} from './titleFace'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { places } from '../scene/campus'
import CatAlbumLink from '../cats/CatAlbumLink'
import PetNameField from '../cats/PetNameField'
import { petNameOf, nameHint, pets, species, type Species } from '../cats/names'
import {
  useGuest,
  profile,
  endGuest,
  startGuest,
  footprints,
  badges,
  hold,
  release,
  publish,
  remove,
  like,
  comment,
  erase,
  type Item,
} from './guest'
import './gallery.css'
import './community.css'
import './guest.css'

const nameOf = (id: string) => places.find((p) => p.id === id)?.name ?? id
const author = (mine: boolean, user: { name: string; avatar: string }) =>
  mine ? user.avatar + ' ' + user.name : '🌿 小叶 · 示例'
function Composer({
  place,
  post,
  edit,
  close,
}: {
  place?: string
  post: boolean
  edit?: Item
  close: () => void
}) {
  const [url, set] = useState(edit?.url || ''),
    [tagged, setTagged] = useState<Species>(),
    [valid, ready] = useState(!!edit?.url),
    [error, say] = useState('')
  const draft = useRef('')
  useEffect(() => () => release(draft.current), [])
  return (
    <form
      autoComplete="off"
      className="cv-form cv-case"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const field = (key: string) => String(data.get(key) ?? '').trim()
        if (!field('title') || (post && !field('text')))
          return say('请补全内容')
        if ((!post || url) && !valid) return say('请选择可以预览的图片')
        const name = tagged ? petNameOf(field(pets[tagged].field)) : undefined
        if (tagged && !name) return say(nameHint(tagged))
        publish(
          {
            kind: post ? 'post' : 'photo',
            ...(tagged && { [pets[tagged].field]: name }),
            place: place || field('place'),
            title: field('title'),
            text: field('text'),
            url,
          },
          edit?.id,
        )
        draft.current = ''
        close()
      }}
    >
      <label>
        {post ? '添加图片' : '选择照片'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            e.target.value = ''
            release(draft.current)
            draft.current = ''
            ready(false)
            set('')
            say('')
            if (
              !/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) ||
              f.size > 15 * 1024 * 1024
            )
              return say(
                '请选择 15 MB 以内的 JPG、PNG、WebP 或可预览的 HEIC 图片',
              )
            draft.current = hold(f)
            set(draft.current)
          }}
        />
      </label>
      {url && (
        <>
          <img
            key={url}
            src={url}
            alt="本地预览"
            onLoad={() => ready(true)}
            onError={() => {
              ready(false)
              say('图片无法显示，请转为 JPG 后重试')
            }}
          />
          <button
            type="button"
            onClick={() => {
              release(draft.current)
              draft.current = ''
              set('')
              ready(false)
              say('')
            }}
          >
            移除图片
          </button>
        </>
      )}
      <input
        required
        name="title"
        placeholder={post ? '帖子标题' : '照片标题'}
        maxLength={60}
        defaultValue={edit?.title}
      />
      {!post && species.map(kind => <label key={kind}><input type="checkbox" name={kind} checked={tagged === kind}
        onChange={e => setTagged(e.target.checked ? kind : undefined)}/> 同步到{pets[kind].tag}体验相册</label>)}
      {tagged && <PetNameField kind={tagged}/>}
      <textarea
        autoComplete="off"
        required={post}
        name="text"
        placeholder={post ? '帖子正文' : '照片描述'}
        maxLength={2000}
        defaultValue={edit?.text}
      />
      {place ? (
        <strong>📍 {nameOf(place)}</strong>
      ) : (
        <label>
          {post ? '帖子分类' : '所属地标'}
          <select
            name="place"
            defaultValue={edit?.place ?? (post ? '校园生活' : 'minghu')}
          >
            {post
              ? ['校园生活', '摄影交流', '求助问答', '毕业季'].map((t) => (
                  <option key={t}>{t}</option>
                ))
              : places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
          </select>
        </label>
      )}
      {error && <small role="alert">{error}</small>}
      <div className="cv-row">
        <button className="cv-primary" disabled={!!url && !valid}>
          {edit ? '保存修改' : post ? '发布帖子' : '发布照片'}
        </button>
        <button type="button" onClick={close}>
          取消
        </button>
      </div>
    </form>
  )
}
function Card({
  item: i,
  rank,
  expanded,
}: {
  item: Item
  rank?: number
  expanded: boolean
}) {
  const user = useGuest()!
  const [editing, edit] = useState(false),
    [show, toggle] = useState(expanded),
    [reply, to] = useState<number>(),
    [text, type] = useState('')
  const viewer = useRef<HTMLDialogElement>(null)
  const target = i.notes.find((n) => n.id === reply)
  if (editing) return <Composer edit={i} post close={() => edit(false)} />
  return (
    <article className="guest-card">
      {rank && <strong>第 {rank} 名</strong>}
      {i.url && (
        <>
          <button
            className="guest-image"
            onClick={() => viewer.current?.showModal()}
          >
            <img loading="lazy" src={i.url} alt={i.title} />
          </button>
          <dialog
            className="cv-auth guest-view"
            ref={viewer}
            onClick={() => viewer.current?.close()}
          >
            <button>关闭大图</button>
            <img loading="lazy" src={i.url} alt={i.title} />
          </dialog>
        </>
      )}
      <h3 className={i.kind === "photo" ? titleFace(i.title) : "user-name"}>{i.title}</h3>
      {i.catName && <Link to="/cats">校园猫咪 · {i.catName}</Link>}
      {i.dogName && <Link to="/dogs">校园小狗 · {i.dogName}</Link>}
      <small>
        {author(i.mine, user)} ·{' '}
        {i.kind === 'post' ? (
          i.place
        ) : (
          <Link to={'/map?place=' + i.place}>{nameOf(i.place)}</Link>
        )}
      </small>
      <p>{i.text}</p>
      <div className="cv-row">
        <button
          aria-pressed={i.liked}
          className={i.liked ? 'cv-heart' : ''}
          onClick={() => like(i.id)}
        >
          {i.liked ? '♥' : '♡'} {Number(i.liked)}
        </button>
        <button onClick={() => toggle(!show)}>评论 {i.notes.length}</button>
        {i.mine && (
          <>
            {i.kind === 'post' && (
              <button onClick={() => edit(true)}>编辑</button>
            )}
            <button
              onClick={() => {
                if (confirm('确定删除这条内容和相关评论吗？')) remove(i)
              }}
            >
              删除
            </button>
          </>
        )}
      </div>
      {show && (
        <>
          <section>
            {i.notes.map((n) => {
              const parent = i.notes.find((p) => p.id === n.reply)
              return (
                <div key={n.id}>
                  <b>{author(n.mine, user)}</b>
                  {parent && ' 回复 ' + author(parent.mine, user)}
                  <p>{n.text}</p>
                  <button onClick={() => to(n.id)}>回复</button>
                  {n.mine && (
                    <button onClick={() => erase(i.id, n.id)}>删除评论</button>
                  )}
                </div>
              )
            })}
          </section>
          {target && (
            <button onClick={() => to(undefined)}>
              回复 {author(target.mine, user)} ×
            </button>
          )}
          <textarea
            autoComplete="off"
            placeholder="分享你在这里的校园记忆……"
            maxLength={300}
            value={text}
            onChange={(e) => type(e.target.value)}
          />
          <button
            disabled={!text.trim()}
            onClick={() => {
              comment(i.id, text, target?.id)
              type('')
              to(undefined)
            }}
          >
            {target ? '发送回复' : '发表评论'}
          </button>
        </>
      )}
    </article>
  )
}
function Personal() {
  const user = useGuest()!
  function leave(action: string) {
    if (!confirm('退出后，本次体验上传的照片及互动记录将自动清除，是否继续？'))
      return
    if (action === '重新体验') return startGuest()
    endGuest()
    if (action === '正式登录') window.dispatchEvent(new Event('cv-login'))
  }
  return (
    <>
      <h2 className="user-name">
        {author(true, user)} <small className="guest-label">游客</small>
      </h2>
      <details>
        <summary>修改昵称和头像</summary>
        <form
          className="cv-row"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            profile(String(data.get('nickname')), String(data.get('avatar')))
            e.currentTarget.closest('details')!.open = false
          }}
        >
          <select name="avatar" aria-label="头像" defaultValue={user.avatar}>
            {['🐱', '🐼', '🦊', '🌸', '🍀', '🐳'].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <input
            required
            pattern=".*\S.*"
            name="nickname"
            aria-label="昵称"
            maxLength={20}
            defaultValue={user.name}
          />
          <button>保存资料</button>
        </form>
      </details>
      <div className="cv-row">
        {['退出游客模式', '正式登录', '重新体验'].map((a) => (
          <button key={a} onClick={() => leave(a)}>
            {a}
          </button>
        ))}
      </div>
    </>
  )
}
export default function GuestGallery({
  place,
  account,
  children,
  initial,
}: {
  place?: string
  account?: boolean
  children?: ReactNode
  initial?: string
  preview?: string
  focus?: (id: string) => void
}) {
  const user = useGuest()
  const tabs = place
    ? ['地标介绍', '光影相册', '校园点评']
    : account
      ? ['我的作品', '我的帖子', '我的点赞', '我的评论', '足迹与成就']
      : ['摄影广场', '校园论坛', '排行榜']
  const [tab, select] = useState(initial || tabs[0]),
    [writing, write] = useState(false),
    [review, set] = useState('')
  if (!user) return null
  const post = ['校园论坛', '我的帖子'].includes(tab),
    board = tab === '排行榜',
    reviews = tab === '校园点评'
  const seen = footprints(user.items)
  const list = user.items.filter((i) => {
    if (tab === '我的点赞') return i.liked
    if (tab === '我的评论') return i.notes.some((n) => n.mine)
    if (account && !i.mine) return false
    return (
      (!place || place === i.place) &&
      i.kind === (post ? 'post' : reviews ? 'review' : 'photo')
    )
  })
  if (board)
    list.sort((a, b) => Number(b.liked) - Number(a.liked) || a.id - b.id)
  let dark = false
  try {
    dark = localStorage.getItem('campus-night') === '1'
  } catch {}
  return (
    <div
      className={place ? 'cv guest' : 'cv guest photo-page'}
      data-dark={place ? undefined : dark}
    >
      {!place && (
        <>
          <div className="eyebrow">科大光影 · 游客体验</div>
          {account ? <Personal /> : <><h1>科大光影</h1><CatAlbumLink/></>}
        </>
      )}
      <div className="cv-row">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              select(t)
              write(false)
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === '地标介绍' ? (
        children
      ) : tab === '足迹与成就' ? (
        <>
          <h2>
            已点亮 {seen.size} / {places.length} 个地标
          </h2>
          <progress value={seen.size} max={places.length} />
          <div className="cv-row">
            {Array.from(seen, (id) => (
              <Link key={id} to={'/map?place=' + id}>
                📍 {nameOf(id)}
              </Link>
            ))}
          </div>
          {badges.map(([n, title]) => (
            <p className="cv-case" key={n}>
              {title} · {seen.size >= n ? '已解锁' : '记录 ' + n + ' 个地标'}
            </p>
          ))}
        </>
      ) : (
        <>
          {board && <p>本次体验 · 按照片获赞数排名，同赞按发布先后排列</p>}
          {reviews ? (
            <>
              <textarea
                autoComplete="off"
                value={review}
                maxLength={300}
                placeholder="写下你的地标点评"
                onChange={(e) => set(e.target.value)}
              />
              <button
                disabled={!review.trim()}
                onClick={() => {
                  publish({
                    kind: 'review',
                    place: place!,
                    title: '地标点评',
                    text: review.trim(),
                    url: '',
                  })
                  set('')
                }}
              >
                发表点评
              </button>
            </>
          ) : (
            [
              '光影相册',
              '摄影广场',
              '我的作品',
              '校园论坛',
              '我的帖子',
            ].includes(tab) &&
            (writing ? (
              <Composer post={post} place={place} close={() => write(false)} />
            ) : (
              <button className="cv-primary" onClick={() => write(true)}>
                {post ? '写帖子' : '上传我的照片'}
              </button>
            ))
          )}
          <div key={tab} className={place ? '' : 'guest-grid'}>
            {list.map((i, k) => (
              <Card
                key={i.id}
                item={i}
                rank={board ? k + 1 : undefined}
                expanded={tab === '我的评论'}
              />
            ))}
          </div>
          {!list.length && <p>还没有内容，留下你的第一份校园记忆吧。</p>}
        </>
      )}
      <div className="cv-row">
        <Link to="/photos">摄影广场与论坛 ↗</Link> ·{' '}
        <Link to="/account">个人中心 ↗</Link>
      </div>
    </div>
  )
}
