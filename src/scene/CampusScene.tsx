import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Object3D, Plane, Shape, Vector3 } from 'three'
import type { OrbitControls as Controls } from 'three-stdlib'
import { places, regions, type Region } from './campus'
import { CampusBuildings, ReusableBuilding } from './CampusBuildings'
import { CampusDistricts } from './CampusDistricts'
import { CampusLandscapes, ReusablePavilion } from './CampusLandscapes'
import { EditableGroup, type MapLayout } from './EditableGroup'
import { campusOutline, contextOutline, perimeterRoads, roads, waters, walkingPaths, housingBlocks, courts, insidePolygon } from './campusLayout'

type Point = [number, number]
type SceneProps = { selected: string | null; region: Region; onSelect: (id: string) => void; reset: number; zoom: number; dusk: boolean; labels: boolean; quality: 'standard' | 'high'; onReady: () => void; editMode?: boolean; layout?: MapLayout; onLayoutChange?: (id: string, value: MapLayout[string]) => void; onEditPick?: (id: string, title: string) => void; onEditStart?: () => void; editSelectionId?: string; addModelKind?:string|null; onAddModel?:(x:number,z:number,kind:string)=>void; modelScale?:number }

function Box({ position, size, color, ...rest }: { position: [number, number, number]; size: [number, number, number]; color: string; rotation?: [number, number, number] }) {
  return <mesh position={position} {...rest} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={0.85}/></mesh>
}

function ShapeSurface({ points, y, color, scale = 1 }: { points: Point[]; y: number; color: string; scale?: number }) {
  const shape = useMemo(() => {
    const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x * scale, 0, z * scale)), true, 'catmullrom', 0.2)
    const smooth = curve.getPoints(100)
    const result = new Shape()
    result.moveTo(smooth[0].x, -smooth[0].z)
    smooth.slice(1).forEach(p => result.lineTo(p.x, -p.z))
    result.closePath()
    return result
  }, [points, scale])
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><shapeGeometry args={[shape]}/><meshStandardMaterial color={color} roughness={0.72} side={DoubleSide}/></mesh>
}

function Water(props: { editMode: boolean; layout: MapLayout; onLayoutChange: (id: string, value: MapLayout[string]) => void; onEditPick: (id: string, title: string) => void; onEditStart: () => void }) {
  const rings = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    x: i < 9 ? 7 + i * 3.5 : 45 + Math.sin(i) * 2,
    z: i < 9 ? 14.5 + Math.sin(i) : -13 + (i - 9) * 2,
    radius: 0.25 + (i % 3) * 0.16,
  })), [])
  return <group>
    {waters.map((water,index) => { const center: Point = [water.reduce((s,p)=>s+p[0],0)/water.length, water.reduce((s,p)=>s+p[1],0)/water.length]; const id=index===0?'lake':`water-${index}`; return <EditableGroup key={id} id={id} title={index===0?'月湖':`湖泊 ${index}`} position={[center[0],0,center[1]]} editMode={props.editMode} layout={props.layout} onChange={props.onLayoutChange} onPick={props.onEditPick} onDragStart={props.onEditStart}><ShapeSurface points={water.map(([x,z])=>[x-center[0],z-center[1]])} y={0.16} color="#73b8ba"/></EditableGroup> })}
    {rings.map((ring, index) => <mesh key={index} position={[ring.x,0.2,ring.z]} rotation={[-Math.PI/2,0,0]} scale={[2.8,1,1]}>
      <ringGeometry args={[ring.radius, ring.radius + 0.018, 32]}/>
      <meshBasicMaterial color="#d9f0e4" transparent opacity={0.5} depthWrite={false}/>
    </mesh>)}
  </group>
}

