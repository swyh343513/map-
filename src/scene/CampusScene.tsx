import {Precipitation} from './Precipitation'
import type {Weather,Period,Aerial} from './Studio'
import {aerialTrack} from './aerialTrack'
import type { Flight } from './TrailPanel'
import { TrailLine, frameTrail, useTrailGeometry, type TrailGeometry } from './TrailLine'
import PhotoLayer from '../gallery/PhotoLayer'
import {DEFAULT_CAMERA_CONFIG as config,homeView,shouldRefit,useMapTouch} from './mapCamera'
import {Spherical} from 'three'
import { Detailed } from '@react-three/drei'
import { LakeLife } from './LakeLife'
import { shopFocus } from './jinxi'
import { Grove } from './GroveModels'
import { useSeason } from '../Season'
import { SeasonDrift } from './SeasonDrift'
import { reserved } from './groves'
import { LocalLandmarks, conflictsWithSite } from './LocalLandmarks'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { DistrictLights } from './DistrictLights'
import { Suspense } from 'react'
import { DayNightController,useNight } from './DayNightController'
import { StreetLightSystem } from './StreetLightSystem'
import { LakeWater } from './LakeWater'
import { LakesideFlowers } from './LakesideFlowers'
import { Landmark } from './Landmark'
import { treePositions, lamps } from './planting'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Object3D, Plane, Shape, Vector3,  } from 'three'
import type { OrbitControls as Controls } from 'three-stdlib'
import { places, regions, mapPoint, type Point, type Region } from './campus'
import { CampusBuildings, ReusableBuilding } from './CampusBuildings'
import { CampusDistricts } from './CampusDistricts'
import { CampusLandscapes, ReusablePavilion } from './CampusLandscapes'
import { EditableGroup, type MapLayout } from './EditableGroup'
import { campusOutline, contextOutline, perimeterRoads, roads, waters, walkingPaths, insidePolygon } from './campusLayout'


export type PhotoCapture = () => Promise<Blob>
type SceneProps = { weather:Weather; period:Period; aerial?:Aerial; route?:Flight; filterIds?:string[]; photos?:boolean;onAlbum?:(id:string,cover?:string)=>void; photoRef:React.RefObject<PhotoCapture|null>; overhead:boolean; selected: string | null; region: Region; onSelect: (id: string) => void; reset: number; zoom: number; dusk: boolean; labels: boolean; quality: 'low' | 'standard' | 'high'; onReady: () => void; editMode?: boolean; layout?: MapLayout; onLayoutChange?: (id: string, value: MapLayout[string]) => void; onEditPick?: (id: string, title: string) => void; onEditStart?: () => void; editSelectionId?: string; addModelKind?:string|null; onAddModel?:(x:number,z:number,kind:string)=>void; modelScale?:number }

function CaptureView({photoRef}:Pick<SceneProps,'photoRef'>){
  const {gl,scene,camera}=useThree()
  useEffect(()=>{
    photoRef.current=()=>new Promise((resolve,reject)=>{
      gl.render(scene,camera)
      gl.domElement.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG 编码失败')),'image/png')
    })
    return ()=>{photoRef.current=null}
  },[photoRef,gl,scene,camera])
  return null
}

function Box({ position, size, color, ...rest }: { position: [number, number, number]; size: [number, number, number]; color: string; rotation?: [number, number, number] }) {
  return <mesh position={position} {...rest} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={0.85}/></mesh>
}

function ShapeSurface({ points, y, color, scale = 1 }: { points: Point[]; y: number; color: string; scale?: number }) {
  const shape = useMemo(() => {
    const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x * scale, 0, z * scale)), true, 'catmullrom', 0.2)
    const smooth = curve.getPoints(Math.max(100,points.length*5))
    const result = new Shape()
    result.moveTo(smooth[0].x, -smooth[0].z)
    smooth.slice(1).forEach(p => result.lineTo(p.x, -p.z))
    result.closePath()
    return result
  }, [points, scale])
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><shapeGeometry args={[shape]}/><meshStandardMaterial color={color} roughness={0.72} side={DoubleSide}/></mesh>
}

type WaterSettings = { high:boolean; dusk:boolean; editing:boolean; layout:MapLayout }
function Water(props: WaterSettings & { onSelect:(id:string)=>void; editMode: boolean; onLayoutChange: (id: string, value: MapLayout[string]) => void; onEditPick: (id: string, title: string) => void; onEditStart: () => void }) {
  return <group>{waters.map((water,index) => {
    const center:Point = [water.reduce((s,p)=>s+p[0],0)/water.length,water.reduce((s,p)=>s+p[1],0)/water.length]
    const place = places.find(p=>p.id===['lake','minghu','sunlake'][index])
    if(place){center[0]=place.position[0];center[1]=place.position[2]}
    const id=place?.id ?? 'water-'+index
    return <EditableGroup key={id} id={id} title={place?.name ?? '水塘 '+index} position={[center[0],0,center[1]]} editMode={props.editMode} layout={props.layout} onChange={props.onLayoutChange} onPick={props.onEditPick} onDragStart={props.onEditStart}>
      <Shore ming={index===1} settings={index<2?props:undefined} points={water} center={center} onSelect={place?()=>props.onSelect(place.id):undefined}/>
    </EditableGroup>
  })}</group>
}

