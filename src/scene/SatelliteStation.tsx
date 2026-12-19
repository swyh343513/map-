import { useMemo } from 'react'
import { CatmullRomCurve3, DoubleSide, Vector2, Vector3 } from 'three'

type Position = [number, number, number]

function Strut({ start, end, radius = 0.04, color = '#c9d4d3' }: {
  start: Position; end: Position; radius?: number; color?: string
}) {
  const curve = useMemo(() => new CatmullRomCurve3([new Vector3(...start), new Vector3(...end)]), [start, end])
  return <mesh castShadow>
    <tubeGeometry args={[curve, 1, radius, 6, false]}/>
    <meshStandardMaterial color={color} roughness={0.58} metalness={0.24}/>
  </mesh>
}

// Local dimensions are schematic. The photo constrains the profile, not the surveyed diameter.
export function SatelliteStation() {
  const profile = useMemo(() => Array.from({ length: 17 }, (_, index) => {
    const radius = index * 4.1 / 16
    return new Vector2(radius, radius * radius / 10)
  }), [])
  return <group>
    <mesh position={[0, 0.08, 0]} receiveShadow>
      <cylinderGeometry args={[2.6, 2.8, 0.16, 64]}/>
      <meshStandardMaterial color="#dedbc7"/>
    </mesh>
    <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.7, 1.9, 0.32, 32]}/>
      <meshStandardMaterial color="#bec5b9"/>
    </mesh>
    <mesh position={[0, 3.06, 0]} castShadow>
      <cylinderGeometry args={[0.70, 0.94, 5.52, 40]}/>
      <meshStandardMaterial color="#e7ebe4" roughness={0.65}/>
    </mesh>
    {Array.from({ length: 20 }, (_, index) => {
      const angle = index * Math.PI / 10
      return <Strut key={index} start={[Math.cos(angle)*.94, 0.4, Math.sin(angle)*.94]}
        end={[Math.cos(angle) * 0.7, 5.75, Math.sin(angle) * 0.7]} radius={0.035}/>
    })}
    <mesh position={[0, 5.83, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.6, 0.6, 2, 24]}/>
      <meshStandardMaterial color="#aabcb9" metalness={0.35} roughness={0.5}/>
    </mesh>
    {[.57,3.08,5.18].map((y,i)=><mesh key={y} position-y={y} castShadow>
      <cylinderGeometry args={[1.02-i*.108,1.02-i*.108,.135,24]}/>
      <meshStandardMaterial color="#9ba9a8"/>
    </mesh>)}
    <group position={[0, 5.83, 0]} rotation={[0, 0, -.53]}>
      <mesh castShadow><boxGeometry args={[1.15,3.01,1.34]}/><meshStandardMaterial color="#c6d0ce"/></mesh>
      <mesh position={[0,-1.55,0]} castShadow><boxGeometry args={[1.49,1.05,1.5]}/><meshStandardMaterial color="#acb8b6"/></mesh>
      <group position={[0,1.45,0]}>
      <mesh castShadow>
        <latheGeometry args={[profile, 48]}/>
        <meshStandardMaterial color="#f4f4ee" roughness={0.44} metalness={0.12} side={DoubleSide}/>
      </mesh>
      <mesh position={[0, 4.1 ** 2 / 10, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[4.1, 0.055, 6, 48]}/>
        <meshStandardMaterial color="#dde5e2" metalness={0.28} roughness={0.5}/>
      </mesh>
      {Array.from({ length: 16 }, (_, index) => {
        const angle = index * Math.PI / 8
        const point = (radius: number, y: number): Position => [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
        const seam = new CatmullRomCurve3(Array.from({ length: 13 }, (_, step) => {
          const radius = 0.25 + step * 3.82 / 12
          return new Vector3(...point(radius, radius ** 2 / 10 + 0.012))
        }))
        const nextAngle = angle + Math.PI / 8
        return <group key={index}>
          <mesh>
            <tubeGeometry args={[seam, 12, 0.012, 4, false]}/>
            <meshStandardMaterial color="#cdd7d5" roughness={0.8}/>
          </mesh>
          <Strut start={point(0.72, -0.55)} end={point(2.5, 0.12)}/>
          <Strut start={point(2.5, 0.12)} end={point(4.05, 1.56)}/>
          <Strut start={point(2.5, 0.12)} end={[Math.cos(nextAngle) * 4.05, 1.56, Math.sin(nextAngle) * 4.05]}/>
        </group>
      })}
      {[1.5, 2.9].map(radius => <mesh key={radius} position={[0, radius ** 2 / 10 + 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.012, 4, 72]}/>
        <meshStandardMaterial color="#d4ddda"/>
      </mesh>)}
      {[0, 2 * Math.PI / 3, 4 * Math.PI / 3].map(angle => <Strut key={angle}
        start={[3.65 * Math.cos(angle), 3.65 ** 2 / 10, 3.65 * Math.sin(angle)]}
        end={[0, 3.35, 0]} radius={0.052} color="#e1e8e5"/>)}
      <mesh position={[0, 3.3, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.38, 0.55, 20]}/>
        <meshStandardMaterial color="#d8e0de" metalness={0.28} roughness={0.5}/>
      </mesh>
      <Strut start={[0, 3.55, 0]} end={[0, 3.83, 0]} radius={0.025}/>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.32, 0.9, 20]}/>
        <meshStandardMaterial color="#e8ede7"/>
      </mesh>
      </group>
    </group>
  </group>
}
