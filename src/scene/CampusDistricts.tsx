import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, Object3D, Shape } from 'three'
import { housingBlocks, courts, sportPlaces } from './campusLayout'
import type { Point } from './campus'
import { EditableGroup, type MapLayout } from './EditableGroup'

type Piece = { position: [number, number, number]; size: [number, number, number]; color: string; placeId: string }

// All repeated residence details share one box geometry and one material.
function ResidenceBlocks({ onSelect }: { onSelect: (id: string) => void }) {
  const mesh = useRef<InstancedMesh>(null)
  const pieces = useMemo(() => {
    const result: Piece[] = []
    for (const block of housingBlocks) {
      const [x, z] = block.position
      const height = block.floors * 0.82
      const add = (dx: number, y: number, dz: number, w: number, h: number, d: number, color: string) => {
        result.push({ position: [x + dx,y,z + dz], size: [w,h,d], color, placeId: block.placeId })
      }
      add(0,0.13,0,block.width+0.4,0.26,block.depth+0.4,'#c9c6b0')
      add(0,height/2+0.25,0,block.width,height,block.depth,block.color)
      add(0,height+0.35,0,block.width+0.25,0.2,block.depth+0.25,'#a8b4a6')
      for (let floor = 0; floor < block.floors; floor++) {
        for (const side of [-1,1]) {
          const y = 0.76 + floor * 0.82
          add(0,y-0.35,side*(block.depth/2+0.08),block.width,0.1,0.28,'#f4edda')
          for (let column = 0; column < 9; column++) {
            add((column-4)*block.width/9,y,side*(block.depth/2+0.035),block.width/13,0.49,0.065,'#648b91')
          }
          // Balcony rails and a recessed stairwell give the repeated facades depth.
          add(0,y,side*(block.depth/2+0.1),0.75,0.59,0.18,'#98a99b')
        }
      }
      add(0,0.6,block.depth/2+0.13,1.2,1,0.2,'#617f7a')
      add(0,1.25,block.depth/2+0.45,2.1,0.14,1.1,'#d1b89a')
    }
    return result
  }, [])
  useLayoutEffect(() => {
    if (!mesh.current) return
    const transform = new Object3D()
    pieces.forEach((piece,index) => {
      transform.position.set(...piece.position)
      transform.scale.set(...piece.size)
      transform.updateMatrix()
      mesh.current!.setMatrixAt(index,transform.matrix)
      mesh.current!.setColorAt(index,new Color(piece.color))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [pieces])
  return <instancedMesh ref={mesh} args={[undefined,undefined,pieces.length]} castShadow receiveShadow onClick={event => {
    if (event.instanceId === undefined) return
    event.stopPropagation()
    onSelect(pieces[event.instanceId].placeId)
  }}>
    <boxGeometry args={[1,1,1]}/><meshStandardMaterial roughness={0.85}/>
  </instancedMesh>
}

function Oval({ width, length, color, y, stroke = 0 }: { width: number; length: number; color: string; y: number; stroke?: number }) {
  const shape = useMemo(() => {
    function outline(w: number, l: number) {
      const result = new Shape()
      const radius = w / 2
      const halfStraight = (l - w) / 2
      result.absarc(0,-halfStraight,radius,Math.PI,0,false)
      result.lineTo(radius,halfStraight)
      result.absarc(0,halfStraight,radius,0,Math.PI,false)
      result.closePath()
      return result
    }
    const result = outline(width,length)
    if (stroke) result.holes.push(outline(width-2*stroke,length-2*stroke))
    return result
  }, [width,length,stroke])
  return <mesh rotation={[-Math.PI/2,0,0]} position={[0,y,0]} receiveShadow><shapeGeometry args={[shape,48]}/><meshStandardMaterial color={color}/></mesh>
}

function Line({ points, color = '#f4efe0', width = 0.055, y = 0.2 }: { points: Point[]; color?: string; width?: number; y?: number }) {
  return <group>{points.slice(1).map(([x,z],index) => {
    const [previousX,previousZ] = points[index]
    return <mesh key={index} position={[(x+previousX)/2,y,(z+previousZ)/2]} rotation={[-Math.PI/2,0,-Math.atan2(z-previousZ,x-previousX)]}>
      <planeGeometry args={[Math.hypot(x-previousX,z-previousZ),width]}/><meshBasicMaterial color={color}/>
    </mesh>
  })}</group>
}

function SportsGround({ width, length }: { width: number; length: number }) {
  return <group>
    <Oval width={width+1} length={length+1} color="#d9c8aa" y={0.06}/>
    <Oval width={width} length={length} color="#be8271" y={0.08}/>
    {Array.from({length:5},(_,index) => <Oval key={index} width={width-index*0.65-0.5} length={length-index*0.65-0.5} color="#ead9c3" y={0.11} stroke={0.05}/>)}
    <Oval width={width-4} length={length-4} color="#8dad76" y={0.12}/>
    <mesh position={[0,0.15,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width-5,length-11]}/><meshStandardMaterial color="#79a779"/></mesh>
    {[-1,1].map(side => <group key={side}>
      <Line points={[[-(width-5)/2,side*(length-11)/2],[(width-5)/2,side*(length-11)/2]]}/>
      <Line points={[[side*(width-5)/2,-(length-11)/2],[side*(width-5)/2,(length-11)/2]]}/>
      <Line points={[[-2,side*(length-11)/2],[-2,side*((length-11)/2-2)],[2,side*((length-11)/2-2)],[2,side*(length-11)/2]]}/>
      <group position={[0,0,side*(length-11)/2]}>
        {[-1.3,1.3].map(x => <mesh key={x} position={[x,0.85,0]}><boxGeometry args={[0.09,1.4,0.09]}/><meshStandardMaterial color="#f9f3df"/></mesh>)}
        <mesh position={[0,1.55,0]}><boxGeometry args={[2.7,0.09,0.09]}/><meshStandardMaterial color="#f9f3df"/></mesh>
      </group>
    </group>)}
    <Line points={[[-(width-5)/2,0],[(width-5)/2,0]]}/>
    <mesh position={[0,0.21,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.65,1.7,40]}/><meshBasicMaterial color="#f4efe0"/></mesh>
    {Array.from({length:5},(_,step) => <mesh key={step} position={[-width/2-0.8-step*0.5,0.25+step*0.28,0]} castShadow receiveShadow>
      <boxGeometry args={[0.65,0.3,length*0.64]}/><meshStandardMaterial color={step%2?'#d0d5c6':'#ede7d5'}/>
    </mesh>)}
  </group>
}

function BasketballCourt() {
  return <group>
    <mesh position={[0,0.12,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[4.7,7.8]}/><meshStandardMaterial color="#a3b5a0"/></mesh>
    <mesh position={[0,0.14,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[4.1,7.2]}/><meshStandardMaterial color="#c18e76"/></mesh>
    <Line width={0.04} points={[[-2,-3.5],[2,-3.5],[2,3.5],[-2,3.5],[-2,-3.5]]}/>
    <Line width={0.04} points={[[-2,0],[2,0]]}/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.21,0]}><ringGeometry args={[0.65,0.69,32]}/><meshBasicMaterial color="#fff4d8"/></mesh>
    {[-1,1].map(side => <group key={side} position={[0,0,side*3.6]}>
      <mesh position={[0,0.8,side*0.3]}><boxGeometry args={[0.06,1.6,0.06]}/><meshStandardMaterial color="#6e897a"/></mesh>
      <mesh position={[0,1.55,0]}><boxGeometry args={[0.85,0.55,0.06]}/><meshStandardMaterial color="#eee8d7"/></mesh>
      <mesh position={[0,1.35,-side*0.24]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[0.18,0.025,6,16]}/><meshStandardMaterial color="#a97554"/></mesh>
    </group>)}
  </group>
}

export function CampusDistricts({ onSelect, editMode = false, layout = {}, onChange = () => {}, onPick = () => {}, onDragStart = () => {} }: { onSelect: (id: string) => void; editMode?: boolean; layout?: MapLayout; onChange?: (id: string, value: MapLayout[string]) => void; onPick?: (id: string, title: string) => void; onDragStart?: () => void }) {
  return <group>
    <ResidenceBlocks onSelect={onSelect}/>
    {sportPlaces.map(place => <EditableGroup key={place.id} id={place.id} title={place.name} position={place.position} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
      <group onClick={event => { event.stopPropagation(); onSelect(place.id) }}><SportsGround width={place.footprint[0]} length={place.footprint[1]}/></group>
    </EditableGroup>)}
    {courts.map(([x,z],index) => <group key={index} position={[x,0,z]}><BasketballCourt/></group>)}
  </group>
}
