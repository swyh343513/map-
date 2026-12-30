import { useMemo,useRef,useEffect } from 'react'
import { useFrame,useThree } from '@react-three/fiber'
import { BackSide,Color,Mesh,ShaderMaterial } from 'three'
import { useSeason } from '../Season'
import { useNight } from './DayNightController'

const fragment=`
uniform float progress,clockTime,cover;
uniform vec3 horizon,zenith;
varying vec3 ray;
float hash(vec2 p){return fract(sin(dot(p,vec2(45.53,97.75)))*43758.54);}
void main(){
 vec3 d=normalize(ray);
 float h=smoothstep(-.04,.48,d.y);
 vec3 day=mix(horizon,zenith,h);
 vec3 sunset=mix(vec3(1.,.46,.25),vec3(.35,.18,.46),h);
 vec3 color=mix(day,sunset,smoothstep(.08,.48,progress));
 if(progress>.42){
   vec3 dark=mix(vec3(.068,.075,.17),vec3(.004,.009,.044),h);
   // Equal-area lower hemisphere avoids the polar pinch above the map.
   float down=smoothstep(.0,.58,-d.y);
   float haze=.5+.5*sin(8.*d.x+5.*d.z+sin(13.*d.z));
   dark=mix(dark,mix(vec3(.0022,.0046,.015),vec3(.010,.021,.059),.25+.36*haze+.28*d.x),down);
   vec2 p=d.xz*sqrt(2./max(.01,1.-d.y))*114.;
   if(d.y>0.)p=vec2(atan(d.x,-d.z),asin(d.y))*109.;
   vec2 cell=floor(p);
   float n=hash(cell);
   float dist=length(fract(p)-.18-.64*vec2(hash(cell+1.),hash(cell+2.)));
   float aa=clamp(fwidth(p.y),.03,.15);
   float stars=step(.947,n)*(1.-smoothstep(.012,.045+aa+.045*hash(cell+3.),dist))*(.14+.64*pow(hash(cell+4.),3.))*(1.+step(.99,n)*.12*sin(clockTime*(.8+n)+n*800.));
   float r=distance(d,normalize(vec3(.26,.069,-1.)));
   float moon=1.-smoothstep(.024,.026,r);
   dark+=vec3(1.,.95,.8)*(moon+.22*exp(-r*26.))+stars*smoothstep(.005,.10,abs(d.y));
   float k=mod(clockTime+29.,53.);
   vec2 streak=vec2(atan(d.x,-d.z)+.35-k*.29,asin(d.y)-.23+k*.15);
   dark+=vec3(.57,.68,.86)*exp(-abs(streak.y+.52*streak.x)*1100.-abs(streak.x)*32.)*(1.-smoothstep(.45,.95,k))*smoothstep(0.,.14,k);
   color=mix(color,dark,smoothstep(.42,.96,progress));
 }
 vec3 grey=mix(vec3(.57,.65,.71),vec3(.22,.31,.39),h);
 color=mix(color,grey*(1.-.97*progress),cover);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function SkySystem({cover}:{cover:number}){
 const {theme}=useSeason()
 const progress=useNight(),mesh=useRef<Mesh>(null),visible=useRef(false)
 const uniforms=useMemo(()=>({progress,cover:{value:cover},clockTime:{value:0},horizon:{value:new Color(theme.mist)},zenith:{value:new Color(theme.sky)}}),[progress,theme,cover])
 const invalidate=useThree(s=>s.invalidate)
 useFrame(({camera})=>{
   const u=(mesh.current!.material as ShaderMaterial).uniforms
   u.cover.value=cover
   u.progress.value=progress.value
   u.clockTime.value=uniforms.clockTime.value
   mesh.current!.position.copy(camera.position)
   visible.current=camera.matrixWorld.elements[9]<.3
 })
 useEffect(()=>{
   const motion=matchMedia('(prefers-reduced-motion: reduce)')
   const timer=setInterval(()=>{
     if(progress.value<.97||motion.matches||document.hidden||(!visible.current&&performance.now()/1000-uniforms.clockTime.value<.6))return
     uniforms.clockTime.value=performance.now()/1000
     invalidate()
   },90)
   return ()=>clearInterval(timer)
 },[invalidate,uniforms,progress])
 return <mesh ref={mesh} renderOrder={-10} frustumCulled={false} raycast={()=>null}>
   <sphereGeometry args={[2800,36,24]}/>
   <shaderMaterial side={BackSide} depthWrite={false} uniforms={uniforms} fragmentShader={fragment}
    vertexShader="varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"/>
 </mesh>
}
