import { CatmullRomCurve3, Vector3 } from 'three'
import { places } from './campus'
import type { MapLayout } from './EditableGroup'
export function aerialTrack(ids: string[], layout: MapLayout, scale: number) {
  const curve = new CatmullRomCurve3(
    ids.map((id) => {
      const [x, , z] = places.find((p) => p.id === id)!.position
      return new Vector3(layout[id]?.x ?? x, 2.4, layout[id]?.z ?? z).multiplyScalar(scale)
    }),
  )
  return (p: number, aspect: number, focus: Vector3, axis: Vector3) => {
    // Smooth the approach to each landmark rather than sweeping past the buildings at full speed.
    const t = p * (ids.length - 1)
    const segment = Math.floor(t),
      u = t - segment
    curve.getPoint((segment + u * u * (3 - 2 * u)) / (ids.length - 1), focus)
    const turn = -0.55 + 1.22 * p
    const lift = Math.sin(Math.PI * u) ** 2
    axis.set(Math.sin(turn), 0.52 + 0.35 * lift, Math.cos(turn)).normalize()
    return (36 + 46 * lift) * Math.max(1, Math.min(2, 0.92 / aspect))
  }
}