function Path({ points, width = 1.5, color = '#e9ddbe', y = 0.04 }: { points: Point[]; width?: number; color?: string; y?: number }) {
  const geometry = useMemo(() => {
    const curve = new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,y,z)), false, 'centripetal')
    const positions: number[] = []
    const indices: number[] = []
    curve.getPoints(80).forEach((point, index) => {
      const tangent = curve.getTangent(index / 80)
      const offset = new Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(width / 2)
      positions.push(point.x + offset.x, y, point.z + offset.z, point.x - offset.x, y, point.z - offset.z)
      if (index < 80) {
        const vertex = index * 2
        indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3)
      }
    })
    const result = new BufferGeometry()
    result.setAttribute('position', new Float32BufferAttribute(positions, 3))
    result.setIndex(indices)
    result.computeVertexNormals()
    return result
  }, [points, width, y])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} side={DoubleSide} roughness={0.94}/></mesh>
}

const occupiedAreas = places.filter(place => place.model || place.id.endsWith('-field') || ['garden', 'crown', 'azalea', 'pomegranate'].includes(place.id))
  .map(place => [place.position[0],place.position[2],place.footprint[0]/2+1.6,place.footprint[1]/2+1.8])
const roadSamples = [...roads,...walkingPaths].flatMap(points => new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,0,z))).getPoints(160))
const cherry = places.find(place => place.id==='cherry')!
const plum = places.find(place => place.id==='plum')!
const shoreSamples = waters.flatMap(points => new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,0,z)),true,'catmullrom',0.2).getPoints(200))
const treePositions = Array.from({ length: 6500 }, (_, index) => {
  const x = -135 + ((index * 0.61803398875) % 1) * 223
  const z = -123 + ((index * 0.41421356237) % 1) * 267
  const flowering = Math.hypot(x-cherry.position[0],z-cherry.position[2])<11 || Math.hypot(x-plum.position[0],z-plum.position[2])<6
  return { x, z, flowering, scale: (flowering?0.8:0.7) + (index % 7) * 0.12 }
}).filter(({ x, z }) => insidePolygon(x,z,campusOutline)
  && !waters.some(water => insidePolygon(x,z,water))
  && !shoreSamples.some(point => Math.hypot(x-point.x,z-point.z)<2.4)
  && !occupiedAreas.some(([cx,cz,rx,rz]) => Math.abs(x-cx)<rx && Math.abs(z-cz)<rz)
  && !housingBlocks.some(block => Math.abs(x-block.position[0])<block.width/2+1.2 && Math.abs(z-block.position[1])<block.depth/2+1.2)
  && !courts.some(([cx,cz]) => Math.abs(x-cx)<3.2 && Math.abs(z-cz)<4.8)
  && !roadSamples.some(point => Math.hypot(x-point.x,z-point.z)<2.8)
  && !(x>27 && x<45 && z>-17 && z<10))

