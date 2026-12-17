import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { CanvasTexture, SRGBColorSpace, InstancedMesh, Object3D, Shape } from 'three'
import { Text3D } from '@react-three/drei'
import { places, type BuildingKind } from './campus'
import { BakedBuilding } from './BakedBuilding'
import { EditableGroup, type MapLayout } from './EditableGroup'
import { SatelliteStation } from './SatelliteStation'

type Position = [number, number, number]
type WindowPanel = { position: Position; size: Position; rotation?: number }

function Block({ position, size, color }: { position: Position; size: Position; color: string }) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={0.82}/>
  </mesh>
}

// Each building's window panes share a draw call, including panes on side walls.
function Windows({ panels }: { panels: WindowPanel[] }) {
  const glass = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!glass.current) return
    const transform = new Object3D()
    panels.forEach((panel, index) => {
      transform.position.set(...panel.position)
      transform.scale.set(...panel.size)
      transform.rotation.set(0, panel.rotation ?? 0, 0)
      transform.updateMatrix()
      glass.current!.setMatrixAt(index, transform.matrix)
    })
    glass.current.instanceMatrix.needsUpdate = true
    glass.current.computeBoundingSphere()
  }, [panels])
  return <instancedMesh ref={glass} args={[undefined, undefined, panels.length]}>
    <boxGeometry args={[1, 1, 1]}/>
    <meshStandardMaterial color="#547f88" roughness={0.28} metalness={0.22}/>
  </instancedMesh>
}

function AcademicBlock({ width, depth, floors, color = '#b66f59', bands = false, frame = false }: {
  width: number; depth: number; floors: number; color?: string; bands?: boolean; frame?: boolean
}) {
  const height = floors * 0.94
  const columns = Math.max(3, Math.round(width / 0.8))
  const sideColumns = Math.max(2, Math.round(depth / 0.9))
  const panels = useMemo(() => {
    const result: WindowPanel[] = []
    for (let floor = 0; floor < floors; floor++) {
      for (const side of [-1, 1]) {
        for (let column = 0; column < columns; column++) {
          result.push({
            position: [-width / 2 + (column + 0.5) * width / columns, 0.92 + floor * 0.94, side * (depth / 2 + 0.025)],
            size: [width / columns * 0.62, 0.63, 0.045],
          })
        }
        for (let column = 0; column < sideColumns; column++) {
          result.push({
            position: [side * (width / 2 + 0.025), 0.92 + floor * 0.94, -depth / 2 + (column + 0.5) * depth / sideColumns],
            size: [depth / sideColumns * 0.62, 0.63, 0.045],
            rotation: Math.PI / 2,
          })
        }
      }
    }
    return result
  }, [width, depth, floors, columns, sideColumns])
  return <group>
    <Block position={[0, 0.2, 0]} size={[width + 0.3, 0.4, depth + 0.3]} color="#c4bba6"/>
    <Block position={[0, height / 2 + 0.4, 0]} size={[width, height, depth]} color={color}/>
    <Windows panels={panels}/>
    {Array.from({ length: floors }, (_, floor) => <group key={floor}>
      {(bands || frame) && <Block position={[0, 0.46 + floor * 0.94, 0]} size={[width + 0.1, 0.12, depth + 0.1]} color="#e5d6bb"/>}
      {[-1, 1].map(side => <Block key={side} position={[0, 0.59 + floor * 0.94, side * (depth / 2 + 0.07)]} size={[width + 0.06, 0.045, 0.17]} color={frame ? '#e8e4d4' : '#c89576'}/>)}
    </group>)}
    {frame && Array.from({ length: columns + 1 }, (_, column) => <Block key={column} position={[-width / 2 + column * width / columns, height / 2 + 0.4, depth / 2 + 0.08]} size={[0.1, height, 0.16]} color="#efebdb"/>)}
    <Block position={[0, height + 0.45, 0]} size={[width + 0.3, 0.15, depth + 0.3]} color="#e1d4ba"/>
    <Block position={[0, height + 0.56, 0]} size={[width, 0.1, depth]} color="#8b9b97"/>
  </group>
}

function PitchedRoof({ width, depth, y, rise = 0.75 }: { width: number; depth: number; y: number; rise?: number }) {
  const profile = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-width / 2 - 0.2, 0)
    shape.lineTo(0, rise)
    shape.lineTo(width / 2 + 0.2, 0)
    shape.closePath()
    return shape
  }, [width, rise])
  return <group position={[0, y, -depth / 2 - 0.2]}>
    <mesh castShadow receiveShadow>
      <extrudeGeometry args={[profile, { depth: depth + 0.4, bevelEnabled: false }]}/>
      <meshStandardMaterial color="#607e90" roughness={0.7}/>
    </mesh>
    <Block position={[0, rise, depth / 2 + 0.2]} size={[0.13, 0.1, depth + 0.65]} color="#a7b8bd"/>
  </group>
}

