import { useProfile } from './useProfile'
import { countdown } from './assignments'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { useSchedule } from './useSchedule'
import {
  afterClassMeal,
  classesOn,
  minutes,
  nextClass,
  shift,
  weekday,
  weekdays,
} from './timetable'
import { courseTravel } from './assistant'
import { placeById } from './directory'

export function StudyDesk() {
  const { book, now } = useSchedule()
  const { profile } = useProfile()
  const due = book.tasks?.filter((t) => !t.done).sort((a, b) => a.date.localeCompare(b.date))[0]
  const next = nextClass(book, now)
  const c = next?.course
  const today = now.date === next?.date
  const diff = c ? minutes(c.start) - minutes(now.time) : 0
  const date = next?.date
  const travel = useMemo(
    () => (date && c ? courseTravel(book, date, c, undefined, profile.bike, profile.origin) : null),
    [date, c, book, profile],
  )
  const day = classesOn(book, now.date)
  const meal = afterClassMeal(day, now.time, profile.meal, today ? (travel?.minutes ?? 0) : 0)
  const outing = book.outings
    ?.filter((o) => o.date === now.date && o.start >= now.time)
    .sort((a, b) => a.start.localeCompare(b.start))[0]
  if (!c && !due && !meal && !outing) return null
  return (
    <section className="study-desk" aria-label="今日安排">
      <div className="tear-date">
        <b>{now.date.slice(8)}</b>
        <span>
          {Number(now.date.slice(5, 7))} 月 · 周{weekdays[weekday(now.date)]}
          <small>今日 {day.length} 节课</small>
        </span>
      </div>
      <div className="next-lesson">
        {outing && (
          <Link className="meal-hint" to={'/schedule?section=calendar&date=' + now.date}>
            {outing.start} 出发 · {placeById(outing.stops[0]).name} →{' '}
            {placeById(outing.stops[outing.stops.length - 1]).name} ↗
          </Link>
        )}
        {meal && !outing && (
          <Link className="meal-hint" to={'/food?place=' + meal.place}>
            {meal.label}时间 · 看看上节课地点{placeById(meal.place).name}附近的美食 ↗
          </Link>
        )}
        {c && (
          <Link to={'/schedule?date=' + date}>
            <small>
              <Clock3 size={14} />
              {today
                ? diff <= 0
                  ? '上课中'
                  : '距上课 ' + diff + ' 分钟'
                : date === shift(now.date, 1)
                  ? '明天'
                  : '下次上课 · ' + date?.slice(5)}
            </small>
            <strong>
              {c.start}　{c.name} <ArrowUpRight size={16} />
            </strong>
            <span>
              {placeById(c.place).name} {c.room}
            </span>
          </Link>
        )}
        {travel && (!today || diff > 0) && (
          <Link className="class-route" to={travel.url}>
            从{placeById(travel.from).name}
            {profile.bike ? '骑行' : '步行'}约 {travel.minutes} 分钟 ·{' '}
            {today && diff <= travel.minutes + 5
              ? '时间紧张，请尽快出发'
              : travel.tight
                ? '课间紧张'
                : `建议 ${travel.depart} 出发`}{' '}
            →
          </Link>
        )}
        {due && (
          <Link className="next-assignment" to={'/schedule?section=tasks&date=' + due.date}>
            {due.kind} · {due.title}　{countdown(due, now.date)} ↗
          </Link>
        )}
      </div>
    </section>
  )
}