function Trees({ editMode, layout, onChange, onPick, onDragStart }: { editMode:boolean; layout:MapLayout; onChange:(id:string,value:MapLayout[string])=>void; onPick:(id:string,title:string)=>void; onDragStart:()=>void }) {
  const trunks = useRef<InstancedMesh>(null)
  const crowns = useRef<InstancedMesh>(null)
  const drag = useRef<{index:number;offsetX:number;offsetZ:number}|null>(null)
  const applyTree = (index:number, value?:MapLayout[string]) => {
    const p=treePositions[index]; if(!p)return
    const x=value?.x??p.x, z=value?.z??p.z, sx=value?.scaleX??1, sz=value?.scaleZ??1
    const transform=new Object3D()
    transform.position.set(x,0.85*p.scale,z);transform.scale.set(p.scale*sx,p.scale,p.scale*sz);transform.updateMatrix();trunks.current?.setMatrixAt(index,transform.matrix)
    transform.position.y=2.5*p.scale;transform.scale.set(p.scale*1.15*sx,p.scale*1.5,p.scale*1.15*sz);transform.updateMatrix();crowns.current?.setMatrixAt(index,transform.matrix)
  }
  useLayoutEffect(()=>{
    treePositions.forEach((_,i)=>applyTree(i,layout[`tree-${i}`]))
    if(trunks.current){trunks.current.instanceMatrix.needsUpdate=true;trunks.current.computeBoundingSphere()}
    if(crowns.current){crowns.current.instanceMatrix.needsUpdate=true;crowns.current.computeBoundingSphere()}
    treePositions.forEach((p,i)=>crowns.current?.setColorAt(i,new Color(p.flowering?['#edc3cd','#f4d5da','#dcaebf'][i%3]:['#93b971','#b0c984','#719f78','#c4ce83'][i%4])))
    if(crowns.current?.instanceColor)crowns.current.instanceColor.needsUpdate=true
  },[])
  const previous=useRef<MapLayout>({})
  useEffect(()=>{
    const changed=new Set([...Object.keys(previous.current),...Object.keys(layout)].filter(key=>key.startsWith('tree-')&&JSON.stringify(previous.current[key])!==JSON.stringify(layout[key])))
    changed.forEach(key=>applyTree(Number(key.slice(5)),layout[key]))
    if(changed.size){if(trunks.current)trunks.current.instanceMatrix.needsUpdate=true;if(crowns.current)crowns.current.instanceMatrix.needsUpdate=true}
    previous.current=layout
  },[layout])
  const pointerDown=(event:ThreeEvent<PointerEvent>)=>{
    if(!editMode||event.instanceId===undefined)return
    event.stopPropagation()
    const index=event.instanceId, p=treePositions[index], id=`tree-${index}`
    const current=layout[id]??{x:p.x,z:p.z,scaleX:1,scaleZ:1,rotation:0}
    onPick(id,`树木 ${index+1}`);onDragStart();onChange(id,current)
    const hit=event.ray.intersectPlane(new Plane(new Vector3(0,1,0),0),new Vector3())
    if(hit)drag.current={index,offsetX:current.x-hit.x,offsetZ:current.z-hit.z}
    ;(event.target as unknown as {setPointerCapture?:(id:number)=>void}).setPointerCapture?.(event.pointerId)
  }
  const pointerMove=(event:ThreeEvent<PointerEvent>)=>{
    if(!editMode||!drag.current)return
    event.stopPropagation()
    const hit=event.ray.intersectPlane(new Plane(new Vector3(0,1,0),0),new Vector3())
    if(!hit)return
    const {index,offsetX,offsetZ}=drag.current,id=`tree-${index}`
    const current=layout[id]??{x:treePositions[index].x,z:treePositions[index].z,scaleX:1,scaleZ:1,rotation:0}
    onChange(id,{...current,x:hit.x+offsetX,z:hit.z+offsetZ})
  }
  const pointerUp=(event:ThreeEvent<PointerEvent>)=>{
    if(!drag.current)return
    event.stopPropagation();drag.current=null
    ;(event.target as unknown as {releasePointerCapture?:(id:number)=>void}).releasePointerCapture?.(event.pointerId)
  }
  return <group onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}>
    <instancedMesh ref={trunks} args={[undefined,undefined,treePositions.length]} castShadow><cylinderGeometry args={[0.12,0.19,1.8,6]}/><meshStandardMaterial color="#aa8d68"/></instancedMesh>
    <instancedMesh ref={crowns} args={[undefined,undefined,treePositions.length]} castShadow receiveShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={1}/></instancedMesh>
  </group>
}
function Bridge() {
  const arch = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-5,0.3)
    shape.quadraticCurveTo(0,2.1,5,0.3)
    shape.lineTo(5,-0.2)
    shape.lineTo(4,-0.2)
    shape.quadraticCurveTo(0,1.55,-4,-0.2)
    shape.lineTo(-5,-0.2)
    shape.closePath()
    return shape
  }, [])
  const rails = useMemo(() => [-1,1].map(side => new CatmullRomCurve3(
    Array.from({length:21}, (_,i) => {
      const z = -5 + i * 0.5
      return new Vector3(side * 1.18, 1.15 + 0.9 * (1 - (z / 5) ** 2), z)
    })
  )), [])
  return <group position={[39,0.1,7]} rotation={[0,0.75,0]} scale={[1,1,1.6]}>
    <mesh position={[-1.15,0,0]} rotation={[0,Math.PI/2,0]} castShadow receiveShadow>
      <extrudeGeometry args={[arch,{depth:2.3,bevelEnabled:true,bevelThickness:0.025,bevelSize:0.025,bevelSegments:1}]}/>
      <meshStandardMaterial color="#d3d4c6" roughness={0.9}/>
    </mesh>
    {Array.from({length:11},(_,i) => {
      const z = i - 5
      const y = 0.3 + 0.9 * (1 - (z / 5) ** 2)
      return <group key={i}>
        <Box position={[0,y+0.025,z]} size={[2.3,0.035,0.035]} color="#b8b9ad"/>
        {[-1,1].map(side => <group key={side}>
          <Box position={[side*1.18,y+0.4,z]} size={[0.12,0.8,0.12]} color="#ece9db"/>
          <mesh position={[side*1.18,y+0.85,z]} castShadow><sphereGeometry args={[0.12,8,8]}/><meshStandardMaterial color="#ece9db"/></mesh>
        </group>)}
      </group>
    })}
    {rails.map((curve,index) => <mesh key={index} castShadow><tubeGeometry args={[curve,40,0.07,6,false]}/><meshStandardMaterial color="#eee9d9"/></mesh>)}
  </group>
}

