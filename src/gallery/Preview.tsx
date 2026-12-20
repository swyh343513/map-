import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Camera, MapPin, ArrowUpRight, Trophy, UserRound } from 'lucide-react'
import { places } from '../scene/campus'
import './gallery.css'
import './preview.css'

const spots = [
  ['minghu', '在湖岸等一场晚霞'],
  ['pavilion', '把飞檐和倒影一起框进画面'],
  ['peach-garden', '留一张春天的近照'],
  ['lake', '沿水边找一找松林'],
  ['lide', '记录下课时分'],
  ['library', '看看傍晚的窗光'],
]
const boards = ['校园照片', '热门地标', '摄影达人', '校园夜景', '校园四季']
const rules = [
  '按每张照片获得的有效点赞数排名。',
  '综合地标的投稿量、获赞数和点评人数。',
  '按作者公开作品累计获得的点赞数排名。',
  '收录带有夜景标签的作品，按有效点赞数排名。',
  '按拍摄季节分组，分别统计作品的获赞数。',
]

export default function Preview({
  place,
  account,
  children,
}: {
  place?: string
  account?: boolean
  children?: ReactNode
  initial?: string
  preview?: string
  focus?: (id: string) => void
}) {
  const [tab, setTab] = useState(0)
  const [board, setBoard] = useState(0)
  const [notice, show] = useState(false)
  const [search, query] = useState('')
  let night = false
  try {
    night = localStorage.getItem('campus-night') === '1'
  } catch {}
  const tabs = place
    ? ['地标介绍', '光影相册', '校园点评']
    : account
      ? ['我的作品', '我的点赞', '我的评论', '校园足迹']
      : ['取景地', '排行榜']
  const actions = (
    <div className="cv-row">
      {tabs.map((t, i) => (
        <button
          key={t}
          aria-pressed={tab === i}
          onClick={() => {
            setTab(i)
            show(false)
          }}
        >
          {t}
        </button>
      ))}
    </div>
  )
  const invite = (title: string, copy: string, action: string) => (
    <div className="cv-invite">
      {account ? <UserRound /> : place && tab === 2 ? <MapPin /> : <Camera />}
      <h3>{title}</h3>
      <p>{copy}</p>
      <button
        className="cv-primary"
        aria-expanded={notice}
        onClick={() => show(!notice)}
      >
        {action} · 即将开放
      </button>
      {notice && (
        <p role="status">
          科大光影正在筹备中。开放后，你就可以登录、分享照片，和同学们聊聊校园里的故事了。
        </p>
      )}
    </div>
  )
  if (place)
    return (
      <div className="cv cv-preview">
        {actions}
        {tab === 0 ? (
          children
        ) : (
          <>
            {invite(
              tab === 1 ? '等一张来自你的照片' : '这里，留给你的校园记忆',
              tab === 1
                ? '相册开放后，你拍下的风景会出现在这个地标下。'
                : '想推荐一条散步路线，还是分享一段课间趣事？',
              tab === 1 ? '上传我的照片' : '写点评',
            )}
            <Link to="/photos">去科大光影看看 ↗</Link>
          </>
        )}
      </div>
    )
  const list = search.trim()
    ? places
        .filter((p) => p.name.includes(search.trim()))
        .map((p) => [p.id, p.category])
    : spots
  return (
    <main className="cv photo-page cv-preview" data-dark={night}>
      <div className="eyebrow">CAMPUSVERSE　/　预览版</div>
      <h1>{account ? '个人中心' : '科大光影'}</h1>
      {account ? (
        <>
          {actions}
          {invite(
            tabs[tab],
            [
              '收藏你亲手拍下的校园四季。',
              '在这里重温喜欢的作品。',
              '从这里回到参与过的讨论。',
              '照片通过审核后，就能点亮对应地标。',
            ][tab],
            '登录或注册',
          )}
          <Link to="/photos">去校园相册 ↗</Link>
        </>
      ) : (
        <>
          <p>校园相册即将开放。先挑个取景地，去 3D 地图里走走吧。</p>
          {actions}
          {tab === 0 ? (
            <>
              <input
                type="search"
                aria-label="查找校园地标"
                value={search}
                onChange={(e) => query(e.target.value)}
                placeholder={'搜索 ' + places.length + ' 个校园地标'}
              />
              <div className="cv-spots">
                {list.map(([id, hint]) => (
                  <Link key={id} to={'/map?place=' + encodeURIComponent(id)}>
                    <MapPin size={17} />
                    <strong>{places.find((p) => p.id === id)?.name}</strong>
                    <ArrowUpRight size={17} />
                    <span>{hint}</span>
                  </Link>
                ))}
              </div>
              {!list.length && <p>没找到这个地标，试试其他名称。</p>}
              {invite(
                '第一辑 · 校园四季',
                '等到相册开放，欢迎带着你的照片回来。',
                '上传我的照片',
              )}
            </>
          ) : (
            <>
              <h2>
                <Trophy size={20} /> 科大光影榜
              </h2>
              <div className="cv-row">
                {boards.map((b, i) => (
                  <button
                    key={b}
                    aria-pressed={i === board}
                    onClick={() => setBoard(i)}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="cv-invite">
                <h3>{boards[board]}榜</h3>
                <p>{rules[board]}</p>
                <small>榜单将在社区开放并收到真实互动后公布。</small>
              </div>
            </>
          )}
        </>
      )}
    </main>
  )
}
