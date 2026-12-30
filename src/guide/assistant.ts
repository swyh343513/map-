import type { Profile } from './profile'
import { filterDishes } from '../food/menu'
import { nearbyFood, pointOf } from '../food/food'
import { defaults } from '../scene/mapSettings'
import { mentionedPlaces, placeById, searchCampus, trails } from './directory'
import { routeUrl, maxStops } from './journey'
import { itinerary } from './itinerary'
import { classesOn, minutes, nextClass, shift, timeText, type Book, type Course } from './timetable'

export function alongWay(from: string, to: string, bike: boolean, dish = '不限') {
  const list = nearbyFood(pointOf(placeById(from), defaults), defaults).filter(
    (v) => v.type === '食堂' && ![from, to].includes(v.anchor),
  )
  return filterDishes(list, dish)
    .flatMap((v) => {
      const plan = itinerary([from, v.anchor, to], bike)
      return plan ? [{ v, plan }] : []
    })
    .sort((a, b) => a.plan.metres - b.plan.metres)
}
export function courseTravel(
  book: Book,
  date: string,
  c: Course,
  override?: string,
  bike = false,
  fallback = '',
) {
  const day = classesOn(book, date)
  const i = day.findIndex((item) => item.id === c.id)
  const from = override || day[i - 1]?.place || book.origin || fallback
  if (!from || from === c.place) return null
  const plan = itinerary([from, c.place], bike)
  if (!plan) return null
  return {
    url: routeUrl(plan.ids, bike),
    from,
    minutes: plan.minutes,
    depart: timeText(minutes(c.start) - plan.minutes - 5),
    tight: !override && i > 0 && minutes(c.start) - minutes(day[i - 1].end) < plan.minutes + 5,
  }
}

export function askCampus(
  text: string,
  book: Book,
  now: { date: string; time: string },
  profile?: Profile,
) {
  const q = text.trim()
  const hits = searchCampus(q)
  if (!q) return hits
  if (/备份|恢复课表|考试|作业|待办|倒计时|日历|日程|月视图|月历|导入|Excel|批量粘贴/i.test(q))
    return hits
  const suggestions: typeof hits = []
  const add = (type: string, title: string, url: string) => suggestions.push({ type, title, url })
  const ids = mentionedPlaces(q)
  const food = /吃|就餐|用餐|午饭|晚饭|干饭/.test(q)
  const bike = /骑/.test(q) || (!/步行|走路/.test(q) && !!profile?.bike)
  const courseQuery =
    /课表|课程|有课|什么课|哪些课|下[一节堂]+课|几点上课|什么时候出发|上课路线|明天.*课|今天.*课/.test(
      q,
    )
  if (courseQuery) {
    const upcoming = nextClass(book, now)
    const requested = /明天|明日/.test(q)
      ? shift(now.date, 1)
      : /后天/.test(q)
        ? shift(now.date, 2)
        : /今天|今日/.test(q)
          ? now.date
          : null
    const date = requested ?? upcoming?.date ?? now.date
    const day = classesOn(book, date)
    const course = requested
      ? date === now.date
        ? day.find((c) => c.end > now.time)
        : day[0]
      : upcoming?.course
    const summary = day
      .map((c) => `${c.start} ${c.name} · ${placeById(c.place).name} ${c.room}`.trim())
      .join('；')
    add(
      '课表',
      course && !requested
        ? `${date.slice(5)} ${course.start} ${course.name} · ${placeById(course.place).name} ${course.room}`
        : `${date.slice(5)} ${summary || '没有已录入的课程，打开课表'}`,
      `/schedule?date=${date}`,
    )
    if (course) {
      const trip = courseTravel(book, date, course, ids[0], bike, profile?.origin)
      if (trip && (date !== now.date || course.start > now.time))
        add(
          '出发',
          `从${placeById(trip.from).name}${bike ? '骑行' : '步行'}约 ${trip.minutes} 分钟，${date === now.date && minutes(course.start) - minutes(now.time) <= trip.minutes + 5 ? '请尽快出发' : trip.tight ? '课间时间紧张' : `建议 ${trip.depart} 出发（预留 5 分钟）`}`,
          trip.url,
        )
      else
        add(
          '地点',
          `查看${placeById(course.place).name} · 可在课表设置出发地`,
          `/map?place=${course.place}`,
        )
      if (food && !ids.includes(course.place)) {
        if (!ids.length && trip) ids.push(trip.from)
        ids.push(course.place)
        if (ids.length === 1)
          add('用餐', placeById(course.place).name + '附近吃什么', '/food?place=' + course.place)
      }
    }
  }
  function route(stops: string[], label: string) {
    const plan = itinerary(stops, bike)
    if (!plan?.metres) return
    add(
      label,
      `${stops.map((id) => placeById(id).name.split(' · ')[0]).join(' → ')} · ${bike ? '骑行' : '步行'}约 ${plan.minutes} 分钟`,
      routeUrl(stops, bike),
    )
  }
  if (food && ids.length === 2) {
    // Compare the actual model routes to the canteens, not crow-flight distance.
    if (
      /现在在|目前在|我在/.test(q) &&
      q
        .split(/现在在|目前在|我在/)
        .slice(-1)
        .some((t) => mentionedPlaces(t)[0] === ids[1])
    )
      ids.reverse()
    const option = alongWay(ids[0], ids[1], bike, profile?.dish)[0]
    if (option) {
      route(option.plan.ids, '顺路用餐')
      add(
        '菜单',
        `${option.v.name} · ${option.v.dishes.slice(0, 2).join('、')}（不含排队用餐时间）`,
        `/food?place=${option.v.anchor}`,
      )
    }
  } else if (ids.length >= 2 && ids.length <= maxStops) {
    route(ids, '路线')
  } else if (
    !ids.length &&
    /拍照|摄影|拍.*照片|赏花/.test(q) &&
    /春|拍一组|路线|赏花|打卡/.test(q)
  ) {
    route(/春|赏花/.test(q) ? ['peach-garden', 'minghu', 'cherry'] : trails[1].stops, '取景')
  } else if (!ids.length && /第一次来|初见科大|逛校园|游览路线|两小时|两个小时/.test(q)) {
    route(trails[0].stops, '初见科大')
  }
  return [
    ...suggestions,
    ...hits.filter(
      (h) => !suggestions.some((s) => s.url === h.url || (s.type === '路线' && h.type === '路线')),
    ),
  ]
}
