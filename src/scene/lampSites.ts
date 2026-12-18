import { CatmullRomCurve3,Vector3 } from 'three'
import { roads,walkingPaths,waters,courtSites,housingBlocks,sportPlaces,insidePolygon } from './campusLayout.ts'
import { places,type Point } from './campus.ts'
import { lamps,treePositions,openSpace } from './planting.ts'
import type { MapLayout } from './EditableGroup'
import { lighting } from './LightingConfig.ts'

export type Site={x:number;z:number;angle:number;height:number;type:'path'|'road'|'field'|'existing';delay:number}
const curve=(line:Point[],loop=false)=>new CatmullRomCurve3(line.map(([x,z])=>new Vector3(x,0,z)),loop,'catmullrom',loop?.2:.14)
const streets=roads.map(r=>curve(r)),walks=walkingPaths.map(r=>curve(r))
const samples=(lines:CatmullRomCurve3[])=>lines.flatMap(c=>c.getPoints(Math.ceil(c.getLength()*5)))
const lanes=samples(streets),paths=samples(walks)
export function lampSites(layout:MapLayout){
 const sites:Site[]=[]
 const trunks=treePositions.map((p,i)=>layout['tree-'+i]??p)
 const plots=[...places.filter(p=>p.model||p.id.endsWith('-field')).map(p=>({id:p.id,w:p.footprint[0],d:p.footprint[1]})),
   ...housingBlocks.map(b=>({id:b.id,w:b.width,d:b.depth}))].filter(b=>layout[b.id])
 const moved=waters.flatMap((points,i)=>{
   const id=['lake','minghu','sunlake'][i]??'water-'+i,v=layout[id]
   if(!v)return []
   const center=places.find(p=>p.id===id)?.position
   const cx=center?.[0]??points.reduce((a,b)=>a+b[0],0)/points.length
   const cz=center?.[2]??points.reduce((a,b)=>a+b[1],0)/points.length
   const c=Math.cos(v.rotation),s=Math.sin(v.rotation)
   return [points.map(([x,z]):Point=>[v.x+c*(x-cx)*v.scaleX+s*(z-cz)*v.scaleZ,v.z-s*(x-cx)*v.scaleX+c*(z-cz)*v.scaleZ])]
 })
 function put(x:number,z:number,angle:number,type:Site['type'],height:number){
   if(type!=='existing'){
     if(!openSpace(x,z,.21)||moved.some(poly=>insidePolygon(x,z,poly)))return false
     if(lanes.some(p=>(x-p.x)**2+(z-p.z)**2<1.32**2)||paths.some(p=>(x-p.x)**2+(z-p.z)**2<.71**2))return false
     if(trunks.some(p=>(x-p.x)**2+(z-p.z)**2<.84**2)||sites.some(p=>(x-p.x)**2+(z-p.z)**2<4.06**2))return false
     if(plots.some(({id,w,d})=>{
       const v=layout[id],a=x-v.x,b=z-v.z,c=Math.cos(v.rotation),s=Math.sin(v.rotation)
       return Math.abs(c*a-s*b)<w*v.scaleX/2+.32&&Math.abs(s*a+c*b)<d*v.scaleZ/2+.32
     }))return false
     if(places.some(p=>p.model&&Math.abs(x-p.position[0])<1.1&&Math.abs(z-p.position[2]-p.footprint[1]/2)<1.2))return false
     if(Object.entries(layout).some(([id,v])=>id.startsWith('added-')&&Math.hypot(x-v.x,z-v.z)<(v.kind==='tree'?1:6)))return false
   }
   sites.push({x,z,angle,height,type,delay:.33+.34*(.5+.5*Math.sin(x*.48+z*.32+sites.length*.24))})
   return true
 }
 lamps.forEach(([x,z],i)=>{const v=layout['street-furniture-'+i];put(v?.x??x,v?.z??z,0,'existing',2.65)})
 const fields=[...sportPlaces.map(p=>({x:p.position[0],z:p.position[2],width:p.footprint[0],depth:p.footprint[1]})),
   ...courtSites.map(c=>({...c,x:c.position[0],z:c.position[1]}))]
 for(const f of fields)for(const sign of [-1,1])for(const end of [-1,1]){
   put(f.x+sign*(f.width/2+.43),f.z+end*f.depth*.31,-sign*Math.PI/2,'field',3.75)
 }
 function row(c:CatmullRomCurve3,type:'road'|'path',offset:number){
   const length=c.getLength(),major=type==='road'
   const primary=major&&length>58
   const spacing=major?lighting.roadSpacing*(primary?1:1.29):lighting.pathSpacing
   const n=Math.floor(length/(c.closed?6.2:spacing))
   for(let i=0;i<n;i++){
     const t=(i+.5)/n,p=c.getPointAt(t),v=c.getTangentAt(t)
     for(const s of primary&&i%2?[-1,1]:major&&!primary?[1]:[1,-1]){
       if(put(p.x+s*v.z*offset,p.z-s*v.x*offset,Math.atan2(-s*v.z,s*v.x),type,major?1.62:.98))break
     }
   }
 }
 row(curve(waters[1],true),'path',1.04);
 [...streets].sort((a,b)=>b.getLength()-a.getLength()).forEach(c=>row(c,'road',1.48))
 walks.forEach(c=>row(c,'path',.84))
 return sites
}
