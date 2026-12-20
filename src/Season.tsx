import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ChevronDown, Flower2, Leaf, Snowflake, Sun } from 'lucide-react'
import { campusSeason, scenery, seasons, validMode, type Season, type SeasonMode } from './seasons'

const key = 'campus-season-v1'
export const icons = { spring: Flower2, summer: Sun, autumn: Leaf, winter: Snowflake }
const SeasonContext = createContext<{
  season: Season
  mode: SeasonMode
  change: (mode: SeasonMode) => void
} | null>(null)

// A film link previews the season and lighting without changing saved preferences.
// A manual choice replaces just that part of the link, including after a reload.
export function useMapPreview(key: 'season' | 'time') {
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const value = pathname === '/map' ? params.get(key) : null
  const clear = useCallback(() => {
    if (value === null) return
    const next = new URLSearchParams(params)
    next.delete(key)
    setParams(next, { replace: true })
  }, [key, params, setParams, value])
  return [value, clear] as const
}

export function SeasonProvider({ children }: { children: ReactNode }) {
  const [preview, clearPreview] = useMapPreview('season')
  const [saved, setMode] = useState<SeasonMode>(() => {
    try {
      return validMode(localStorage.getItem(key))
    } catch {
      return 'auto'
    }
  })
  const mode = seasons.find((s) => s === preview) ?? saved
  const [current, setCurrent] = useState(() => campusSeason())
  useEffect(() => {
    const check = () => setCurrent(campusSeason())
    const timer = window.setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  const active = mode === 'auto' ? current : mode
  useEffect(()=>{
    document.documentElement.dataset.scroll=active
    return ()=>{delete document.documentElement.dataset.scroll}
  },[active])
  function change(next: SeasonMode) {
    clearPreview()
    setMode(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      /* Session-only when storage is blocked. */
    }
  }
  return (
    <SeasonContext.Provider value={{ mode, season: mode === 'auto' ? current : mode, change }}>
      {children}
    </SeasonContext.Provider>
  )
}

export function useSeason() {
  const value = useContext(SeasonContext)
  if (!value) throw new Error('Missing campus season provider')
  return { ...value, theme: scenery[value.season] }
}

export function SeasonPicker() {
  const { mode, season, theme, change } = useSeason()
  const Icon = icons[season]
  return (
    <label className="season-picker" style={{ color: theme.ink, backgroundColor: theme.paper }}>
      <Icon size={16} />
      {theme.name}季<ChevronDown size={13} />
      <select aria-label="切换校园季节" value={mode} onChange={(e) => change(validMode(e.target.value))}>
        <option value="auto">跟随月份 · {scenery[campusSeason()].name}季</option>
        {seasons.map((s) => (
          <option value={s} key={s}>
            {scenery[s].title}
          </option>
        ))}
      </select>
    </label>
  )
}
