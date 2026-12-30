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
const foods = nearbyFood({ x: 0, z: 0 }, {})
const aliases = places
  .flatMap((p) =>
    [
      ...p.name.split(' · '),
      ...(p.aliases ?? []).filter((name) => name !== '图书馆'),
      ...(p.id.startsWith('dorm') ? [p.name.slice(0, 2)] : []),
    ].map((name) => ({ name, p })),
  )
  .sort((a, b) => b.name.length - a.name.length)
export function mentionedPlaces(text: string) {
  const ids: string[] = []
  for (let i = 0; i < text.length; i++) {
    const match = aliases.find((a) => text.startsWith(a.name, i))
    if (!match) continue
    if (!ids.includes(match.p.id)) ids.push(match.p.id)
    i += match.name.length - 1
  }
  return ids
}
const resolve = (text: string) => aliases.find((a) => text.includes(a.name))?.p
export function searchCampus(input: string) {
  const query = input.trim().replace(/[？?！!。]/g, '')
  const hits: { title: string; type: string; url: string }[] = []
  function add(type: string, title: string, url: string) {
    if (!hits.some((h) => h.url === url)) hits.push({ type, title, url })
  }
  if (!query) return hits
  if (/航拍|观景|明信片|天气|四季/.test(query))
    add('游览', '观景航拍 · 天气与明信片', '/map?view=scenic')
  if (/^(?:校园|三维|3D)?地图$/i.test(query)) add('地图', '校园地图', '/map')
  if (/考试|作业|待办|倒计时/.test(query))
    add('学习', '我的课表 · 考试与待办', '/schedule?section=tasks')
  if (/备份|恢复课表/.test(query)) add('学习', '学习备份与恢复', '/schedule?section=backup')
  if (/个人中心|我的作品|我的点赞|我的评论/.test(query)) add('账号', '个人中心', '/account')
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
        [f.name, dish].filter(Boolean).join(' · '),
        `/food?place=${f.anchor}&q=${encodeURIComponent(term)}`,
      )
    }
  }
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
