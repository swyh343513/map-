import type { MapLayout,MapTransform } from './EditableGroup'
export const wings=[
 {id:'jinxi-a',title:'锦熙楼A栋',dx:-2.78,dz:0},
 {id:'jinxi-b',title:'锦熙楼B栋',dx:2.72,dz:-.15}
]
export const streetAngle=.576
export function wingTransform(layout:MapLayout,wing:typeof wings[number]):MapTransform{
 if(layout[wing.id])return layout[wing.id]
 const old=layout['chem-shops']??{x:-14,z:-77.4,scaleX:1,scaleZ:1,rotation:0}
 const c=Math.cos(streetAngle),s=Math.sin(streetAngle)
 const u=(wing.dx*c+wing.dz*s)*old.scaleX,v=(wing.dz*c-wing.dx*s)*old.scaleZ
 const a=old.rotation
 return {x:old.x+u*Math.cos(a)+v*Math.sin(a),z:old.z+v*Math.cos(a)-u*Math.sin(a),rotation:a+streetAngle,scaleX:1,scaleZ:1}
}
export function shopFocus(layout:MapLayout){
 const [a,b]=wings.map(w=>wingTransform(layout,w))
 return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,range:Math.hypot(a.x-b.x,a.z-b.z)+8*Math.max(a.scaleX,a.scaleZ,b.scaleX,b.scaleZ,layout['chem-shops']?.scaleX??1,layout['chem-shops']?.scaleZ??1)}
}
