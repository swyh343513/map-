import { wings,wingTransform,streetAngle } from './jinxi'
import { Edges } from '@react-three/drei'
import { useNight } from './DayNightController'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { MeshStandardMaterial } from 'three'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace, Vector2 } from 'three'
import { Detailed } from '@react-three/drei'
import { places } from './campus'
import { SatelliteStation } from './SatelliteStation'
import { BakedBuilding } from './BakedBuilding'
import { EditableGroup, type MapLayout } from './EditableGroup'
import type { ComponentProps } from 'react'

const white='#eeeae0', frame='#374650', glass='#547f88', stone='#b4afa2'
function block(x:number,y:number,z:number,w:number,h:number,d:number,color:string,key?:number){
  return <mesh key={key} position={[x,y,z]} castShadow receiveShadow>
    <boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color} roughness={.81}/>
  </mesh>
}
const repeat=(n:number)=>Array.from({length:n},(_,i)=>i)
function Glow({x,y,z,width,power}:{x:number;y:number;z:number;width:number;power:number}){
  const mat=useRef<MeshStandardMaterial>(null)
  const level=useNight()
  useFrame(()=>{if(mat.current)mat.current.emissiveIntensity=level.value*power})
  return <mesh position={[x,y,z]}><boxGeometry args={[width,.033,.046]}/>
    <meshStandardMaterial ref={mat} color="#e4cfaa" emissive="#ffbf76" emissiveIntensity={0}/>
  </mesh>
}

function Signage({tall}:{tall:boolean}){
  const sign=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=96
    const ctx=canvas.getContext('2d')!
    ctx.font='bold 78px KaiTi, serif'
    ctx.fillStyle='#fff'
    Array.from('锦熙楼').forEach((c,i)=>ctx.fillText(c,36+i*170,77))
    const texture=new CanvasTexture(canvas)
    texture.colorSpace=SRGBColorSpace
    return texture
  },[])
  useEffect(()=>()=>sign.dispose(),[sign])
  return <>
    {!tall?<mesh position={[0,.827,1.185]}>
      <planeGeometry args={[1.02,.201]}/><meshStandardMaterial map={sign} alphaTest={.34}/>
    </mesh>:<group>
      <mesh position={[-1.71,2.304,1.04]}>
        <planeGeometry args={[.9,.174]}/><meshStandardMaterial color="#bd8a40" map={sign} alphaTest={.34}/>
      </mesh>
    </group>}
  </>
}

function DistantRadar(){
  const profile=useMemo(()=>repeat(7).map(i=>new Vector2(i*.369,i*i*.0252)),[])
  return <group scale={.9815}>
    {block(0,1.62,0,.73,3.24,.73,'#bbc7c6')}
    <group position={[0,3.15,0]} rotation-z={-.53}>
      {block(0,.39,0,.67,.85,.74,white)}
      <mesh position-y={.78} castShadow><latheGeometry args={[profile,20]}/><meshStandardMaterial color={white} side={2}/></mesh>
    </group>
  </group>
}
function Radar(){
  return <group scale={.53}><SatelliteStation/></group>
}