function Steps({ width = 5, length = 2.4, rise = 1.2 }: { width?: number; length?: number; rise?: number }) {
  return <group>
    {Array.from({ length: 10 }, (_, step) => <Block key={step}
      position={[0, (step + 1) * rise / 20, length / 2 - step * length / 10]}
      size={[width, (step + 1) * rise / 10, length / 10 + 0.035]} color="#d6d4c6"/>)}
    {[-1, 1].map(side => <Block key={side} position={[side * (width / 2 + 0.15), rise / 2, 0]} size={[0.25, rise, length + 0.3]} color="#a96351"/>)}
  </group>
}

function GlassWall({ width, height, position }: { width: number; height: number; position: Position }) {
  return <group position={position}>
    <Block position={[0, 0, 0]} size={[width, height, 0.1]} color="#729ba3"/>
    {Array.from({ length: 5 }, (_, index) => <Block key={index} position={[-width / 2 + index * width / 4, 0, 0.07]} size={[0.04, height, 0.05]} color="#d5d8cd"/>)}
    {Array.from({ length: Math.ceil(height) }, (_, index) => <Block key={index} position={[0, -height / 2 + index, 0.07]} size={[width, 0.04, 0.05]} color="#d5d8cd"/>)}
  </group>
}

function LideBuilding() {
  return <group>
    <AcademicBlock width={10.5} depth={3.8} floors={7}/>
    <PitchedRoof width={10.5} depth={3.8} y={7.22}/>
    <group position={[-5.6, 0, 0.9]}>
      <AcademicBlock width={3.1} depth={5.6} floors={7} bands/>
      <PitchedRoof width={3.1} depth={5.6} y={7.22} rise={0.55}/>
    </group>
    <group position={[7.5, 0, 0.3]}>
      <AcademicBlock width={3.8} depth={4.4} floors={6}/>
      <PitchedRoof width={3.8} depth={4.4} y={6.28} rise={0.65}/>
    </group>
    {[1.8, 3.1, 4.4, 5.7].map(y => <group key={y}>
      <Block position={[5.7, y, 0]} size={[1.8, 0.15, 2.4]} color="#d4b79c"/>
      <Block position={[5.7, y + 0.22, 1.16]} size={[1.8, 0.3, 0.09]} color="#6d8381"/>
    </group>)}
    <Block position={[0, 2.35, 2.1]} size={[4.2, 0.45, 0.9]} color="#b56e53"/>
    {[-1.8, 1.8].map(x => <Block key={x} position={[x, 1.4, 2.1]} size={[0.46, 2.2, 0.9]} color="#b56e53"/>)}
    <GlassWall width={2.9} height={1.8} position={[0, 1.4, 1.98]}/>
    <group position={[0, 0, 3.2]}><Steps width={4.3} length={1.5} rise={0.55}/></group>
  </group>
}

function EntranceGable({ width, y, depth, rise }: { width: number; y: number; depth: number; rise: number }) {
  const shape = useMemo(() => {
    const result = new Shape()
    result.moveTo(-width / 2, 0)
    result.lineTo(0, rise)
    result.lineTo(width / 2, 0)
    result.lineTo(width / 2 - 0.3, -0.12)
    result.lineTo(0, rise - 0.38)
    result.lineTo(-width / 2 + 0.3, -0.12)
    result.closePath()
    return result
  }, [width, rise])
  return <mesh position={[0, y, depth]} castShadow>
    <extrudeGeometry args={[shape, { depth: 0.4, bevelEnabled: false }]}/>
    <meshStandardMaterial color="#ad624f"/>
  </mesh>
}

function RedEntranceBuilding({ liyan = false }: { liyan?: boolean } = {}) {
  const width = liyan ? 8 : 11.5
  return <group>
    <AcademicBlock width={width} depth={4.4} floors={6} bands/>
    <Block position={[0, 5.2, 2.4]} size={[liyan ? 3.4 : 4.5, 3.5, 0.7]} color="#ad624f"/>
    <GlassWall width={liyan ? 2.6 : 3.5} height={2.7} position={[0, 5.2, 2.81]}/>
    {liyan && <EntranceGable width={3.9} y={6.85} depth={2.4} rise={0.85}/>}
    {[-1, 1].map(side => <group key={side} position={[side * (width / 2 - 0.95), 0, 2.3]}>
      <Block position={[0, 3.4, 0]} size={[1.45, 4.9, 0.26]} color="#ac604f"/>
      {Array.from({ length: 3 }, (_, column) => Array.from({ length: 9 }, (_, row) => <Block
        key={`${column}-${row}`} position={[(column - 1) * 0.32, 1.65 + row * 0.4, 0.15]}
        size={[0.14, 0.18, 0.045]} color="#764d43"/>))}
    </group>)}
    <GlassWall width={3.5} height={2.5} position={[0, 2.15, 2.78]}/>
    {[-2.15, 2.15].map(x => <group key={x}>
      <Block position={[x, 2.1, 3]} size={[0.5, 3.5, 1.5]} color="#ad624f"/>
      {[0, 0.17].map(offset => <Block key={offset} position={[x + offset - 0.08, 2.2, 3.78]} size={[0.065, 2.3, 0.05]} color="#e4d3b7"/>)}
    </group>)}
    {liyan
      ? <Block position={[0, 3.9, 3.1]} size={[5.3, 0.3, 2]} color="#a36352"/>
      : <EntranceGable width={6.4} y={3.65} depth={3.6} rise={1.4}/>}
    <group position={[0, 0, 4.3]}><Steps width={4.6} length={2.4} rise={1.15}/></group>
  </group>
}

