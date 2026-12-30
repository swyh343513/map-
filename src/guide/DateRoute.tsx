import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { useSchedule } from './useSchedule'
import { itinerary, type Itinerary } from './itinerary'
import { classesOn, minutes, shift, timeText, validDate, type Book, type Outing } from './timetable'
import { placeById } from './directory'
import { routeUrl } from './journey'

function conflict(book: Book, date: string, start: string, duration: number, skip?: string) {
  const from = minutes(start)
  const until = from + duration
  // Include journeys crossing midnight, as well as the following day's early classes.
  for (const offset of [-1, 0, 1]) {
    const day = shift(date, offset)
    const base = offset * 1440
    for (const c of classesOn(book, day)) {
      if (base + minutes(c.start) < until && base + minutes(c.end) > from)
        return `与「${c.name}」上课时间重叠`
    }
    for (const o of book.outings ?? []) {
      if (o.date !== day || o.id === skip) continue
      const at = base + minutes(o.start)
      if (at < until && at + (itinerary(o.stops, o.bike)?.minutes ?? 0) > from)
        return `与 ${o.start} 的行程重叠`
    }
  }
}
function arrival(start: string, duration: number) {
  const end = minutes(start) + duration
  return (end >= 1440 ? '次日 ' : '') + timeText(end)
}

export function DateRoute({ plan, initial }: { plan: Itinerary; initial: string | null }) {
  const { book, now, save, temporary } = useSchedule()
  const [date, setDate] = useState(initial && validDate(initial) ? initial : now.date)
  const [open, setOpen] = useState(!!initial && validDate(initial))
  const [start, setStart] = useState(now.time)
  const list = book.outings ?? []
  const exists = list.some(
    (o) =>
      o.date === date &&
      o.start === start &&
      o.bike === plan.bike &&
      o.stops.join(',') === plan.ids.join(','),
  )
  const valid = validDate(date) && !!start
  const warning = open && valid && !exists ? conflict(book, date, start, plan.minutes) : ''
  return (
    <details className="date-route" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <CalendarPlus size={17} />
        安排到日历
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid || exists || list.length >= 500) return
          if (warning && !confirm(warning + '，仍要安排这条路线吗？')) return
          const entry = {
            id: crypto.randomUUID?.() ?? String(Date.now()),
            date,
            start,
            stops: plan.ids,
            bike: plan.bike,
          }
          save({ ...book, outings: [...list, entry] })
        }}
      >
        <label>
          出发日期
          <input
            type="date"
            min="2000-01-01"
            max="2099-12-31"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          出发时间
          <input type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        {valid && <small>预计 {arrival(start, plan.minutes)} 到达，不含途中停留。</small>}
        {warning && <small role="alert">{warning}</small>}
        {exists ? (
          <Link to={'/schedule?section=calendar&date=' + date}>已安排 · 查看当天日历 ↗</Link>
        ) : (
          <button className="ink-link" disabled={!valid || list.length >= 500}>
            {list.length >= 500 ? '请先清理旧行程' : '加入日历'}
          </button>
        )}
        {temporary && <small>浏览器未能保存，仅本次有效。</small>}
      </form>
    </details>
  )
}

export function OutingRow({
  item,
  book,
  save,
}: {
  item: Outing
  book: Book
  save: (book: Book) => void
}) {
  const { stops, bike, date, start, id } = item
  const plan = itinerary(stops, bike)
  const warning = plan && conflict(book, date, start, plan.minutes, id)
  return (
    <div className="outing-row">
      <time>{start}</time>
      <Link to={routeUrl(stops, bike)}>
        <small>
          行程 · {bike ? '骑行' : '步行'}
          {plan && ` · 约 ${arrival(start, plan.minutes)} 到达`}
        </small>
        {stops.map((s) => placeById(s).name.split(' · ')[0]).join(' → ')} ↗
        {warning && <small role="alert">{warning}</small>}
      </Link>
      <button
        aria-label={'移除行程 ' + start}
        onClick={() => {
          if (confirm('仅从日历移除这次行程？'))
            save({ ...book, outings: book.outings?.filter((o) => o.id !== id) })
        }}
      >
        移除
      </button>
    </div>
  )
}
