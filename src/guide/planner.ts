import { type CampusPlace, type Point } from '../scene/campus.ts'
import { campusOutline, roads, walkingPaths } from '../scene/campusLayout.ts'
import { buildWorld } from '../scene/geometry.ts'
import { stamps } from './stamps.ts'
import type { MapLayout } from '../scene/EditableGroup'
import { pointOf } from '../food/food.ts'

// One model unit per cell. The extra blocked border keeps all neighbour offsets in bounds.
const xs = campusOutline.map((p) => p[0]),
  zs = campusOutline.map((p) => p[1])
const left = Math.floor(Math.min(...xs)) - 1,
  top = Math.floor(Math.min(...zs)) - 1
const width = Math.ceil(Math.max(...xs)) - left + 2,
  height = Math.ceil(Math.max(...zs)) - top + 2
const size = width * height
const cell = (x: number, z: number) => (z - top) * width + x - left
const point = (i: number): Point => [(i % width) + left, Math.floor(i / width) + top]
const steps = [-1, 0, 1]
  .flatMap((dx) => [-1, 0, 1].map((dz) => ({ dx, dy: dz * width })))
  .filter((s) => s.dx || s.dy)

function trace(grid: Uint8Array, lines: Point[][], value: number) {
  for (const line of lines)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 2))
      for (let k = 0; k <= n; k++) {
        const a = Math.round(x + (dx * k) / n),
          b = Math.round(z + (dz * k) / n)
        if (a < left || a >= left + width || b < top || b >= top + height) continue
        const i = cell(a, b)
        if (grid[i]) grid[i] = value
      }
    }
}

export function createPlanner(layout: MapLayout) {
  const world = buildWorld(layout)
  // 0 blocked, 1 road, 2 footpath, 3 other open ground. Only keep the main
  // connected component so endpoints cannot snap to an isolated courtyard.
  const grid = new Uint8Array(size)
  for (let i = 0; i < size; i++) if (world.walkable(...point(i))) grid[i] = 3
  const connected = new Uint8Array(size)
  const queue = [cell(33, 19)] // south bank of 月湖
  if (!grid[queue[0]]) queue[0] = grid.indexOf(3)
  connected[queue[0]] = 3
  for (let j = 0; j < queue.length; j++) {
    const i = queue[j]
    for (const n of [i + 1, i - 1, i + width, i - width])
      if (grid[n] && !connected[n]) {
        connected[n] = 3
        queue.push(n)
      }
  }
  trace(connected, walkingPaths, 2)
  trace(connected, roads, 1)
  const snapped = new Map<string, number>()
  function snap(place: CampusPlace) {
    const cached = snapped.get(place.id)
    if (cached !== undefined) return cached
    const approach = stamps.find((s) => s.place === place.id)
    const { x, z } =
      approach?.x !== undefined && approach.z !== undefined ? approach : pointOf(place, layout)
    let best = Infinity,
      result = -1
    for (const i of queue) {
      const [a, b] = point(i)
      const d = Math.hypot(x - a, z - b) + (connected[i] === 1 ? 0 : 1.5)
      if (d < best) {
        best = d
        result = i
      }
    }
    const id = best <= 18 ? result : -1
    snapped.set(place.id, id)
    return id
  }
  function route(from: CampusPlace, to: CampusPlace, bike: boolean) {
    const start = snap(from),
      end = snap(to)
    if (start < 0 || end < 0) return null
    // Integer-weight Dijkstra. Off-road connections allow for gaps in traced roads;
    // cycling penalizes these and footpaths more strongly. No diagonal corner cuts.
    const cost = bike ? [0, 1, 5, 6] : [0, 1, 1, 3]
    const dist = new Float64Array(size).fill(Infinity),
      prev = new Int32Array(size)
    const buckets: number[][] = [[start]]
    dist[start] = 0
    for (let d = 0; d < buckets.length; d++)
      for (const i of buckets[d] ?? []) {
        if (d !== dist[i]) continue
        if (i === end) {
          const path: Point[] = [point(i)]
          let length = 0
          for (let n = end; n !== start; n = prev[n]) {
            const delta = Math.abs(n - prev[n])
            length += delta === 1 || delta === width ? 1 : Math.SQRT2
            path.push(point(prev[n]))
          }
          return { path: path.reverse(), length }
        }
        for (const { dx, dy } of steps) {
          const n = i + dx + dy
          if (!connected[n] || !connected[i + dx] || !connected[i + dy]) continue
          const next = d + (dx && dy ? 14 : 10) * (cost[connected[i]] + cost[connected[n]])
          if (next >= dist[n]) continue
          dist[n] = next
          prev[n] = i
          ;(buckets[next] ??= []).push(n)
        }
      }
    return null
  }
  return { route, buildings: world.buildings, lakes: world.lakes }
}
