import { useMemo, useRef } from 'react'
import { Html, Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Box3, CurvePath, LineCurve3, Vector3 } from 'three'
import type { Flight } from './TrailPanel'
import type { Itinerary } from '../guide/itinerary'

export function useTrailGeometry(plan?: Itinerary) {
  return useMemo(() => {
    if (!plan) return
    const points = plan.path.map(([x, z]) => new Vector3(x, 0.65, z))
    const curve = new CurvePath<Vector3>()
    for (let i = 1; i < points.length; i++) curve.add(new LineCurve3(points[i - 1], points[i]))
    const stops = [
      points[0],
      ...plan.via.map(([x, z]) => new Vector3(x, 0.65, z)),
      points[points.length - 1],
    ]
    const bounds = new Box3().setFromPoints(points)
    return {
      curve,
      points,
      stops,
      center: bounds.getCenter(new Vector3()),
      span: bounds.getSize(new Vector3()),
    }
  }, [plan])
}
export type TrailGeometry = NonNullable<ReturnType<typeof useTrailGeometry>>

// Reserve the top toolbar and the two rows of controls below the route.
export function frameTrail(
  trail: TrailGeometry,
  flight: Flight,
  target: Vector3,
  axis: Vector3,
  width: number,
  height: number,
) {
  const { center, span, stops, curve } = trail
  axis.set(0, 1, 0.52).normalize()
  if (flight.playing || flight.stop !== null) {
    if (flight.stop !== null) target.copy(stops[flight.stop])
    else curve.getPoint(flight.progress.current, target)
    return Math.max(62, (42 * height) / width)
  }
  const tan = Math.tan((16 * Math.PI) / 180)
  const distance =
    Math.max(64, (span.x * height) / width / 0.79, span.z / Math.max(0.29, 0.9 - 235 / height)) /
      (2 * tan) +
    span.z * 0.24
  target.copy(center)
  target.z += (distance * tan * 70) / height
  return distance
}

export function TrailLine({ trail }: { trail: TrailGeometry }) {
  const dash = useRef<React.ComponentRef<typeof Line>>(null)
  const animate = useMemo(() => !matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useFrame(({ invalidate }, dt) => {
    if (!animate || !dash.current) return
    dash.current.material.dashOffset -= Math.min(0.12, dt) * 3
    invalidate()
  })
  const common = {
    points: trail.points,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    toneMapped: false,
    fog: false,
  }
  return (
    <>
      <Line {...common} color="#fff8dc" lineWidth={10} renderOrder={1000} />
      <Line {...common} color="#00655e" lineWidth={6.5} renderOrder={1001} />
      <Line
        {...common}
        ref={dash}
        color="#ffda72"
        dashed
        dashSize={1.3}
        gapSize={3}
        lineWidth={2.7}
        renderOrder={1002}
      />
      {trail.stops.map((p, i) => (
        <Html key={i} position={p} center zIndexRange={[3, 1]} style={{ pointerEvents: 'none' }}>
          <span className="trail-pin" data-end={i === trail.stops.length - 1}>
            {i === 0 ? '起' : i === trail.stops.length - 1 ? '终' : i}
          </span>
        </Html>
      ))}
    </>
  )
}
