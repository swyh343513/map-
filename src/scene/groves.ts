import { insidePolygon, roads, walkingPaths } from './campusLayout.ts'
import { places,type Point } from './campus.ts'
import { dryLand } from './planting.ts'

export const orchard:Point[]=[[-5,-26],[1,-30],[10,-29],[10,-11],[8,-9],[-4,-17],[-5,-21]]
const pineEdge:Point[]=[[-5,-2],[-2.6,-3],[2,-2.2],[5,-1],[5,1.7],[2.3,3.6],[-2,3.4],[-4.8,1.8]]
export const pineOrigin=places.find(p=>p.id==='garden')!.position
export function reserved(x:number,z:number){
  return insidePolygon(x,z,orchard)||insidePolygon(x-pineOrigin[0],z-pineOrigin[2],pineEdge)
}
function near(x:number,z:number,paths:Point[][],limit:number){
 return paths.some(path=>path.some(([u,v],i)=>{
   if(!i)return false
   const [a,b]=path[i-1], dx=u-a,dz=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   return Math.hypot(x-a-dx*t,z-b-dz*t)<limit
 }))
}
export function rise(x:number,z:number){
 return .38*Math.max(0,1-(x/5.1)**2-((z-.25)/3.04)**2)
}
function plant(pine:boolean){
 let seed=pine?208:319
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const points:{x:number,z:number,size:number,y:number,angle:number,variant:number}[]=[]
 for(let i=0;i<1500&&points.length<(pine?24:58);i++){
   const x=pine?rnd()*10-5:rnd()*15-5,z=pine?rnd()*6-2.7:rnd()*21-30
   if(!insidePolygon(x,z,pine?pineEdge:orchard))continue
   const u=pine?x+pineOrigin[0]:x,v=pine?z+pineOrigin[2]:z
   if(!dryLand(u,v,.75)||near(u,v,roads,2.1)||near(u,v,walkingPaths,1.05))continue
   if(pine?Math.abs(x+.26*z)<.61:Math.hypot(x-4,z+22)<2.52||Math.abs(x-4-.15*(z+22))<.74)continue
   if(points.some(p=>Math.hypot(p.x-x,p.z-z)<(pine?1.27:1.62)))continue
   points.push({x,z,size:.85+rnd()*.29,y:pine?rise(x,z):0,angle:6.28*rnd(),variant:points.length%5})
 }
 return points
}
export const pines=plant(true),peaches=plant(false)