// Both elevations are inferred independently. +Z is the shopfront.
function Frontage({tall}:{tall:boolean}){
  const width=tall?4.7:4, depth=tall?2.02:1.72
  const levels=tall?3:2, h=levels*.76+.15, z=depth/2
  const bays=tall?4:3
  return <group>
    {block(0,.055,.16,width+.22,.11,depth+.6,stone)}
    {block(0,h/2+.075,0,width,h,depth,white)}
    {block(0,h+.09,0,width+.06,.06,depth+.06,'#bcbfb8')}
    {block(0,h+.127,0,width-.16,.025,depth-.15,'#909a95')}
    {tall&&block(-1.85,h+.23,-.4,.83,.28,.76,white)}
    {[-1,1].map(side=><group key={side} rotation-y={side<0?Math.PI:0}>
      {repeat(bays).map(i=><group key={i} position-x={(i-(bays-1)/2)*width/bays}>
        {repeat(levels).map(j=><group key={j} position-y={.4+j*.76}>
          {block(0,0,z+.017,width/bays-.075,j?.45:.59,.042,frame)}
          {repeat(4).map(k=>block((k-1.5)*(width/bays-.1)/4,0,z+.045,(width/bays-.1)/4-.023,j?.39:.54,.024,glass,k))}
          {block(0,.105,z+.066,width/bays-.095,.021,.018,frame)}
          {tall&&j===1&&block(.34,.303,z+.089,.25,.135,.14,'#c3c8c4')}
        </group>)}
        {block(-width/bays/2+.035,h*.48,z+.05,.073,h*.93,.11,white)}
      </group>)}
      {repeat(levels-1).map(i=>block(width/2+.01,1.16+i*.76,0,.036,.4,depth*.76,glass,i))}
      {repeat(levels-1).map(i=><group key={i} position-y={1.16+i*.76}>
        {repeat(6).map(k=>block(width/2+.036,0,(k-2.5)*depth*.15,.025,.42,.027,frame,k))}
        {block(width/2+.039,.07,0,.028,.025,depth*.77,frame)}
      </group>)}
    </group>)}
    {block(0,.826,z+.14,width+.06,.276,.28,frame)}
    {block(-.04,.82,z+.29,width-.22,.237,.025,'#a56c40')}
    {!tall&&repeat(39).map(i=>block(-1.83+i*.096,.821,z+.31,.016,.228,.015,'#845538',i))}
    {tall&&block(-width/2+.44,.82,z+.321,.89,.24,.05,'#368266')}
    {block(0,.038,z+.55,width,.07,1.13,'#cebea7')}
    {block(0,.042,z+.35,width+.11,.077,.75,'#d2c5ad')}
    {repeat(bays).map(i=><group key={i} position-x={(i-(bays-1)/2)*width/bays}>
      {block(0,.39,z+.107,.032,.56,.035,frame)}
      {[-1,1].map(k=>block(k*.055,.37,z+.135,.018,.121,.021,'#b9b5a9',k))}
      {block(width/bays/2-.039,.388,z+.15,.066,.61,.29,white)}
      {tall&&i>0&&block(0,.824,z+.322,width/bays-.03,.222,.026,['','#7b4538','#91643a','#594b40'][i])}
      {tall&&i===2&&block(0,.37,z+.16,width/bays-.1,.55,.046,'#636c69')}
      {block(0,.677,z+.235,width/bays-.015,.04,.455,frame)}
    </group>)}
    {block(0,.69,z+.175,width+.09,.047,.39,'#494849')}
    {block(.34,.385,z+.085,.044,.54,.08,frame)}
    <group position={[tall?-width/2-.25:width/2+.25,0,z-.31]}>
      {repeat(11).map(i=>block(0,(i+1)*.038,.76-i*.125,.49,(i+1)*.076,.126,stone,i))}
      {block(0,.786,-.725,.5,.103,.42,frame)}
      {[-1,1].map(side=><group key={side} position-x={side*.234}>
        {repeat(6).map(i=>block(0,.22+.151*i,.76-i*.25,.024,.32,.024,frame,i))}
        <group position={[0,.75,.135]} rotation-x={.544}>{block(0,0,0,.038,.038,1.54,frame)}</group>
      </group>)}
    </group>
  </group>
}
function JinxiA(){return <Frontage tall={false}/>}
function JinxiB(){return <Frontage tall/>}

