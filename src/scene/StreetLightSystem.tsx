import { useEffect,useLayoutEffect,useMemo,useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ShaderMaterial,AdditiveBlending,BoxGeometry,Color,CylinderGeometry,Group,InstancedBufferAttribute,InstancedMesh,MathUtils,Object3D,PointLight,Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { MapLayout } from './EditableGroup'
import { lampSites,type Site } from './lampSites'
import { lighting } from './LightingConfig'
import { useNight } from './DayNightController'
import { NightEffects } from './NightEffects'
import { places } from './campus'

const glowVertex=`
 attribute float delay;
 uniform float night,viewHeight;
 varying float farBlend;
 varying float power;
 varying vec2 coord;
 varying vec3 tint;
 void main(){
   power=smoothstep(delay,delay+.2,night);
   coord=uv*2.-1.;
   tint=instanceColor;
   vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
   farBlend=smoothstep(45.,220.,-mv.z);
   #ifdef BILLBOARD
    mv=modelViewMatrix*instanceMatrix[3];
    float pixel=2.*max(.01,-mv.z)/(projectionMatrix[1][1]*viewHeight);
    float r=length(instanceMatrix[0].xyz)*clamp(-mv.z*.03,1.,4.);
    float floorSize=mix(6.3,3.5,smoothstep(550.,2200.,-mv.z));
    mv.xy+=position.xy*max(r,pixel*floorSize);
   #endif
   #ifdef BILLBOARD
     mv.z+=.12;
   #endif
   gl_Position=projectionMatrix*mv;
 }`
const glowFragment=`
 varying float farBlend;
 varying float power;
 varying vec2 coord;
 varying vec3 tint;
 void main(){
   float r=length(coord);
   float f=pow(max(0.,1.-r),2.);
   #ifdef BILLBOARD
    f=f*${lighting.halo}+1.25*exp(-r*r*mix(130.,10.,farBlend));
   #else
    f*=.46;
   #endif
   gl_FragColor=vec4(mix(tint*tint,tint,.27*farBlend),power*f);
   #include <colorspace_fragment>
 }`
const ignore=()=>null
function Glows({sites,billboard=false}:{sites:Site[];billboard?:boolean}){
 const ref=useRef<InstancedMesh>(null),night=useNight()
 const uniforms=useMemo(()=>({night,viewHeight:{value:640}}),[night])
 useFrame(({size})=>{
   const u=(ref.current!.material as ShaderMaterial).uniforms
   u.viewHeight.value=size.height
   u.night.value=night.value
 })
 useLayoutEffect(()=>{
   const mesh=ref.current!,o=new Object3D()
   const delays=new Float32Array(sites.length)
   sites.forEach(({x,z,height:h,type,angle,delay},i)=>{
     const field=type==='field',offset=type==='existing'?0:billboard?.22*h:.57*h
     const size=billboard?Math.min(h*.79,1.6):h*2.92
     o.position.set(x+Math.sin(angle)*offset,billboard?h*.94:field?.24:.074,z+Math.cos(angle)*offset)
     o.rotation.x=billboard?0:-Math.PI/2
     o.scale.setScalar(size)
     o.updateMatrix()
     mesh.setMatrixAt(i,o.matrix)
     mesh.setColorAt(i,new Color(field?'#e0edff':lighting.warm))
     delays[i]=delay
   })
   mesh.geometry.setAttribute('delay',new InstancedBufferAttribute(delays,1))
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   mesh.computeBoundingSphere()
 },[sites,billboard])
 return <instancedMesh raycast={ignore} ref={ref} args={[undefined,undefined,sites.length]}>
   <planeGeometry/>
   <shaderMaterial transparent blending={AdditiveBlending} depthWrite={false} uniforms={uniforms}
     defines={billboard?{BILLBOARD:1}:{}} vertexShader={glowVertex} fragmentShader={glowFragment}/>
 </instancedMesh>
}
function structure(){
 const parts=[new CylinderGeometry(.014,.026,1,6).translate(0,.5,0),
  new CylinderGeometry(.042,.057,.12,6).translate(0,.06,0),
  new BoxGeometry(.037,.032,.24).translate(0,.987,.11),
  new BoxGeometry(.127,.044,.19).translate(0,.98,.22)]
 const g=mergeGeometries(parts)
 parts.forEach(part=>part.dispose())
 return g
}
export function StreetLightSystem({layout,high,low}:{layout:MapLayout;high:boolean;low:boolean}){
 const night=useNight(),sites=useMemo(()=>lampSites(layout),[layout])
 const poles=useRef<InstancedMesh>(null),bulbs=useRef<InstancedMesh>(null)
 const rig=useRef<Group>(null),effects=useRef<Group>(null),lights=useRef<Group>(null)
 const metal=useMemo(structure,[])
 useEffect(()=>()=>metal.dispose(),[metal])
 const candidates=useMemo<Site[]>(()=>[],[])
 const focus=useMemo(()=>new Vector3(),[])
 useLayoutEffect(()=>{
   const o=new Object3D()
   let n=0
   for(const s of sites){
     if(s.type==='existing')continue
     o.position.set(s.x,0,s.z)
     o.scale.setScalar(s.height)
     o.rotation.y=s.angle
     o.updateMatrix()
     poles.current!.setMatrixAt(n,o.matrix)
     bulbs.current!.setMatrixAt(n++,o.matrix)
   }
   for(const mesh of [poles.current!,bulbs.current!]){
     mesh.count=n
     mesh.instanceMatrix.needsUpdate=true
     mesh.computeBoundingSphere()
   }
 },[sites])
 useFrame(({camera,controls},delta)=>{
   const active=night.value>.27
   effects.current!.visible=active
   if(!active){
     for(const l of lights.current!.children)(l as PointLight).intensity=0
     return
   }
   const target=(controls as unknown as {target:Vector3})?.target
   if(!target)return
   rig.current!.worldToLocal(focus.copy(target))
   const range=camera.position.distanceTo(target)/rig.current!.matrixWorld.getMaxScaleOnAxis()
   const near=candidates
   near.length=0
   if(range<60)for(const s of sites)if(Math.abs(s.x-focus.x)<12&&Math.abs(s.z-focus.z)<12)near.push(s)
   const dist=(p:Site)=>(p.x-focus.x)**2+(p.z-focus.z)**2
   near.sort((a,b)=>dist(a)-dist(b))
   const feature=accents.find(s=>dist(s)<12)
   if(feature&&range<60)near.unshift(feature)
   lights.current!.children.forEach((obj,i)=>{
     const l=obj as PointLight,s=near[i]
     if(!s){l.intensity=0;return}
     const h=s.height
     l.position.set(s.x+Math.sin(s.angle)*h*.22,h*.88,s.z+Math.cos(s.angle)*h*.22)
     l.distance=h*2.35
     l.color.set(s.type==='field'?'#fff4df':lighting.warm)
     const strength=lighting.lamp*h*h*.48*MathUtils.smoothstep(night.value,s.delay,s.delay+.2)
     l.intensity=MathUtils.lerp(l.intensity,strength*(1-MathUtils.smoothstep(range,30,60)),Math.min(1,delta*9))
   })
 })
 const accents=useMemo(()=>places.filter(p=>['pavilion','lide','library','north-library','teaching8','teaching9'].includes(p.id)).flatMap(p=>{
   const v=layout[p.id],a=v?.rotation??0,temple=p.id==='pavilion'
   return (temple?[[-1.38,.48,1],[.12,.37,.95],[1.54,-.26,1.1],[1.54,-.26,1.79],[-1.03,-2.53,.68]]:
      [[-.85,p.id==='lide'?1:p.footprint[1]/2,1.15],[.85,p.id==='lide'?1:p.footprint[1]/2,1.15]]).map(([u,w,h])=>{
        u*=v?.scaleX??1;w*=v?.scaleZ??1
        return {x:(v?.x??p.position[0])+Math.cos(a)*u+Math.sin(a)*w,z:(v?.z??p.position[2])-Math.sin(a)*u+Math.cos(a)*w,height:h,type:'existing' as const,angle:0,delay:.35}
      })
 }),[layout])
 const all=useMemo(()=>sites.concat(accents),[sites,accents])
 return <group ref={rig}>
   <instancedMesh raycast={ignore} ref={poles} args={[metal,undefined,sites.length]}><meshStandardMaterial color="#516568" roughness={.82}/></instancedMesh>
   <instancedMesh raycast={ignore} ref={bulbs} args={[undefined,undefined,sites.length]}>
     <boxGeometry args={[.114,.035,.16]} onUpdate={g=>{if(!g.userData.offset){g.translate(0,.94,.22);g.userData.offset=true}}}/>
     <meshStandardMaterial color="#f6ecd4"/>
   </instancedMesh>
   <NightEffects/>
   <group ref={effects}>
     <Glows sites={all} billboard/><Glows sites={all}/>
   </group>
   <group ref={lights}>{Array.from({length:high?5:low?1:3},(_,i)=><pointLight key={i} intensity={0} distance={3}/>)}</group>
 </group>
}
