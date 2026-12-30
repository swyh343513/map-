import assert from 'node:assert/strict'
import layout from '../public/campus-layout.json' with { type: 'json' }
import { places } from '../src/scene/campus.ts'
import { buildWorld } from '../src/scene/geometry.ts'
import { searchCampus } from '../src/guide/directory.ts'
import { filterDishes } from '../src/food/menu.ts'
import { drawFood, filterFood, foodChoices, matchedDish, nearbyFood, nearestAreas, pointOf } from '../src/food/food.ts'

const at = (id, map = layout) => nearbyFood(pointOf(places.find(p => p.id === id), map), map)
const list = at('north-library')
assert.equal(list[0].anchor, 'dining6')
assert.equal(at('dorm8')[0].anchor, 'dining8')
assert.equal(at('north')[0].name, '北门小吃街')
assert.equal(at('dorm7')[0].name, '后街美食街')
assert.equal(at('north-library', {...layout, 'north-library': {x: 0, z: -87}})[0].anchor, 'dining8')
assert.equal(new Set(list.map(s => s.id)).size, list.length)
assert.equal(filterFood(list,'食堂','').length, 8)
assert.equal(filterFood(list,'小吃街','').length, 4)
assert.ok(list.length >= 25 && list.flatMap(s => s.dishes).length >= 80)
assert.equal(filterFood(list,'快餐','霸碗').length, 2)
assert.equal(filterFood(list,'甜品茶饮','一点点')[0].anchor, 'chem-shops')
assert.equal(filterFood(list,'聚餐','南堕 烤鱼')[0].name, '鸿福渔村')
const moved = at('chem-shops', {...layout, 'jinxi-a':{x:60,z:20,scaleX:1,scaleZ:1}, 'jinxi-b':{x:68,z:20,scaleX:1,scaleZ:1}})
assert.equal(moved[0].target.x, 64)
assert.equal(moved[0].distance, 0)
assert.equal(moved[0].target.name, '锦熙楼')
assert.equal(filterFood(list,'食堂','糖水').length, 0)
assert.equal(filterFood(list,'全部','',[]).length, 0)
assert.deepEqual(filterFood(list,'全部','',[list[1].id]), [list[1]])
const [street] = filterFood(list,'全部',' 七区   汉堡 ')
assert.equal(matchedDish(street,'七区 汉堡'), '文芙汉堡')
assert.deepEqual(foodChoices(list,'糖水'), [{id:'houjie',dish:'顺记糖水'}])
const options = (query) => foodChoices(filterFood(list,'全部',query), query)
assert.deepEqual(options('八区 负一楼 牛杂'), [{id:'bazhen',dish:'牛杂米粉'}])
assert.deepEqual(options('八区 一楼'), [{id:'bazhen',dish:'莫小喃水饺'}])
assert.deepEqual(options('炸鸡腿'), [{id:'linyu',dish:'炸鸡腿'}])
assert.deepEqual(options('二区 二楼'), [{id:'erzhi',dish:'螺王王螺蛳粉'}])
assert.deepEqual(options('七区 汉堡'), [{id:'houjie',dish:'文芙汉堡'}])
assert.deepEqual(options('八珍楼 水饺 蒸菜'), [])
assert.deepEqual(drawFood([], []), [])
const canteen = foodChoices(filterFood(list,'食堂','',['erzhi']), '')
assert.ok(canteen.length >= 4)
let history = []
for (const _ of canteen) {
  const next = drawFood(canteen, history)
  assert.ok(!history.some(item => item.dish === next[0].dish))
  history = next
}
assert.notEqual(drawFood(canteen, history)[0].dish, history[0].dish)
const twoShops = options('小炒黄牛肉拌饭')
assert.equal(twoShops.length, 2)
assert.equal(drawFood(twoShops, twoShops)[0].id, twoShops[1].id)
const world = buildWorld(layout)
const all = nearbyFood(pointOf(places.find(p=>p.id==='north-library'),layout),layout,true)
const archive = all.filter(s=>s.archive)
assert.equal(new Set(all.map(s=>s.id)).size,all.length)
assert.ok(archive.length >= 11 && archive.flatMap(s=>s.dishes).length >= 40)
assert.ok(list.flatMap(s=>s.dishes).length >= 104)
assert.deepEqual(foodChoices(all,''),foodChoices(list,''))
assert.deepEqual(foodChoices(archive,''),[])
assert.equal(filterFood(filterDishes(all,'粉面'),'食堂','七区 炒米线')[0].anchor,'dining7')
assert.equal(filterFood(archive,'全部','八区 一楼').length,0)
assert.equal(filterFood(all,'聚餐','北门 青藤椒')[0].id,'qiaqia')
assert.equal(filterFood(all,'全部','南堕 冰淇淋')[0].id,'nandu')
assert.ok(searchCampus('木耳肉丝河粉').some(s=>s.url.includes('/food?place=dining8')))
for (const s of all) {
  if (s.archive || s.price || s.prices) assert.equal(new URL(s.source[1]).protocol,'https:')
  for (const name of [...Object.keys(s.prices ?? {}),...(s.sourcedDishes ?? [])]) assert.ok(s.dishes.includes(name))
  assert.ok(world.walkable(s.target.x,s.target.z))
}
console.log(`美食资料：共 ${all.length} 张卡片，含 ${archive.length} 条往期记录，历史店铺不参与选餐`)
for (const spot of list) {
  assert.equal(new Set(spot.dishes).size, spot.dishes.length)
  for (const dish of Object.keys(spot.notes ?? {})) assert.ok(spot.dishes.includes(dish))
  const { x, z } = spot.target
  assert.ok(world.walkable(x,z), `${spot.name} 的指引点不可站立`)
  assert.equal(at(spot.anchor).find(s => s.id === spot.id).distance, 0)
}
for (const p of places) {
  const ranked = at(p.id)
  const distances = ranked.map(s => s.distance)
  assert.ok(distances.every((d,i) => Number.isFinite(d) && (!i || distances[i-1] <= d)), p.id)
  const anchors = [...new Set(ranked.map(s => s.anchor))].slice(0,3)
  assert.deepEqual(nearestAreas(ranked).map(s => s.anchor), anchors)
  const choices = foodChoices(ranked,'')
  assert.deepEqual(choices.map(c => c.id), ranked.filter(s => anchors.includes(s.anchor)).flatMap(s => s.dishes.map(() => s.id)))
}
console.log(`美食推荐通过：${places.length} 个出发地、${list.length} 张卡片、${list.flatMap(s=>s.dishes).length} 个点单选项，含地图指引、菜品轮换和分类搜索`)
