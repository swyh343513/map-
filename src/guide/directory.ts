import { places } from '../scene/campus.ts'
import { catalog } from '../cats/catalog.ts'
import { dogs } from '../dogs/catalog.ts'
import { filterFood, nearbyFood, matchedDish } from '../food/food.ts'

export const placeById = (id: string) => places.find((p) => p.id === id)!
export const trails = [
  { name: '初见科大', stops: ['east', 'lide', 'lake', 'library'] },
  { name: '湖畔取景', stops: ['north-library', 'minghu', 'pavilion', 'cherry'] },
  { name: '南区自习日', stops: ['south', 'library', 'dining2', 'south-field'] },
]
export const services = [
  { name: '校门', ids: ['east', 'south', 'north', 'west', 'small-north'] },
  { name: '宿舍', ids: places.filter((p) => p.id.startsWith('dorm')).map((p) => p.id) },
  {
    name: '就餐',
    ids: [
      ...places.filter((p) => p.id.startsWith('dining')).map((p) => p.id),
      'campus-restaurant',
      'keda-restaurant',
      'chem-shops',
    ],
  },
  {
    name: '自习',
    ids: [
      'library',
      'north-library',
      ...places.filter((p) => p.id.startsWith('teaching')).map((p) => p.id),
    ],
  },
  { name: '医疗', ids: ['hospital-north', 'hospital-south'] },
  {
    name: '运动',
    ids: ['north-field', 'west-field', 'south-field', 'north-gym', 'gym2', 'gym3', 'pool', 'dance'],
  },
  {
    name: '办事',
    ids: [
      'student-activity',
      'office1',
      'office2',
      'guesthouse',
      'training',
      'exchange',
      'innovation',
    ],
  },
  {
    name: '拍照',
    ids: ['peach-garden', 'lake', 'minghu', 'pavilion', 'cherry', 'plum', 'moon-bridge', 'garden'],
  },
]
export const animals = [
  ...catalog.map((p) => ({ ...p, kind: 'cat' as const })),
  ...dogs.map((p) => ({ ...p, kind: 'dog' as const })),
].map((p) => ({ ...p, url: `/${p.kind}s?${p.kind}=${encodeURIComponent(p.name)}` }))
export const todayNumber = () => Math.floor((Date.now() + 8 * 3600000) / 86400000)
export const foods = nearbyFood({ x: 0, z: 0 }, {}, true)
// Only index public terms. Free-form questions, schedules and route pairs stay private.
export const publicTerms = new Set([
  '下一节课',
  '考试',
  '备份',
  '收藏',
  '个人中心',
  '课表',
  '地图',
  '航拍',
  '明信片',
  '科小游',
  '校园美食',
  '路线',
  '相册',
  '猫咪',
  '小狗',
  '新生',
  '集章',
  ...services.map((g) => g.name),
  ...animals.map((a) => a.name),
  ...places.map((p) => p.name),
  ...foods.flatMap((f) => [f.name, ...f.dishes]),
])
export function normalizeBuildings(text: string) {
  return text
    .normalize('NFKC')
    .replace(
      /(?<![0-9一二三四五六七八九十])(?:第\s*)?(10|[1-9]|[一二三四五六七八九十])\s*(?:号\s*)?(教学楼|教|区|食堂|宿舍)/g,
      (_, num: string, kind: string) => {
        const n = '〇一二三四五六七八九十'[Number(num)] || num
        if (kind === '教' || kind === '教学楼') return '第' + n + '教学楼'
        return n + (kind === '食堂' ? '区食堂' : '区')
      },
    )
    .replace(/([一二三四五六七八九十])区宿舍/g, '$1区')
}
const aliases = places
  .flatMap((p) =>
    [
      ...p.name.split(' · '),
      ...(p.aliases ?? []).filter((name) => name !== '图书馆'),
      ...(p.id.startsWith('dorm') ? [p.name.slice(0, 2)] : []),
    ].flatMap((name) =>
      [...new Set([name, normalizeBuildings(name)])].map((name) => ({ name, p })),
    ),
  )
  .sort((a, b) => b.name.length - a.name.length)
