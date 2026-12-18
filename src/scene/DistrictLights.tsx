import {useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {ShaderMaterial,AdditiveBlending,Points} from 'three'
import {places} from './campus'
import {housingBlocks} from './campusLayout'
import type {MapLayout} from './EditableGroup'
import {useNight} from './DayNightController'

// Approximate groups of lit rooms along both facades when panes are subpixel.
// Keep depth testing on so closer structures still block these points.
export function DistrictLights({layout}:{layout:MapLayout}){
 const phase=useNight(),ref=useRef<Points>(null)
 const uniforms=useMemo(()=>({night:phase}),[phase])
 const data=useMemo(()=>{
   const coords:number[]=[],weights:number[]=[]
   function row(id:string,x:number,z:number,width:number,depth:number,height:number,weight:number){
     const v=layout[id],a=v?.rotation??0,c=Math.cos(a),s=Math.sin(a)
     const n=Math.max(2,Math.round(width/1.85))
     for(const side of [-1,1])for(let i=0;i<n;i++){
       const seed=Math.abs(Math.sin(x*17+z*2+i*19+side))
       if(seed<.19&&weight<1.2)continue
       const dx=((i+.5)/n-.5)*width*(v?.scaleX??1)
       const dz=side*(depth*.5+.065)*(v?.scaleZ??1)
       coords.push((v?.x??x)+dx*c+dz*s,height*(.65+.17*seed),(v?.z??z)-dx*s+dz*c)
       weights.push(weight*(.54+.45*seed))
     }
   }
   for(const b of housingBlocks)if(!b.surrounding)row(b.id,...b.position,b.width,b.depth,b.floors*.82,.86)
   for(const p of places)if(p.model&&!p.id.endsWith('field')&&!['north','south','east'].includes(p.id)){
     row(p.id,p.position[0],p.position[2],...p.footprint,p.labelHeight??5,['lide','library','north-library'].includes(p.id)?1.5:1)
   }
   row('pavilion',-30.8,-54.2,4,.97,1.56,1.7)
   return [new Float32Array(coords),new Float32Array(weights)]
 },[layout])
 useFrame(()=>{
   const mesh=ref.current!
   mesh.visible=phase.value>.34
   ;(mesh.material as ShaderMaterial).uniforms.night.value=phase.value
 })
 return <points ref={ref} raycast={()=>null}>
  <bufferGeometry key={data[0].length}>
   <bufferAttribute attach="attributes-position" args={[data[0],3]}/>
   <bufferAttribute attach="attributes-strength" args={[data[1],1]}/>
  </bufferGeometry>
  <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending} uniforms={uniforms}
   vertexShader={`uniform float night;attribute float strength;varying float lum;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     float d=-p.z;
     lum=smoothstep(65.,133.,d)*smoothstep(.34,.95,night)*strength;
     gl_PointSize=mix(4.6,2.15,smoothstep(250.,1600.,d));
     gl_Position=projectionMatrix*p;
   }`}
   fragmentShader={`varying float lum;void main(){
     vec2 q=gl_PointCoord-.5;
     gl_FragColor=vec4(1.,.66,.30,lum*exp(-dot(q,q)*19.)*.9);
   }`}/>
 </points>
}
