import { places, type CampusPlace } from '../scene/campus.ts'
import type { MapLayout } from '../scene/EditableGroup'
import { distance, type Position } from '../scene/walk.ts'

// 湖南科技大学《科学与人文》2025 年总第 78 期，第 6–7 页《科大美食指南》。
export const guideUrl = 'https://tw.hnust.edu.cn/docs/2025-09/e95110fab89643a0a79333eed67dfa01.pdf#page=5'
export const categories = ['全部', '食堂', '小吃街'] as const
export type Category = typeof categories[number]
type Spot = {
  id: string
  name: string
  type: Exclude<Category, '全部'>
  anchor: string
  location: string
  dishes: string[]
  keyword: string
  // 沿校园地图的 z 轴偏移到建筑外可站立的位置，不能用建筑中心引导人物。
  approach: number
}

const spots: Spot[] = [
  { id: 'yisu', name: '一粟轩', type: '食堂', anchor: 'dining1', location: '一区食堂',
    dishes: ['大盘鸡刀削面', '包子'], keyword: '一粟轩', approach: 2.5 },
  { id: 'erzhi', name: '二至坊', type: '食堂', anchor: 'dining2', location: '二区食堂',
    dishes: ['石锅拌饭', '烤盘饭'], keyword: '二至坊', approach: 3 },
  { id: 'sanbai', name: '三白馆', type: '食堂', anchor: 'dining3', location: '三区食堂',
    dishes: ['湘味小炒', '土豆泥拌饭', '茶泡饭'], keyword: '三白馆', approach: -3 },
  { id: 'nanyuan', name: '南园食府', type: '食堂', anchor: 'dorm4', location: '四区食堂',
    dishes: ['鸡排烤肉饭', '鱼粉', '自选菜'], keyword: '南园食府', approach: 0 },
  { id: 'wuwei', name: '五味苑', type: '食堂', anchor: 'dining5', location: '五区食堂',
    dishes: ['酸梅酱烤鸭饭', '素面'], keyword: '五味苑', approach: 3.5 },
  { id: 'liuhe', name: '六和堂', type: '食堂', anchor: 'dining6', location: '六区食堂',
    dishes: ['浏阳蒸菜', '肉燥面', '刀削面'], keyword: '六和堂', approach: 3 },
  { id: 'qixing', name: '七星阁', type: '食堂', anchor: 'dining7', location: '七区食堂',
    dishes: ['花甲粉', '烧鹅饭', '猪脚饭'], keyword: '七星阁', approach: 5 },
  { id: 'bazhen', name: '八珍楼', type: '食堂', anchor: 'dining8', location: '八区食堂',
    dishes: ['螺蛳粉', '麻辣拌', '麻辣烫'], keyword: '八珍楼', approach: 5 },
  { id: 'nandu', name: '南堕小吃街', type: '小吃街', anchor: 'dorm4', location: '南园食府对面',
    dishes: ['黄焖鸡米饭', '爆汁牛腩', '七月流火烧烤'], keyword: '七月流火烧烤', approach: 0 },
  { id: 'xiaodu', name: '小堕小吃街', type: '小吃街', anchor: 'library', location: '南区图书馆旁',
    dishes: ['深井烧腊', '奈斯汉堡'], keyword: '奈斯汉堡', approach: 6 },
  { id: 'houjie', name: '后街美食街', type: '小吃街', anchor: 'dorm7', location: '七区宿舍附近',
    dishes: ['顺记糖水', '文芙汉堡', '陕西裤带面'], keyword: '顺记糖水', approach: 0 },
  { id: 'beimen', name: '北门小吃街', type: '小吃街', anchor: 'north', location: '北门外',
    dishes: ['水浒烤肉', '渝味重庆火锅', '冰镇西瓜'], keyword: '水浒烤肉', approach: 0 },
]

export function pointOf(place: CampusPlace, layout: MapLayout): Position {
  const t = layout[place.id]
  return t ? { x: t.x, z: t.z } : { x: place.position[0], z: place.position[2] }
}

const venues = spots.map(spot => {
  const place = places.find(p => p.id === spot.anchor)!
  return { ...spot, place, approximate: !spot.anchor.startsWith('dining') }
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

export function matchedDish(spot: Recommendation, query: string) {
  const words = query.trim().split(/\s+/).filter(Boolean)
  return spot.dishes.find(dish => words.some(word => dish.includes(word)))
}

export function filterFood(list: Recommendation[], category: Category, query: string, favorites?: string[]) {
  const words = query.trim().split(/\s+/)
  return list.filter(spot => {
    if (category !== '全部' && category !== spot.type) return false
    if (favorites && !favorites.includes(spot.id)) return false
    const text = [spot.name, spot.location, spot.place.name, ...spot.dishes].join(' ')
    return words.every(word => text.includes(word))
  })
}
