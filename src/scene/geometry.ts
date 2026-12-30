import { places, type Point } from './campus.ts'
import { campusOutline, housingBlocks, insidePolygon, waters } from './campusLayout.ts'
import type { MapLayout } from './EditableGroup'

export type Position = { x: number; z: number }
export const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z)

// Published building footprints and water polygons for route planning.
export function buildWorld(layout: MapLayout) {
  const buildings = [
    ...places
      .filter((p) => p.model && !p.model.endsWith('Gate'))
      .map((p) => ({
        id: p.id,
        x: p.position[0],
        z: p.position[2],
        width: p.footprint[0],
        depth: p.footprint[1],
      })),
    ...housingBlocks.map((p) => ({ ...p, x: p.position[0], z: p.position[1] })),
    ...Object.entries(layout).flatMap(([id, t]) => {
      if (!t.kind?.startsWith('building:')) return []
      const p = places.find((place) => place.model === t.kind?.slice(9))
      return p ? [{ id, x: t.x, z: t.z, width: p.footprint[0], depth: p.footprint[1] }] : []
    }),
  ].map((b) => {
    const t = layout[b.id]
    return {
      x: t?.x ?? b.x,
      z: t?.z ?? b.z,
      cos: Math.cos(t?.rotation ?? 0),
      sin: Math.sin(t?.rotation ?? 0),
      w: (b.width * (t?.scaleX ?? 1)) / 2 + 0.16,
      d: (b.depth * (t?.scaleZ ?? 1)) / 2 + 0.16,
    }
  })
  const lakes = waters.map((points, i) => {
    const place = places.find((p) => p.id === ['lake', 'minghu', 'sunlake'][i])
    const t = layout[place?.id ?? `water-${i}`]
    if (!t) return points
    const cx = place?.position[0] ?? points.reduce((s, p) => s + p[0], 0) / points.length
    const cz = place?.position[2] ?? points.reduce((s, p) => s + p[1], 0) / points.length
    return points.map(([x, z]): Point => {
      const dx = (x - cx) * t.scaleX,
        dz = (z - cz) * t.scaleZ
      return [
        t.x + dx * Math.cos(t.rotation) + dz * Math.sin(t.rotation),
        t.z - dx * Math.sin(t.rotation) + dz * Math.cos(t.rotation),
      ]
    })
  })
  function solid(x: number, z: number) {
    return buildings.some((b) => {
      const dx = x - b.x,
        dz = z - b.z
      return Math.abs(dx * b.cos - dz * b.sin) < b.w && Math.abs(dx * b.sin + dz * b.cos) < b.d
    })
  }
  function walkable(x: number, z: number) {
    return (
      insidePolygon(x, z, campusOutline) &&
      !lakes.some((lake) => insidePolygon(x, z, lake)) &&
      !solid(x, z)
    )
  }
  return { walkable, buildings, lakes }
}