function TeachingEight() {
  return <group>
    <AcademicBlock width={16.5} depth={4.6} floors={8} color="#d8d5bb" frame/>
    <GlassWall width={2.5} height={6.3} position={[0, 4.7, 2.47]}/>
    <Block position={[0, 0.95, 2.8]} size={[3.4, 0.22, 1.2]} color="#f0eee2"/>
    <GlassWall width={2.4} height={0.8} position={[0, 0.55, 2.55]}/>
    <Block position={[0, 8.6, 0]} size={[17.3, 0.28, 5.3]} color="#e8e7db"/>
    {Array.from({ length: 12 }, (_, index) => <group key={index} position={[-7.6 + index * 1.38, 0, 0]}>
      <Block position={[0, 8.2, -2]} size={[0.16, 1, 0.18]} color="#efede1"/>
      <Block position={[0, 8.2, 2]} size={[0.16, 1, 0.18]} color="#efede1"/>
      <Block position={[0, 8.7, 0]} size={[0.17, 0.12, 4.5]} color="#f2f0e5"/>
    </group>)}
    <group position={[0, 0, 3.5]}><Steps width={4} length={1} rise={0.4}/></group>
  </group>
}

function SouthLibrary() {
  const towerTop = 9 * .94 + .61
  const wingTop = 6 * .94 + .61
  return <group>
    <AcademicBlock width={12} depth={5.4} floors={9} color="#e7dfc7" bands/>
    <GlassWall width={3.2} height={7.8} position={[0, 4.7, 2.85]}/>
    {[-2.05, 2.05].map(x => <Block key={x} position={[x, 4.7, 2.95]} size={[0.38, 8.4, 0.6]} color="#eee7d0"/>)}
    <Block position={[0, towerTop + .53, 0]} size={[3.5, 1.1, 3.4]} color="#e7dfc7"/>
    <Block position={[0, towerTop + 1.15, 0]} size={[3.9, 0.16, 3.8]} color="#f1e9d4"/>
    {[-1, 1].map(side => <group key={side} position={[side * 10.2, 0, 2.4]}>
      <AcademicBlock width={6.1} depth={5.3} floors={6} color="#e7dfc7" frame/>
      <group position={[-side * 2.2, wingTop - .02, 0]}>
        <Block position={[0, .3, 0]} size={[1.6, .6, 1.8]} color="#e9dfc8"/>
        <PitchedRoof width={1.8} depth={2} y={.6} rise={.35}/>
      </group>
      <Block position={[-side*3.66,2.18,-1.3]} size={[1.3,4.36,2.4]} color="#d5c7ae"/>
    </group>)}
    {[-3.6,3.6].map(x=><Block key={x} position={[x,.8,3.7]} size={[.32,1.6,.32]} color="#e8dec5"/>)}
    <Block position={[0, 1.7, 3.2]} size={[8, 0.35, 1.6]} color="#e8dec5"/>
    <group position={[0, 0, 4.3]}><Steps width={7.5} length={2.4} rise={1.1}/></group>
  </group>
}

function NorthLibrary() {
  return <group>
    {[-1,1].map(side => <group key={side} position={[side*6.2,0,0]}>
      <AcademicBlock width={7} depth={7} floors={6} color="#e7e5d4" bands frame/>
    </group>)}
    <group position={[0,0,-1.1]}><AcademicBlock width={5.5} depth={5} floors={7} color="#e3dfcd" bands/></group>
    <GlassWall width={4.2} height={5.8} position={[0,4.2,1.55]}/>
    <Block position={[0,7.2,2.4]} size={[7,0.8,2.2]} color="#eeeadb"/>
    {[-2.8,2.8].map(x => <Block key={x} position={[x,3.8,2.6]} size={[0.6,6.5,1.2]} color="#e9e6d6"/>)}
    <Block position={[0,1.5,2.9]} size={[5,0.25,2.2]} color="#e0dece"/>
    <group position={[0,0,5]}><Steps width={8} length={3} rise={1.4}/></group>
    <mesh position={[0,1.6,7.3]} castShadow><cylinderGeometry args={[0.25,0.65,1.8,6]}/><meshStandardMaterial color="#8d9b88"/></mesh>
    <Block position={[0,0.2,7.3]} size={[1.6,0.4,1.6]} color="#d5d3bd"/>
  </group>
}

function TeachingNine() {
  return <group>
    <group position={[0,1.1,0]}><AcademicBlock width={16} depth={5} floors={6} color="#e4e4d5" frame bands/></group>
    {Array.from({length:10},(_,i) => <group key={i}>
      <Block position={[-7.5+i*1.65,0.65,2]} size={[0.24,1.3,0.35]} color="#e9e5d7"/>
      <Block position={[-7.5+i*1.65,7.7,0]} size={[0.17,1.1,5.6]} color="#f1eddf"/>
    </group>)}
    <GlassWall width={3.5} height={5.2} position={[0,4.3,2.65]}/>
    <group position={[0,0,4]}><Steps width={6} length={2} rise={1.2}/></group>
  </group>
}