function Glints({lines}:{lines:number[][]}){
  const mesh=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
    const o=new Object3D()
    o.rotation.x=-Math.PI/2
    lines.forEach(([x,z,r],i)=>{
      o.position.set(x,.185,z)
      o.scale.set(r,.12,1)
      o.updateMatrix()
      mesh.current!.setMatrixAt(i,o.matrix)
    })
    mesh.current!.instanceMatrix.needsUpdate=true
    mesh.current!.computeBoundingSphere()
  },[lines])
  return <instancedMesh ref={mesh} args={[undefined,undefined,lines.length]}>
    <circleGeometry args={[1,8]}/><meshBasicMaterial color="#c3f9f3" transparent opacity={.42}/>
  </instancedMesh>
}

function Shore({points,center,onSelect,settings,ming}:{ming:boolean;settings?:WaterSettings;points:Point[];center:Point;onSelect?:()=>void}) {
  const {theme}=useSeason()
  const local=useMemo(()=>points.map(([x,z]):Point=>[x-Number(center[0]),z-Number(center[1])]),[points,center[0],center[1]])
  const edge=useMemo(()=>new CatmullRomCurve3(local.map(([x,z])=>new Vector3(x,0,z)),true,'catmullrom',.2),[local])
  const lines=useMemo(()=>Array.from({length:240},(_,i)=>{
    const x=Math.sin(i*127.1)*32,z=Math.cos(i*77.84)*23,r=.25+(i%6)*.14
    return insidePolygon(x-r,z,local)&&insidePolygon(x+r,z,local)?[x,z,r]:null
  }).filter(v=>v!==null),[local])
  return <group onClick={e=>{if(onSelect){e.stopPropagation();onSelect()}}}>
    {settings?<>
      <LakeWater edge={edge} high={settings.high} dusk={settings.dusk} layout={settings.layout} editing={settings.editing}/>
      {!ming&&<group position={[-center[0],0,-center[1]]}><LakesideFlowers/></group>}
    </>:<ShapeSurface points={local} y={0.16} color={theme.water}/>}
    <mesh position={[0,.05,0]} scale={[1,.23,1]} receiveShadow><tubeGeometry args={[edge,160,.73,6,true]}/><meshStandardMaterial color={theme.water}/></mesh>
    <mesh position={[0,.175,0]} castShadow receiveShadow><tubeGeometry args={[edge,160,ming?.13:.26,7,true]}/><meshStandardMaterial color={ming?"#97ae70":"#d8c29e"}/></mesh>
    {!settings&&lines.length>0&&<Glints lines={lines}/>}
  </group>
}

function Path({ routes, width = 1.5, color = '#e9ddbe', y = 0.04 }: { routes: Point[][]; width?: number; color?: string; y?: number }) {
  const geometry = useMemo(() => {
    const parts=routes.map(points=>{
    const curve = new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,y,z)), false, 'catmullrom', 0.14)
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
    })
    const merged=mergeGeometries(parts)
    parts.forEach(g=>g.dispose())
    return merged
  }, [routes, width, y])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} side={DoubleSide} roughness={0.94}/></mesh>
}

