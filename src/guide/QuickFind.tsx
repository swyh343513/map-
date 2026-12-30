import { useProfile } from './useProfile'
import { askCampus } from './assistant'
import { useSchedule } from './useSchedule'
import { api } from '../gallery/api'
import { managed } from '../gallery/mode'
import { useEffect, useState, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, MessagesSquare, Search, X } from 'lucide-react'
import { useGuestMode } from '../gallery/guest'

export function QuickFind() {
  const [query, change] = useState('')
  const guest = useGuestMode()
  const [enabled, enable] = useState(false)
  const [intent, understand] = useState('')
  const [status, say] = useState('')
  const ticket = useRef(0)
  useEffect(() => {
    if (!managed || guest) return
    let revision = 0
    function checkSession() {
      const current = ++revision
      enable(false)
      setQuery('')
      api('me')
        .then((m) => {
          if (current === revision) enable(!!m.assistant)
        })
        .catch(() => {})
    }
    checkSession()
    window.addEventListener('cv-session', checkSession)
    return () => {
      revision++
      window.removeEventListener('cv-session', checkSession)
    }
  }, [guest])
  function setQuery(q: string) {
    ticket.current++
    change(q)
    understand('')
    say('')
  }
  async function interpret() {
    const id = ++ticket.current
    say('正在理解问题…')
    try {
      const data = await api('assistant', { question: query.trim() })
      if (id !== ticket.current) return
      if (data.query) {
        understand(data.query)
        say('AI 理解为：' + data.query)
      } else say('无法确认意图，以下为本机检索。')
    } catch {
      if (id === ticket.current) say('在线服务暂不可用，以下为本机检索。')
    }
  }
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { book, now } = useSchedule()
  const active = enabled && !guest
  const hits = useMemo(
    () => askCampus((active && intent) || query, book, now, profile),
    [active, intent, query, book, profile, now.date, now.time],
  )
  return (
    <section className="quick-find" aria-label="校园助手">
      <div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (hits[0]) navigate(hits[0].url)
          }}
        >
          <Search size={20} />
          <input
            aria-label="校园搜索"
            placeholder="搜地点、功能或菜名"
            value={query}
            maxLength={80}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('')
            }}
          />
          {query && (
            <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
          <button type="submit" aria-label="搜索" disabled={!hits.length}>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
      <Link to="/assistant" className="open-chat" aria-label="问科小游">
        <MessagesSquare size={20} />
        <span>问科小游</span>
      </Link>
      {query.trim() && (
        <div className="quick-hits" aria-live="polite">
          {active && (
            <p className="ask-online">
              <button
                disabled={status === '正在理解问题…'}
                onClick={() => {
                  if (intent) setQuery(query)
                  else void interpret()
                }}
              >
                {intent ? '恢复本机检索' : '请 AI 理解问题'}
              </button>{' '}
              仅点击时发送输入框文字给在线模型，请勿输入隐私信息。{status}
            </p>
          )}
          {hits.length === 0 && <p>没有找到匹配项。试试“八教”“考试”“航拍”或“妹妹”。</p>}
          {hits.map((h) => (
            <Link key={h.url} to={h.url}>
              <small>{h.type}</small>
              {h.title}
              <ArrowRight size={16} />
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
