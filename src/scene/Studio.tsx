import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { placeById } from '../guide/directory'
export const periods = { dawn: '清晨', day: '正午', sunset: '黄昏', night: '夜晚' }
export const weatherTypes = {
  season: '随季节',
  sun: '晴天',
  cloud: '阴天',
  rain: '小雨',
  snow: '飘雪',
  mist: '薄雾',
}
export type Weather = keyof typeof weatherTypes
export type Period = keyof typeof periods
export const tours = [
  { name: '湖光花影', ids: ['peach-garden', 'minghu', 'pavilion', 'cherry'] },
  { name: '书香科大', ids: ['east', 'lide', 'lake', 'library', 'south'] },
]
export function useStudio(enabled: boolean, reset: () => void) {
  const [weather, setWeather] = useState<Weather>('season')
  const [tone, setTone] = useState<Period>()
  const [tour, select] = useState(0)
  const [stop, setStop] = useState(-1)
  const [playing, play] = useState(false)
  const progress = useRef(0)
  const pause = useCallback(() => play(false), [])
  function rewind() {
    progress.current = 0
    setStop(-1)
    pause()
  }
  useEffect(() => {
    if (!enabled) {
      if (stop >= 0) reset()
      rewind()
      setWeather('season')
      setTone(undefined)
    }
  }, [enabled])
  const active = enabled && stop >= 0
  const current = tours[tour]
  const aerial = active ? { ids: current.ids, progress, playing, pause, setStop } : undefined
  const label = active ? placeById(current.ids[stop]).name : ''
  const panel = (period: Period) => (
    <div className="studio-tools">
      <div className="sky-selectors">
        <select
          aria-label="模拟时段"
          value={period}
          onChange={(e) => setTone(e.target.value as Period)}
        >
          {Object.entries(periods).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
        <select
          aria-label="模拟天气"
          value={weather}
          onChange={(e) => setWeather(e.target.value as Weather)}
        >
          {Object.entries(weatherTypes).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </div>
      <div className="aerial-tools">
        <select
          aria-label="航拍线路"
          value={tour}
          onChange={(e) => {
            if (active) reset()
            rewind()
            select(Number(e.target.value))
          }}
        >
          {tours.map((t, i) => (
            <option key={t.name} value={i}>
              {t.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (playing) {
              pause()
              return
            }
            if (progress.current >= 1) progress.current = 0
            if (!progress.current) setStop(0)
            play(true)
            reset()
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing
            ? '暂停航拍'
            : !active
              ? '开始航拍'
              : progress.current >= 1
                ? '重播航拍'
                : '继续航拍'}
        </button>
        {active && (
          <button
            aria-label="结束航拍"
            title="结束航拍"
            onClick={() => {
              rewind()
              reset()
            }}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
      <small>
        {active
          ? `${stop + 1} / ${current.ids.length}　${label} · ${playing ? '航拍中' : progress.current >= 1 ? '已结束' : '已暂停'}`
          : '模拟光影与天气 · 非实况'}
      </small>
    </div>
  )
  return {
    panel,
    aerial,
    label,
    weather: enabled ? weather : ('season' as Weather),
    tone: enabled ? tone : undefined,
    setTone,
  }
}
export type Aerial = NonNullable<ReturnType<typeof useStudio>['aerial']>