function TeachingThree() {
  return <group>
    <group position={[2,0,0]}><AcademicBlock width={6.8} depth={6.4} floors={10} color="#d9cbaa" bands/></group>
    <GlassWall width={2.2} height={8.8} position={[2,5.1,3.3]}/>
    {[-1.4,5.4].map(x => <Block key={x} position={[x,5.2,3.35]} size={[0.32,9.3,0.45]} color="#eee1c4"/>)}
    <group position={[-5.2,0,0.6]}><AcademicBlock width={6.7} depth={4.8} floors={5} color="#e2d5b5" frame/></group>
    <Block position={[2,10.1,0]} size={[7.4,0.35,7]} color="#e7dfca"/>
    <Block position={[1.5,2.2,4]} size={[6.5,0.25,1.7]} color="#eee3cb"/>
    {[-1,4].map(x => <Block key={x} position={[x,1.2,4.2]} size={[0.25,2,0.25]} color="#e6dbc2"/>)}
    <group position={[1.5,0,4.9]}><Steps width={5.7} length={1.4} rise={0.7}/></group>
  </group>
}

function CourtyardBuilding() {
  return <group>
    <group position={[0,0,-2.5]}><AcademicBlock width={12} depth={3.5} floors={5} color="#ded9bf" bands/></group>
    {[-1,1].map(side => <group key={side} position={[side*5.5,0,1]}>
      <AcademicBlock width={3.1} depth={6} floors={5} color="#d4c9ad" bands/>
      <PitchedRoof width={3.1} depth={6} y={5.25} rise={0.35}/>
    </group>)}
    <GlassWall width={3.1} height={3.5} position={[0,2.6,-0.65]}/>
    <Block position={[0,0.1,1.2]} size={[6.5,0.15,4.2]} color="#d9d6bc"/>
    <Block position={[0,0.3,1.2]} size={[2.4,0.4,2.2]} color="#9db487"/>
    <Block position={[0,3.1,3.6]} size={[8,0.2,1.4]} color="#d4c6a7"/>
    {[-3.5,3.5].map(x => <Block key={x} position={[x,1.7,3.6]} size={[0.2,2.8,0.25]} color="#e4dcc4"/>)}
  </group>
}

function Laboratory({ chemical = false }: { chemical?: boolean } = {}) {
  return <group>
    <AcademicBlock width={12} depth={5} floors={6} color={chemical?'#d8c6ab':'#dedcc6'} bands/>
    <mesh position={[0,3.6,2.4]} castShadow>
      <cylinderGeometry args={[2,2,5.6,20,1,false,0,Math.PI]}/>
      <meshStandardMaterial color="#6f989a" roughness={0.32} metalness={0.15}/>
    </mesh>
    {[1,2,3,4,5,6].map(y => <mesh key={y} position={[0,y,2.4]}>
      <cylinderGeometry args={[2.07,2.07,0.12,20,1,false,0,Math.PI]}/><meshStandardMaterial color="#ded6bc"/>
    </mesh>)}
    {chemical && <group position={[5.1,0,0.8]}><AcademicBlock width={2.1} depth={3.5} floors={7} color="#d2baa0" frame/></group>}
    <mesh position={[0,2.1,4]} scale={[1.8,1,1]} castShadow><cylinderGeometry args={[1.6,1.6,0.22,24]}/><meshStandardMaterial color="#ac7963"/></mesh>
    {[-2.2,2.2].map(x => <Block key={x} position={[x,1.1,3.7]} size={[0.2,1.9,0.2]} color="#e6dbc2"/>)}
    <group position={[0,0,5]}><Steps width={5.4} length={1.4} rise={0.65}/></group>
  </group>
}

function ArtBuilding() {
  return <group>
    <AcademicBlock width={12} depth={5.5} floors={5} color="#ddc7a5" bands/>
    <GlassWall width={3.3} height={3.7} position={[0,2.7,2.9]}/>
    <Block position={[0,4.8,3]} size={[5,0.45,0.7]} color="#e8d9be"/>
    {[-2.3,2.3].map(x => <Block key={x} position={[x,2.6,3]} size={[0.35,4,0.6]} color="#e8d9be"/>)}
    {Array.from({length:7},(_,i) => <group key={i}>
      <Block position={[-5.5+i*1.8,5.7,2.3]} size={[0.2,1.4,0.2]} color="#eadfc5"/>
      <Block position={[-5.5+i*1.8,6.3,0]} size={[0.2,0.2,5.5]} color="#eadfc5"/>
    </group>)}
    <group position={[0,0,4.2]}><Steps width={5} length={1.8} rise={0.9}/></group>
  </group>
}