function Pavilion() {
  return <group position={[30,0,-13]} rotation={[0,-0.25,0]}>
    <Box position={[0,0.2,0]} size={[12.5,0.4,3.2]} color="#d6c8ab"/>
    {Array.from({length:9},(_,i) => [-1,1].map(side => <mesh key={`${i}-${side}`} position={[-5.4+i*1.35,1.6,side*1.2]} castShadow>
      <cylinderGeometry args={[0.1,0.13,2.8,8]}/><meshStandardMaterial color="#e8dfc4"/>
    </mesh>))}
    <Box position={[0,3,0]} size={[13,0.3,3.8]} color="#cab47d"/>
    <Box position={[0,3.25,0]} size={[13.4,0.2,4]} color="#bda16a"/>
    {[-5.5,5.5].map(x => <group key={x} position={[x,0,0]}>
      <mesh position={[0,3.7,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[2,1.2,4]}/><meshStandardMaterial color="#c6aa72"/></mesh>
      <mesh position={[0,4.4,0]} castShadow><sphereGeometry args={[0.13,8,8]}/><meshStandardMaterial color="#d5bd8c"/></mesh>
    </group>)}
  </group>
}

function Garden() {
  return <group position={[24.4,0,-15.8]}>{[-3,0,3].map(x => <group key={x}><Box position={[x,0.18,0]} size={[2,0.3,5]} color="#d1c5a5"/><Box position={[x,0.38,0]} size={[1.8,0.2,4.8]} color="#87aa72"/>{Array.from({length:9},(_,i) => <mesh key={i} position={[x+(i%3-1)*0.5,0.68,Math.floor(i/3)*1.3-1.3]}><icosahedronGeometry args={[0.36,1]}/><meshStandardMaterial color={['#e6b8a7','#e7cf8e','#cf99a1'][i%3]}/></mesh>)}</group>)}{[-7,7].map(x => <group key={x}><Box position={[x,0.65,0]} size={[0.8,0.18,2.2]} color="#aa8360"/>{[-0.8,0.8].map(z => <Box key={z} position={[x,0.35,z]} size={[0.5,0.6,0.15]} color="#687b67"/>)}</group>)}</group>
}

function CampusGround() {
  const outline = useMemo(() => {
    const curve = new CatmullRomCurve3(campusOutline.map(([x,z]) => new Vector3(x,0,z)), true, 'catmullrom', 0.15)
    const shape = new Shape()
    curve.getPoints(160).forEach((point,index) => {
      if (index === 0) shape.moveTo(point.x,-point.z)
      else shape.lineTo(point.x,-point.z)
    })
    shape.closePath()
    return shape
  }, [])
  return <group>
    <ShapeSurface points={contextOutline} y={-0.08} color="#d6decc"/>
    {perimeterRoads.map((points, index) => <group key={`perimeter-${index}`}>
      <Path points={points} width={4.6} color="#dedecb" y={-0.035}/>
      <Path points={points} width={3.5} color="#b9c3b8" y={-0.02}/>
    </group>)}
    <mesh position={[0,-1.7,0]} rotation={[-Math.PI/2,0,0]} receiveShadow castShadow>
      <extrudeGeometry args={[outline,{depth:1.6,bevelEnabled:true,bevelThickness:0.12,bevelSize:0.22,bevelSegments:2}]}/>
      <meshStandardMaterial color="#b5c28e" roughness={1}/>
    </mesh>
    <ShapeSurface points={campusOutline} y={0} color="#b8cc95"/>
    {roads.map((points,index) => <group key={index}>
      <Path points={points} width={3.8} color="#e2dcc7" y={0.025}/>
      <Path points={points} width={2.9} color="#bfc5b5" y={0.04}/>
    </group>)}
    {walkingPaths.map((points,index) => <Path key={`walk-${index}`} points={points} width={1.5}/>)}
    {housingBlocks.map((block,index) => <Path key={`entry-${index}`} points={[[block.position[0],block.position[1]+block.depth/2],[block.position[0],block.position[1]+block.depth/2+1.5]]} width={1}/>)}
    <Box position={[36.6,0.025,116]} size={[27,0.04,13]} color="#dfd9c0"/>
    {[-7,7].map(offset => <group key={offset}>
      <Box position={[36.6+offset,0.12,116]} size={[3.2,0.22,3.2]} color="#d5c5a3"/>
      <Box position={[36.6+offset,0.28,116]} size={[2.8,0.2,2.8]} color="#9eb779"/>
    </group>)}
  </group>
}

function StreetFurniture({ dusk, editMode, layout, onChange, onPick, onDragStart }: { dusk: boolean; editMode:boolean; layout:MapLayout; onChange:(id:string,value:MapLayout[string])=>void; onPick:(id:string,title:string)=>void; onDragStart:()=>void }) {
  const lamps: Point[] = [[-6,10],[2,23],[23,24],[49,13],[60,-7],[-31,-24],[-83,-55],[-82,-7],[-36,-86],[45,53],[44,77],[43,99],[42,120]]
  return <group>{lamps.map(([x,z],index) => <EditableGroup key={index} id={'street-furniture-'+index} title={'路灯与长椅 '+(index+1)} position={[x,0,z]} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
    <mesh position={[0,1.4,0]} castShadow><cylinderGeometry args={[0.035,0.07,2.8,8]}/><meshStandardMaterial color="#637c70"/></mesh>
    <Box position={[0,2.85,0]} size={[0.43,0.13,0.43]} color="#6b7c6c"/>
    <mesh position={[0,2.65,0]}><boxGeometry args={[0.3,0.3,0.3]}/><meshStandardMaterial color="#f6e6ba" emissive="#ffd18d" emissiveIntensity={dusk?1.4:0.1}/></mesh>
    <Box position={[1.1,0.65,0]} size={[0.65,0.14,1.8]} color="#ad8c63"/>
    <Box position={[1.4,1,0]} size={[0.12,0.55,1.8]} color="#ad8c63"/>
    {[-0.6,0.6].map(offset => <Box key={offset} position={[1.1,0.32,offset]} size={[0.5,0.6,0.1]} color="#6c7c6b"/>)}
  </EditableGroup>)}</group>
}

function CameraRig({ selected, region, reset, zoom, onReady, editMode }: Pick<SceneProps,'selected'|'region'|'reset'|'zoom'|'onReady'|'editMode'>) {
  const controls = useRef<Controls>(null)
  const invalidate = useThree(state => state.invalidate)
  const isMobile = useThree(state => state.size.width < 760)
  const target = useRef(new Vector3(-22,0,5))
  const desiredPosition = useRef(new Vector3(123,246,274))
  const moving = useRef(true)
  const previousZoom = useRef(zoom)
  useEffect(() => {
    const place = places.find(p=>p.id===selected)
    const preset = regions.find(item=>item.id===region)!
    target.current.set(...(place?.position ?? preset.target))
    if (place) target.current.y = 2
    const distance = place ? Math.max(48,Math.max(...place.footprint)*2.5) : preset.distance
    const offset = new Vector3(0.37,0.63,0.69).normalize().multiplyScalar(distance*(isMobile?1.4:1))
    desiredPosition.current.copy(target.current).add(offset)
    moving.current=true
    invalidate()
  },[selected,region,reset,isMobile,invalidate])
  useEffect(() => {
    const direction = zoom - previousZoom.current
    previousZoom.current = zoom
    if (!direction || !controls.current) return
    moving.current = false
    const offset = controls.current.object.position.clone().sub(controls.current.target)
    const distance = Math.min(650, Math.max(12, offset.length() * (direction > 0 ? 0.82 : 1.22)))
    offset.setLength(distance)
    controls.current.object.position.copy(controls.current.target).add(offset)
    controls.current.update()
  },[zoom])
  useEffect(() => {onReady()},[onReady])
  useEffect(() => {
    const keys = new Set<string>()
    const handleDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (!['w','a','s','d'].includes(key) || (event.target instanceof HTMLElement && ['INPUT','TEXTAREA','BUTTON'].includes(event.target.tagName))) return
      keys.add(key)
      event.preventDefault()
    }
    const handleUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase())
    const move = () => {
      const control = controls.current
      if (!keys.size || !control) return
      const forward = control.target.clone().sub(control.object.position)
      forward.y = 0
      forward.normalize()
      const right = new Vector3().crossVectors(forward, new Vector3(0,1,0)).normalize()
      const offset = new Vector3()
      if (keys.has('w')) offset.add(forward)
      if (keys.has('s')) offset.sub(forward)
      if (keys.has('d')) offset.add(right)
      if (keys.has('a')) offset.sub(right)
      if (!offset.lengthSq()) return
      offset.normalize().multiplyScalar(0.8)
      control.object.position.add(offset)
      control.target.add(offset)
      control.update()
      invalidate()
    }
    const timer = window.setInterval(move, 16)
    window.addEventListener('keydown', handleDown)
    window.addEventListener('keyup', handleUp)
    return () => { window.clearInterval(timer); window.removeEventListener('keydown', handleDown); window.removeEventListener('keyup', handleUp) }
  }, [invalidate])
  useFrame(({camera},delta)=>{
    if(!moving.current || !controls.current)return
    const alpha=1-Math.exp(-delta*5)
    camera.position.lerp(desiredPosition.current,alpha)
    controls.current.target.lerp(target.current,alpha)
    controls.current.update()
    if(camera.position.distanceTo(desiredPosition.current)<0.03)moving.current=false
    else invalidate()
  })
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} minDistance={12} maxDistance={650} enableRotate={!editMode} enablePan={!editMode} maxPolarAngle={Math.PI/2.35} minPolarAngle={0.15} target={[-22,0,5]} onStart={()=>{moving.current=false}}/>
}

