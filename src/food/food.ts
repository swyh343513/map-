import { places, type CampusPlace } from '../scene/campus.ts'
import type { MapLayout } from '../scene/EditableGroup'
import { shopFocus } from '../scene/jinxi.ts'
import { distance, type Position } from '../scene/geometry.ts'

const campusStory = ['湖南科技大学新闻网 · 绮食（2023.05）', 'https://news.hnust.edu.cn/xysb/8cd0f048a3244efe816d10693b4303e8.htm']
const noodleGuide = ['新湖南 · 科大干饭攻略（2025.12）', 'https://www.hunantoday.cn/news/xhn/202512/31115384.html']
const southGuide = ['湘潭日报 · 南堕美食（2026.05）', 'https://www.sohu.com/a/1025043146_100066650']
const bawanMenu = ['霸碗 · 品牌菜单', 'https://bawan.dexinmiaosheng.cn/official/products.html']
const burgerMenu = ['麦当劳 · 汉堡和卷', 'https://www.mcdonalds.com.cn/product/mcdonalds/hamburgers']
const teaMenu = ['1点点 · 品牌饮品', 'https://www.alittle-tea.com/ourdrinks/chewyseries/']
export const foodSources = [
  ['科大美食指南（校刊第 78 期，PDF 约 46 MB）', 'https://tw.hnust.edu.cn/docs/2025-09/e95110fab89643a0a79333eed67dfa01.pdf#page=5'],
  noodleGuide, southGuide, campusStory, bawanMenu, burgerMenu, teaMenu,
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
  source?: string[]
  sourcedDishes?: string[]
  archive?: boolean
  // Prices describe a reported purchase, never a live menu or a price filter.
  prices?: Record<string, string>
  price?: string
  brandMenu?: boolean
  keyword: string
  // 在虚拟地图中沿 z 轴偏移至建筑外的集合点。
  approach: number
}