function SportsHall({ arch = false }: { arch?: boolean } = {}) {
  const roof = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-4,4.3)
    shape.quadraticCurveTo(0,8,4,4.3)
    shape.lineTo(4,4.1)
    shape.quadraticCurveTo(0,7.7,-4,4.1)
    shape.closePath()
    return shape
  }, [])
  return <group>
    <AcademicBlock width={12} depth={7} floors={4} color="#d6d8cc" frame/>
    <GlassWall width={9.8} height={2.8} position={[0,2.4,3.65]}/>
    {[-5,-2.5,0,2.5,5].map(x => <Block key={x} position={[x,2.6,3.85]} size={[0.26,4.5,0.4]} color="#eae6d6"/>)}
    {arch ? <mesh position={[-6.4,0,0]} rotation={[0,Math.PI/2,0]} castShadow receiveShadow>
      <extrudeGeometry args={[roof,{depth:12.8,bevelEnabled:false,curveSegments:20}]}/><meshStandardMaterial color="#9ab2ae"/>
    </mesh> : <Block position={[0,4.6,0]} size={[13,0.3,8.1]} color="#c3cdc1"/>}
    {[-2.5,2.5].map(x => <Block key={x} position={[x,2.8,4.6]} size={[0.4,5.2,0.6]} color="#e3ddc8"/>)}
    <Block position={[0,3.2,4.7]} size={[5.8,0.25,1.3]} color="#d1c6ac"/>
    <group position={[0,0,5.2]}><Steps width={7} length={2} rise={0.9}/></group>
  </group>
}

function LizhiBuilding() {
  const canopy = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-3.6, 3.4)
    shape.quadraticCurveTo(0, 5.6, 3.6, 3.4)
    shape.lineTo(3.6, 3)
    shape.quadraticCurveTo(0, 4.9, -3.6, 3)
    shape.closePath()
    return shape
  }, [])
  return <group>
    <AcademicBlock width={12} depth={4.7} floors={6} bands/>
    {[-1, 1].map(side => <group key={side} position={[side * 5.2, 0, 1.5]}>
      <AcademicBlock width={2.6} depth={5.8} floors={6} bands/>
    </group>)}
    <Block position={[0, 2.1, 2.55]} size={[6.8, 3.6, 0.5]} color="#925b4c"/>
    <GlassWall width={5.6} height={3.1} position={[0, 2.1, 2.85]}/>
    <mesh position={[0, 0, 2.6]} castShadow>
      <extrudeGeometry args={[canopy, { depth: 1.9, bevelEnabled: false, curveSegments: 24 }]}/>
      <meshStandardMaterial color="#af6953" roughness={0.8}/>
    </mesh>
    {Array.from({ length: 9 }, (_, index) => {
      const x = (index - 4) * 0.72
      const y = 3.25 + 1.05 * (1 - (x / 3.6) ** 2)
      return <group key={index}>
        <Block position={[x, y - 0.22, 3.5]} size={[0.07, 0.12, 1.9]} color="#687a73"/>
        <Block position={[x, y - 0.43, 4.4]} size={[0.07, 0.4, 0.07]} color="#687a73"/>
      </group>
    })}
    <Block position={[0, 3.9, 2.9]} size={[5.6, 0.1, 0.16]} color="#e6d4b6"/>
    <group position={[0, 0, 5.1]}><Steps width={6.5} length={2.7} rise={1.1}/></group>
  </group>
}

function ResearchHall() {
  return <group>
    <Block position={[0, 0.18, 0]} size={[14.5, 0.36, 9]} color="#c4c3b4"/>
    <Block position={[0, 2.7, -0.5]} size={[8.5, 5.2, 7]} color="#a7aaa0"/>
    <Block position={[0, 5.4, -0.5]} size={[8.9, 0.24, 7.4]} color="#d1d2c6"/>
    {[-1, 1].map(side => <group key={side} position={[side * 5.6, 0, 0.3]}>
      <AcademicBlock width={2.7} depth={6.1} floors={3} color="#b8b7a5" bands/>
      <Block position={[0, 3.5, 0]} size={[3, 0.22, 6.5]} color="#d9d9cc"/>
    </group>)}
    <Block position={[0, 1.8, 3.04]} size={[4.4, 3.1, 0.12]} color="#e1dcc6"/>
    {Array.from({ length: 14 }, (_, index) => <Block key={index} position={[0, 0.4 + index * 0.22, 3.13]} size={[4.35, 0.035, 0.04]} color="#b7b9ac"/>)}
    <GlassWall width={6.5} height={0.75} position={[0, 4.35, 3.05]}/>
    <Block position={[0, 3.5, 3.35]} size={[5.1, 0.18, 1]} color="#c9c6b5"/>
    <Block position={[0, 0.06, 4.1]} size={[6.2, 0.12, 1.6]} color="#d7d4c1"/>
  </group>
}

