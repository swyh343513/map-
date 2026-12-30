import { Link } from 'react-router-dom'
import { Bookmark, Check, Stamp, ArrowRight, Route } from 'lucide-react'
import { placeById, trails } from './directory'
import { maxStops, routeUrl } from './journey'
import { useStamps, useTrip } from './useJournal'
import { useRecordOwner } from './personalSync'
import { stamps } from './stamps'
import { useSeason } from '../Season'

export function PlaceActions({ id, select }: { id: string; select: (id: string) => void }) {
  const { collected, collect, temporary } = useStamps()
  const trip = useTrip()
  const index = stamps.findIndex((s) => s.place === id)
  const done = collected.has(index)
  const saved = trip.stops.includes(id)
  const full = !saved && trip.stops.length >= maxStops
  const next = stamps.find((_, i) => !collected.has(i))
  return (
    <div className="place-actions">
      {index >= 0 && (
        <div className="stamp-action">
          <button className="stamp-collect" disabled={done} onClick={() => collect(index)}>
            {done ? <Check size={16} /> : <Stamp size={16} />}
            {done ? '已点亮' : '点亮印章'} · {stamps[index].name}
          </button>
          <div role="status">
            <span>
              已集章 {collected.size}/{stamps.length}
            </span>
            {done &&
              (next ? (
                <button onClick={() => select(next.place)}>下一枚 · {next.name} →</button>
              ) : (
                <b>已集齐</b>
              ))}
          </div>
        </div>
      )}
      <div className="trip-save">
        <button
          aria-pressed={saved}
          disabled={full}
          onClick={() =>
            trip.save(saved ? trip.stops.filter((s) => s !== id) : [...trip.stops, id])
          }
        >
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
          {saved ? '已加入行程' : full ? '行程已满' : '加入行程'}
        </button>
        <Link to="/explore">
          行程与集章 {trip.stops.length}/{maxStops} 站 ↗
        </Link>
      </div>
      {(temporary || trip.temporary) && (
        <small role="status">浏览器未允许保存，刷新后本次更改会丢失。</small>
      )}
    </div>
  )
}

export function TripBook() {
  const owner = useRecordOwner()
  const { stops, save, temporary } = useTrip()
  const { theme } = useSeason()
  const start = ['minghu', 'pavilion'].includes(theme.place) ? 'north-library' : 'east'
  const seasonal = { name: theme.title, stops: [start, theme.place] }
  return (
    <div className="trip-book">
      <header>
        <h2>我的行程</h2>
        <span>
          {temporary ? '刷新后更改会丢失' : owner ? '账号行程' : '仅保存在本机'} · {stops.length} / {maxStops} 站
        </span>
      </header>
      {stops.length > 0 && (
        <div className="trip-pins">
          {stops.map((id, i) => (
            <div key={id}>
              <Link to={`/map?place=${id}`}>
                <b>{i + 1}</b>
                {placeById(id).name}
              </Link>
              <button
                disabled={!i}
                onClick={() => {
                  const next = stops.slice()
                  next.splice(i, 1)
                  next.splice(i - 1, 0, id)
                  save(next)
                }}
                aria-label={`上移${placeById(id).name}`}
              >
                上移
              </button>
              <button
                onClick={() => save(stops.filter((s) => s !== id))}
                aria-label={`移除${placeById(id).name}`}
              >
                移除
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="trip-start">
        <Link to="/map">
          去地图添加地点 <ArrowRight size={15} />
        </Link>
        {stops.length >= 2 ? (
          <Link to={routeUrl(stops)}>
            <Route size={16} />
            规划整条路线
          </Link>
        ) : (
          <span>在地点详情点「加入行程」，选满两站就能规划路线。</span>
        )}
      </div>
      <header>
        <h2>推荐路线</h2>
        <span>点击预览，不会覆盖你的行程</span>
      </header>
      <div className="trail-cards">
        {[...trails, seasonal].map((trail) => (
          <Link key={trail.name} to={routeUrl(trail.stops)}>
            <strong>{trail.name} ↗</strong>
            <span>{trail.stops.map((id) => placeById(id).name.split(' · ')[0]).join(' → ')}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
