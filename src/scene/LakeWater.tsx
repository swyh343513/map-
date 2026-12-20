import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, Color, Matrix4, ShaderMaterial, Shape, ShapeGeometry, Vector3 } from 'three'
import { useSeason } from '../Season'
import { useNight } from './DayNightController'
import { lighting } from './LightingConfig'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { MapLayout } from './EditableGroup'

const waterShader = {
  name: 'MoonLake',
  uniforms: {
    tDiffuse: {value:null}, textureMatrix: {value:null}, color: {value:null},
    rippleTime: {value:0}, dusk: {value:0}, mirror: {value:0},
    lakeTint: {value:new Color()},
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      reflected=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float rippleTime, dusk, mirror;
    uniform vec3 lakeTint;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      vec2 p=world.xz;
      float t=rippleTime;
      float a=sin(dot(p,vec2(.76,3.3))+t*.82+sin(p.x*.48));
      float b=sin(dot(p,vec2(1.2,-6.3))+t*1.17+a);
      float c=sin(dot(p,vec2(-.48,11.5))+t*1.6+b);
      float slope=.55*a+.3*b+.15*c;
      float glint=smoothstep(.81,.98,slope)*(1.-smoothstep(.1,.75,fwidth(p.y)));
      float facing=abs(normalize(cameraPosition-world).y);
      vec3 deep=mix(lakeTint*.75,vec3(.006,.024,.079),dusk);
      vec3 shallow=mix(lakeTint*1.18+vec3(.055,.1,.065),vec3(.026,.078,.155),dusk);
      vec3 water=mix(deep,shallow,.32+.14*sin(p.x*.31+p.y*.54)+.09*slope);
      if(mirror>.001){
        vec2 uv=reflected.xy/reflected.w+vec2(b*.0012,slope*.0045);
        vec3 image=texture2D(tDiffuse,uv).rgb;
        water=mix(water,image,mirror*(mix(.65,${lighting.mirror},dusk)-.43*facing));
      }
      water+=glint*mix(vec3(.47,.65,.65),vec3(.035,.062,.11),dusk);
      vec3 viewDir=normalize(cameraPosition-world);
      float moon=dot(reflect(-viewDir,normalize(vec3(.04*a,1.,.11*slope))),normalize(vec3(.26,.069,-1.)));
      water+=dusk*vec3(.78,.81,.94)*pow(max(0.,moon),180.);
      gl_FragColor=vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

let reflecting=false
function makeLake(edge:CatmullRomCurve3,resolution:number) {
  const shape=new Shape()
  edge.getPoints(240).forEach(({x,z},i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z))
  const lake=new Reflector(new ShapeGeometry(shape),{
    shader:waterShader, textureWidth:resolution, textureHeight:resolution, multisample:0,
  })
  const uniforms=(lake.material as ShaderMaterial).uniforms
  const reflect=lake.onBeforeRender
  const view=new Matrix4(), projection=new Matrix4(), model=new Matrix4(), center=new Vector3()
  const state={dirty:true,animate:false,editing:false}
  // The ripple pass samples a cached image when the camera and the scene are still.
  lake.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
    if(reflecting)return
    const distance=center.setFromMatrixPosition(this.matrixWorld).distanceTo(camera.position)
    const range=distance/this.matrixWorld.getMaxScaleOnAxis()
    const above=Math.abs(camera.position.y-center.y)/Math.max(.01,distance)
    const strength=Math.min(1,Math.max(0,(145-range)/45),Math.max(0,(.98-above)*6))
    const supported=renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
    uniforms.mirror.value=state.editing||!supported?0:strength
    state.animate=!state.editing && strength>0
    if(!uniforms.mirror.value)return
    if(!state.dirty && view.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix) && model.equals(this.matrixWorld))return
    reflecting=true
    try{reflect.call(this,renderer,scene,camera,geometry,material,group)}finally{reflecting=false}
    view.copy(camera.matrixWorld); projection.copy(camera.projectionMatrix); model.copy(this.matrixWorld)
    state.dirty=false
  }
  return {lake,uniforms,state}
}

type Props={edge:CatmullRomCurve3;high:boolean;dusk:boolean;editing:boolean;layout:MapLayout}
export function LakeWater({edge,high,dusk,editing,layout}:Props){
  const {theme}=useSeason()
  const invalidate=useThree(s=>s.invalidate)
  const {lake,uniforms,state}=useMemo(()=>makeLake(edge,high?1024:512),[edge,high])
  // Only a visible lake can request another frame, even after panning away.
  const level=useNight()
  useFrame(()=>{
    state.animate=false
    if(uniforms.dusk.value!==level.value)state.dirty=true
    uniforms.dusk.value=level.value
  })
  useLayoutEffect(()=>{
    uniforms.lakeTint.value.set(theme.water)
    state.dirty=true
    state.editing=editing

    invalidate()
  },[state,editing,layout,uniforms,invalidate,theme])
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer=window.setInterval(()=>{
      if(!state.animate || motion.matches || document.hidden)return
      uniforms.rippleTime.value=performance.now()*.001
      invalidate()
    },high?50:83)
    return ()=>{window.clearInterval(timer);lake.geometry.dispose();lake.dispose()}
  },[state,uniforms,high,invalidate,lake])
  return <primitive object={lake} position={[0,.16,0]} rotation={[-Math.PI/2,0,0]}/>
}
