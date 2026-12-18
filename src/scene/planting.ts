import { CatmullRomCurve3, Vector3 } from 'three'
import { places, type Point } from './campus.ts'
import { campusOutline, courtSites, housingBlocks, insidePolygon, roads, walkingPaths, waters } from './campusLayout.ts'

// Spatial buckets avoid scanning every road and lake for each candidate tree.
function clearance() {
  const buckets = new Map<number, Point[]>()
  const cell = (x:number,z:number) => Math.floor(x/4)*1024 + Math.floor(z/4)
  function add(x:number,z:number) {
    const key=cell(x,z)
    const row=buckets.get(key) ?? []
    row.push([x,z])
    buckets.set(key,row)
  }
  function near(x:number,z:number,r:number) {
    const key=cell(x,z)
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      if(buckets.get(key+i*1024+j)?.some(([u,v])=>(x-u)**2+(z-v)**2<r*r))return true
    }
    return false
  }
  return {add,near}
}
function samples(paths:Point[][],closed=false) {
  const grid=clearance()
  for(const path of paths){
    const curve=new CatmullRomCurve3(path.map(([x,z])=>new Vector3(x,0,z)),closed,'catmullrom',closed ? .2 : .14)
    for(const p of curve.getPoints(Math.ceil(curve.getLength()*4)))grid.add(p.x,p.z)
  }
  return grid
}
const banks=samples(waters,true)
const mingBank=samples([waters[1]],true)
const lanes=samples(roads)
const paths=samples(walkingPaths)
export function dryLand(x:number,z:number,r:number){
  return insidePolygon(x,z,campusOutline) && !banks.near(x,z,r) && !waters.some(w=>insidePolygon(x,z,w))
}
const occupied=places.filter(p=>p.model||p.id.endsWith('-field')||['sports-culture','garden','crown','azalea','pomegranate','moon-bridge','pavilion'].includes(p.id))
  .map(p=>{
    const [x,,z]=p.position
    // Reserve space for the rotated roof and keep existing tree indices stable.
    return p.id==='pavilion'?[x,z,7,3]:[x,z,p.footprint[0]/2,p.footprint[1]/2]
  })
occupied.push(...housingBlocks.map(b=>[...b.position,b.width/2,b.depth/2]),...courtSites.map(p=>[...p.position,p.width/2,p.depth/2]))
export function openSpace(x:number,z:number,r:number){
  return dryLand(x,z,r+.5) && !occupied.some(([u,v,w,d])=>Math.abs(x-u)<w+r && Math.abs(z-v)<d+r)
}
// The bench extends 1.46 units to the east of the lamp post.
export const lamps:Point[]=([
  [16,10],[29,18],[43,19],[56,13],[66,5],[-31,-22],[-71,-45],[-65,-34],[-36,-86],
  [47.2,113],[54,119],[47.2,127],[54,132],[51.2,-4.4],[41,-14],[54,12],
] as Point[]).filter(([x,z])=>openSpace(x+.65,z,1.25)&&!lanes.near(x+.65,z,2.25))
const cherry=places.find(p=>p.id==='cherry')!.position
const plum=places.find(p=>p.id==='plum')!.position
function scatter(){
  const trees:{x:number;z:number;scale:number;flowering:boolean;form:string}[]=[]
  const grid=clearance()
  let seed=1637
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function plant(x:number,z:number,scale:number){
    if(Math.abs(x-33.2)<7.8&&z>1&&z<10)return
    if(grid.near(x,z,2.55)||lanes.near(x,z,2.22)||paths.near(x,z,1.32)||!openSpace(x,z,1.24))return
    if(lamps.some(([u,v])=>Math.hypot(u+.65-x,v-z)<2.55))return
    const flowering=Math.hypot(x-cherry[0],z-cherry[2])<11 || Math.hypot(x-plum[0],z-plum[2])<6
    const shore=mingBank.near(x,z,3.9)
    const grove=Math.hypot(x-15,z+39)<10||Math.hypot(x-2,z+57)<7||Math.hypot(x+16,z+109)<7
    const form=flowering?'bloom':shore?'willow':grove&&trees.length%3===0?'spire':lanes.near(x,z,3.2)?'avenue':'broad'
    const size=Math.min(scale,form==='avenue'?.88:shore?.83:1.09)
    trees.push({x,z,scale:size,flowering,form})
    grid.add(x,z)
  }
  for(let z=112;z<135;z+=3.6)for(const x of [47.65,55.2])plant(x,z,.83)
  // Reserve regular rows along the principal routes before natural scatter.
  for(const route of roads.filter(line=>line.length>5)){
    const curve=new CatmullRomCurve3(route.map(([x,z])=>new Vector3(x,0,z)),false,'catmullrom',.14)
    const n=Math.floor(curve.getLength()/3.8)
    for(let i=1;i<n;i++){
      const p=curve.getPointAt(i/n),d=curve.getTangentAt(i/n)
      for(const sign of [-1,1])plant(p.x+sign*d.z*2.86,p.z-sign*d.x*2.86,.72+random()*.16)
    }
  }
  for(let i=0;i<14500;i++){
    const x=-130+random()*230,z=-123+random()*273,scale=.66+random()*.64
    if((x>46&&x<57&&z>108)||(x>29&&x<51&&z>-4&&z<5)||(x>55&&x<71&&z>-7&&z<3))continue
    plant(x,z,scale)
  }
  // Prune entrance planting after scattering so all stored tree IDs stay stable.
  for(const place of places.filter(p=>['teaching8','teaching9','east'].includes(p.id))){
    const [x,,z]=place.position
    for(const tree of trees){
      const dz=tree.z-z
      if(dz>0 && dz<14 && Math.abs(tree.x-x)<place.footprint[0]/2)tree.scale=Math.min(tree.scale,.42)
    }
  }
  return trees
}
export const treePositions=scatter()

// Small shoreline planting beds use the same clearances as trees. Keep them
// separate so no existing tree or street furniture IDs change.
export function shorelineBeds(index=0){
  const beds:{x:number;z:number;radius:number}[]=[]
  const grid=clearance()
  const lake=new CatmullRomCurve3(waters[index].map(([x,z])=>new Vector3(x,0,z)),true,'catmullrom',.2)
  for(let i=0;i<460;i++){
    const t=i/460, p=lake.getPointAt(t), dir=lake.getTangentAt(t)
    const radius=.35+.2*(1+Math.sin(i*29))
    if(Math.sin(i*.19)+Math.cos(i*.43)<-.38)continue
    for(const sign of [-1,1]){
      const x=p.x+sign*dir.z*(radius+.85),z=p.z-sign*dir.x*(radius+.85)
      if(index===1&&((Math.abs(x+33)<1.7&&z< -56)||z> -46))continue
      if(!openSpace(x,z,radius)||lanes.near(x,z,radius+1.55)||paths.near(x,z,radius+.6)||grid.near(x,z,1.18))continue
      if(lamps.some(([u,v])=>Math.hypot(x-u-.65,z-v)<radius+1.5))continue
      grid.add(x,z);beds.push({x,z,radius})
    }
  }
  return beds
}
