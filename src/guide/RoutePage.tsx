import { bestOrder, readRoute, routeParams, maxStops } from './journey'
import { DateRoute } from './DateRoute'
import { useTrip } from './useJournal'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownUp, Bike, Copy, Footprints, Route } from 'lucide-react'
import { places, regions, type Point } from '../scene/campus'
import { campusOutline, roads, walkingPaths } from '../scene/campusLayout'
import { defaults } from '../scene/mapSettings'
import { pointOf } from '../food/food'
import { publishedPlanner, itinerary } from './itinerary'
import { placeById } from './directory'

// Use published geometry so the very same link works on another device.
const planner = publishedPlanner()
const points = (line: Point[]) => line.map((p) => p.join(',')).join(' ')
const options = (ids: string[], current: string) =>
  regions
    .filter((r) => r.id !== 'all')
    .map((r) => (
      <optgroup key={r.id} label={r.name}>
        {places
          .filter((p) => p.region === r.id)
          .map((p) => (
            <option key={p.id} value={p.id} disabled={p.id !== current && ids.includes(p.id)}>
              {p.name}
            </option>
          ))}
      </optgroup>
    ))
const baseMap = (
  <g>
    <clipPath id="route-campus">
      <polygon points={points(campusOutline)} />
    </clipPath>
    <polygon points={points(campusOutline)} fill="#d9e5cf" stroke="#a6be9e" />
    <g clipPath="url(#route-campus)">
      {roads.map((line, i) => (
        <polyline key={i} points={points(line)} fill="none" stroke="#fffdf4" strokeWidth="2.1" />
      ))}
      {walkingPaths.map((line, i) => (
        <polyline key={i} points={points(line)} fill="none" stroke="#fffdf4" strokeWidth=".8" />
      ))}
      {planner.lakes.map((lake, i) => (
        <polygon key={i} points={points(lake)} fill="#91cdd1" />
      ))}
      {planner.buildings.map(({ x, z, w, d, cos, sin }, i) => (
        <rect
          key={i}
          x={-w}
          y={-d}
          width={w * 2}
          height={d * 2}
          transform={`translate(${x} ${z}) rotate(${(-Math.atan2(sin, cos) * 180) / Math.PI})`}
          fill="#c1bdaa"
          stroke="#ede9da"
          strokeWidth=".3"
        />
      ))}
    </g>
  </g>
)
function RouteMap({ path, excluded, via }: { path: Point[]; excluded: string[]; via: Point[] }) {
  const [wide, setWide] = useState(false)
  const xs = path.map((p) => p[0]),
    zs = path.map((p) => p[1])
  const minX = Math.min(...xs),
    minZ = Math.min(...zs),
    maxX = Math.max(...xs),
    maxZ = Math.max(...zs)
  const size = wide || !path.length ? 300 : Math.max(46, (maxX - minX) * 1.22, (maxZ - minZ) * 1.22)
  const cx = wide || !path.length ? -10 : (maxX + minX) / 2,
    cz = wide || !path.length ? 13 : (maxZ + minZ) / 2
  // Leave a clear corridor around the route and the start/end symbols, even
  // in the compact view. Coordinates are percentages of the visible square.
  const labels: { x: number; z: number; name: string }[] = []
  for (const p of places) {
    if (excluded.includes(p.id)) continue
    const { x, z } = pointOf(p, defaults)
    const a = ((x - cx) * 100) / size,
      b = ((z - cz) * 100) / size
    if (Math.abs(a) > 38 || b < -33 || b > 44) continue
    if (labels.some((l) => Math.abs(l.x - a) < 24 && Math.abs(l.z - b) < 10)) continue
    if (path.some(([u, v]) => Math.abs(u - x) < size * 0.14 && Math.abs(v - z) < size * 0.1))
      continue
    const name = p.name.split(' · ')[0]
    if (name.length <= 6) labels.push({ x: a, z: b, name })
    if (labels.length >= 10) break
  }
  return (
    <div className="route-drawing">
      <svg
        role="img"
        aria-label="校园路线示意图，绿色为起点，橙色为终点"
        viewBox={`${cx - size / 2} ${cz - size / 2} ${size} ${size}`}
      >
        {baseMap}
        <g
          transform={`translate(${cx} ${cz}) scale(${size / 100})`}
          textAnchor="middle"
          fontSize="3.25"
          fill="#425947"
          stroke="#fafcf3"
          strokeWidth="1.4"
          paintOrder="stroke"
        >
          {labels.map((l) => (
            <text key={l.name} x={l.x} y={l.z}>
              {l.name}
            </text>
          ))}
        </g>
        {path.length > 0 && (
          <g strokeLinejoin="round">
            <polyline points={points(path)} fill="none" stroke="white" strokeWidth={size * 0.018} />
            <polyline
              points={points(path)}
              fill="none"
              stroke="#1c7462"
              strokeWidth={size * 0.01}
            />
            {via.map(([x, z], i) => (
              <g key={i} transform={`translate(${x} ${z}) scale(${size / 100})`}>
                <circle r="2.8" fill="#965a27" stroke="white" strokeWidth=".45" />
                <text y="1.05" fontSize="3.4" fill="white" textAnchor="middle">
                  {i + 1}
                </text>
              </g>
            ))}
            {[path[0], path[path.length - 1]].map(([x, z], i) => (
              <g key={i} transform={`translate(${x} ${z}) scale(${size / 100})`}>
                <circle r="1.3" fill="white" stroke={i ? '#b14b29' : '#176552'} strokeWidth=".7" />
                <circle
                  cy={i ? -5 : 5}
                  r="3.6"
                  fill={i ? '#b14b29' : '#176552'}
                  stroke="white"
                  strokeWidth=".4"
                />
                <text y={i ? -3.9 : 6.1} textAnchor="middle" fontSize="3.3" fill="white">
                  {i ? '终' : '起'}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
      <span>↑ 北</span>
      <button onClick={() => setWide(!wide)}>{wide ? '聚焦路线' : '查看全校'}</button>
    </div>
  )
}
export default function RoutePage() {
  const [params, setParams] = useSearchParams()
  const ids = useMemo(() => readRoute(params), [params])
  const bike = params.get('mode') === 'bike'
  const [copy, setCopy] = useState('')
  const [ordering, setOrdering] = useState<{ previous?: string[]; text: string }>()
  const trip = useTrip()
  const saved = trip.stops.join(',') === ids.join(',')
  const to = placeById(ids[ids.length - 1])
  const result = useMemo(() => itinerary(ids, bike), [ids, bike])
  const other = useMemo(() => itinerary(ids, !bike), [ids, bike])
  const metres = result?.metres ?? 0
  const current = routeParams(ids, bike)
  function change(next: string[], cycling = bike) {
    const date = params.get('date')
    setParams({ ...routeParams(next, cycling), ...(date ? { date } : {}) }, { replace: true })
    setCopy('')
    setOrdering(undefined)
  }
  function optimize() {
    const best = bestOrder(ids, (a, b) => itinerary([a, b], bike)?.metres ?? Infinity)
    if (!best || metres - best.metres < 1) {
      setOrdering({ text: '固定起终点后，当前顺序已是最短路线之一。' })
      return
    }
    change(best.ids)
    setOrdering({
      previous: ids,
      text: `已调整途经顺序，起终点不变，少走约 ${Math.round(metres - best.metres)} 米。`,
    })
  }
  function changeStop(index: number, id: string) {
    const next = ids.slice()
    next[index] = id
    change(next)
  }
  async function share() {
    if (location.protocol === 'file:') {
      setCopy(
        `离线路线：${ids.map((id) => placeById(id).name).join(' → ')}（${bike ? '骑行' : '步行'}）`,
      )
      return
    }
    const url = new URL(location.href)
    url.search = ''
    url.hash = '/route?' + new URLSearchParams(current)
    try {
      await navigator.clipboard.writeText(url.href)
      setCopy('已复制路线链接')
    } catch {
      setCopy(url.href)
    }
  }
  return (
    <main className="handbook route-page">
      <section>
        <div className="eyebrow">
          <Route size={17} /> 科大智游 · 虚拟地图
        </div>
        <h1>校园路线</h1>
        <div className="endpoints">
          {ids.map((id, i) => {
            const middle = i > 0 && i < ids.length - 1
            const title = middle ? `途经点 ${i}` : i === 0 ? '路线起点' : '路线终点'
            return (
              <div className="route-stop" key={i}>
                <label>
                  {middle ? i : i === 0 ? '起' : '终'}
                  <select
                    aria-label={title}
                    value={id}
                    onChange={(e) => changeStop(i, e.target.value)}
                  >
                    {options(ids, id)}
                  </select>
                </label>
                {middle && (
                  <button
                    aria-label={`移除途经点 ${i}`}
                    onClick={() => change(ids.filter((_, j) => i !== j))}
                  >
                    移除
                  </button>
                )}
              </div>
            )
          })}
          <button
            className="route-flip"
            aria-label="交换起终点"
            onClick={() => change([...ids].reverse())}
          >
            <ArrowDownUp size={19} />
          </button>
        </div>
        <div className="route-choices">
          {ids.length < maxStops && (
            <select
              aria-label="添加途经点"
              value=""
              onChange={(e) => change([...ids.slice(0, -1), e.target.value, to.id])}
            >
              <option value="" disabled>
                ＋ 添加途经点
              </option>
              {places
                .filter((p) => !ids.includes(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          )}
          {ids.length >= 4 && metres > 0 && new Set(ids).size === ids.length && (
            <button
              className="sort-route"
              onClick={ordering?.previous ? () => change(ordering.previous!) : optimize}
            >
              {ordering?.previous ? '撤销排序' : '优化途经顺序'}
            </button>
          )}
          <button
            disabled={!metres || saved || new Set(ids).size !== ids.length}
            onClick={() => {
              if (!trip.stops.length || window.confirm('用当前路线替换已保存的行程？'))
                trip.save(ids)
            }}
          >
            {saved ? '已存入行程' : '保存到行程'}
          </button>
          <Link to="/explore">我的行程 ↗</Link>
        </div>
        {ordering && (
          <small className="ordering-note" role="status">
            {ordering.text}
          </small>
        )}
        {trip.temporary && <p role="status">未获浏览器存储权限，仅在本次打开期间保留。</p>}
        {metres > 0 && new Set(ids).size !== ids.length && (
          <p role="status">有重复地点，调整为不同地标后即可保存行程。</p>
        )}
        <div className="guide-tabs">
          <button aria-pressed={!bike} onClick={() => change(ids, false)}>
            <Footprints size={16} />
            步行
          </button>
          <button aria-pressed={bike} onClick={() => change(ids, true)}>
            <Bike size={17} />
            骑行
          </button>
          <button onClick={share}>
            <Copy size={15} />
            {location.protocol === 'file:' ? '路线描述' : '分享路线'}
          </button>
        </div>
        {copy && (
          <p role="status">
            {copy.startsWith('http') || copy.startsWith('file:') ? '请手动复制：' : ''}
            {copy}
          </p>
        )}
        <div className="route-estimate" role="status">
          {!metres ? (
            result ? (
              '起终点在同一处，请换一个地标。'
            ) : (
              '暂时无法连接这两个地标。'
            )
          ) : (
            <>
              <strong>约 {Math.max(10, Math.round(metres / 10) * 10)} 米</strong> ·{' '}
              {bike ? '骑行' : '步行'}约 {result?.minutes} 分钟
              {other && (
                <small className="other-mode">
                  同一顺序 · {bike ? '步行' : '骑行'}约 {other.minutes} 分钟（约{' '}
                  {Math.round(other.metres / 10) * 10} 米）
                </small>
              )}
              <p>
                {bike ? '优先主路，未核实禁骑路段' : '优先主路和步道'} · 按时速{' '}
                {bike ? '12' : '4.5'} 公里估算。
              </p>
            </>
          )}
        </div>
        {result && metres > 0 && new Set(ids).size === ids.length && (
          <DateRoute key={params.get('date')} plan={result} initial={params.get('date')} />
        )}
        {!!metres && (
          <Link className="ink-link route-preview" to={`/map?${new URLSearchParams(current)}`}>
            <Route size={18} />
            三维预览整条路线 ↗
          </Link>
        )}
        {result && ids.length > 2 && (
          <ol className="route-legs" aria-label="分段路线">
            {result.legs.map((leg, i) => (
              <li key={i}>
                <Link to={`/map?place=${ids[i + 1]}`}>
                  {placeById(ids[i]).name.split(' · ')[0]} →{' '}
                  {placeById(ids[i + 1]).name.split(' · ')[0]} ↗
                </Link>
                <span>约 {Math.round(leg / 10) * 10} 米</span>
              </li>
            ))}
          </ol>
        )}
        <p>
          根据已发布的三维模型估算，起终点取地标旁可通行位置，部分路段连接开放地面。仅供预览，不是
          GPS 导航，请以现场道路和标识为准。
        </p>
        <div className="route-links">
          <Link to={`/map?place=${to.id}`}>三维查看终点 ↗</Link>
          <Link to={`/food?place=${to.id}`}>终点附近吃什么 →</Link>
        </div>
      </section>
      <RouteMap excluded={ids} via={result?.via ?? []} path={result && metres ? result.path : []} />
    </main>
  )
}
