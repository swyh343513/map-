import { places, type Point } from './campus.ts'
import { campusOutline, housingBlocks, insidePolygon, waters } from './campusLayout.ts'
import type { MapLayout } from './EditableGroup'

export type Position = {x:number; z:number}
export const outfits=[
  ['湖绿','#258f87'],['橘橙','#ec8841'],['晴蓝','#397ccd'],
  ['藤紫','#ab6ed2'],['莓红','#d9586b'],['松绿','#6a9751']
] as const
const schoolColors=[
  ['科大蓝','#2161bb'],['松柏绿','#207565'],['藏青','#354564'],
  ['雾霾蓝','#6791aa'],['枣红','#a13c51'],['燕麦','#b59a78']
] as const
// Preserve the six style slots used by stored outfits and the live room.
export const outfitStyles=['棒球帽','耳机','棒球服','运动外套','连帽卫衣','针织背心'] as const
export const defaultLook=3*outfits.length
export const palette=(look:number)=>look>=defaultLook?schoolColors:outfits
export const outfitColor=(look:number)=>palette(look)[look%outfits.length][1]
export function validLook(value:unknown):value is number{
  return typeof value==='number' && Number.isInteger(value) && value>=0 && value<outfits.length*outfitStyles.length
}
export const waveMs=2000
export const actions={wave:'挥手',cheer:'欢呼',jump:'跳跃',bow:'鞠躬',dance:'跳舞'}
export type Action=keyof typeof actions
export type Player = Position & {id:number; name:string; yaw:number; look:number; avatar:string; bike?:boolean; seat?:number|null}
export type Portrait={pair:[Player,Player];yaw:number}
export const lakeBench={x:36.65,z:18.25,yaw:0}
export const stamps=[
  {name:'月湖南岸',place:'lake',x:33.2,z:19},
  {name:'立德楼',place:'lide',x:33,z:6},
  {name:'东门',place:'east',x:72,z:-10},
  {name:'第三田径场',place:'south-field',x:79,z:30},
  {name:'南区图书馆',place:'library',x:51,z:113},
  {name:'南门',place:'south',x:51,z:136},
  {name:'明湖畔',place:'minghu',x:-34,z:-42},
  {name:'北区图书馆',place:'north-library',x:-61,z:-52},
]
export const stampRadius=3.5
export type Motion = {right:number; forward:number; yaw:number; run:boolean}
export const chatRadius = 14
export const distance = (a:Position,b:Position) => Math.hypot(a.x-b.x,a.z-b.z)
export const spawn = (slot:number) => ({
  x:33.2 + [0,1.1,-1.1,2.2,-2.2][slot%5], z:19 + Math.floor(slot/5)*.92, yaw:0
})

// Shared by the server and offline mode. Use the published transforms, never local edits.
export function buildWorld(layout:MapLayout,lamps:Point[]){
  const benches=[lakeBench,...lamps.map(([x,z],i)=>{
    const t=layout['street-furniture-'+i]
    const angle=t?.rotation??0, offset=(t?.scaleX??1)*1.02
    return {x:(t?.x??x)+Math.cos(angle)*offset,z:(t?.z??z)-Math.sin(angle)*offset,yaw:-Math.PI/2-angle}
  })]
  const seats=benches.flatMap(b=>[-.39,.39].map(d=>({
    x:b.x+d*Math.cos(b.yaw),z:b.z+d*Math.sin(b.yaw),yaw:b.yaw
  })))
  function sit(p:Player,others:Player[]){
    if(p.seat!=null){p.seat=null;return true}
    const free=seats.map((s,i)=>({i,d:distance(p,s)}))
      .filter(s=>s.d<=3.3&&!others.some(other=>other.seat===s.i)).sort((a,b)=>a.d-b.d)[0]
    if(!free)return false
    Object.assign(p,seats[free.i],{seat:free.i,bike:false})
    return true
  }
  const buildings = [
    ...places.filter(p=>p.model && !p.model.endsWith('Gate')).map(p=>({
      id:p.id,x:p.position[0],z:p.position[2],width:p.footprint[0],depth:p.footprint[1]
    })),
    ...housingBlocks.map(p=>({...p,x:p.position[0],z:p.position[1]})),
    ...Object.entries(layout).flatMap(([id,t])=>{
      if(!t.kind?.startsWith('building:'))return []
      const p=places.find(place=>place.model===t.kind?.slice(9))
      return p?[{id,x:t.x,z:t.z,width:p.footprint[0],depth:p.footprint[1]}]:[]
    })
  ].map(b=>{
    const t=layout[b.id]
    return {x:t?.x??b.x,z:t?.z??b.z,cos:Math.cos(t?.rotation??0),sin:Math.sin(t?.rotation??0),
      w:b.width*(t?.scaleX??1)/2+.16,d:b.depth*(t?.scaleZ??1)/2+.16}
  })
  const lakes=waters.map((points,i)=>{
    const place=places.find(p=>p.id===['lake','minghu','sunlake'][i])
    const t=layout[place?.id??`water-${i}`]
    if(!t)return points
    const cx=place?.position[0]??points.reduce((s,p)=>s+p[0],0)/points.length
    const cz=place?.position[2]??points.reduce((s,p)=>s+p[1],0)/points.length
    return points.map(([x,z]):Point=>{
      const dx=(x-cx)*t.scaleX,dz=(z-cz)*t.scaleZ
      return [t.x+dx*Math.cos(t.rotation)+dz*Math.sin(t.rotation),
        t.z-dx*Math.sin(t.rotation)+dz*Math.cos(t.rotation)]
    })
  })
  function solid(x:number,z:number){
    return buildings.some(b=>{
      const dx=x-b.x,dz=z-b.z
      return Math.abs(dx*b.cos-dz*b.sin)<b.w && Math.abs(dx*b.sin+dz*b.cos)<b.d
    })
  }
  function walkable(x:number,z:number){
    return insidePolygon(x,z,campusOutline) && !lakes.some(lake=>insidePolygon(x,z,lake)) && !solid(x,z)
  }
  function move(p:Player,m:Motion,dt:number){
    if(p.seat!=null)return
    p.yaw=m.yaw
    if(!m.forward&&!m.right)return
    const speed=(p.bike?(m.run?10:7):m.run?4.8:2.65)*dt/Math.max(1,Math.hypot(m.right,m.forward))
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    const x=p.x+speed*(c*m.right+s*m.forward)
    const z=p.z+speed*(s*m.right-c*m.forward)
    if(walkable(x,p.z))p.x=x
    if(walkable(p.x,z))p.z=z
  }
  return {solid,walkable,move,sit,seats}
}
