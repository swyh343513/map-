import { mentionedPlaces } from './directory.ts'
import { classesOn, nextClass, shift, timeText, type Book } from './timetable.ts'
import type { Profile } from './profile.ts'
import { tags } from '../food/menu.ts'

export type RequestPlan = {
  from: string
  to: string
  bike: boolean
  eat: boolean
  date: string
  at: string
  meal: number
  dish: string
  alternative: number
  course?: string
  notBefore?: string
}
export type Now = { date: string; time: string }
const hours = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
const clockPattern =
  /(凌晨|早上|上午|中午|下午|晚上|傍晚)?\s*(\d{1,2}|[一二三四五六七八九十两]{1,2})\s*(?:[：:](\d{2})|[点时](半|[一三]刻|\d{1,2}分?)?)/
export function deadline(text: string) {
  const m = text.match(clockPattern)
  if (!m) return ''
  let h = /^\d/.test(m[2]) ? Number(m[2]) : hours.indexOf(m[2].replace('两', '二'))
  const fraction: Record<string, number> = { 一刻: 15, 半: 30, 三刻: 45 }
  const min = fraction[m[4]] ?? Number(m[3] || m[4]?.replace('分', '') || 0)
  if (h < 0 || h > 23 || min > 59) return null
  if ((/下午|晚上|傍晚/.test(m[1]) && h < 12) || (m[1] === '中午' && h < 6)) h += 12
  if (m[1] === '凌晨' && h === 12) h = 0
  return timeText(h * 60 + min)
}

// Keep only explicit trip slots across follow-ups. An unrelated question starts a new topic.
export function parseRequest(
  q: string,
  prev: RequestPlan | undefined,
  p: Profile,
  book: Book,
  now: Now,
): RequestPlan | string | undefined {
  if (/课表|哪些课|什么课|有课吗|作业|待办|考试/.test(q)) return
  const ids = mentionedPlaces(q)
  const meal = q.match(/(?:吃饭|用餐|排队|预留|吃|留|只剩)\s*(\d{1,3})\s*分钟/)
  const food = /吃|餐|午饭|晚饭|干饭|早饭|饭堂/.test(q)
  const direct = /直达|直接去|不吃|不去食堂|不就餐/.test(q)
  const another = /换一?家|换个食堂|换一个|其他食堂/.test(q)
  const mode = /骑|单车/.test(q) ? true : /步行|走路|走过去/.test(q) ? false : undefined
  const dish =
    tags.find((t) => q.includes(t)) ?? (/米粉|面条|吃面|吃粉/.test(q) ? '粉面' : undefined)
  const at = deadline(q)
  const next = /下一?[节堂]课/.test(q)
  const when = /后天/.test(q)
    ? shift(now.date, 2)
    : /明[天日]/.test(q)
      ? shift(now.date, 1)
      : /今[天日]/.test(q)
        ? now.date
        : ''
  const reschedule = /^(?:那|改|换)?(?:到|成)?(?:今天|明天|后天)(?:呢|吧)?[吗？?。！!]*$/.test(q)
  const follow =
    prev &&
    ids.length < 2 &&
    !next &&
    (another ||
      direct ||
      reschedule ||
      mode !== undefined ||
      meal ||
      dish ||
      at ||
      /改成|改到|改从|出发|赶得上|来得及|顺路|那就|那去|先吃|改去|反过来/.test(q) ||
      (!prev.from && ids.length === 1))
      ? prev
      : undefined
  if (at === null) return '时间看起来不对，请用 14:00 这样的格式告诉我到达时间。'
  if (meal && (+meal[1] < 1 || +meal[1] > 180)) return '用餐时间请设在 1 到 180 分钟之间。'
  if (!follow && ids.length === 1 && /^(我在|我现在在|现在在|从)/.test(q) && !at && !next && !food)
    return
  if (
    !follow &&
    ids.length !== 2 &&
    !next &&
    !(ids.length === 1 && (/去|到|上课|导航|怎么走|前往/.test(q) || at))
  )
    return
  let from = follow?.from || p.origin || book.origin,
    to = follow?.to ?? ''
  let date = when || follow?.date || now.date
  let due = at || follow?.at || '',
    course = follow?.course
  let notBefore = follow?.notBefore
  if (follow && date !== follow.date) {
    course = undefined
    notBefore = undefined
  }
  if (next) {
    const lesson = when
      ? classesOn(book, date).find((c) => date !== now.date || c.start > now.time)
      : nextClass(book, now, true)
    const c = lesson && ('course' in lesson ? lesson.course : lesson)
    if (!c) return '没找到即将开始的课程，先在「我的课表」录入上课时间和地标吧。'
    if (lesson && 'course' in lesson) date = lesson.date
    const day = classesOn(book, date)
    const before = day[day.indexOf(c) - 1]
    from = ids[0] || before?.place || book.origin || p.origin
    if (!ids.length) notBefore = before?.end
    to = c.place
    due = at || c.start
    course = c.name
  } else if (ids.length === 2) {
    const source = q.match(/(?:从|现在在|目前在|我在|人在)([^，。；,到去]+)/)?.[1]
    ;[from, to] = source && mentionedPlaces(source)[0] === ids[1] ? ids.reverse() : ids
  } else if (ids.length === 1) {
    if (follow && (!follow.from || /改从|从|我在|出发/.test(q))) {
      from = ids[0]
      notBefore = undefined
    } else {
      to = ids[0]
      course = undefined
      due = at || follow?.at || ''
    }
  }
  if (follow && q.includes('反过来')) {
    ;[from, to] = [to, from]
    course = undefined
    due = at
    notBefore = undefined
  }
  if (!to) return
  if (from === to)
    return course
      ? `${due} 的「${course}」就在出发地标内，不必跨楼。请在课表中确认教室。`
      : '起点和终点是同一个地标。换一个出发地试试？'
  return {
    from,
    to,
    date,
    at: due,
    course,
    notBefore,
    bike: mode ?? follow?.bike ?? p.bike,
    eat: !direct && !!(food || another || meal || dish || follow?.eat),
    dish: dish ?? follow?.dish ?? p.dish,
    meal: meal ? Number(meal[1]) : (follow?.meal ?? p.meal),
    alternative: another ? (follow?.alternative ?? 0) + 1 : (follow?.alternative ?? 0),
  }
}
