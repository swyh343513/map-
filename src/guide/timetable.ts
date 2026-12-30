import { places } from '../scene/campus.ts'
import { validStops } from './journey.ts'

export type Course = {
  id: string
  name: string
  room: string
  teacher: string
  place: string
  date: string
  until: string
  every: 0 | 1 | 2
  start: string
  end: string
}
export type Assignment = {
  id: string
  kind: '作业' | '考试' | '待办'
  title: string
  date: string
  done: boolean
}
export function readTasks(input: unknown): Assignment[] {
  if (!Array.isArray(input)) return []
  return input
    .filter(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        t.id.length > 0 &&
        t.id.length <= 64 &&
        ['作业', '考试', '待办'].includes(t.kind) &&
        typeof t.done === 'boolean' &&
        typeof t.title === 'string' &&
        t.title.trim() &&
        t.title.length <= 60 &&
        typeof t.date === 'string' &&
        validDate(t.date),
    )
    .map(({ id, kind, title, date, done }) => ({ id, kind, title, date, done }))
}
export type Outing = {
  id: string
  date: string
  start: string
  stops: string[]
  bike: boolean
}
export type Book = { courses: Course[]; origin: string; tasks?: Assignment[]; outings?: Outing[] }
const dayMs = 86400000
const known = (id: unknown) => places.some((p) => p.id === id)
export const weekdays = '日一二三四五六'
export const weekday = (date: string) => new Date(date).getUTCDay()
export const shift = (date: string, days: number) =>
  new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)
export const validDate = (date: string) =>
  /^20\d\d-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && shift(date, 0) === date
const validClock = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
export function timeText(n: number) {
  const t = (n + 1440) % 1440
  return (
    (n < 0 ? '前一天 ' : '') +
    String(Math.floor(t / 60)).padStart(2, '0') +
    ':' +
    String(t % 60).padStart(2, '0')
  )
}
export function campusNow(ms = Date.now()) {
  const iso = new Date(ms + 8 * 3600000).toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}
export function invalid(c: Course) {
  if (
    ![c.id, c.name, c.room, c.teacher, c.date, c.until, c.start, c.end].every(
      (s) => typeof s === 'string' && s.length <= 64,
    ) ||
    !c.id ||
    !c.name.trim()
  )
    return '请填写课程名称。'
  if (!known(c.place)) return '请选择上课地标。'
  if (
    !validDate(c.date) ||
    ![0, 1, 2].includes(c.every) ||
    (c.every && (!validDate(c.until) || c.until < c.date))
  )
    return '请检查首次上课日期和重复截止日期。'
  if (!validClock(c.start) || !validClock(c.end) || c.start >= c.end)
    return '结束时间应晚于开始时间。'
  return ''
}
export function readBook(input: unknown): Book {
  const b = input as Partial<Book> | null
  const courses = Array.isArray(b?.courses) ? b.courses.filter((c) => c && !invalid(c)) : []
  const tasks = readTasks(b?.tasks)
  const outings: Outing[] = Array.isArray(b?.outings)
    ? b.outings
        .filter(
          (o) =>
            o &&
            typeof o.id === 'string' &&
            o.id.length > 0 &&
            o.id.length <= 64 &&
            typeof o.date === 'string' &&
            validDate(o.date) &&
            typeof o.start === 'string' &&
            validClock(o.start) &&
            typeof o.bike === 'boolean' &&
            Array.isArray(o.stops) &&
            o.stops.length >= 2 &&
            validStops(o.stops).length === o.stops.length,
        )
        .map(({ id, date, start, stops, bike }) => ({ id, date, start, stops, bike }))
    : []
  return {
    courses,
    ...(tasks.length ? { tasks } : {}),
    ...(outings.length ? { outings } : {}),
    origin: b?.origin && known(b.origin) ? b.origin : '',
  }
}

export function shiftMonth(date: string, delta: number) {
  const d = new Date(date)
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1))
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0))
  next.setUTCDate(Math.min(d.getUTCDate(), last.getUTCDate()))
  return next.toISOString().slice(0, 10)
}
export function calendarDays(date: string, month: boolean) {
  const first = month ? date.slice(0, 8) + '01' : date
  const offset = (weekday(first) + 6) % 7
  const start = shift(first, -offset)
  const length = month
    ? Math.ceil((offset + Number(shift(shiftMonth(first, 1), -1).slice(-2))) / 7) * 7
    : 7
  return Array.from({ length }, (_, i) => shift(start, i))
}
const last = (c: Course) => (c.every ? c.until : c.date)
export function occurs(c: Course, date: string) {
  if (date < c.date || date > last(c)) return false
  return !c.every || (Date.parse(date) - Date.parse(c.date)) % (dayMs * 7 * c.every) === 0
}
export function overlaps(a: Course, b: Course) {
  if (a.start >= b.end || b.start >= a.end) return false
  const start = a.date > b.date ? a.date : b.date
  // Recurrences repeat on a 14-day cycle at most. The later start is itself a class day.
  return [start, shift(start, 7)].some((d) => occurs(a, d) && occurs(b, d))
}
export const classesOn = (book: Book, date: string) =>
  book.courses.filter((c) => occurs(c, date)).sort((a, b) => a.start.localeCompare(b.start))

// The last classroom is a reference point, not the user's live location.
export function afterClassMeal(day: Course[], time: string, meal: number, travel: number) {
  const label =
    time >= '11:00' && time < '13:30' ? '午餐' : time >= '17:00' && time < '19:30' ? '晚餐' : ''
  if (!label) return
  const previous = day.filter((c) => c.end <= time).at(-1)
  const next = day.find((c) => c.end > time)
  if (!previous || minutes(time) - minutes(previous.end) > 60) return
  if (next && minutes(next.start) - minutes(time) < meal + travel + 15) return
  return { label, place: previous.place }
}
export function nextClass(book: Book, now: ReturnType<typeof campusNow>, upcomingOnly = false) {
  let result: { course: Course; date: string } | undefined
  for (const c of book.courses) {
    if (last(c) < now.date) continue
    let date = c.date
    if (c.every && date < now.date) {
      const period = c.every * 7
      date = shift(
        date,
        Math.ceil((Date.parse(now.date) - Date.parse(date)) / dayMs / period) * period,
      )
    }
    if (date === now.date && (upcomingOnly ? c.start : c.end) <= now.time) {
      if (!c.every) continue
      date = shift(date, c.every * 7)
    }
    if (date > last(c)) continue
    if (!result || date + c.start < result.date + result.course.start) result = { date, course: c }
  }
  return result
}