export function extractPlaceMentions(text: string) {
  text = normalizeBuildings(text)
  const ids: string[] = []
  let remaining = ''
  for (let i = 0; i < text.length; i++) {
    const match = aliases.find((a) => text.startsWith(a.name, i))
    if (!match) {
      remaining += text[i]
      continue
    }
    if (!ids.includes(match.p.id)) ids.push(match.p.id)
    i += match.name.length - 1
  }
  return { ids, remaining }
}
export function mentionedPlaces(text: string) {
  return extractPlaceMentions(text).ids
}
const resolve = (text: string) => aliases.find((a) => text.includes(a.name))?.p

// Only offer approximate matches as suggestions. Never silently change route endpoints.
function oneEdit(a: string, b: string) {
  if (a.length > b.length) return oneEdit(b, a)
  if (b.length - a.length > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + Number(a.length === b.length)) === b.slice(i + 1)
}
export function findPlaces(input: string, pool = places) {
  const term = normalizeBuildings(input.trim()).replace(/\s+/g, '')
  if (!term) return pool
  const service = services.find((g) => g.name === term)
  if (service) return pool.filter((p) => service.ids.includes(p.id))
  const direct = pool.filter((p) =>
    [p.name, p.category, ...(p.aliases ?? [])].some(
      (name) =>
        name.includes(input.trim()) || normalizeBuildings(name).replace(/\s+/g, '').includes(term),
    ),
  )
  if (
    direct.length ||
    term.length < 3 ||
    term.length > 10 ||
    /[0-9一二三四五六七八九十]/.test(term)
  )
    return direct
  return pool.filter(
    (p) =>
      (p.name.endsWith('图书馆') && oneEdit(term, '图书馆')) ||
      aliases.some((a) => a.p === p && a.name.length >= 3 && oneEdit(term, a.name)),
  )
}
export function searchCampus(input: string) {
  const query = normalizeBuildings(input.trim().replace(/[？?！!。]/g, ''))
  const hits: { title: string; type: string; url: string }[] = []
  function add(type: string, title: string, url: string) {
    if (!hits.some((h) => h.url === url)) hits.push({ type, title, url })
  }
  if (!query) return hits
  if (/日历|日程|月视图|月历/.test(query)) add('日历', '校园生活日历', '/schedule?section=calendar')
  if (/导入|Excel|批量粘贴/i.test(query))
    add('课表', '导入 Excel 或粘贴课表', '/schedule?section=import')
  if (/航拍|观景|明信片|天气|四季/.test(query))
    add('游览', '观景航拍 · 天气与明信片', '/map?view=scenic')
  if (/^(?:校园|三维|3D)?地图$/i.test(query)) add('地图', '校园地图', '/map')
  if (/考试|作业|待办|倒计时/.test(query))
    add('学习', '我的课表 · 考试与待办', '/schedule?section=tasks')
  if (/收藏|我的关注|本机记录|个人备份/.test(query))
    add('个人', '我的收藏、关注与个人备份', '/account?view=local')
  if (/备份|恢复课表/.test(query)) add('学习', '学习备份与恢复', '/schedule?section=backup')
  if (/我的作品|我的点赞|我的评论/.test(query)) add('账号', '相册与账号', '/account?view=album')
  if (/个人中心/.test(query)) add('个人', '个人中心', '/account')
  if (/科小游|对话|助手/.test(query)) add('助手', '问科小游', '/assistant')
  if (/投稿|上传照片|发帖/.test(query)) add('相册', '校园相册 · 浏览与投稿', '/photos')
  if (/餐单|菜单|菜品|吃饭|饭堂/.test(query) && !resolve(query))
    add('美食', '校园美食 · 菜品与餐单', '/food')
  const [start, end] = query.split(/到|前往|去往|→/)
  const from = resolve(start),
    to = end && resolve(end)
  if (from && to)
    add(
      '路线',
      `${from.name} → ${to.name}`,
      `/route?from=${from.id}&to=${to.id}${/骑/.test(query) ? '&mode=bike' : ''}`,
    )
  const place = resolve(query)
  const term = query
    .replace(/^(我?想吃|我?想喝|我?想看看?|请问|搜索)/, '')
    .replace(/(在哪里|在哪儿?|怎么走|的照片)$/, '')
    .trim()
  const matches = term ? filterFood(foods, '全部', term) : []
  const near =
    place &&
    query
      .split('附近')[1]
      ?.replace(/^(有|想吃|想喝)/, '')
      .replace(/吗$/, '')
      .trim()
  if (place && near && filterFood(foods, '全部', near).length)
    add(
      '美食',
      `${place.name}附近 · ${near}`,
      `/food?place=${place.id}&q=${encodeURIComponent(near)}`,
    )
  for (const p of animals)
    if (query.includes(p.name) || p.name.includes(query))
      add(p.kind === 'cat' ? '猫咪' : '小狗', p.name, p.url)
  if (!matches.length && /吃|美食|用餐|喝什么|附近餐/.test(query))
    add(
      '美食',
      place ? `${place.name}附近吃什么` : '今天吃什么？',
      place ? `/food?place=${place.id}` : '/food',
    )
  if (/路线|导航|怎么走|怎么去|找路|^去|^到/.test(query))
    add('找路', place ? `到${place.name}` : '校园路线', place ? `/route?to=${place.id}` : '/route')
  if (/新生|报到|入学|迎新/.test(query)) add('指南', '报到清单与游览路线', '/guide')
  if (/相册|照片|摄影/.test(query)) add('光影', '校园相册', '/photos')
  if (/打卡|印章|集章|行程|足迹|探索/.test(query)) add('足迹', '探索打卡', '/explore')
  if (/服务|生活/.test(query)) add('指南', '生活服务', '/services')
  for (const group of services)
    if (query.includes(group.name))
      add('服务', group.name + '地点', `/services?group=${encodeURIComponent(group.name)}`)
  if (/猫|萌宠/.test(query)) add('档案', '校园猫咪', '/cats')
  if (/狗|萌宠/.test(query)) add('档案', '校园小狗', '/dogs')
  if (place) add('地图', place.name, `/map?place=${place.id}`)
  if (term) {
    for (const p of places) if (p.name.includes(term)) add('地图', p.name, `/map?place=${p.id}`)
    for (const f of matches) {
      const dish = matchedDish(f, term)
      add(
        '美食',
        [f.name, dish, f.archive && '往期资料'].filter(Boolean).join(' · '),
        `/food?place=${f.anchor}&q=${encodeURIComponent(term)}`,
      )
    }
  }
  if (!hits.length && term)
    for (const p of findPlaces(term)) add('可能是', p.name, `/map?place=${p.id}`)
  return hits
}

const groupIds = (...names: string[]) =>
  services.filter((g) => names.includes(g.name)).flatMap((g) => g.ids)
export const mapLayers = [
  {
    name: '教学自习',
    ids: [
      ...groupIds('自习'),
      ...places
        .filter(
          (p) =>
            p.name.endsWith('楼') &&
            !p.id.startsWith('teaching') &&
            !p.id.startsWith('office') &&
            p.id !== 'chem-shops',
        )
        .map((p) => p.id),
    ],
  },
  { name: '餐饮', ids: groupIds('就餐') },
  { name: '校园生活', ids: groupIds('宿舍', '运动', '医疗') },
  { name: '摄影取景', ids: groupIds('拍照') },
  { name: '新生服务', ids: groupIds('校门', '办事', '宿舍', '医疗') },
]