// Walking-path endpoints on the plan: (954,870) and (990,831).
const span=Math.hypot(36,39)/5
const yaw=-Math.atan2(36,39)
function CoveredWalk(){
  const length=span-2*span/16
  const jade='#387a69', timber='#854235', gold='#c79b58'
  return <group>
    {repeat(9).map(i=><group key={i} position-z={length*(i/8-.5)}>
      {[-1,1].map(side=><group key={side} position-x={side*.51}>
        <mesh position-y={.976} castShadow>
          <cylinderGeometry args={[.047,.059,1.22,10]}/>
          <meshStandardMaterial color={i%3===0?timber:'#d1c8af'}/>
        </mesh>
        {block(0,.411,0,.148,.14,.148,stone)}
        {block(0,1.44,0,.165,.08,.18,timber)}
        {block(0,1.503,0,.225,.054,.22,jade)}
        {block(0,1.548,0,.255,.022,.236,gold)}
      </group>)}
      {block(0,1.565,0,1.38,.143,.094,jade)}
      {block(0,1.507,0,1.17,.019,.102,gold)}
      {block(0,1.555,0,.4,.079,.103,'#e0be78')}
      {block(0,1.77,0,.065,.31,.088,jade)}
      {[-1,1].map(side=><group key={side} position-x={.327*side}>
        <group position-y={1.762} rotation-z={-.47*side}>
          {block(0,0,0,.795,.077,.095,timber)}
          {block(0,-.032,0,.79,.016,.109,gold)}
        </group>
        {repeat(3).map(k=><group key={k} position={[.072*(k-1),1.568,0]} rotation-z={Math.PI/4}>{block(0,0,0,.033,.033,.106,gold)}</group>)}
      </group>)}
    </group>)}
    {block(0,1.976,0,.105,.084,length+.67,'#4e5b60')}
    {[-1,1].map(side=><group key={side}>
      {block(side*.305,.351,0,.034,.007,length,'#a24f3b')}
      {repeat(8).map(i=>block(side*.15,.35,(i-3.5)*length/8,.316,.006,.031,'#ad6049',i))}
      {block(side*.5,.535,0,.19,.053,length,'#6d4937')}
      {block(side*.545,1.611,0,.121,.092,length+.49,jade)}
      {block(side*.77,1.575,0,.061,.078,length+.58,timber)}
      <group position={[side*.386,1.78,0]} rotation-z={-side*.446}>
        {block(0,0,0,.87,.061,length+.56,'#5d6568')}
        {repeat(10).map(i=>block((i-4.5)*.085,.04,0,.072,.032,length+.56,i%2?'#46565f':'#52616b',i))}
        {repeat(53).map(i=>block(0,-.047,(length+.55)*(i/52-.5),.87,.046,.042,i%4?timber:jade,i))}
      </group>
    </group>)}
  </group>
}
function Footbridge(){
  const n=16, pitch=span/n, rail='#735040'
  return <group>
    <CoveredWalk/>
    {block(0,.226,0,1.19,.14,span-2*pitch,'#ada894')}
    {repeat(n).map(i=>{
      const end=i===0?1:i===n-1?-1:0
      return <group key={i} position-z={(i-7.5)*pitch}>
        <group position-y={end?.167:.312} rotation-x={end*-.412}>
          {block(0,0,0,1.22,.07,end?pitch*1.10:pitch,i%2?'#d9cebb':'#e0d6c4')}
          {[-1,1].map(side=><group key={side} position-x={side*.579}>
            {block(0,.055,0,.083,.08,pitch*1.075,stone)}
            {block(0,.392,0,.063,.048,end?pitch*1.11:pitch+.01,rail)}
            {block(0,.145,0,.029,.032,end?pitch*1.09:pitch,rail)}
            {repeat(4).map(j=>block(0,.26,(j-1.5)*pitch/4,.024,.236,.024,rail,j))}
          </group>)}
        </group>
      </group>
    })}
    {[-1,1].map(side=><group key={side}>
      {block(0,.036,side*span/2,1.24,.057,.41,stone)}
      {block(side*.485,.151,0,.142,.165,span-2*pitch,'#787f79')}
      {block(0,.09,side*(span/2-pitch-.13),1.21,.18,.4,stone)}
      {repeat(n+1).map(i=>block(side*.58,i===0||i===n?.215:.505,(i-n/2)*pitch,.067,.404,.067,rail,i))}
    </group>)}
  </group>
}

