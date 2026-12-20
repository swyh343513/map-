import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Detailed } from '@react-three/drei'
import { Color, InstancedMesh, Object3D, Vector3 } from 'three'
import { peaches,pines,rise } from './groves'
import { useSeason } from '../Season'

function Trees({pine,far=false}:{pine:boolean;far?:boolean}){
 const {theme,season}=useSeason()
 const palette=pine?(season==='winter'?['#406864','#48716a','#81a19b','#d7e9ed']:['#285943','#214c3b','#386b50','#47785a']):theme.flowers
 const stems=useRef<InstancedMesh>(null),leaves=useRef<InstancedMesh>(null)
 const motion=useRef(matchMedia('(prefers-reduced-motion: reduce)'))
 useFrame(({clock})=>{
   if(pine&&!far&&leaves.current)leaves.current.position.x=motion.current.matches?0:.023*Math.sin(clock.elapsedTime*1.06)
 })
 const trees=pine?pines:peaches
 useLayoutEffect(()=>{
   const trunk=stems.current!, crown=leaves.current!, obj=new Object3D(), up=new Vector3(0,1,0)
   let m=0,n=0
   for(const {x,z,y,size,angle,variant:v} of trees){
     const h=size*(pine?[4.1,3.7,3.95,4.25,2.67][v]:1.15)
     const radius=size*(pine?[.85,1.13,.9,.76,.68][v]:.73)
     const axis=(t:number)=>new Vector3(x+(v===2?.115:.025)*h*t*Math.cos(angle),y+h*t,z+.044*h*t*Math.sin(angle))
     const branch=(a:Vector3,b:Vector3,r:number)=>{
       obj.position.lerpVectors(a,b,.5)
       obj.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
       obj.scale.set(r,a.distanceTo(b),r)
       obj.updateMatrix()
       trunk.setMatrixAt(m++,obj.matrix)
     }
     branch(axis(-.015),axis(pine?.96:.62),size*(pine?.093:.067))
     const count=far?2:pine?(v===3?7:12):9
     for(let i=0;i<count;i++){
       const a=angle+2.4*i, f=i/(count-1)
       const t=pine?.57+f*.405:.63+f*.39
       const r=radius*(far?.1:(.58+.11*Math.sin(i*7+v))*(1-f*.82))
       const end=axis(t).add(new Vector3(Math.cos(a)*r,0,Math.sin(a)*r))
       if(!far)branch(axis(pine?t-.105:.35+(i%3)*.08),end,pine?.03:.026)
       obj.position.copy(end)
       obj.rotation.set(.14*Math.sin(i),-a,.09)
       const w=radius*(far?.83:pine?.63-.26*f:.53)
       obj.scale.set(w,(far?.26:pine?.062:.164)*h,w*.79)
       obj.updateMatrix()
       crown.setMatrixAt(n,obj.matrix)
       crown.setColorAt(n++,new Color(!pine&&!far&&i===1?theme.leaves[v%4]:palette[(i+v)%4]))
     }
   }
   trunk.count=m;crown.count=n
   for(const mesh of [trunk,crown]){
     mesh.instanceMatrix.needsUpdate=true
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
     mesh.computeBoundingSphere()
   }
 },[pine,far,trees,theme])
 return <group>
   <instancedMesh ref={stems} args={[undefined,undefined,trees.length*(far?1:13)]} castShadow>
     <cylinderGeometry args={[.52,1,1,6]}/><meshStandardMaterial color={pine?'#634d3f':'#78503b'} roughness={1}/>
   </instancedMesh>
   <instancedMesh ref={leaves} args={[undefined,undefined,trees.length*(far?2:12)]} castShadow receiveShadow>
     <icosahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={1}/>
   </instancedMesh>
 </group>
}
function NeedleBed(){
 const pos:number[]=[],indices:number[]=[],colors:number[]=[]
 for(let i=0;i<=9;i++)for(let j=0;j<32;j++){
   const a=j*Math.PI/16,x=5.1*i/9*Math.cos(a),z=.25+3.04*i/9*Math.sin(a)
   pos.push(x,rise(x,z)+.012,z)
   const tint=new Color('#a98a63').lerp(new Color('#889a56'),.14+.56*(i/9)**4+.12*Math.sin(j*7+i))
   colors.push(tint.r,tint.g,tint.b)
   const p=i*32+j,q=i*32+(j+1)%32
   if(i)indices.push(p-32,q-32,p,p,q-32,q)
 }
 return <mesh receiveShadow>
   <bufferGeometry index={undefined} onUpdate={g=>{g.setIndex(indices);g.computeVertexNormals()}}>
     <bufferAttribute attach="attributes-color" args={[new Float32Array(colors),3]}/>
     <bufferAttribute attach="attributes-position" args={[new Float32Array(pos),3]}/>
   </bufferGeometry>
   <meshStandardMaterial vertexColors roughness={1}/>
 </mesh>
}
export function Grove({pine=false}:{pine?:boolean}){
 return <group position={pine?[0,0,0]:[4,0,-22]}>
   {pine&&<NeedleBed/>}
   <Detailed distances={[0,90]} hysteresis={.1}>
     {[false,true].map(far=><group key={Number(far)} position={pine?[0,0,0]:[-4,0,22]}><Trees pine={pine} far={far}/></group>)}
   </Detailed>
 </group>
}