function Trees({ low,editMode, layout, onChange, onPick, onDragStart }: { low:boolean;editMode:boolean; layout:MapLayout; onChange:(id:string,value:MapLayout[string])=>void; onPick:(id:string,title:string)=>void; onDragStart:()=>void }) {
  const trunks = useRef<InstancedMesh>(null)
  const {theme}=useSeason()
  const crowns = useRef<InstancedMesh>(null)
  const branches=useRef<InstancedMesh>(null)
  const drag = useRef<{index:number;offsetX:number;offsetZ:number}|null>(null)
  const applyTree = (index:number, value?:MapLayout[string]) => {
    const p=treePositions[index]; if(!p)return
    const x=value?.x??p.x, z=value?.z??p.z, sx=value?.scaleX??1, sz=value?.scaleZ??1
    const transform=new Object3D()
    if(reserved(x,z)||conflictsWithSite(x,z,layout)){
      transform.scale.setScalar(0)
      transform.updateMatrix()
      for(const batch of [trunks,crowns,branches])batch.current?.setMatrixAt(index,transform.matrix)
      return
    }
    const angle=index*2.4+(value?.rotation??0)
    const willow=p.form==='willow',spire=p.form==='spire',bloom=p.form==='bloom'
    const r=p.scale*(spire?.8:bloom?1.32:1.17),h=p.scale*(spire?2.3:willow?1.07:bloom?.88:1.46)
    const y=terrainHeight(x,z), trunk=p.scale*(bloom?.73:willow?.82:1)
    transform.rotation.y=angle
    transform.position.set(x,y+.88*trunk,z)
    transform.scale.set(trunk*sx,trunk,trunk*sz)
    transform.updateMatrix();trunks.current?.setMatrixAt(index,transform.matrix)
    transform.position.y=y+trunk*1.58+h*.7
    transform.scale.set(r*sx,h,r*sz*.93)
    transform.updateMatrix();crowns.current?.setMatrixAt(index,transform.matrix)
    const offset=spire?0:r*.54
    transform.position.set(x+offset*sx*Math.cos(angle),y+trunk*(willow?1.54:spire?3.55:2.09),z+offset*sz*Math.sin(angle))
    transform.scale.set(r*.75*sx,willow?1.43*trunk:h*.69,r*.69*sz)
    transform.updateMatrix();branches.current?.setMatrixAt(index,transform.matrix)
  }
  useLayoutEffect(()=>{
    treePositions.forEach((_,i)=>applyTree(i,layout[`tree-${i}`]))
    if(trunks.current){trunks.current.instanceMatrix.needsUpdate=true;trunks.current.computeBoundingSphere()}
    if(crowns.current){crowns.current.instanceMatrix.needsUpdate=true;crowns.current.computeBoundingSphere()}
    if(branches.current){
      branches.current.instanceMatrix.needsUpdate=true
      branches.current.computeBoundingSphere()
    }
  },[])
  useLayoutEffect(()=>{
    treePositions.forEach((p,i)=>{
      const tint=new Color((p.flowering?theme.flowers:theme.leaves)[i%4])
      crowns.current!.setColorAt(i,tint)
      branches.current!.setColorAt(i,tint.lerp(new Color(theme.paper),.14))
    })
    for(const batch of [crowns,branches])if(batch.current?.instanceColor)batch.current.instanceColor.needsUpdate=true
  },[theme])
  const previous=useRef<MapLayout>({})
  useEffect(()=>{
    const changed=new Set([...Object.keys(previous.current),...Object.keys(layout)].filter(key=>key.startsWith('tree-')&&JSON.stringify(previous.current[key])!==JSON.stringify(layout[key])))
    if(['satellite','chem-shops','jinxi-a','jinxi-b','lake-crossing'].some(id=>layout[id]!==previous.current[id])){
      treePositions.forEach((_,i)=>changed.add(`tree-${i}`))
    }
    changed.forEach(key=>applyTree(Number(key.slice(5)),layout[key]))
    if(changed.size)for(const mesh of [trunks.current,crowns.current,branches.current]){
      if(mesh){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
    }
    previous.current=layout
  },[layout])
  const pointerDown=(event:ThreeEvent<PointerEvent>)=>{
    if(!editMode||event.instanceId===undefined)return
    event.stopPropagation()
    const index=event.instanceId, p=treePositions[index], id=`tree-${index}`
    const current=layout[id]??{x:p.x,z:p.z,scaleX:1,scaleZ:1,rotation:0}
    onPick(id,`树木 ${index+1}`);onDragStart();onChange(id,current)
    const hit=event.ray.intersectPlane(new Plane(new Vector3(0,1,0),0),new Vector3())
    if(hit)crowns.current?.worldToLocal(hit)
    if(hit)drag.current={index,offsetX:current.x-hit.x,offsetZ:current.z-hit.z}
    ;(event.target as unknown as {setPointerCapture?:(id:number)=>void}).setPointerCapture?.(event.pointerId)
  }
  const pointerMove=(event:ThreeEvent<PointerEvent>)=>{
    if(!editMode||!drag.current)return
    event.stopPropagation()
    const hit=event.ray.intersectPlane(new Plane(new Vector3(0,1,0),0),new Vector3())
    if(!hit)return
    crowns.current?.worldToLocal(hit)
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
    <instancedMesh ref={branches} args={[undefined,undefined,treePositions.length]} castShadow receiveShadow><icosahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={1}/></instancedMesh>
    <instancedMesh ref={crowns} args={[undefined,undefined,treePositions.length]} castShadow receiveShadow><icosahedronGeometry args={[1,low?0:1]}/><meshStandardMaterial roughness={1}/></instancedMesh>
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
  return <group rotation={[0,Math.PI/4,0]} scale={[1,1,1.08]}>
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
  return <Detailed distances={[0,65]} hysteresis={.08}><group><Landmark name="hanxu"/></group><group><Landmark name="hanxuFar"/></group></Detailed>
}

// Decorative undulations limited to open woodland. No surveyed heights available.
const hills = [[795,734,9,10,1.4],[730,647,8,6,1.2],[637,385,6,4,.8]]
function terrainHeight(x:number,z:number){
  let height=0
  for(const [px,py,rx,rz,h] of hills){
    const r=((x-mapPoint(px,py)[0])/rx)**2+((z-mapPoint(px,py)[1])/rz)**2
    if(r<1)height+=h*(1-r)**2
  }
  return height
}
function GroveRelief(){
 const {theme}=useSeason()
 const geometry=useMemo(()=>{
   const g=new BufferGeometry(), vertices:number[]=[],indices:number[]=[],colors:number[]=[]
   for(const [px,py,rx,rz] of hills){
     const base=vertices.length/3
     for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
       const x=mapPoint(px,py)[0]+rx*(i/10-1),z=mapPoint(px,py)[1]+rz*(j/10-1),h=terrainHeight(x,z)
       vertices.push(x,h-.012,z);colors.push(...new Color(theme.grass).lerp(new Color(theme.leaves[1]),h/4).toArray())
       if(i*j){const k=base+i*21+j;indices.push(k,k-1,k-22,k,k-22,k-21)}
     }
   }
   g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setAttribute('color',new Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g
 },[theme])
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors/></mesh>
}
function CampusGround() {
  const {theme}=useSeason()
  const outline = useMemo(() => {
    const curve = new CatmullRomCurve3(campusOutline.map(([x,z]) => new Vector3(x,0,z)), true, 'catmullrom', 0.15)
    const shape = new Shape()
    curve.getPoints(campusOutline.length*5).forEach((point,index) => {
      if (index === 0) shape.moveTo(point.x,-point.z)
      else shape.lineTo(point.x,-point.z)
    })
    shape.closePath()
    return shape
  }, [])
  return <group>
    <ShapeSurface points={contextOutline} y={-0.08} color={theme.outside}/>
    <Path routes={perimeterRoads} width={4.6} color="#dedecb" y={.012}/>
    <Path routes={perimeterRoads} width={3.5} color="#b9c3b8" y={.019}/>
    <mesh position={[0,-1.75,0]} rotation={[-Math.PI/2,0,0]} receiveShadow castShadow>
      <extrudeGeometry args={[outline,{depth:1.6,bevelEnabled:true,bevelThickness:0.12,bevelSize:0.22,bevelSegments:2}]}/>
      <meshStandardMaterial color={theme.grass} roughness={1}/>
    </mesh>
    <ShapeSurface points={campusOutline} y={0} color={theme.grass}/><GroveRelief/>
    <Path routes={roads} width={3.1} color="#ded8c6" y={.025}/>
    <Path routes={roads} width={2.46} color="#c7c4af" y={.035}/>
    <Path routes={roads} width={2.25} color="#9da6a0" y={.045}/>
    <Path routes={walkingPaths} width={1.15} y={.058} color="#f6dfb6"/>
  </group>
}

// Preserve individual handles in the editor and instance the repeated
// geometry in normal viewing mode, including saved local transforms.
function FurnitureBatch({layout,dusk}:{layout:MapLayout;dusk:boolean}){
  const pieces=useRef<InstancedMesh>(null),bulbs=useRef<InstancedMesh>(null)
  const parts:[number,number,number,number,number,number,string][]=[
    [0,1.4,0,.098,2.8,.098,'#637c70'],[0,2.85,0,.43,.13,.43,'#6b7c6c'],
    [1.1,.65,0,.65,.14,1.8,'#ad8c63'],[1.4,1,0,.12,.55,1.8,'#ad8c63'],
    [1.1,.32,-.6,.5,.6,.1,'#6c7c6b'],[1.1,.32,.6,.5,.6,.1,'#6c7c6b']
  ]
  useLayoutEffect(()=>{
    const base=new Object3D(),part=new Object3D()
    lamps.forEach(([x,z],i)=>{
      const v=layout['street-furniture-'+i]
      base.position.set(v?.x??x,0,v?.z??z)
      base.rotation.y=v?.rotation??0
      base.scale.set(v?.scaleX??1,1,v?.scaleZ??1)
      base.updateMatrix()
      parts.forEach(([u,y,w,a,b,c,color],j)=>{
        part.position.set(u,y,w)
        part.scale.set(a,b,c)
        part.updateMatrix()
        pieces.current!.setMatrixAt(i*parts.length+j,part.matrix.premultiply(base.matrix))
        pieces.current!.setColorAt(i*parts.length+j,new Color(color))
      })
      part.position.set(0,2.65,0)
      part.scale.setScalar(.3)
      part.updateMatrix()
      bulbs.current!.setMatrixAt(i,part.matrix.premultiply(base.matrix))
    })
    for(const mesh of [pieces.current!,bulbs.current!]){
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  },[layout])
  return <>
    <instancedMesh ref={pieces} args={[undefined,undefined,parts.length*lamps.length]} castShadow receiveShadow><boxGeometry/><meshStandardMaterial roughness={.86}/></instancedMesh>
    <instancedMesh ref={bulbs} args={[undefined,undefined,lamps.length]}><boxGeometry/><meshStandardMaterial color="#f6e6ba" emissive="#ffd18d" emissiveIntensity={dusk?2.3:0}/></instancedMesh>
  </>
}
function StreetFurniture({ dusk, editMode, layout, onChange, onPick, onDragStart }: { dusk: boolean; editMode:boolean; layout:MapLayout; onChange:(id:string,value:MapLayout[string])=>void; onPick:(id:string,title:string)=>void; onDragStart:()=>void }) {
  if(!editMode)return <FurnitureBatch layout={layout} dusk={dusk}/>
  return <group>{lamps.map(([x,z],index) => <EditableGroup key={index} id={'street-furniture-'+index} title={'路灯与长椅 '+(index+1)} position={[x,0,z]} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
    <mesh position={[0,1.4,0]} castShadow><cylinderGeometry args={[0.035,0.07,2.8,8]}/><meshStandardMaterial color="#637c70"/></mesh>
    <Box position={[0,2.85,0]} size={[0.43,0.13,0.43]} color="#6b7c6c"/>
    <mesh position={[0,2.65,0]}><boxGeometry args={[0.3,0.3,0.3]}/><meshStandardMaterial color="#f6e6ba" emissive="#ffd18d" emissiveIntensity={dusk?2.3:0}/></mesh>
    {dusk&&<mesh position={[0,2.65,0]}><sphereGeometry args={[.38,12,8]}/><meshBasicMaterial color="#ffd484" transparent opacity={.22} depthWrite={false}/></mesh>}
    <Box position={[1.1,0.65,0]} size={[0.65,0.14,1.8]} color="#ad8c63"/>
    <Box position={[1.4,1,0]} size={[0.12,0.55,1.8]} color="#ad8c63"/>
    {[-0.6,0.6].map(offset => <Box key={offset} position={[1.1,0.32,offset]} size={[0.5,0.6,0.1]} color="#6c7c6b"/>)}
  </EditableGroup>)}</group>
}

function Atmosphere({weather}:{weather:Weather}){
  const focus=new Vector3()
  useFrame(({camera,scene,controls})=>{
    if(!scene.fog || !('near' in scene.fog))return
    const distance=camera.position.distanceTo((controls as Controls|null)?.target??focus)
    const haze=weather==='mist'?1:weather==='rain'?.45:weather==='snow'?.35:weather==='cloud'?.24:0
    scene.fog.near=Math.max(.5,distance+12-haze*(24+distance*.42))
    scene.fog.far=distance+Math.max(132,distance*1.2)*(1-.64*haze)
  })
  return null
}

// Front elevation presets: horizontal offset, rise, distance, target height.
const facadeViews: Partial<Record<string,[number,number,number,number]>> = {
  library:[-.26,.32,21,2.1], 'north-library':[.29,.32,19,2],
  teaching8:[-.18,.26,28,3], teaching9:[-.29,.29,20,2.1],
  north:[.19,.3,27,3.45], east:[-.18,.34,21,1.28],
}

let introPlayed=false
function CameraRig({ aerial, route, trail, selected, region, reset, zoom, onReady, editMode, layout, modelScale=1, overhead }: Pick<SceneProps,'selected'|'region'|'reset'|'zoom'|'onReady'|'editMode'|'layout'|'modelScale'|'overhead'|'route'|'aerial'> & {trail?:TrailGeometry}) {
  const controls = useRef<Controls>(null)
  const invalidate = useThree(state => state.invalidate)
  const {width,height} = useThree(state=>state.size)
  const isMobile=width<=760
  const focusShop=selected==="chem-shops"?shopFocus(layout??{}):null
  const point=selected ? layout?.[selected]:undefined
  const target = useRef(new Vector3(-22,0,5))
  const desiredPosition = useRef(new Vector3(123,246,274))
  const moving = useRef(true)
  const manualView=useRef(false)
  const pause = route?.pause??aerial?.pause
  const track=useMemo(()=>aerial?aerialTrack(aerial.ids,layout??{},modelScale):null,[aerial?.ids,layout,modelScale])
  const trackAxis=useMemo(()=>new Vector3(),[])
  const takeControl=useCallback(()=>{
    pause?.()
    moving.current=false
    manualView.current=true
  },[pause])
  const cancel=useMapTouch(controls,takeControl,!!editMode)
  const flight=useRef({start:0,ms:0,origin:new Vector3(),from:new Spherical(),to:new Spherical(),now:new Spherical()})
  const lastCommand=useRef('')
  const lastFrame=useRef({aspect:0,isMobile:false})
  const previousZoom = useRef(zoom)
  useEffect(() => {
    const control=controls.current
    if(!control||!height||!width)return
    const aspect=width/height
    const home=homeView(aspect,modelScale)
    control.position0.copy(home.eye)
    control.target0.copy(home.center)
    const command=[route?.plan.ids.join(","),route?.plan.bike,route?.stop,selected,region,reset,overhead,modelScale,point?.x,point?.z,point?.scaleX,point?.scaleZ,point?.rotation,focusShop?.x,focusShop?.z,focusShop?.range].join('/')
    // Refit presets after rotation, but keep a user's own framing across resizes.
    const frame={aspect,isMobile}
    if(lastCommand.current===command && !shouldRefit(lastFrame.current,frame,manualView.current))return
    const first=!lastCommand.current
    manualView.current=false
    lastFrame.current=frame
    lastCommand.current=command
    cancel.current()
    const place = places.find(p=>p.id===selected)
    const preset = regions.find(item=>item.id===region)!
    target.current.set(...(place?.position ?? preset.target))
    if(focusShop){target.current.x=focusShop.x;target.current.z=focusShop.z}
    else if (point) {target.current.x=point.x;target.current.z=point.z}
    if(place)target.current.y=place.id==='south'?1.6:2.5
    target.current.multiplyScalar(modelScale)
    const overview = !route && !place && region==='all'
    const axis = overhead ? new Vector3(0,1,.002) : overview ? home.eye.clone().sub(home.center) : place?.id==='south'?new Vector3(.09,.21,1):
      place?.id==='lide'?new Vector3(-.35,.32,1):place?.id==='pavilion'?new Vector3(.23,.63,1): new Vector3(.27,.72,.94)
    axis.normalize()
    let distance=place? Math.max(34,Math.max(...place.footprint)*2.25):preset.distance
    if(focusShop)distance=Math.max(26,focusShop.range*(isMobile?3.4:2.05))
    if(place?.id==='south')distance=33
    if(place?.id==='lide'){distance=31;target.current.y=3.6*modelScale}
    if(place?.id==='pavilion')distance=15
    const view=place && facadeViews[place.id]
    if(view && !overhead){
      const [offset,rise,range,focusY]=view
      axis.set(offset,rise,1).normalize().applyAxisAngle(new Vector3(0,1,0),(point?.rotation??0)+(place?.bearing??0))
      distance=range*Math.max(1,point?.scaleX??1,point?.scaleZ??1)
      target.current.y=focusY*modelScale
      // Leave room for the details panel on the right without cropping a wing.
      if(!isMobile)target.current.addScaledVector(new Vector3(axis.z,0,-axis.x).normalize(),.041*distance*modelScale)
    }
    if(place?.id==='lake'&&!overhead){
      // Stay over the water on both desktop and mobile. Pulling back onto
      // the south bank puts the civil engineering building in front of the lake.
      axis.set(.9,.23,-.68).normalize()
      target.current.add(new Vector3(-16,-1.1,7).multiplyScalar(modelScale))
      distance=22.5
    }
    if(overview&&!overhead){
      target.current.copy(home.center)
      distance=home.eye.distanceTo(home.center)/modelScale
    }else if(overview){
      const right=new Vector3(axis.z,0,-axis.x).normalize(), up=axis.clone().cross(right)
      const tx=Math.tan(16*Math.PI/180), center=target.current.clone().divideScalar(modelScale)
      distance=0
      for(const [x,z] of campusOutline){
        const delta=new Vector3(x,4,z).sub(center)
        const v=Math.abs(delta.dot(up))/(tx*(isMobile?Math.max(.24,(height-410)/height):.89))
        const h=Math.abs(delta.dot(right))/(tx*width/height*(isMobile ? .86 : .74))
        distance=Math.max(distance,delta.dot(axis)+Math.max(v,h))
      }
      if(!isMobile)target.current.addScaledVector(right,-distance*tx*width/height*.082*modelScale)
    }else if(isMobile&&(place?.id!=='lake'||overhead))distance*=Math.max(1.38,.91*height/width)
    // Keep a selected landmark above the mobile detail sheet.
    if(isMobile && place){
      const right=new Vector3(axis.z,0,-axis.x).normalize()
      const up=axis.clone().cross(right)
      target.current.addScaledVector(up,-Math.tan(16*Math.PI/180)*distance*modelScale*.24)
    }
    if(aerial&&track)distance=track(aerial.progress.current,aspect,target.current,axis)
    if(trail && route)distance=frameTrail(trail,route,target.current,axis,width,height)
    desiredPosition.current.copy(target.current).addScaledVector(axis,distance*modelScale)
    const shot=flight.current
    const intro=first&&!introPlayed&&overview&&!overhead
    if(first&&overview&&!overhead){
      control.target.copy(home.center)
      control.object.position.copy(home.eye)
      if(intro){
        control.object.position.sub(home.center).multiplyScalar(1.09).add(home.center)
        control.object.position.y+=.05*distance*modelScale
      }
      control.update()
    }
    shot.origin.copy(control.target)
    shot.from.setFromVector3(new Vector3().subVectors(control.object.position,control.target))
    shot.to.setFromVector3(new Vector3().subVectors(desiredPosition.current,target.current))
    const diff=shot.to.theta-shot.from.theta
    shot.to.theta=shot.from.theta+Math.atan2(Math.sin(diff),Math.cos(diff))
    shot.ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:intro?config.introMs:config.resetMs
    shot.start=performance.now()
    moving.current=true
    invalidate()
  },[aerial,track,trail,route,focusShop?.x,focusShop?.z,focusShop?.range,selected,region,reset,width,height,overhead,modelScale,point?.x,point?.z,point?.rotation,point?.scaleX,point?.scaleZ,invalidate])
  useEffect(() => {
    const direction = zoom - previousZoom.current
    previousZoom.current = zoom
    if (!direction || !controls.current) return
    cancel.current()
    takeControl()
    const offset = controls.current.object.position.clone().sub(controls.current.target)
    const distance = Math.min(2200, Math.max(12, offset.length() * (direction > 0 ? 0.82 : 1.22)))
    offset.setLength(distance)
    controls.current.object.position.copy(controls.current.target).add(offset)
    controls.current.update()
    invalidate()
  },[zoom,invalidate,takeControl])
  useEffect(() => {onReady();return ()=>{introPlayed=true}},[onReady])
  useEffect(() => {
    const keys = new Set<string>()
    const handleDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (event.ctrlKey || event.metaKey || event.altKey || !['w','a','s','d'].includes(key) || (event.target instanceof HTMLElement && ['INPUT','TEXTAREA','BUTTON','SELECT'].includes(event.target.tagName))) return
      takeControl()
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
    const clearKeys = () => keys.clear()
    const timer = window.setInterval(move, 16)
    window.addEventListener('blur', clearKeys)
    window.addEventListener('keydown', handleDown)
    window.addEventListener('keyup', handleUp)
    return () => { window.clearInterval(timer); window.removeEventListener('blur', clearKeys); window.removeEventListener('keydown', handleDown); window.removeEventListener('keyup', handleUp) }
  }, [invalidate,takeControl])
  useFrame(({camera},dt)=>{
    const control=controls.current
    if(!control)return
    if(!moving.current){
      if(aerial?.playing && track && !manualView.current){
        const count=aerial.ids.length-1
        const prev=aerial.progress.current
        const t=aerial.progress.current=Math.min(1,prev+Math.min(dt,.2)/(8*count))
        const distance=track(t,width/height,control.target,trackAxis)
        camera.position.copy(control.target).addScaledVector(trackAxis,distance*modelScale)
        control.update()
        if(Math.round(prev*count)!==Math.round(t*count))aerial.setStop(Math.round(t*count))
        if(t===1)aerial.pause();else invalidate()
        return
      }
      if(!route?.playing || !trail || manualView.current)return
      const duration=Math.min(48,Math.max(8,route.plan.metres/85))
      route.progress.current=Math.min(1,route.progress.current+Math.min(dt,.25)/duration)
      trail.curve.getPoint(route.progress.current,target.current)
      camera.position.sub(control.target).add(target.current)
      control.target.copy(target.current)
      control.update()
      if(route.progress.current===1)route.pause()
      else invalidate()
      return
    }
    const f=flight.current
    const t=f.ms?Math.min(1,(performance.now()-f.start)/f.ms):1
    const u=t*t*(3-2*t)
    const mix=(a:number,b:number)=>a+(b-a)*u
    f.now.set(mix(f.from.radius,f.to.radius),mix(f.from.phi,f.to.phi),mix(f.from.theta,f.to.theta))
    control.target.lerpVectors(f.origin,target.current,u)
    camera.position.setFromSpherical(f.now).add(control.target)
    control.update()
    if(t===1)moving.current=false
    if(t<1 || route?.playing || aerial?.playing)invalidate()
  },-.5)
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} minDistance={12} maxDistance={2200} enableRotate={!editMode} enablePan={!editMode} maxPolarAngle={Math.PI/2.35} minPolarAngle={.001} onStart={takeControl}/>
}

function PlaceLabels({ filterIds, modelScale=1, selected, region, onSelect, layout, editMode, editSelectionId }: Pick<SceneProps,'filterIds'|'modelScale'|'selected'|'region'|'onSelect'|'layout'|'editMode'|'editSelectionId'>) {
  const [visible, setVisible] = useState<string[]>([])
  const previous = useRef('')
  const projected = useMemo(() => new Vector3(), [])
  const anchor = (place:typeof places[number]):[number,number,number] => {
    const t=place.id==='chem-shops'?shopFocus(layout??{}):layout?.[place.id]
    return [t?.x??place.position[0],place.labelHeight??5.8,t?.z??place.position[2]]
  }
  const candidates = useMemo(() => places
    .filter(place => selected ? place.id === selected : filterIds ? filterIds.includes(place.id) : (region === 'all' ? ['north','east','south','lake','library','north-library','north-field','west-field','south-field','minghu','dorm8','sunlake'].includes(place.id) : place.region === region))
    .sort((a,b) => Number(b.id===selected)-Number(a.id===selected)
      || Number(b.id==='lake')-Number(a.id==='lake')
      || Number(!!b.overview)-Number(!!a.overview)),
  [region,selected,filterIds])
  useFrame(({camera,size}) => {
    camera.updateMatrixWorld()
    const rectangles: { x: number; y: number; width: number }[] = []
    const next: string[] = []
    for (const place of candidates) {
      projected.set(...anchor(place)).multiplyScalar(modelScale).project(camera)
      if (Math.abs(projected.x)>0.95 || Math.abs(projected.y)>0.91 || Math.abs(projected.z)>1) continue
      const x = (projected.x+1)*size.width/2
      const y = (1-projected.y)*size.height/2
      const width = place.name.length*12+24
      if (size.width <= 760 ? (y < 195 || y > size.height-187 || x < width/2 || x > size.width-width/2-6) :
        (x < 310+width/2 && y<230 || x < 246+width/2 && y>230 || x>size.width-248-width/2 && y<146)) continue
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
    const showIntro = editMode && editSelectionId === place.id
    return <Html key={place.id} position={anchor(place)} eps={0.01} center zIndexRange={[20,0]}>
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,pointerEvents:'none'}}>
        <button className={`scene-label ${selected===place.id?'selected':''}`} style={{pointerEvents:'auto'}} onClick={()=>onSelect(place.id)}>{place.name}</button>
        {showIntro && <div style={{width:230,maxWidth:'34vw',padding:'8px 10px',borderRadius:8,background:'rgba(15,24,25,.9)',color:'#f4f6ef',fontSize:12,lineHeight:1.5,textAlign:'left',boxShadow:'0 4px 16px #0005'}}>{place.description}</div>}
      </div>
    </Html>
  })}</>
}

