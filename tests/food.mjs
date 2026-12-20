import assert from 'node:assert/strict'
import layout from '../public/campus-layout.json' with { type: 'json' }
import { places } from '../src/scene/campus.ts'
import { buildWorld } from '../src/scene/walk.ts'
import { filterFood, matchedDish, nearbyFood, pointOf } from '../src/food/food.ts'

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
assert.equal(filterFood(list,'食堂','糖水').length, 0)
assert.equal(filterFood(list,'全部','',[]).length, 0)
assert.deepEqual(filterFood(list,'全部','',[list[1].id]), [list[1]])
const [street] = filterFood(list,'全部',' 七区   汉堡 ')
assert.equal(matchedDish(street,'七区 汉堡'), '文芙汉堡')
const world = buildWorld(layout, [])
for (const spot of list) {
  const { x, z } = spot.target
  assert.ok(world.walkable(x,z), `${spot.name} 的指引点不可站立`)
  assert.equal(at(spot.anchor).find(s => s.id === spot.id).distance, 0)
}
for (const p of places) {
  const distances = at(p.id).map(s => s.distance)
  assert.ok(distances.every((d,i) => Number.isFinite(d) && (!i || distances[i-1] <= d)), p.id)
}
console.log(`美食推荐通过：${places.length} 个出发地、${list.length} 个可站立的指引点、分类搜索和收藏过滤`)
