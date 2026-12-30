import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Pause, Play, Scan, X } from 'lucide-react'
import { placeById } from '../guide/directory'
import { routeUrl } from '../guide/journey'
import type { Itinerary } from '../guide/itinerary'

export type Flight = {
  plan: Itinerary
  stop: number | null
  progress: React.RefObject<number>
  playing: boolean
  pause: () => void
}

export function useFlight(plan: Itinerary | null) {
  const [stop, setStop] = useState<number | null>(null)
  const [playing, play] = useState(false)
  const progress = useRef(0)
  const pause = useCallback(() => play(false), [])
  useEffect(() => {
    progress.current = 0
    setStop(null)
    pause()
  }, [plan, pause])
  const flight = useMemo(
    () =>
      plan && plan.metres > 0
        ? {
            plan,
            stop: stop !== null && stop < plan.ids.length ? stop : null,
            playing,
            progress,
            pause,
          }
        : undefined,
    [plan, stop, playing, pause],
  )
  return { flight, play, setStop }
}

export function TrailPanel({
  flight,
  play,
  setStop,
  ready,
  refit,
}: {
  flight: Flight
  play: (b: boolean) => void
  setStop: (n: number | null) => void
  ready: boolean
  refit: () => void
}) {
  const {
    plan: { ids, bike, metres, minutes, legs },
    stop,
    playing,
    progress,
  } = flight
  function focus(index: number | null) {
    play(false)
    progress.current = index == null ? 0 : legs.slice(0, index).reduce((a, b) => a + b, 0) / metres
    setStop(index)
    refit()
  }
  return (
    <>
      <header className="trail-toolbar">
        <Link to={routeUrl(ids, bike)}>
          <ArrowLeft size={16} />
          二维路线
        </Link>
        <strong>
          {bike ? '骑行' : '步行'}约 {minutes} 分钟 · {Math.round(metres / 10) * 10} 米
        </strong>
        <Link to="/map" aria-label="退出三维路线">
          <X size={18} />
        </Link>
      </header>
      <section className="trail-console" aria-label="三维路线预览">
        <div>
          <button onClick={() => focus(null)}>
            <Scan size={16} />
            全程
          </button>
          <button
            disabled={!ready}
            onClick={() => {
              if (playing) {
                play(false)
                return
              }
              if (progress.current >= 1) progress.current = 0
              setStop(null)
              play(true)
              refit()
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing
              ? '暂停预览'
              : progress.current > 0 && progress.current < 1
                ? '继续预览'
                : '沿线预览'}
          </button>
          <small>{ready ? '模型估算 · 非实时导航' : '加载中…'}</small>
        </div>
        <nav aria-label="沿线站点">
          {ids.map((id, i) => (
            <button key={i} aria-pressed={stop === i} onClick={() => focus(i)}>
              <b>{!i ? '起' : i === ids.length - 1 ? '终' : i}</b>
              {placeById(id).name.split(' · ')[0]}
            </button>
          ))}
        </nav>
      </section>
    </>
  )
}
