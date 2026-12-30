import { places } from '../scene/campus.ts'
import { stamps } from './stamps.ts'

export const maxStops = 6
export function validStops(ids: unknown) {
  if (!Array.isArray(ids)) return []
  return Array.from(new Set(ids.filter((id): id is string => places.some((p) => p.id === id)))).slice(
    0,
    maxStops,
  )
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
