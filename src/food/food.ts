import { places, type CampusPlace } from '../scene/campus.ts'
import type { MapLayout } from '../scene/EditableGroup'
import { shopFocus } from '../scene/jinxi.ts'
import { distance, type Position } from '../scene/walk.ts'

export const foodSources = [
  ['科大美食指南（校刊第 78 期，PDF 约 46 MB）', 'https://tw.hnust.edu.cn/docs/2025-09/e95110fab89643a0a79333eed67dfa01.pdf#page=5'],
  ['新湖南 · 科大干饭攻略', 'https://www.hunantoday.cn/news/xhn/202512/31115384.html'],
  ['湘潭日报 · 南堕美食', 'https://m.sohu.com/a/1025043146_100066650/'],
  ['湘潭文旅 · 雨湖糖水铺地图', 'https://m.voc.com.cn/xhn/news/202507/30073487.html'],
  ['1点点门店', 'https://www.alittle-tea.com/storelocations/1/19/184/'],
  ['霸碗门店', 'https://bawan.dexinmiaosheng.cn/official/store/p-990-495.html'],
]
export const categories = ['全部', '食堂', '小吃街', '快餐', '聚餐', '甜品茶饮'] as const
export type Category = typeof categories[number]
type Spot = {
  id: string
  name: string
  type: Exclude<Category, '全部'>
  anchor: string
  location: string
  dishes: string[]
  notes?: Record<string, string>
  brandMenu?: boolean
  keyword: string
  // 沿校园地图的 z 轴偏移到建筑外可站立的位置，不能用建筑中心引导人物。
  approach: number
}

