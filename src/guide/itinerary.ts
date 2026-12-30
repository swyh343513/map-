import { metresPerUnit } from '../scene/campusLayout'
import { defaults } from '../scene/mapSettings'
import type { Point } from '../scene/campus'
import { placeById } from './directory'
import { createPlanner } from './planner'

// Both maps and class changes use the published layout, never a private edit.
let planner: ReturnType<typeof createPlanner> | undefined
export const publishedPlanner = () => (planner ??= createPlanner(defaults))
export const travelMinutes = (metres: number, bike = false) => Math.ceil(metres / (bike ? 200 : 75))

// Bound the cache: interactive searches often repeat the same legs while typing.
const cache = new Map<string, ReturnType<ReturnType<typeof createPlanner>['route']>>()
function segment(from: string, to: string, bike: boolean) {
  const key = [from, to, bike].join(':')
  if (!cache.has(key)) {
    if (cache.size >= 96) cache.delete(cache.keys().next().value!)
    cache.set(key, publishedPlanner().route(placeById(from), placeById(to), bike))
  }
  return cache.get(key)
}
export function itinerary(ids: string[], bike = false) {
  const path: Point[] = [],
    via: Point[] = [],
    legs: number[] = []
  for (let i = 1; i < ids.length; i++) {
    const leg = segment(ids[i - 1], ids[i], bike)
    if (!leg) return null
    path.push(...leg.path.slice(i === 1 ? 0 : 1))
    if (i < ids.length - 1) via.push(path[path.length - 1])
    legs.push(leg.length * metresPerUnit)
  }
  const metres = legs.reduce((sum, d) => sum + d, 0)
  return { ids, bike, path, via, legs, metres, minutes: travelMinutes(metres, bike) }
}
export type Itinerary = NonNullable<ReturnType<typeof itinerary>>
