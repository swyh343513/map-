import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ArrowUpRight, BookOpen, Camera, MapPinned, Trash2, Utensils } from 'lucide-react'
import { useSchedule } from './useSchedule'
import { useLocalList } from './useLocalList'
import { useProfile } from './useProfile'
import { reply, type Reply } from './chat'
import { activeOwner } from './personalSync'
import { campusNow } from './timetable'
import { placeById } from './directory'
import lake from '../gallery/stills/lake.webp'

const prompts = [
  {
    label: '上课前吃饭',
    icon: Utensils,
    text: '明天下午两点在立德楼上课，现在在八区，顺路吃什么？',
  },
  { label: '查下一节课', icon: BookOpen, text: '下一节课怎么走？' },
  { label: '逛校园', icon: MapPinned, text: '第一次来科大，帮我安排游览路线' },
  { label: '拍校园', icon: Camera, text: '校园航拍怎么打开？' },
]
// Keep answers across internal navigation only. No question or class data is sent or persisted.
let history: { q: string; answer: Reply; time: string }[] = []
let historyOwner = ''
export default function Chat() {
  const { profile } = useProfile()
  const { book } = useSchedule()
  const stars = useLocalList('campusverse-food-favorites-v1')
  const [messages, setMessages] = useState(() => historyOwner === activeOwner() ? history : [])
  const [input, setInput] = useState('')
  const last = messages.at(-1)?.answer
  const feed = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = feed.current!
    const latest = () => {
      el.scrollTop = el.scrollHeight
    }
    latest()
    const resize = new ResizeObserver(latest)
    resize.observe(el)
    return () => resize.disconnect()
  }, [messages])
  function send(raw: string) {
    const q = raw.trim()
    if (!q) return
    const now = campusNow()
    const answer = reply(q, last?.request, profile, book, now, stars.items, last?.nearby)
    historyOwner = activeOwner()
    history = [...messages.slice(-11), { q, answer, time: now.time }]
    setMessages(history)
    setInput('')
  }
  return (
    <main className="chat-page">
      <aside>
        <div
          className="chat-cover"
          style={{ backgroundImage: `linear-gradient(0deg,#112c29e8,transparent),url(${lake})` }}
        >
          <small>湖南科技大学　/　本机助手</small>
          <h1>科小游</h1>
          <p>一边聊，一边安排校园行程。</p>
        </div>
        <section>
          <h2>从这里开始</h2>
          {prompts.map(({ label, icon: Icon, text }) => (
            <button key={label} onClick={() => send(text)}>
              <Icon size={18} />
              {label}
              <ArrowUpRight size={16} />
            </button>
          ))}
        </section>
        <div className="profile-hint">
          <p>
            {profile.origin ? placeById(profile.origin).name + ' · ' : ''}
            {profile.bike ? '骑行' : '步行'} · 用餐 {profile.meal} 分钟
          </p>
        </div>
      </aside>
      <section className="chat-workspace">
        <div className="chat-top">
          <strong>科小游</strong>
          <span>离线可用 · 本地规则</span>
          <button
            disabled={!messages.length}
            onClick={() => {
              history = []
              setMessages([])
              setInput('')
            }}
          >
            <Trash2 size={15} />
            清空对话
          </button>
        </div>
        <div className="chat-history" ref={feed} role="log" aria-label="对话记录">
          {!messages.length && (
            <div className="chat-intro">
              <h2>今天准备去哪儿？</h2>
              <p>
                告诉我从哪儿出发、几点要到。我会比较路线，把排队、吃饭和上课前的时间一起算进去。
              </p>
              <blockquote>例如：{prompts[0].text}</blockquote>
            </div>
          )}
          {messages.map(({ q, time, answer: a }, i) => (
            <article key={i}>
              <p className="my-question">{q}</p>
              <small>科小游　{time}</small>
              <div className="chat-answer">
                <strong>{a.text}</strong>
                {a.steps?.length ? (
                  <ul>
                    {a.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : null}
                {a.alert && <p role="status">{a.alert}</p>}
                <div>
                  {a.links.map((l, index) => (
                    <Link key={index} to={l.url}>
                      {l.title} ↗
                    </Link>
                  ))}
                </div>
                {!!a.comparisons?.length && (
                  <details className="plan-comparison">
                    <summary>比较直达和用餐方案</summary>
                    <small>总时间含路程、所选用餐时长及提前到达的 5 分钟。点选方案查看路线。</small>
                    {a.comparisons.map((item) => (
                      <Link key={item.url} to={item.url}>
                        {item.title} ↗
                      </Link>
                    ))}
                  </details>
                )}
                {a.note && <small>{a.note}</small>}
              </div>
            </article>
          ))}
        </div>
        <div className="chat-input">
          {last?.options && (
            <div>
              {last.options.map((q) => (
                <button key={q} onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <input
              aria-label="给科小游发消息"
              value={input}
              placeholder={last?.request || last?.nearby ? '继续问，或换个目的地…' : '例如：八教附近哪个食堂最近？'}
              maxLength={160}
              onChange={(e) => setInput(e.target.value)}
            />
            <button disabled={!input.trim()} aria-label="发送">
              <ArrowUp size={20} />
            </button>
          </form>
          <small>仅保留本次最近 12 轮，刷新清空。时间按提问时的北京时间估算。</small>
        </div>
      </section>
    </main>
  )
}