function PlaceLabels({ selected, region, onSelect, layout, editMode, editSelectionId }: Pick<SceneProps,'selected'|'region'|'onSelect'|'layout'|'editMode'|'editSelectionId'>) {
  const [visible, setVisible] = useState<string[]>([])
  const previous = useRef('')
  const elapsed = useRef(1)
  const projected = useMemo(() => new Vector3(), [])
  const candidates = useMemo(() => places
    .filter(place => place.id === selected || (region === 'all' ? place.overview : place.region === region))
    .sort((a,b) => Number(b.id===selected)-Number(a.id===selected)
      || Number(b.model==='satellite')-Number(a.model==='satellite')
      || Number(!!b.overview)-Number(!!a.overview)),
  [region,selected])
  useFrame(({camera,size},delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.2) return
    elapsed.current = 0
    const rectangles: { x: number; y: number; width: number }[] = []
    const next: string[] = []
    for (const place of candidates) {
      const transform = layout?.[place.id]
      projected.set(transform?.x ?? place.position[0],place.labelHeight ?? 5.8,transform?.z ?? place.position[2]).project(camera)
      if (Math.abs(projected.x)>0.95 || Math.abs(projected.y)>0.91 || Math.abs(projected.z)>1) continue
      const x = (projected.x+1)*size.width/2
      const y = (1-projected.y)*size.height/2
      const width = place.name.length*12+24
      if (rectangles.some(rect => Math.abs(x-rect.x)<(width+rect.width)/2+8 && Math.abs(y-rect.y)<34)) continue
      rectangles.push({x,y,width})
      next.push(place.id)
    }
    const key = next.join(',')
    if (previous.current !== key) {
      previous.current = key
      setVisible(next)
    }
  })
  return <>{candidates.filter(place => visible.includes(place.id)).map(place => {
    const transform = layout?.[place.id]
    const showIntro = editMode && editSelectionId === place.id
    return <Html key={place.id} position={[transform?.x ?? place.position[0],place.labelHeight ?? 5.8,transform?.z ?? place.position[2]]} center zIndexRange={[20,0]}>
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,pointerEvents:'none'}}>
        <button className={`scene-label ${selected===place.id?'selected':''}`} style={{pointerEvents:'auto'}} onClick={()=>onSelect(place.id)}>{place.name}</button>
        {showIntro && <div style={{width:230,maxWidth:'34vw',padding:'8px 10px',borderRadius:8,background:'rgba(15,24,25,.9)',color:'#f4f6ef',fontSize:12,lineHeight:1.5,textAlign:'left',boxShadow:'0 4px 16px #0005'}}>{place.description}</div>}
      </div>
    </Html>
  })}</>
}