function DiningHall({ curved = false }: { curved?: boolean } = {}) {
  return <group>
    <AcademicBlock width={11.8} depth={6.5} floors={3} color="#e3d5b6" bands frame/>
    <Block position={[0, 0.4, 0]} size={[12, 0.6, 6.7]} color="#b57d62"/>
    {curved && <group>
      <mesh position={[0, 1.9, 2.5]} castShadow receiveShadow>
        <cylinderGeometry args={[5.4, 5.4, 2.8, 36, 1, false, -Math.PI / 2, Math.PI]}/>
        <meshStandardMaterial color="#e7d6b7"/>
      </mesh>
      {Array.from({ length: 19 }, (_, index) => {
        const angle = -Math.PI / 2 + index * Math.PI / 18
        return <group key={index} position={[Math.sin(angle) * 5.43, 0, 2.5 + Math.cos(angle) * 5.43]} rotation={[0, angle, 0]}>
          <Block position={[0, 1.9, 0]} size={[0.61, 2, 0.07]} color="#688b8f"/>
          <Block position={[0.35, 1.9, 0.08]} size={[0.07, 2.3, 0.08]} color="#e8ddc6"/>
        </group>
      })}
      <mesh position={[0, 3.4, 2.5]} castShadow>
        <cylinderGeometry args={[5.65, 5.65, 0.2, 36, 1, false, -Math.PI / 2, Math.PI]}/>
        <meshStandardMaterial color="#c9b28c"/>
      </mesh>
    </group>}
    <GlassWall width={3.6} height={1.9} position={[0, 1.25, curved ? 7.98 : 3.4]}/>
    <Block position={[0, 2.5, curved ? 8 : 3.8]} size={[5.1, 0.2, 1.3]} color="#af8862"/>
    {Array.from({ length: 11 }, (_, index) => <Block key={index} position={[(index - 5) * 0.3, 3, curved ? 8.2 : 3.9]} size={[0.12, 0.8, 0.12]} color="#ae815e"/>)}
    <group position={[0, 0, curved ? 8.8 : 4.6]}><Steps width={5} length={1.2} rise={0.4}/></group>
  </group>
}

function MusicHall() {
  return <group>
    <Block position={[0, 0.5, 0]} size={[15, 1, 9]} color="#b9b6a5"/>
    <group position={[-4.5, 0.6, -0.6]}><AcademicBlock width={5} depth={6} floors={4} color="#e5dcc5" bands/></group>
    <Block position={[2.2, 5.3, -0.5]} size={[9.3, 3.2, 7]} color="#e8dfc9"/>
    <Block position={[2.2, 7, -0.5]} size={[9.7, 0.2, 7.5]} color="#eee7d8"/>
    <GlassWall width={8} height={3.4} position={[2.1, 2.7, 2.4]}/>
    <Block position={[1.8, 3.4, 3.3]} size={[11, 0.28, 3.1]} color="#525d55"/>
    <Block position={[1.8, 3.15, 4.7]} size={[11, 0.18, 0.2]} color="#737b6c"/>
    <Block position={[2.2, 5.3, 3.04]} size={[8.4, 0.43, 0.08]} color="#95694f"/>
    <Block position={[2.2, 5.33, 3.1]} size={[7.5, 0.2, 0.04]} color="#547e84"/>
    {Array.from({ length: 17 }, (_, column) => Array.from({ length: 3 }, (_, row) => <Block key={`${column}-${row}`}
      position={[-1.7 + column * 0.47, 5.95 + row * 0.24, 3.06]} size={[0.1, 0.1, 0.05]} color="#bcb7a4"/>))}
    {[-1.5, 5.5].map(x => <Block key={x} position={[x, 1.9, 3.7]} size={[0.2, 2.6, 0.2]} color="#d9d1bb"/>)}
    <group position={[1.5, 0, 6]}><Steps width={10} length={3.3} rise={1.2}/></group>
  </group>
}

function SwimmingPool() {
  return <group>
    <Block position={[0, 0.08, 0]} size={[14, 0.16, 12]} color="#d7d2bc"/>
    <Block position={[0, 0.18, 0]} size={[8.5, 0.2, 10]} color="#f0e9d3"/>
    <Block position={[0, 0.3, 0]} size={[7.8, 0.08, 9.3]} color="#6cbec7"/>
    {Array.from({ length: 7 }, (_, index) => <group key={index}>
      <Block position={[(index - 3) * 1.05, 0.36, 0]} size={[0.05, 0.05, 9]} color={index % 2 ? '#e8ce72' : '#5f99bb'}/>
      <Block position={[(index - 3) * 1.05, 0.48, -4.8]} size={[0.38, 0.3, 0.5]} color="#eceddf"/>
    </group>)}
    {Array.from({ length: 4 }, (_, row) => <Block key={row} position={[4.7 + row * 0.45, 0.22 + row * 0.22, 0]} size={[0.5, 0.38, 9.3]} color={row % 2 ? '#d6d2be' : '#ede6cf'}/>)}
    {[-5, 5].map(x => <Block key={x} position={[x, 1.6, -5]} size={[0.12, 3.2, 0.12]} color="#e8e7d9"/>)}
    <Block position={[0, 3.2, -4.9]} size={[11, 0.16, 2]} color="#a8bfb6"/>
    {[-3, 0, 3].map(x => <Block key={x} position={[x, 3, -4.9]} size={[0.09, 0.3, 2.1]} color="#e8e7d9"/>)}
  </group>
}