const spots: Spot[] = [
  { id: 'yisu', name: '一粟轩', type: '食堂', anchor: 'dining1', location: '一区食堂',
    dishes: ['大盘鸡刀削面', '包子'], keyword: '一粟轩', approach: 2.5 },
  { id: 'erzhi', name: '二至坊', type: '食堂', anchor: 'dining2', location: '二区食堂',
    dishes: ['螺王王螺蛳粉', '铁板饭', '石锅拌饭', '烤盘饭'], keyword: '二至坊', approach: 3,
    notes: { 螺王王螺蛳粉: '二楼 · 可以加炸蛋' } },
  { id: 'sanbai', name: '三白馆', type: '食堂', anchor: 'dining3', location: '三区食堂',
    dishes: ['湘味小炒', '土豆泥拌饭', '茶泡饭', '自选菜'], keyword: '三白馆', approach: -3 },
  { id: 'nanyuan', name: '南园食府', type: '食堂', anchor: 'dorm4', location: '四区食堂',
    dishes: ['鸡排烤肉饭', '鱼粉', '自选菜'], keyword: '南园食府', approach: 0 },
  { id: 'wuwei', name: '五味苑', type: '食堂', anchor: 'dining5', location: '五区食堂',
    dishes: ['酸梅酱烤鸭饭', '素面'], keyword: '五味苑', approach: 3.5 },
  { id: 'liuhe', name: '六和堂', type: '食堂', anchor: 'dining6', location: '六区食堂',
    dishes: ['浏阳蒸菜', '肉燥面', '刀削面', '黑色汉堡'], keyword: '六和堂', approach: 3 },
  { id: 'qixing', name: '七星阁', type: '食堂', anchor: 'dining7', location: '七区食堂',
    dishes: ['花甲粉', '烧鹅饭', '猪脚饭', '自选菜', '粉面'], keyword: '七星阁', approach: 5 },
  { id: 'bazhen', name: '八珍楼', type: '食堂', anchor: 'dining8', location: '八区食堂',
    dishes: ['莫小喃水饺', '牛杂米粉', '浏阳蒸菜', '螺蛳粉', '麻辣拌', '麻辣烫'], keyword: '八珍楼', approach: 5,
    notes: { 莫小喃水饺: '一楼', 牛杂米粉: '负一楼 · 铁扇仙牛杂馆', 浏阳蒸菜: '二楼', 麻辣烫: '王喜峰麻辣烫' } },
  { id: 'nandu', name: '南堕小吃街', type: '小吃街', anchor: 'dorm4', location: '南园食府对面',
    dishes: ['黄焖鸡米饭', '爆汁牛腩', '七月流火烧烤', '酱香饼', '卤肉饭', '荷香饭', '面包'], keyword: '七月流火烧烤', approach: 0,
    notes: { 爆汁牛腩: '蜜雪旁边' } },
  { id: 'xiaodu', name: '小堕小吃街', type: '小吃街', anchor: 'library', location: '南区图书馆旁',
    dishes: ['深井烧腊', '奈斯汉堡'], keyword: '奈斯汉堡', approach: 6 },
  { id: 'houjie', name: '后街美食街', type: '小吃街', anchor: 'dorm7', location: '七区宿舍附近',
    dishes: ['顺记糖水', '文芙汉堡', '陕西裤带面', '手工水饺'], keyword: '顺记糖水', approach: 0 },
  { id: 'beimen', name: '北门小吃街', type: '小吃街', anchor: 'north', location: '北门外',
    dishes: ['水浒烤肉', '渝味重庆火锅', '冰镇西瓜', '黑龙江菜馆', '土豆泥馆'], keyword: '水浒烤肉', approach: 0,
    notes: { 冰镇西瓜: '哎呀呀超市门口' } },

  { id: 'bawan', name: '霸碗 · 二至坊店', type: '快餐', anchor: 'dining2', location: '二至坊外围 1 号',
    dishes: ['小炒黄牛肉拌饭', '辣椒炒肉盖码饭'], keyword: '霸碗 二至坊', brandMenu: true, approach: 3 },
  { id: 'bawan-jinxi', name: '霸碗 · 锦熙楼店', type: '快餐', anchor: 'chem-shops', location: '锦熙楼一楼 A9–10',
    dishes: ['辣椒炒肉拌面', '小炒黄牛肉拌饭', '辣椒炒肉盖码饭'], keyword: '霸碗 锦熙楼', brandMenu: true, approach: 3 },
  { id: 'linyu', name: '临榆炸鸡腿', type: '快餐', anchor: 'dining8', location: '八珍楼负一楼',
    dishes: ['香骨鸡', '炸鸡腿'], keyword: '临榆炸鸡腿', approach: 5 },
  { id: 'mcd', name: '麦当劳', type: '快餐', anchor: 'dorm4', location: '南园食府楼上',
    dishes: ['麦辣鸡腿汉堡', '麦乐鸡', '薯条', '麦辣鸡翅'], keyword: '麦当劳', brandMenu: true, approach: 0 },
  { id: 'lishi', name: '李氏麻辣烫', type: '快餐', anchor: 'dorm4', location: '南堕入口',
    dishes: ['清汤麻辣烫', '加辣麻辣烫'], keyword: '李氏麻辣烫', approach: 0 },
  { id: 'hongfu', name: '鸿福渔村', type: '聚餐', anchor: 'dorm4', location: '南堕地下',
    dishes: ['烤鱼', '石锅鱼', '辣椒炒肉', '红烧肉'], keyword: '鸿福渔村', approach: 0 },
  { id: 'jiachang369', name: '369家常菜馆', type: '聚餐', anchor: 'dorm4', location: '南堕小吃街',
    dishes: ['咸蛋黄茄子'], keyword: '369家常菜馆', approach: 0 },
  { id: 'gongshe', name: '人民公社大食堂', type: '聚餐', anchor: 'dorm4', location: '南堕小吃街 · 蒸菜馆',
    dishes: ['口味鸡'], keyword: '人民公社大食堂蒸菜馆', approach: 0 },
  { id: 'zhijiu', name: '芝九草堂', type: '甜品茶饮', anchor: 'north', location: '北门橙色招牌二楼',
    dishes: ['榴芒西米露', '榴莲薄饼披萨'], keyword: '芝九草堂 科大店', approach: 0 },
  { id: 'yidiandian', name: '1点点', type: '甜品茶饮', anchor: 'chem-shops', location: '锦熙楼负一楼 A10',
    dishes: ['四季奶青', '波霸奶茶', '冰激凌红茶'], keyword: '一点点 锦熙楼', brandMenu: true, approach: 3 },
  { id: 'yihe', name: '益禾堂', type: '甜品茶饮', anchor: 'dining8', location: '八珍楼内',
    dishes: ['益禾烤奶', '薄荷奶绿', '泷珠奶茶'], keyword: '益禾堂', brandMenu: true, approach: 5 },
  { id: 'chayan', name: '茶颜悦色', type: '甜品茶饮', anchor: 'dorm4', location: '南园食府门口',
    dishes: ['幽兰拿铁', '声声乌龙', '桂花弄'], keyword: '茶颜悦色', brandMenu: true, approach: 0 },
  { id: 'mixue', name: '蜜雪冰城', type: '甜品茶饮', anchor: 'dorm4', location: '南堕小吃街',
    dishes: ['冰鲜柠檬水', '新鲜冰淇淋', '草莓摇摇奶昔', '茉莉奶绿', '雪王雪顶咖啡'], keyword: '蜜雪冰城 南堕', brandMenu: true, approach: 0 },
]

