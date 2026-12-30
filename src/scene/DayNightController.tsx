import type {Weather,Period} from './Studio'
import { createContext,useContext,useRef,useState,useEffect,useMemo,type ReactNode } from 'react'
import { useSeason } from '../Season'
import { useFrame,useThree } from '@react-three/fiber'
import { AmbientLight,Color,DirectionalLight,HemisphereLight,MeshStandardMaterial,MathUtils } from 'three'
import { lighting as cfg } from './LightingConfig'
import { SkySystem } from './SkySystem'

const Cycle=createContext({value:0})
export const useNight=()=>useContext(Cycle)
const air=['#edfaff','#ffd3ca','#88aaff'].map(c=>new Color(c))
const ground=['#a5bdac','#bf8997','#605684'].map(c=>new Color(c))
function tint(c:Color,palette:Color[],t:number){
  return t<.48?c.copy(palette[0]).lerp(palette[1],t/.48):c.copy(palette[1]).lerp(palette[2],(t-.48)/.52)
}
export function DayNightController({period,weather,high,low,children}:{period:Period;weather:Weather;high:boolean;low:boolean;children:ReactNode}){
  const goal={day:0,dawn:.27,sunset:.53,night:1}[period]
  const cover={season:0,sun:0,rain:.85,cloud:.7,mist:.48,snow:.58}[weather]
  const haze=useMemo(()=>new Color(weather==='rain'?'#829caf':'#cddce3'),[weather])
  const {theme}=useSeason()
  const colors=useMemo(()=>[theme.mist,...cfg.sky.slice(1)].map(c=>new Color(c)),[theme])
  const sunColors=useMemo(()=>[theme.sun,'#ff9761',cfg.moon].map(c=>new Color(c)),[theme])
  const [level]=useState(()=>({value:goal}))
  const phase=useRef(level.value),start=useRef(0)
  const ambient=useRef<AmbientLight>(null),hemi=useRef<HemisphereLight>(null)
  const key=useRef<DirectionalLight>(null),base=useRef<MeshStandardMaterial>(null)
  const invalidate=useThree(s=>s.invalidate)
  const [motion]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)'))
  useEffect(()=>{
    start.current=performance.now()
    invalidate()
    const update=()=>invalidate()
    motion.addEventListener('change',update)
    return ()=>motion.removeEventListener('change',update)
  },[goal,cover,invalidate,motion])
  useFrame(({scene})=>{
    const now=performance.now()
    const dt=Math.min(.45,(now-start.current)/1000)
    start.current=now
    phase.current=motion.matches?goal:phase.current+Math.sign(goal-phase.current)*Math.min(Math.abs(goal-phase.current),dt/cfg.seconds)
    const t=level.value=MathUtils.smoothstep(phase.current,0,1)
    if(phase.current!==goal)invalidate()
    if(scene.fog)tint(scene.fog.color,colors,t)
    tint(base.current!.color,colors,t)
    if(cover){
      if(scene.fog)scene.fog.color.lerp(haze,cover*(1-.92*t))
      base.current!.color.lerp(haze,cover*(1-.92*t))
    }
    base.current!.opacity=1-MathUtils.smoothstep(t,.42,.94)
    base.current!.visible=t<.94
    const mix=(v:number[])=>MathUtils.lerp(v[0],v[1],t)
    ambient.current!.intensity=mix(cfg.ambient)
    ambient.current!.color.setRGB(1-.58*t,1-.42*t,1)
    const h=hemi.current!,s=key.current!
    h.intensity=mix(cfg.hemi)
    tint(h.color,air,t)
    tint(h.groundColor,ground,t)
    tint(s.color,sunColors,t)
    s.intensity=mix(cfg.sun)*(1-.33*Math.sin(Math.PI*t))*(1-cover)
    h.intensity*=1-.18*cover
    s.position.set(-103+158*t,172-78*Math.sin(Math.PI*t),78-217*t)
    s.shadow.radius=3+t*3
  },-3)
  return <Cycle.Provider value={level}>
    <fog attach="fog" args={['#c2eaf6',95,290]}/>
    <SkySystem cover={cover}/>
    <ambientLight ref={ambient} color="#ffffff"/>
    <hemisphereLight ref={hemi}/>
    <directionalLight ref={key} castShadow={!low} shadow-mapSize={high?[3072,3072]:[1536,1536]}
      shadow-camera-left={-185} shadow-camera-right={185} shadow-camera-top={185} shadow-camera-bottom={-185}
      shadow-camera-far={540} shadow-normalBias={.045} shadow-bias={-.0002}/>
    <mesh renderOrder={-9} position={[0,-2.2,0]} rotation={[-Math.PI/2,0,0]}>
      <planeGeometry args={[3600,3600]}/><meshStandardMaterial transparent depthWrite={false} ref={base}/>
    </mesh>
    {children}
  </Cycle.Provider>
}
