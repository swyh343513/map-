import { extractPlaceMentions, services } from './directory.ts'

const group = (name: string) => services.find((g) => g.name === name)!.ids
const destinations = [
  {
    name: '食堂',
    match: /食堂|饭堂|吃饭|干饭|用餐|就餐|吃[早午晚]饭/,
    ids: group('就餐').filter((id) => id.startsWith('dining')),
  },
  { name: '图书馆', match: /图书馆/, ids: group('自习').filter((id) => id.endsWith('library')) },
  { name: '校门', match: /校门|学校大门|出校/, ids: group('校门') },
  { name: '校医院', match: /医院|医务室/, ids: group('医疗') },
  { name: '宿舍区', match: /宿舍|寝室|生活区/, ids: group('宿舍') },
  { name: '体育馆', match: /体育馆/, ids: group('运动').filter((id) => id.includes('gym')) },
  {
    name: '田径场',
    match: /田径场|操场|跑步/,
    ids: group('运动').filter((id) => id.endsWith('-field')),
  },
  { name: '取景点', match: /拍照|取景/, ids: group('拍照') },
]
export type Nearby = {
  from: string
  destination: (typeof destinations)[number]
  bike: boolean
  index: number
  askLibrary?: boolean
}

// Interpret only a single reference point. Explicit trips and class deadlines
// belong to the route planner, not the nearby search.
export function parseNearby(
  q: string,
  origin: string,
  bike: boolean,
  prev?: Nearby,
): Nearby | undefined {
  if (/顺路|途经|上课|下课|[节堂]课|课表|作业|考试|待办|打卡路线|游览路线/.test(q)) return
  const { ids, remaining } = extractPlaceMentions(q)
  if (ids.length > 1) return
  const rest = remaining.replace(/[\s，。！？,!?]/g, '')
  const nearby = /附近|周围|旁边|周边|最近|更近|离.{0,12}近|哪.{0,6}近/.test(rest)
  const askLibrary = !ids.length && /图书馆(?:附近|周围|旁边|周边)/.test(rest)
  const match = destinations.find((d) =>
    d.match.test(askLibrary ? rest.replace('图书馆', '') : rest),
  )
  const another = /^(?:再)?换一?[个家处]|^下一[个家处]/.test(rest)
  const second = /第[二2]近/.test(rest)
  const changeMode = /骑|单车/.test(rest) ? true : /步行|走路|走过去/.test(rest) ? false : undefined
  const follow =
    prev &&
    (another ||
      second ||
      /^(?:那|改成|换成|改用)?(?:骑车|骑行|骑单车|步行|走路|走过去)(?:呢|吧|的话呢)?$/.test(rest) ||
      (ids.length === 1 && /^(?:我在|从|改从|我现在在|那)?(?:出发|呢)?$/.test(rest)) ||
      (match && !ids.length && /呢$/.test(rest)))
  if (!(nearby && match) && !follow) return
  const destination = match ?? prev!.destination
  const from = askLibrary ? '' : ids[0] || prev?.from || origin
  const same = prev && prev.destination === destination && from === prev.from
  return {
    destination,
    from,
    askLibrary,
    bike: changeMode ?? prev?.bike ?? bike,
    index: second
      ? 1
      : same && another
        ? prev.index + 1
        : same && follow && !match
          ? prev.index
          : 0,
  }
}