const sites=[
  {id:'satellite',Model:Radar,angle:0},

  {id:'lake-crossing',Model:Footbridge,angle:yaw},
].map(s=>({...s,place:places.find(p=>p.id===s.id)!}))

// Keep the seeded array and all tree editor IDs stable.
export function conflictsWithSite(x:number,z:number,layout:MapLayout){
  for(const w of wings){
    const t=wingTransform(layout,w), dx=x-t.x,dz=z-t.z
    const u=(dx*Math.cos(t.rotation)-dz*Math.sin(t.rotation))/t.scaleX
    const v=(dx*Math.sin(t.rotation)+dz*Math.cos(t.rotation))/t.scaleZ
    if(Math.abs(u)<2.85&&Math.abs(v)<2.13)return true
  }
  return sites.some(({id,place,angle})=>{
    const t=layout[id], a=angle+(t?.rotation??0)
    const dx=x-(t?.x??place.position[0]), dz=z-(t?.z??place.position[2])
    const u=(dx*Math.cos(a)-dz*Math.sin(a))/(t?.scaleX??1)
    const v=(dx*Math.sin(a)+dz*Math.cos(a))/(t?.scaleZ??1)
    if(id==='satellite')return Math.hypot(u,v)<2.7
    if(id==='chem-shops')return Math.abs(u)<5.56&&Math.abs(v)<2.13
    return Math.abs(u)<1&&Math.abs(v)<span/2+.22
  })
}

type Props=Omit<ComponentProps<typeof EditableGroup>,'id'|'title'|'position'|'children'> & {selection?:string;onSelect:(id:string)=>void}
export function LocalLandmarks({onSelect,selection,...editor}:Props){
  const legacy=editor.layout['chem-shops']
  return <>{wings.map((w,i)=>{
    const t=wingTransform(editor.layout,w)
    return <EditableGroup {...editor} key={w.id} id={w.id} title={w.title} position={[t.x,0,t.z]}
      layout={{...editor.layout,[w.id]:t}}>
      <group rotation-y={-streetAngle} onClick={e=>{e.stopPropagation();onSelect('chem-shops')}}>
        <group scale={[legacy?.scaleX??1,1,legacy?.scaleZ??1]}>
          <group name={w.id} rotation-y={streetAngle}>
            <BakedBuilding model={i?JinxiB:JinxiA}/>
            <Signage tall={!!i}/>
            {(i?[.94,2.13,4.45]:[-4,-2.74,-1.42]).map((x,j)=>
              <Glow key={x} x={x-w.dx} y={.65} z={1.27-w.dz} width={.91} power={.65+j*.22}/>)}
            {editor.editMode&&selection===w.id&&<mesh position={[i?-.24:.24,i?1.43:.96,.37]}>
              <boxGeometry args={[i?5.24:4.54,i?2.89:1.98,i?2.9:2.6]}/>
              <meshBasicMaterial transparent opacity={.045} depthWrite={false} color="#ffca52"/>
              <Edges color="#ffb640"/>
            </mesh>}
          </group>
        </group>
      </group>
    </EditableGroup>
  })}{sites.map(({id,Model,angle,place})=>
    <EditableGroup key={id} id={id} title={place.name} position={place.position} {...editor}>
      <group rotation-y={angle} onClick={e=>{e.stopPropagation();onSelect(id)}}>
        {id==='satellite'?<Detailed distances={[0,118]} hysteresis={.08}>
          <group><BakedBuilding model={Model}/></group>
          <DistantRadar/>
        </Detailed>:<BakedBuilding model={Model}/>}
        {id==='lake-crossing'&&[-1,1].map(side=><group key={side} position-x={side*.536} rotation-y={Math.PI/2}>
          <Glow x={0} y={1.404} z={0} width={span*.87} power={.46}/>
        </group>)}
        {id==='lake-crossing'&&[-3,-1,1,3].map(z=><Glow key={z} x={0} y={1.445} z={z} width={.47} power={1.6}/>)}
      </group>
    </EditableGroup>)}</>
}