function ServiceBuilding({ hospital = false }: { hospital?: boolean } = {}) {
  return <group>
    <AcademicBlock width={10} depth={4.7} floors={hospital ? 4 : 3} color="#e3ddc8" bands frame/>
    <group position={[-4.2, 0, -1]}><AcademicBlock width={2.4} depth={5.5} floors={4} color="#c8d5cb" bands/></group>
    <GlassWall width={3.2} height={2.6} position={[0, 1.8, 2.5]}/>
    <Block position={[0, 2.8, 3.1]} size={[5.2, 0.2, 2]} color="#a1b9ae"/>
    {[-2.2, 2.2].map(x => <Block key={x} position={[x, 1.4, 3.6]} size={[0.16, 2.8, 0.16]} color="#e7e6d7"/>)}
    {hospital && <group position={[0, 4.45, 2.55]}>
      <Block position={[0, 0, 0]} size={[0.28, 1.25, 0.16]} color="#c77767"/>
      <Block position={[0, 0, 0.01]} size={[1.25, 0.28, 0.16]} color="#c77767"/>
    </group>}
    <group position={[0, 0, 4.25]}><Steps width={4.3} length={1.3} rise={0.6}/></group>
  </group>
}

function ExchangeBuilding() {
  return <group>
    <AcademicBlock width={10} depth={4.5} floors={5} color="#dfcfb4" bands/>
    <PitchedRoof width={10} depth={4.5} y={5.25} rise={0.7}/>
    {[-1, 1].map(side => <group key={side} position={[side * 5.2, 0, 1.4]}>
      <AcademicBlock width={3} depth={5.8} floors={4} color="#e3dbc7" bands/>
      <PitchedRoof width={3} depth={5.8} y={4.31} rise={0.45}/>
    </group>)}
    <GlassWall width={3.6} height={3.5} position={[0, 2.5, 2.4]}/>
    <Block position={[0, 3.4, 3.2]} size={[5, 0.24, 1.8]} color="#ddc7a6"/>
    {[-2, 2].map(x => <Block key={x} position={[x, 1.8, 3.6]} size={[0.25, 3.2, 0.25]} color="#eee2c7"/>)}
    <group position={[0, 0, 4.4]}><Steps width={4.5} length={1.8} rise={0.9}/></group>
  </group>
}

function Kindergarten() {
  return <group>
    <AcademicBlock width={9} depth={3.5} floors={2} color="#efe0b8" frame/>
    {[-1, 1].map(side => <group key={side} position={[side * 3.8, 0, 1.6]}>
      <AcademicBlock width={2.7} depth={4} floors={2} color={side < 0 ? '#b9cdbb' : '#d9b7a4'} bands/>
      <PitchedRoof width={2.7} depth={4} y={2.43} rise={0.7}/>
    </group>)}
    <Block position={[0, 2.3, 2.4]} size={[4.8, 0.18, 2]} color="#bdd5cd"/>
    <Block position={[0, 0.1, 3]} size={[4.5, 0.16, 2.5]} color="#d5c3a0"/>
    <GlassWall width={2.5} height={1.5} position={[0, 1.2, 1.85]}/>
  </group>
}

function NorthGate() {
  const arch = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-5,5.3)
    shape.quadraticCurveTo(0,8,5,6)
    shape.lineTo(5,5.5)
    shape.quadraticCurveTo(0,7.2,-5,4.8)
    shape.closePath()
    return shape
  }, [])
  return <group>
    <Block position={[-5.6,4.1,0]} size={[1.6,8.2,1.6]} color="#c4c1ac"/>
    <Block position={[5.6,2.7,0]} size={[1.6,5.4,1.6]} color="#cdc8b2"/>
    <Block position={[-5.6,4.5,0.83]} size={[0.7,5.3,0.06]} color="#9b9682"/>
    <mesh position={[0,0,-0.55]} castShadow><extrudeGeometry args={[arch,{depth:1.1,bevelEnabled:false}]}/><meshStandardMaterial color="#cec9b4"/></mesh>
    {[-8,8].map(x => <Block key={x} position={[x,0.35,0]} size={[3,0.7,1.7]} color="#c2c8b2"/>)}
  </group>
}

