import { useProfile } from './useProfile'
import { askCampus } from './assistant'
import { useSchedule } from './useSchedule'
import { api } from '../gallery/api'
import { managed } from '../gallery/mode'
import { useEffect, useState, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, MessagesSquare, Search, X } from 'lucide-react'
import { useGuestMode } from '../gallery/guest'
import { publicTerms } from './directory'
import { useLocalList } from './useLocalList'

export function QuickFind() {
  const [query, change] = useState('')
  const [focused, focus] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const recent = useLocalList('cv-recent-terms-v1')
  const terms = recent.items.filter((t) => publicTerms.has(t)).slice(0, 5)
  function remember(title: string) {
    const word = publicTerms.has(query.trim()) ? query.trim() : title
    if (publicTerms.has(word)) recent.save([word, ...terms.filter((t) => t !== word)].slice(0, 5))
  }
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
    <section
      className="quick-find"
      aria-label="校园助手"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) focus(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          setQuery('')
          field.current?.focus()
          focus(false)
        }
      }}
    >
      <div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (hits[0] && hits[0].type !== '可能是') {
              remember(hits[0].title)
              navigate(hits[0].url)
            }
          }}
        >
          <Search size={20} />
          <input
            aria-label="校园搜索"
            ref={field}
            autoComplete="off"
            onFocus={() => focus(true)}
            onClick={() => focus(true)}
            placeholder="搜地点、功能或菜名"
            value={query}
            maxLength={80}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="清空搜索"
              onClick={() => {
                setQuery('')
                field.current?.focus()
              }}
            >
              <X size={16} />
            </button>
          )}
          <button
            type="submit"
            aria-label="搜索"
            disabled={!hits.length || hits[0].type === '可能是'}
          >
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
      <Link to="/assistant" className="open-chat" aria-label="问科小游">
        <MessagesSquare size={20} />
        <span>问科小游</span>
      </Link>
      {focused && !query.trim() && (
        <div className="find-suggestions" onMouseDown={(e) => e.preventDefault()}>
          {[
            { label: '最近搜过', words: terms },
            {
              label: '常用',
              words: ['下一节课', '考试', '自习', '拍照', '收藏'].filter((t) => !terms.includes(t)),
            },
          ].map(
            ({ label, words }) =>
              words.length > 0 && (
                <div key={label}>
                  <small>{label}</small>
                  {words.map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        field.current?.focus()
                        setQuery(t)
                      }}
                    >
                      {t}
                    </button>
                  ))}
                  {label === '最近搜过' && (
                    <button
                      onClick={() => {
                        field.current?.focus()
                        recent.save([])
                      }}
                    >
                      清除记录
                    </button>
                  )}
                </div>
              ),
          )}
        </div>
      )}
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
            <Link key={h.url} to={h.url} onClick={() => remember(h.title)}>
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
