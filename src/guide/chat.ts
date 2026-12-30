import { countdown } from './assignments'
import { placeById } from './directory'
import { itinerary, travelMinutes } from './itinerary'
import { askCampus, alongWay } from './assistant'
import { parseRequest, type RequestPlan, type Now } from './requestPlan'
import type { Profile } from './profile'
import { minutes, timeText, type Book } from './timetable'
import { routeUrl } from './journey'

export type LinkItem = { title: string; url: string }
export type Reply = {
  text: string
  note?: string
  links: LinkItem[]
  request?: RequestPlan
  options?: string[]
  steps?: string[]
  alert?: string
}
const timetable = { title: '我的课表', url: '/schedule' }
const name = (id: string) => placeById(id).name.split(' · ')[0]
function planAnswer(r: RequestPlan, now: Now): Reply {
  const { from, to, bike, eat, date, at, meal, dish } = r
  if (!from)
    return {
      request: r,
      text: `要去${name(to)}，你从哪里出发？`,
      links: [],
      options: ['从八区出发', '从东门出发', '从南图出发'],
    }
  const direct = itinerary([from, to], bike)
  if (!direct)
    return {
      text: '未找到连通路线，请在地图上换一个起点。',
      links: [{ title: '打开校园地图', url: '/map' }],
    }
  const choices = eat ? alongWay(from, to, bike, dish) : []
  const choice = choices.length ? choices[r.alternative % choices.length] : undefined
  if (eat && !choice)
    return {
      request: r,
      text: `途经食堂里没有匹配「${dish}」的参考菜品。可以放宽条件或改走直达路线。`,
      options: ['不限菜品', '不吃饭了，直接去'],
      links: [{ title: '全部美食', url: '/food' }],
    }
  const plan = choice?.plan ?? direct
  const travel = bike ? '骑行' : '步行'
  const route = routeUrl(plan.ids, bike)
  const links = [
    { title: '三维看路线', url: route.replace('/route?', '/map?') },
    { title: '调整路线', url: route },
  ]
  const steps: string[] = []
  const required = plan.minutes + (eat ? meal : 0) + 5
  const dayDelta = (Date.parse(date) - Date.parse(now.date)) / 86400000
  let alert = ''
  if (at) {
    const afterClass =
      r.notBefore && (dayDelta > 0 || (dayDelta === 0 && r.notBefore > now.time))
        ? r.notBefore
        : undefined
    const available =
      minutes(at) - (afterClass ? minutes(afterClass) : minutes(now.time) - dayDelta * 1440)
    const leave = minutes(at) - required
    steps.push(`${date.slice(5)} ${at} 前到${name(to)}${r.course ? ' · ' + r.course : ''}`)
    if (afterClass) steps.push(`按上一节课 ${afterClass} 下课后出发计算。`)
    if (available <= 0) alert = '这个到达时间已经过去了。可以改成明天，或重新指定时间。'
    else {
      if (available >= required) steps.push(`建议 ${timeText(leave)} 前出发，预留 5 分钟到楼内。`)
      if (available < required)
        alert =
          eat && available >= direct.minutes + 5
            ? '按这个用餐时长可能迟到，建议直达。'
            : `时间紧张，预计还差 ${required - available} 分钟。`
      if (eat && (dayDelta === 0 || afterClass) && available <= 180)
        steps.push(
          `${afterClass ? '下课后' : '现在'}出发，扣除路程和预留时间，可用餐 ${Math.max(0, available - plan.minutes - 5)} 分钟。`,
        )
      if (choice && available >= required)
        steps.push(
          `最晚 ${timeText(minutes(at) - travelMinutes(plan.legs[1], bike) - 5)} 离开食堂。`,
        )
    }
  }
  if (choice) {
    const v = choice.v
    steps.unshift(
      `${v.name}${v.approximate ? '（以' + name(v.anchor) + '为集合点）' : ''} · ${v.dishes.slice(0, 2).join(' / ')}。排队和吃饭按 ${meal} 分钟算。`,
    )
    links.push(
      { title: '看菜品', url: `/food?place=${v.anchor}&q=${encodeURIComponent(v.dishes[0])}` },
      { title: `直达约 ${direct.minutes} 分钟`, url: routeUrl(direct.ids, bike) },
    )
  }
  return {
    request: r,
    text: `${plan.ids.map((id, i) => (i === 1 && choice ? choice.v.name : name(id))).join(' → ')}，${travel}约 ${plan.minutes} 分钟。`,
    steps,
    links,
    alert,
    note:
      '按校园模型估算，非实时导航。' +
      (bike ? '禁骑路段以现场为准。' : '') +
      (choice ? '菜品及营业情况以现场为准。' : ''),
    options: [
      bike ? '改成步行' : '改成骑行',
      ...(eat
        ? [...(choices.length > 1 ? ['换一家'] : []), '用餐预留 15 分钟', '直接去']
        : ['顺路吃饭']),
      ...(!at ? ['明天下午两点前到'] : []),
    ],
  }
}
export function reply(
  q: string,
  last: RequestPlan | undefined,
  profile: Profile,
  book: Book,
  now: Now,
): Reply {
  if (/考试|待办|作业/.test(q)) {
    const tasks = (book.tasks ?? [])
      .filter((t) => !t.done && (!/考试|作业/.test(q) || q.includes(t.kind)))
      .sort((a, b) => a.date.localeCompare(b.date))
    return {
      text: tasks.length ? '还没完成的学习安排：' : '本机还没有相关的未完成事项。',
      links: tasks.length
        ? tasks
            .slice(0, 6)
            .map((t) => ({
              title: t.title + ' · ' + t.date + ' · ' + countdown(t, now.date),
              url: '/schedule?section=tasks&date=' + t.date,
            }))
        : [timetable],
    }
  }
  const request = parseRequest(q, last, profile, book, now)
  if (typeof request === 'string') return { text: request, links: [timetable] }
  if (request) return planAnswer(request, now)
  if (/航拍|模拟天气/.test(q))
    return {
      text: '进入观景模式，可以调整时段、天气并播放校园航拍。',
      links: [{ title: '去观景', url: '/map?view=scenic' }],
    }
  const hits = askCampus(q, book, now, profile).slice(0, 5)
  return hits.length
    ? {
        text: hits[0].type === '课表' ? '根据你在本机录入的课表：' : '可以从这里继续：',
        links: hits,
        options: hits[0].type === '课表' ? ['下一节课怎么走', '下一节课前顺路吃饭'] : undefined,
      }
    : {
        text: '本机资料还不能回答这个问题。可以告诉我校园地标、到达时间，或者想找的菜品。',
        links: [timetable, { title: '生活服务', url: '/services' }],
      }
}
