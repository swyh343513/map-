import { useRef, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Group, Plane, Vector3 } from 'three'

export type MapTransform = { x: number; z: number; scaleX: number; scaleZ: number; rotation: number; kind?: string }
export type MapLayout = Record<string, MapTransform>

type Props = {
  id: string; title: string; editMode: boolean; position: [number, number, number]; layout: MapLayout
  onChange: (id: string, value: MapTransform) => void; onPick: (id: string, title: string) => void
  onDragStart: () => void; children: ReactNode
}

export function EditableGroup({ id, title, editMode, position, layout, onChange, onPick, onDragStart, children }: Props) {
  const group=useRef<Group>(null)
  const drag = useRef<{ offsetX: number; offsetZ: number } | null>(null)
  const value = layout[id] ?? { x: position[0], z: position[2], scaleX: 1, scaleZ: 1, rotation: 0 }
  const plane = new Plane(new Vector3(0, 1, 0), 0)
  const pointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!editMode) return
    event.stopPropagation(); onPick(id, title); onDragStart(); onChange(id, value)
    const hit = event.ray.intersectPlane(plane, new Vector3())
    if (!hit) return
    group.current?.parent?.worldToLocal(hit)
    drag.current = { offsetX: value.x - hit.x, offsetZ: value.z - hit.z }
    ;(event.target as unknown as { setPointerCapture?: (id:number)=>void }).setPointerCapture?.(event.pointerId)
  }
  const pointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!editMode || !drag.current) return
    event.stopPropagation()
    const hit = event.ray.intersectPlane(plane, new Vector3())
    if (hit) group.current?.parent?.worldToLocal(hit)
    if (hit) onChange(id, { ...value, x: hit.x + drag.current.offsetX, z: hit.z + drag.current.offsetZ })
  }
  const pointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (drag.current) { event.stopPropagation(); drag.current = null; (event.target as unknown as { releasePointerCapture?: (id:number)=>void }).releasePointerCapture?.(event.pointerId) }
  }
  return <group ref={group} position={[value.x, position[1], value.z]} rotation={[0, value.rotation, 0]} scale={[value.scaleX, 1, value.scaleZ]}
    onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}>
    {editMode && <mesh position={[0, 0.12, 0]}><boxGeometry args={[1, 0.08, 1]}/><meshBasicMaterial transparent opacity={0.001} depthWrite={false}/></mesh>}
    {children}
  </group>
}