function GateInscription(){
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=180
    const ctx=canvas.getContext('2d')!
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffd589'
    ctx.shadowOffsetY=4;ctx.shadowColor='#613636';ctx.shadowBlur=2
    ctx.font='bold 145px KaiTi, STKaiti, serif'
    Array.from('湖南科技大学').forEach((letter,i)=>ctx.fillText(letter,135+i*210,94,158))
    ctx.font='bold 45px Georgia, serif';ctx.fillText('HUNAN UNIVERSITY OF',1650,68,685);ctx.fillText('SCIENCE AND TECHNOLOGY',1650,125,685)
    const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return map
  },[])
  return <mesh position={[0,1.05,.591]}><planeGeometry args={[15.6,1.42]}/><meshBasicMaterial map={texture} transparent depthWrite={false}/></mesh>
}
function SouthGate() {
  return <group>
    <Block position={[0,.06,0]} size={[23,.12,9]} color="#cec4b1"/>
    {Array.from({length:15},(_,i)=><Block key={i} position={[(i-7)*1.5,.13,0]} size={[.032,.009,9]} color="#ac9577"/>)}
    {[-3,-1.5,0,1.5,3].map(z=><Block key={z} position={[0,.132,z]} size={[23,.01,.035]} color="#ae936e"/>)}
    <Block position={[0,.25,0]} size={[16.4,.27,1.5]} color="#674342"/>
    <Block position={[0,1,0]} size={[16,1.47,1.17]} color="#803f40"/>
    <Block position={[0,1.76,0]} size={[16.05,.06,1.22]} color="#aa7662"/>
    <GateInscription/>
    {[-1,1].map(sign=><group key={sign} position={[sign*10.7,0,0]}>
      <Block position={[0,.57,0]} size={[1.38,.9,1.84]} color="#b7b6ae"/>
      <Block position={[0,1.55,0]} size={[1.32,1.16,1.79]} color="#354d55"/>
      <Block position={[0,2.22,0]} size={[1.62,.22,2.02]} color="#839194"/>
      {[-.62,0,.62].map(x=><Block key={x} position={[x,1.49,.91]} size={[.065,1.25,.055]} color="#b9b8ad"/>)}
      {[-.8,.8].map(z=><Block key={z} position={[-sign*.68,1.49,z]} size={[.07,1.25,.07]} color="#b9b8ad"/>)}
      <Block position={[-2.26*sign,.56,0]} size={[.76,.92,.15]} color="#585f5a"/>
    </group>)}
  </group>
}

function EastGate() {
  return <group>
    <mesh position={[0,0.1,0]} scale={[7,0.8,3]} receiveShadow><sphereGeometry args={[1,24,12,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#a1bc85"/></mesh>
    {'HNUST'.split('').map((letter,index) => <Text3D key={index} font={`${import.meta.env.BASE_URL}fonts/helvetiker_regular.typeface.json`} size={2.4} height={0.42} position={[-5.5+index*2.2,0.5,0.8]} bevelEnabled bevelSize={0.035} bevelThickness={0.025} castShadow>
      {letter}<meshStandardMaterial color={letter==='U'?'#ba6555':'#f1ecda'}/>
    </Text3D>)}
  </group>
}

const buildingModels: Record<BuildingKind, { component: typeof LideBuilding; width: number; depth: number }> = {
  lide: {component:LideBuilding,width:19,depth:9},
  ligong: {component:RedEntranceBuilding,width:13,depth:10},
  liyan: {component:() => <RedEntranceBuilding liyan/>,width:10,depth:10},
  teaching8: {component:TeachingEight,width:18,depth:8},
  library: {component:SouthLibrary,width:28,depth:13},
  northLibrary: {component:NorthLibrary,width:21,depth:14},
  teaching9: {component:TeachingNine,width:18,depth:10},
  teaching3: {component:TeachingThree,width:16,depth:12},
  courtyard: {component:CourtyardBuilding,width:15,depth:11},
  chemistry: {component:Laboratory,width:14,depth:11},
  chemical: {component:() => <Laboratory chemical/>,width:14,depth:11},
  art: {component:ArtBuilding,width:14,depth:11},
  hall: {component:() => <SportsHall arch/>,width:15,depth:12},
  gym: {component:SportsHall,width:15,depth:12},
  lizhi: {component:LizhiBuilding,width:14,depth:12},
  research: {component:ResearchHall,width:15,depth:10},
  dining: {component:DiningHall,width:13,depth:10},
  dining8: {component:() => <DiningHall curved/>,width:13,depth:14},
  music: {component:MusicHall,width:16,depth:13},
  pool: {component:SwimmingPool,width:14,depth:12},
  satellite: {component:SatelliteStation,width:10,depth:10},
  hospital: {component:() => <ServiceBuilding hospital/>,width:12,depth:10},
  service: {component:ServiceBuilding,width:12,depth:10},
  exchange: {component:ExchangeBuilding,width:15,depth:12},
  kindergarten: {component:Kindergarten,width:12,depth:9},
  northGate: {component:NorthGate,width:19,depth:7},
  southGate: {component:SouthGate,width:23,depth:10},
  eastGate: {component:EastGate,width:13,depth:9},
}

export function ReusableBuilding({ model }: { model: BuildingKind }) {
  const { component: Model } = buildingModels[model]
  return model==='southGate'?<Model/>:<BakedBuilding model={Model}/>
}

export function CampusBuildings({ onSelect, editMode = false, layout = {}, onChange = () => {}, onPick = () => {}, onDragStart = () => {} }: { onSelect: (id: string) => void; editMode?: boolean; layout?: MapLayout; onChange?: (id: string, value: MapLayout[string]) => void; onPick?: (id: string, title: string) => void; onDragStart?: () => void }) {
  return <group>{places.filter(place => place.model).map(place => {
    const { component: Model, width, depth } = buildingModels[place.model!]
    function select(event: ThreeEvent<MouseEvent>) {
      event.stopPropagation()
      onSelect(place.id)
    }
    return <EditableGroup key={place.id} id={place.id} title={place.name} position={place.position} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
      <group scale={[place.footprint[0]/width,1,place.footprint[1]/depth]} onClick={select}>{place.model==='southGate'?<Model/>:<BakedBuilding model={Model}/>}</group>
    </EditableGroup>
  })}</group>
}
