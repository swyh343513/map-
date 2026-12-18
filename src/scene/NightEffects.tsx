import {useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Points,Vector3} from 'three'
import {shorelineBeds} from './planting'
import {useNight} from './DayNightController'

export function NightEffects(){
 const night=useNight(),dots=useRef<Points>(null)
 const beds=useMemo(()=>shorelineBeds(1),[])
 const motion=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)'),[])
 const coords=useMemo(()=>new Float32Array(beds.length*3),[beds])
 const center=useMemo(()=>new Vector3(-31,0,-54),[])
 useFrame(({camera,clock})=>{
   const p=dots.current!
   p.visible=night.value>.72&&camera.position.distanceTo(center)<50
   if(!p.visible)return
   const t=motion.matches?0:clock.elapsedTime
   beds.forEach(({x,z},i)=>{
     coords.set([x+.37*Math.sin(i+t*.52),.54+.25*Math.sin(t+i*3),z+.32*Math.cos(i+t*.43)],i*3)
   })
   p.geometry.attributes.position.needsUpdate=true
 })
 return <points ref={dots} frustumCulled={false} raycast={()=>null}>
   <bufferGeometry><bufferAttribute attach="attributes-position" args={[coords,3]}/></bufferGeometry>
   <pointsMaterial size={.115} color="#edff88" transparent opacity={.73} depthWrite={false}/>
 </points>
}