function AddableModels({editMode,layout,onChange,onPick,onDragStart}:{editMode:boolean;layout:MapLayout;onChange:(id:string,value:MapLayout[string])=>void;onPick:(id:string,title:string)=>void;onDragStart:()=>void}) {
 const modelName=(kind:string)=>kind==='tree'?'树木':kind==='lamp'?'路灯与长椅':kind==='pavilion'?'月湖长亭':kind==='crown-pavilion'?'六角亭':kind==='bridge'?'月湖长桥':kind.startsWith('building:')?(places.find(p=>p.model===kind.slice(9))?.name ?? '建筑'):kind
 return <>{Object.entries(layout).filter(([,v])=>Boolean(v.kind)).map(([id,v])=>{
  const kind=v.kind ?? ''
  return <EditableGroup key={id} id={id} title={'新增 '+modelName(kind)} position={[v.x,0,v.z]} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
  {kind==='tree'?<><mesh position={[0,.85,0]} castShadow><cylinderGeometry args={[.12,.19,1.8,6]}/><meshStandardMaterial color="#aa8d68"/></mesh><mesh position={[0,2.5,0]} castShadow><icosahedronGeometry args={[1.15,1]}/><meshStandardMaterial color="#93b971" roughness={1}/></mesh></>:kind==='lamp'?<><mesh position={[0,1.4,0]} castShadow><cylinderGeometry args={[.035,.07,2.8,8]}/><meshStandardMaterial color="#637c70"/></mesh><mesh position={[0,2.85,0]}><boxGeometry args={[.43,.13,.43]}/><meshStandardMaterial color="#6b7c6c"/></mesh><mesh position={[0,2.65,0]}><boxGeometry args={[.3,.3,.3]}/><meshStandardMaterial color="#f6e6ba" emissive="#ffd18d"/></mesh><mesh position={[1.1,.65,0]}><boxGeometry args={[.65,.14,1.8]}/><meshStandardMaterial color="#ad8c63"/></mesh><mesh position={[1.4,1,0]}><boxGeometry args={[.12,.55,1.8]}/><meshStandardMaterial color="#ad8c63"/></mesh></>:kind==='pavilion'?<Pavilion/>:kind==='crown-pavilion'?<ReusablePavilion/>:kind==='bridge'?<Bridge/>:kind.startsWith('building:')?<ReusableBuilding model={kind.slice(9) as import('./campus').BuildingKind}/>:null}
  </EditableGroup>
 })}</>
}
export default function CampusScene(props: SceneProps) {
  const editor = { editMode: props.editMode ?? false, layout: props.layout ?? {}, onChange: props.onLayoutChange ?? (() => {}), onPick: props.onEditPick ?? (() => {}), onDragStart: props.onEditStart ?? (() => {}) }
  return <Canvas frameloop="demand" shadows dpr={props.quality==='high'?[1,2]:[1,1.25]} camera={{position:[123,246,274],fov:38,near:1,far:1400}} gl={{antialias:true,powerPreference:'high-performance'}}>
    <color attach="background" args={[props.dusk?'#d2c7bf':'#e4eee7']}/>
    <fog attach="fog" args={[props.dusk?'#d2c7bf':'#e4eee7',650,1250]}/>
    <hemisphereLight args={['#f5f8eb','#748d72',1.7]}/>
    <ambientLight intensity={0.5}/>
    <directionalLight position={[-100,180,70]} intensity={props.dusk?2.2:2.8} color={props.dusk?'#ffc58e':'#fff0d0'} castShadow
      shadow-mapSize={props.quality==='high'?[4096,4096]:[2048,2048]}
      shadow-camera-left={-185} shadow-camera-right={185} shadow-camera-top={185} shadow-camera-bottom={-185}
      shadow-camera-far={500} shadow-normalBias={0.08} shadow-bias={-0.0002} shadow-radius={3}/>
    <mesh position={[0,-2.2,0]} rotation={[-Math.PI/2,0,0]}>
      <planeGeometry args={[1000,1000]}/><meshStandardMaterial color={props.dusk?'#d2c7bf':'#e4eee7'}/>
    </mesh>
    <group scale={props.modelScale ?? 1}>
    <CampusGround/>
    <Water editMode={editor.editMode} layout={editor.layout} onLayoutChange={editor.onChange} onEditPick={editor.onPick} onEditStart={editor.onDragStart}/>
    <CampusBuildings onSelect={props.onSelect} {...editor}/>
    <CampusDistricts onSelect={props.onSelect} {...editor} editSelectionId={props.editSelectionId}/>
    <CampusLandscapes onSelect={props.onSelect} {...editor}/>
    <EditableGroup id="bridge" title="月湖长桥" position={[39,0.1,7]} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><Bridge/></EditableGroup>
    <EditableGroup id="pavilion" title="月湖长亭" position={[30,0,-13]} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><Pavilion/></EditableGroup>
    <EditableGroup id="garden" title="花园与座椅" position={[24.4,0,-15.8]} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><Garden/></EditableGroup>
    <Trees editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}/>
    <StreetFurniture dusk={props.dusk} {...editor}/>
    {props.labels && <PlaceLabels selected={props.selected} region={props.region} onSelect={props.onSelect} layout={editor.layout} editMode={editor.editMode} editSelectionId={props.editSelectionId}/>}
    <AddableModels editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}/>
    {editor.editMode && props.addModelKind && <mesh position={[0,-1,0]} rotation={[-Math.PI/2,0,0]} onPointerDown={event=>{event.stopPropagation(); if(event.button!==0)return; const scale=props.modelScale??1; props.onAddModel?.(event.point.x/scale,event.point.z/scale,props.addModelKind!)}}> <planeGeometry args={[1000,1000]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} side={DoubleSide}/></mesh>}
    </group>
    <CameraRig selected={props.selected} region={props.region} reset={props.reset} zoom={props.zoom} onReady={props.onReady} editMode={editor.editMode}/>
  </Canvas>
}