const spots: Spot[] = [
  { id: 'yisu', name: '一粟轩', type: '食堂', anchor: 'dining1', location: '一区食堂',
    dishes: ['大盘鸡刀削面', '包子'], keyword: '一粟轩', approach: 2.5 },
  { id: 'erzhi', name: '二至坊', type: '食堂', anchor: 'dining2', location: '二区食堂',
    dishes: ['螺王王螺蛳粉', '铁板饭', '石锅拌饭', '烤盘饭'], keyword: '二至坊', approach: 3,
    notes: { 螺王王螺蛳粉: '二楼 · 可以加炸蛋', 铁板饭: '可询问窗口能否帮忙拌好' },
    prices: { 螺王王螺蛳粉: '2025.12 报道 · 配炸蛋一份 11 元' }, source: noodleGuide, sourcedDishes: ['螺王王螺蛳粉', '铁板饭'] },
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
    notes: { 莫小喃水饺: '一楼', 牛杂米粉: '负一楼 · 铁扇仙牛杂馆', 浏阳蒸菜: '二楼', 麻辣烫: '王喜峰麻辣烫' },
    prices: { 浏阳蒸菜: '2025.12 报道 · 多人合点，人均 10 元出头' }, source: noodleGuide, sourcedDishes: ['莫小喃水饺', '牛杂米粉', '浏阳蒸菜'] },
  { id: 'nandu', name: '南堕小吃街', type: '小吃街', anchor: 'dorm4', location: '南园食府对面',
    dishes: ['黄焖鸡米饭', '爆汁牛腩', '七月流火烧烤', '酱香饼', '卤肉饭', '荷香饭', '面包', '冰激凌'], keyword: '七月流火烧烤', approach: 0,
    notes: { 爆汁牛腩: '蜜雪旁边' }, source: southGuide, sourcedDishes: ['酱香饼', '卤肉饭', '荷香饭', '面包', '冰激凌'],
    prices: { 面包: '2026.05 报道 · 每个 2–3 元', 卤肉饭: '2026.05 报道 · 一份 9 元' } },
  { id: 'xiaodu', name: '小堕小吃街', type: '小吃街', anchor: 'library', location: '南区图书馆旁',
    dishes: ['深井烧腊', '奈斯汉堡'], keyword: '奈斯汉堡', approach: 6 },
  { id: 'houjie', name: '后街美食街', type: '小吃街', anchor: 'dorm7', location: '七区宿舍附近',
    dishes: ['顺记糖水', '文芙汉堡', '陕西裤带面', '手工水饺'], keyword: '顺记糖水', approach: 0 },
  { id: 'beimen', name: '北门小吃街', type: '小吃街', anchor: 'north', location: '北门外',
    dishes: ['水浒烤肉', '渝味重庆火锅', '冰镇西瓜', '黑龙江菜馆', '土豆泥馆'], keyword: '水浒烤肉', approach: 0,
    notes: { 冰镇西瓜: '哎呀呀超市门口' } },

  { id: 'bawan', name: '霸碗 · 二至坊店', type: '快餐', anchor: 'dining2', location: '二至坊外围 1 号',
    dishes: ['小炒黄牛肉拌饭', '辣椒炒肉盖码饭', '西红柿炒蛋盖码饭', '花石香干炒肉盖码饭', '外婆菜炒鸡蛋盖码饭', '柴火香干腊肉盖码饭', '小炒黄牛肉拌面'],
    keyword: '霸碗 二至坊', brandMenu: true, source: bawanMenu, approach: 3 },
  { id: 'bawan-jinxi', name: '霸碗 · 锦熙楼店', type: '快餐', anchor: 'chem-shops', location: '锦熙楼一楼 A9–10',
    dishes: ['辣椒炒肉拌面', '小炒黄牛肉拌饭', '辣椒炒肉盖码饭', '脆脆木耳炒鸡盖码饭', '酸菜青豆肉末盖码饭', '蒜台牛肉盖码饭', '坛子辣椒炒肉盖码饭', '西红柿炒蛋盖码饭'],
    keyword: '霸碗 锦熙楼', brandMenu: true, source: bawanMenu, approach: 3 },
  { id: 'linyu', name: '临榆炸鸡腿', type: '快餐', anchor: 'dining8', location: '八珍楼负一楼',
    dishes: ['香骨鸡', '炸鸡腿'], keyword: '临榆炸鸡腿', approach: 5, source: noodleGuide },
  { id: 'mcd', name: '麦当劳', type: '快餐', anchor: 'dorm4', location: '南园食府楼上',
    dishes: ['麦辣鸡腿汉堡', '麦乐鸡', '薯条', '麦辣鸡翅', '板烧鸡腿堡', '麦香鱼', '麦香鸡', '双层吉士汉堡', '巨无霸'],
    keyword: '麦当劳', brandMenu: true, source: burgerMenu, sourcedDishes: ['麦辣鸡腿汉堡','板烧鸡腿堡','麦香鱼','麦香鸡','双层吉士汉堡','巨无霸'], approach: 0 },
  { id: 'lishi', name: '李氏麻辣烫', type: '快餐', anchor: 'dorm4', location: '南堕入口',
    dishes: ['清汤麻辣烫', '加辣麻辣烫'], keyword: '李氏麻辣烫', approach: 0,
    price: '2026.05 报道 · 一餐约 15 元，按选料而定', source: southGuide },
  { id: 'hongfu', name: '鸿福渔村', type: '聚餐', anchor: 'dorm4', location: '南堕地下',
    dishes: ['烤鱼', '石锅鱼', '辣椒炒肉', '红烧肉'], keyword: '鸿福渔村', approach: 0, source: southGuide },
  { id: 'jiachang369', name: '369家常菜馆', type: '聚餐', anchor: 'dorm4', location: '南堕小吃街',
    dishes: ['咸蛋黄茄子'], keyword: '369家常菜馆', approach: 0, source: southGuide },
  { id: 'gongshe', name: '人民公社大食堂', type: '聚餐', anchor: 'dorm4', location: '南堕小吃街 · 蒸菜馆',
    dishes: ['口味鸡'], keyword: '人民公社大食堂蒸菜馆', approach: 0 },
  { id: 'zhijiu', name: '芝九草堂', type: '甜品茶饮', anchor: 'north', location: '北门橙色招牌二楼',
    dishes: ['榴芒西米露', '榴莲薄饼披萨'], keyword: '芝九草堂 科大店', approach: 0 },
  { id: 'yidiandian', name: '1点点', type: '甜品茶饮', anchor: 'chem-shops', location: '锦熙楼负一楼 A10',
    dishes: ['四季奶青', '波霸奶茶', '冰激凌红茶', '六窨茉莉奶绿', '抹茶奶茶', '藏青盐咸奶绿', '阿华田', '可可芭蕾'],
    keyword: '一点点 锦熙楼', brandMenu: true, source: teaMenu,
    sourcedDishes: ['四季奶青','六窨茉莉奶绿','抹茶奶茶','藏青盐咸奶绿','阿华田','可可芭蕾'], approach: 3 },
  { id: 'yihe', name: '益禾堂', type: '甜品茶饮', anchor: 'dining8', location: '八珍楼内',
    dishes: ['益禾烤奶', '薄荷奶绿', '泷珠奶茶'], keyword: '益禾堂', brandMenu: true, approach: 5 },
  { id: 'chayan', name: '茶颜悦色', type: '甜品茶饮', anchor: 'dorm4', location: '南园食府门口',
    dishes: ['幽兰拿铁', '声声乌龙', '桂花弄'], keyword: '茶颜悦色', brandMenu: true, approach: 0 },
  { id: 'mixue', name: '蜜雪冰城', type: '甜品茶饮', anchor: 'dorm4', location: '南堕小吃街',
    dishes: ['冰鲜柠檬水', '新鲜冰淇淋', '草莓摇摇奶昔', '茉莉奶绿', '雪王雪顶咖啡'], keyword: '蜜雪冰城 南堕', brandMenu: true, approach: 0 },
]

