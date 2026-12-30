import { validStops, readRoute, routeParams, stampIndices } from '../src/guide/journey.ts'
import { stamps } from '../src/guide/stamps.ts'
import assert from 'node:assert/strict'
import { createPlanner } from '../src/guide/planner.ts'
import { animals, placeById, searchCampus, trails, services } from '../src/guide/directory.ts'
import { buildWorld } from '../src/scene/geometry.ts'
import { places } from '../src/scene/campus.ts'
import { nearbyFood, foodChoices } from '../src/food/food.ts'
import { filterDishes, makeMenu } from '../src/food/menu.ts'
import layout from '../public/campus-layout.json' with { type: 'json' }

const planner = createPlanner(layout)
const { walkable } = buildWorld(layout)
const lake = placeById('lake')
for (const place of places)
  for (const bike of [false, true]) {
    const route = planner.route(lake, place, bike)
    assert.ok(route, place.name)
    assert.equal(route.length === 0, place === lake)
    route.path.forEach(([x, z], i) => {
      assert.ok(walkable(x, z), place.name)
      if (i) {
        const [a, b] = route.path[i - 1]
        assert.ok(Math.hypot(x - a, z - b) <= Math.SQRT2)
        assert.ok(walkable((a + x) / 2, (b + z) / 2), place.name)
      }
    })
  }
for (const id of [...trails.flatMap((t) => t.stops), ...services.flatMap((g) => g.ids)])
  assert.ok(placeById(id), id)
assert.equal(searchCampus('从北区图书馆到立德楼')[0].url, '/route?from=north-library&to=lide')
assert.equal(searchCampus('立德楼附近吃什么')[0].url, '/food?place=lide')
assert.match(searchCampus('哪里适合拍照')[0].url, /^\/services/)
for (const pet of animals) assert.equal(searchCampus('想看看' + pet.name)[0].url, pet.url)
const choices = foodChoices(filterDishes(nearbyFood({ x: 0, z: 0 }, layout), '米饭'), '')
assert.ok(choices.every((p) => p.dish.includes('饭')))
const menu = makeMenu(choices, () => 0)
assert.equal(new Set(menu.map((p) => p.dish)).size, 3)
assert.equal(makeMenu([choices[0], choices[0]]).length, 1)
console.log('PASS campus directory, both route modes for all landmarks, named pets and meal plans')

assert.deepEqual(
  stamps.slice(0, 8).map((s) => s.place),
  ['lake', 'lide', 'east', 'south-field', 'library', 'south', 'minghu', 'north-library'],
)
assert.deepEqual([...stampIndices([0, 0, 7, '9', -1, 12])], [0, 7])
assert.deepEqual(validStops(['lake', 'unknown', 'lake', 'east', null]), ['lake', 'east'])
for (const { stops } of trails) {
  assert.deepEqual(readRoute(new URLSearchParams(routeParams(stops))), stops)
}
assert.deepEqual(readRoute(new URLSearchParams('from=lake&to=east&via=unknown,lake,lide,lide,east')), [
  'lake',
  'lide',
  'east',
])