export function pointOf(place: CampusPlace, layout: MapLayout): Position {
  if (place.id === 'chem-shops') return shopFocus(layout)
  const t = layout[place.id]
  return t ? { x: t.x, z: t.z } : { x: place.position[0], z: place.position[2] }
}

const venues = spots.map(spot => {
  const place = places.find(p => p.id === spot.anchor)!
  return { ...spot, place, approximate: spot.type !== '食堂' || !spot.anchor.startsWith('dining') }
})

export function nearbyFood(origin: Position, layout: MapLayout) {
  return venues.map(spot => {
    const point = pointOf(spot.place, layout)
    const target = { x: point.x, z: point.z + spot.approach,
      name: spot.approximate ? spot.place.name : spot.name }
    return { ...spot, target, distance: distance(origin, point) }
  }).sort((a,b) => a.distance - b.distance)
}

export type Recommendation = ReturnType<typeof nearbyFood>[number]

// Sharing an anchor is common, particularly for the shops around 南堕.
export function nearestAreas(list: Recommendation[]) {
  const seen = new Set<string>()
  return list.filter(spot => {
    if (seen.has(spot.anchor) || seen.size >= 3) return false
    seen.add(spot.anchor)
    return true
  })
}

function matchingDishes(spot: Recommendation, query: string) {
  if (!query.trim()) return spot.dishes
  const location = [spot.name, spot.type, spot.location, spot.place.name, spot.type === '小吃街' ? '' : spot.keyword].join(' ')
  const matches = (text: string, word: string) =>
    word === '一楼' ? text.replaceAll('负一楼', '').includes(word) : text.includes(word)
  const words = query.trim().split(/\s+/).filter(word =>
    spot.dishes.includes(word) || !matches(location, word),
  )
  if (!words.length) return spot.dishes
  return spot.dishes.filter(dish => {
    const text = `${dish} ${spot.notes?.[dish] ?? ''}`
    return words.every(word => matches(text, word))
  })
}

export function matchedDish(spot: Recommendation, query: string) {
  const dishes = matchingDishes(spot, query)
  return dishes === spot.dishes ? undefined : dishes[0]
}

export function filterFood(list: Recommendation[], category: Category, query: string, favorites?: string[]) {
  return list.filter(spot => {
    if (category !== '全部' && category !== spot.type) return false
    if (favorites && !favorites.includes(spot.id)) return false
    return matchingDishes(spot, query).length > 0
  })
}

export function foodChoices(results: Recommendation[], query: string) {
  const anchors = new Set(nearestAreas(results).map(spot => spot.anchor))
  return results.filter(spot => anchors.has(spot.anchor)).flatMap(spot =>
    matchingDishes(spot, query).map(dish => ({ id: spot.id, dish })),
  )
}

export type FoodPick = ReturnType<typeof foodChoices>[number]

// Draw without replacement, avoiding an immediate repeat even across rounds.
export function drawFood(choices: FoodPick[], history: FoodPick[]) {
  if (choices.length <= 1) return choices
  const same = (a: FoodPick, b: FoodPick) => a.id === b.id && a.dish === b.dish
  const remaining = choices.filter(c => !history.some(h => same(c,h)))
  const pool = remaining.length ? remaining : choices.filter(c => !same(c,history[0]))
  const different = pool.filter(c => c.dish !== history[0]?.dish)
  const options = different.length ? different : pool
  return [options[Math.floor(Math.random() * options.length)], ...(remaining.length ? history : [])]
}