// Old school accounts and directory listings are searchable, not meal suggestions.
const directory = (id: number) => ['找查网 · 历史门店资料', `https://www.zaoseo.com/place/${id}`]
const localIndex = ['找查网 · 科大商圈历史资料', 'https://www.zaoseo.com/city/湘潭/湖南科技大学/page/2']
const archive: Spot[] = [
  { id: 'story-sanbai', name: '三白馆 · 往期窗口', type: '食堂', anchor: 'dining3', location: '三区食堂',
    dishes: ['烧鹅饭', '铁板鱿鱼饭'], keyword: '三白馆', approach: -3, source: campusStory,
    notes: { 烧鹅饭: '随笔里写到的搭配：酱辣椒、土豆丝和腌包菜', 铁板鱿鱼饭: '鱿鱼和玉米、洋葱一起上铁板' } },
  { id: 'story-qixing', name: '七星阁 · 往期窗口', type: '食堂', anchor: 'dining7', location: '七区食堂',
    dishes: ['炒米线'], keyword: '七星阁', approach: 5, source: campusStory },
  { id: 'story-bazhen', name: '八珍楼 · 往期窗口', type: '食堂', anchor: 'dining8', location: '八区食堂 · 负一楼',
    dishes: ['木耳肉丝河粉'], keyword: '八珍楼', approach: 5, source: campusStory,
    notes: { 木耳肉丝河粉: '清汤河粉，配木耳肉丝、生菜和葱花' } },
  { id: 'shandangjia', name: '膳当家黄焖鸡米饭', type: '快餐', anchor: 'north', location: '科大北门 · 11 号门面',
    dishes: ['黄焖鸡米饭', '私房排骨', '酸梅汁', '金桔柠檬汁'], keyword: '膳当家 科大北门', approach: 0, source: directory(1282627) },
  { id: 'qiaqia', name: '恰恰烤鱼', type: '聚餐', anchor: 'north', location: '赤马路 · 科大北门旁',
    dishes: ['青藤椒烤鱼', '麻辣烤鱼', '酸菜烤鱼', '重庆豆花烤鱼', '茄香泡椒烤鱼'], keyword: '恰恰烤鱼 科大店', approach: 0, source: directory(1098354) },
  { id: 'guojiaban', name: '果家班', type: '甜品茶饮', anchor: 'north', location: '科大北门店',
    dishes: ['芝士多肉葡萄', '芝士芒芒', '小莉拿铁', '草莓牛乳茶', '红糖珍珠奶茶'], keyword: '果家班 科大北门', approach: 0, source: localIndex },
  { id: 'nanbeigushi', name: '南北故事', type: '聚餐', anchor: 'north', location: '科大北门店',
    dishes: ['牛肉馅饼', '葱花饼', '香煎鲫鱼', '丝瓜肉沫汤', '衡山香干'], keyword: '南北故事 科大北门', approach: 0, source: localIndex },
  { id: 'jigongbao', name: '重庆鸡公煲特色干锅', type: '聚餐', anchor: 'dorm4', location: '南堕 · 南堕落街店',
    dishes: ['重庆鸡公煲', '蒜香排骨煲', '牛腩煲', '姜汁松花蛋', '麻油金针菇'], keyword: '重庆鸡公煲 南堕落街', approach: 0, source: localIndex },
  { id: 'waxian', name: '蛙鲜汇', type: '聚餐', anchor: 'north', location: '科大北门 · 步步高广场附近',
    dishes: ['紫苏炭烤牛蛙', '香辣炭烤牛蛙', '黄金脆皮虾', '香酥鱿鱼圈'], keyword: '蛙鲜汇 湘潭科大店', approach: 0, source: directory(321605) },
  { id: 'wanzhou', name: '重庆万州烤鱼', type: '聚餐', anchor: 'north', location: '科大北门 · 步步高美食广场 13 号',
    dishes: ['万州烤鱼', '香辣烤钳鱼', '干锅牛肉', '香辣虾'], keyword: '重庆万州烤鱼 科大店', approach: 0, source: directory(1004722) },
  { id: 'shuyi', name: '书亦烧仙草', type: '甜品茶饮', anchor: 'north', location: '科大北门 · 赤马路 986 号',
    dishes: ['生椰烧仙草', '小芋圆烧仙草', '黑糖小芋圆奶茶', '葡萄酸奶冰', '焦糖珍珠奶茶'], keyword: '书亦烧仙草 科大北门', approach: 0, source: directory(177083) },
  { id: 'canyang', name: '灿阳斋黄焖鸡米饭', type: '快餐', anchor: 'dorm4', location: '南堕 · 南校堕落街',
    dishes: ['黄焖鸡米饭', '黄焖豆腐', '黄焖腐竹', '麻辣黄焖排骨', '原味螺蛳粉'], keyword: '灿阳斋 南校店', approach: 0, source: directory(1343407) },
  { id: 'moguofang', name: '魔锅坊麻辣香锅', type: '快餐', anchor: 'dorm4', location: '南堕 · 吉瑞祥超市附近',
    dishes: ['麻辣香锅', '红烧肉盖浇饭', '卤肉饭', '土豆粉'], keyword: '魔锅坊 南堕', approach: 0, source: directory(1046641) },
]

export function pointOf(place: CampusPlace, layout: MapLayout): Position {
  if (place.id === 'chem-shops') return shopFocus(layout)
  const t = layout[place.id]
  return t ? { x: t.x, z: t.z } : { x: place.position[0], z: place.position[2] }
}

const venues = [...spots, ...archive.map(s => ({ ...s, archive: true }))].map(spot => {
  const place = places.find(p => p.id === spot.anchor)!
  return { ...spot, place, approximate: spot.type !== '食堂' || !spot.anchor.startsWith('dining') }
})

export function nearbyFood(origin: Position, layout: MapLayout, includeArchive = false) {
  return venues.filter(s => includeArchive || !s.archive).map(spot => {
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
    word === '一楼' ? text.replaceAll('负一楼', '').includes(word) :
      text.replaceAll('冰激凌','冰淇淋').includes(word.replaceAll('冰激凌','冰淇淋'))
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
  const eligible = results.filter(spot => !spot.archive)
  const anchors = new Set(nearestAreas(eligible).map(spot => spot.anchor))
  return eligible.filter(spot => anchors.has(spot.anchor)).flatMap(spot =>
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
