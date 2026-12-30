import { places } from '../scene/campus.ts'
import { stamps } from './stamps.ts'

export const maxStops = 6
// Fixed endpoints, at most 4! waypoint orders. Keep the user's order on a tie.
export function bestOrder(ids: string[], distance: (from: string, to: string) => number) {
  if (ids.length < 4 || ids.length > maxStops || new Set(ids).size !== ids.length) return null
  const costs = new Map<string, number>()
  function leg(a: string, b: string) {
    const key = a + '>' + b
    if (!costs.has(key)) costs.set(key, distance(a, b))
    return costs.get(key)!
  }
  const end = ids[ids.length - 1]
  let metres = Infinity,
    best = ids
  function visit(path: string[], left: string[], total: number) {
    if (total >= metres) return
    const last = path[path.length - 1]
    if (!left.length) {
      const length = total + leg(last, end)
      if (length < metres - 0.001) {
        metres = length
        best = [...path, end]
      }
      return
    }
    for (const id of left)
      visit(
        [...path, id],
        left.filter((v) => v !== id),
        total + leg(last, id),
      )
  }
  visit([ids[0]], ids.slice(1, -1), 0)
  return Number.isFinite(metres) ? { ids: best, metres } : null
}
export function validStops(ids: unknown) {
  if (!Array.isArray(ids)) return []
  return Array.from(
    new Set(ids.filter((id): id is string => places.some((p) => p.id === id))),
  ).slice(0, maxStops)
}
export function stampIndices(value: unknown) {
  return new Set<number>(
    Array.isArray(value) ? value.filter((i) => Number.isInteger(i) && stamps[i]) : [],
  )
}
export function routeParams(stops: string[], bike = false) {
  const via = stops.slice(1, -1)
  return {
    from: stops[0],
    to: stops[stops.length - 1],
    mode: bike ? 'bike' : 'walk',
    ...(via.length ? { via: via.join(',') } : {}),
  }
}
export const routeUrl = (stops: string[], bike = false) =>
  `/route?${new URLSearchParams(routeParams(stops, bike))}`
export function readRoute(params: URLSearchParams) {
  const known = (id: string | null) => places.find((p) => p.id === id)?.id
  const from = known(params.get('from')) ?? (params.get('to') === 'east' ? 'lake' : 'east')
  const to = known(params.get('to')) ?? (from === 'lake' ? 'lide' : 'lake')
  const via = validStops(params.get('via')?.split(','))
    .filter((id) => id !== from && id !== to)
    .slice(0, maxStops - 2)
  return [from, ...via, to]
}