function AddableModels({editMode,layout,onChange,onPick,onDragStart}:{editMode:boolean;layout:MapLayout;onChange:(id:string,value:MapLayout[string])=>void;onPick:(id:string,title:string)=>void;onDragStart:()=>void}) {
 const {theme}=useSeason()
 const modelName=(kind:string)=>kind==='tree'?'树木':kind==='lamp'?'路灯与长椅':kind==='pavilion'?'涵虚阁':kind==='crown-pavilion'?'六角亭':kind==='bridge'?'月湖长桥':kind.startsWith('building:')?(places.find(p=>p.model===kind.slice(9))?.name ?? '建筑'):kind
 return <>{Object.entries(layout).filter(([,v])=>Boolean(v.kind)).map(([id,v])=>{
  const kind=v.kind ?? ''
  return <EditableGroup key={id} id={id} title={'新增 '+modelName(kind)} position={[v.x,0,v.z]} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
  {kind==='tree'?<><mesh position={[0,.85,0]} castShadow><cylinderGeometry args={[.12,.19,1.8,6]}/><meshStandardMaterial color="#aa8d68"/></mesh><mesh position={[0,2.5,0]} castShadow><icosahedronGeometry args={[1.15,1]}/><meshStandardMaterial color={theme.leaves[1]} roughness={1}/></mesh></>:kind==='lamp'?<><mesh position={[0,1.4,0]} castShadow><cylinderGeometry args={[.035,.07,2.8,8]}/><meshStandardMaterial color="#637c70"/></mesh><mesh position={[0,2.85,0]}><boxGeometry args={[.43,.13,.43]}/><meshStandardMaterial color="#6b7c6c"/></mesh><mesh position={[0,2.65,0]}><boxGeometry args={[.3,.3,.3]}/><meshStandardMaterial color="#f6e6ba" emissive="#ffd18d"/></mesh><mesh position={[1.1,.65,0]}><boxGeometry args={[.65,.14,1.8]}/><meshStandardMaterial color="#ad8c63"/></mesh><mesh position={[1.4,1,0]}><boxGeometry args={[.12,.55,1.8]}/><meshStandardMaterial color="#ad8c63"/></mesh></>:kind==='pavilion'?<Pavilion/>:kind==='crown-pavilion'?<ReusablePavilion/>:kind==='bridge'?<Bridge/>:kind.startsWith('building:')?<ReusableBuilding model={kind.slice(9) as import('./campus').BuildingKind}/>:null}
  </EditableGroup>
 })}</>
}
// Advance once per rendered frame. Do not block the controls on GLB decoding.
function StaticShadows({live,layout,scale,quality}:{live:boolean;layout:MapLayout;scale?:number;quality:string}){
  const {gl,invalidate}=useThree()
  const night=useNight()
  const previous=useRef(-1)
  useEffect(()=>{
    gl.shadowMap.autoUpdate=live
    gl.shadowMap.needsUpdate=true
    invalidate()
    return ()=>{gl.shadowMap.autoUpdate=true}
  },[live,layout,scale,quality,gl,invalidate])
  useFrame(()=>{
    if(previous.current!==night.value){
      gl.shadowMap.needsUpdate=true
      previous.current=night.value
    }
  },-1)
  return null
}
function BuildQueue({stage,advance}:{stage:number;advance:(n:number)=>void}){
  useEffect(()=>{
    if(stage>=5)return
    const id=requestAnimationFrame(()=>advance(stage+1))
    return ()=>cancelAnimationFrame(id)
  },[stage,advance])
  return null
}
export default function CampusScene(props: SceneProps) {
  const trail=useTrailGeometry(props.route?.plan)
  const editor = { editMode: !!props.editMode && !props.addModelKind, layout: props.layout ?? {}, onChange: props.onLayoutChange ?? (() => {}), onPick: props.onEditPick ?? (() => {}), onDragStart: props.onEditStart ?? (() => {}) }
  const [stage,setStage]=useState(0)
  const low=props.quality==='low'
  return <Canvas frameloop="demand" shadows dpr={props.quality==='high'?[1,1.75]:low?[.8,1]:[1,1.25]} camera={{position:homeView(window.innerWidth/window.innerHeight,1).eye.toArray(),fov:config.fov,near:.6,far:3600}} gl={{antialias:true,powerPreference:'high-performance'}}>
    <DayNightController low={low} weather={props.weather} period={props.period} high={props.quality==='high'}>
    <Atmosphere weather={props.weather}/>
    {(props.weather==='rain'||props.weather==='snow')&&<Precipitation key={props.weather} snow={props.weather==='snow'} low={low}/>}
    {stage>=5&&props.weather==='season'&&!low&&!props.editMode&&<SeasonDrift dusk={props.dusk}/>}
    <BuildQueue stage={stage} advance={setStage}/>
    <StaticShadows live={stage<5||editor.editMode} layout={editor.layout} scale={props.modelScale} quality={props.quality}/>
    <group scale={props.modelScale ?? 1}>
    <CampusGround/>
    {stage>=5&&!editor.editMode&&<LakeLife low={low} layout={editor.layout}/>}
    <DistrictLights layout={editor.layout}/>
    <StreetLightSystem low={low} layout={editor.layout} high={props.quality==='high'}/>
    {stage>=1&&<Water high={props.quality==='high'} dusk={props.dusk} editing={low||!!props.editMode} onSelect={props.onSelect} editMode={editor.editMode} layout={editor.layout} onLayoutChange={editor.onChange} onEditPick={editor.onPick} onEditStart={editor.onDragStart}/>}
    <CampusBuildings stage={stage} onSelect={props.onSelect} {...editor}/>
    {stage>=2&&<CampusDistricts onSelect={props.onSelect} {...editor} editSelectionId={props.editSelectionId}/>}
    {stage>=4&&<CampusLandscapes onSelect={props.onSelect} {...editor}/>}
    {stage>=2&&<LocalLandmarks selection={props.editSelectionId} {...editor} onSelect={props.onSelect}/>}
    <EditableGroup id="moon-bridge" title="月湖长桥" position={places.find(p=>p.id==='moon-bridge')!.position} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><group onClick={e=>{e.stopPropagation();props.onSelect('moon-bridge')}}><Bridge/></group></EditableGroup>
    <EditableGroup id="pavilion" title="涵虚阁" position={places.find(p=>p.id==='pavilion')!.position} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><group onClick={e=>{e.stopPropagation();props.onSelect('pavilion')}}><Suspense fallback={null}><Pavilion/></Suspense></group></EditableGroup>
    {stage>=3&&<group onClick={e=>{e.stopPropagation();props.onSelect('peach-garden')}}><Grove/></group>}
    <EditableGroup id="garden"  title="月湖松树林" position={places.find(p=>p.id==='garden')!.position} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}><group onClick={e=>{e.stopPropagation();props.onSelect('garden')}}><Grove pine/></group></EditableGroup>
    {stage>=2&&<Trees low={low} editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}/>}
    {stage>=5&&<StreetFurniture dusk={false} {...editor}/>}
    {stage>=2&&props.photos&&props.onAlbum&&<PhotoLayer layout={editor.layout} scale={props.modelScale} open={props.onAlbum}/>}
    {stage>=2 && props.labels && <PlaceLabels filterIds={props.filterIds} modelScale={props.modelScale} selected={props.selected} region={props.region} onSelect={props.onSelect} layout={editor.layout} editMode={editor.editMode} editSelectionId={props.editSelectionId}/>}
    <AddableModels editMode={editor.editMode} layout={editor.layout} onChange={editor.onChange} onPick={editor.onPick} onDragStart={editor.onDragStart}/>
    {props.editMode && props.addModelKind && <mesh position={[0,0,0]} rotation={[-Math.PI/2,0,0]} onPointerDown={event=>{event.stopPropagation(); if(event.button!==0)return; const scale=props.modelScale??1; props.onAddModel?.(event.point.x/scale,event.point.z/scale,props.addModelKind!)}}> <planeGeometry args={[1000,1000]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} side={DoubleSide}/></mesh>}
    </group>
    <CaptureView photoRef={props.photoRef}/>
    {trail && <TrailLine trail={trail}/>}
    <CameraRig aerial={props.aerial} route={props.route} trail={trail} layout={editor.layout} overhead={props.overhead} modelScale={props.modelScale} selected={props.selected} region={props.region} reset={props.reset} zoom={props.zoom} onReady={props.onReady} editMode={props.editMode}/>
    </DayNightController>
  </Canvas>
}
