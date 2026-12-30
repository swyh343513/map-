import assert from 'node:assert/strict'
import { campusSeason, scenery, validMode } from '../src/seasons.ts'
import { places } from '../src/scene/campus.ts'
import { stamps } from '../src/guide/stamps.ts'

const expected = [
  'winter',
  'winter',
  'spring',
  'spring',
  'spring',
  'summer',
  'summer',
  'summer',
  'autumn',
  'autumn',
  'autumn',
  'winter',
]
expected.forEach((season, i) => {
  const midnight = Date.UTC(2026, i, 1, -8)
  assert.equal(campusSeason(midnight), season)
  assert.equal(campusSeason(midnight - 1), expected.at(i - 1))
  assert.equal(validMode(season), season)
  const { place, stop } = scenery[season]
  assert.equal(places.find((p) => p.id === place)?.name, stop)
})
for (const invalid of ['snow', 'toString', '', null]) assert.equal(validMode(invalid), 'auto')
for (const stamp of stamps)
  assert.ok(
    places.some((p) => p.id === stamp.place),
    stamp.name,
  )
console.log('PASS campus seasons, month boundaries in China, seasonal stops and stamp links')
