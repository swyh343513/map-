import {useEffect,useRef,type RefObject} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {MathUtils,PerspectiveCamera,Spherical,Vector3} from 'three'
import type {OrbitControls} from 'three-stdlib'

export const DEFAULT_CAMERA_CONFIG={
  elevation:40, fov:32, resetMs:1000, introMs:1500,
  portrait:{azimuth:5,distance:750,target:[-8,0,9]},
  landscape:{azimuth:-16,distance:455,target:[-19,0,10]}
}
export const gestures={tap:8, slide:5, twist:.045, pinch:.027, pan:1, yaw:3.1, tilt:1.65, zoom:.92, dragDecay:14}
const rad=MathUtils.degToRad
const portraitAspect=.91
type MapFrame={aspect:number;isMobile:boolean}

export function shouldRefit(previous:MapFrame,next:MapFrame,manual:boolean){
 if(manual)return false
 return previous.isMobile!==next.isMobile ||
   (previous.aspect<portraitAspect)!==(next.aspect<portraitAspect) ||
   Math.abs(next.aspect-previous.aspect)>.15*previous.aspect
}

export function homeView(aspect:number,scale:number){
 const cfg=DEFAULT_CAMERA_CONFIG
 const portrait=aspect<portraitAspect
 const v=portrait?cfg.portrait:cfg.landscape
 const range=v.distance*scale*MathUtils.clamp((portrait ? .51 : 1.25)/aspect,.95,1.24)
 const center=new Vector3().fromArray(v.target).multiplyScalar(scale)
 const eye=new Vector3().setFromSphericalCoords(range,rad(90-cfg.elevation),rad(v.azimuth)).add(center)
 return {center,eye}
}

export function useMapTouch(ref:RefObject<OrbitControls|null>,takeControl:()=>void,editing:boolean){
 const {gl,invalidate}=useThree()
 const step=useRef<((dt:number)=>void)|null>(null)
 const cancel=useRef(()=>{})
 useFrame((_,dt)=>step.current?.(Math.min(dt,.04)),-.8)
 useEffect(()=>{
   const c=ref.current
   if(!c||editing)return
   const touch=bindMapTouch(c,gl.domElement,invalidate,takeControl)
   step.current=touch.step
   cancel.current=touch.reset
   return ()=>{touch.dispose();step.current=null;cancel.current=()=>{}}
 },[gl,editing,invalidate,ref,takeControl])
 return cancel
}

export function bindMapTouch(c:OrbitControls,el:HTMLCanvasElement,invalidate:()=>void,takeControl:()=>void){
   const camera=c.object as PerspectiveCamera
   const fingers=new Map<number,{x:number;y:number}>()
   const offset=new Vector3(),dir=new Vector3(),velocity=new Vector3(),before=new Vector3(),after=new Vector3()
   const polar=new Spherical()
   let rect=el.getBoundingClientRect(),x=0,y=0,length=0,angle=0
   let sliding=false,pinching=false,twisting=false,blocked=false,pending=false,last=0,lastUp=0
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   const reset=()=>{
     c.enabled=true
     fingers.clear();velocity.setScalar(0);pending=false
   }
   function ground(px:number,py:number,out:Vector3){
     dir.set(2*(px-rect.left)/rect.width-1,1-2*(py-rect.top)/rect.height,.5)
       .unproject(camera).sub(camera.position).normalize()
     if(dir.y>=-.055)return false
     out.copy(camera.position).addScaledVector(dir,-camera.position.y/dir.y)
     return true
   }
   function update(){
     camera.lookAt(c.target)
     camera.updateMatrixWorld()
     c.update()
     invalidate()
   }
   // Read both pointers together. Their move events arrive separately even during a symmetric pinch.
   function sample(base=false){
     if(!base&&!pending)return
     pending=false
     if(!fingers.size||fingers.size>2)return
     const it=fingers.values(),a=it.next().value!,b=it.next().value??a
     const xx=(a.x+b.x)/2,yy=(a.y+b.y)/2
     const len=Math.max(10,Math.hypot(b.x-a.x,b.y-a.y)),ang=Math.atan2(b.y-a.y,b.x-a.x)
     if(base){
       x=xx;y=yy;length=len;angle=ang;last=performance.now()
       sliding=pinching=twisting=false
       velocity.setScalar(0)
       return
     }
     offset.subVectors(camera.position,c.target)
     if(fingers.size===1){
       if(Math.hypot(xx-x,yy-y)<(sliding?1:gestures.tap))return
       blocked=sliding=true
       const t=performance.now()
       velocity.setScalar(0)
       if(ground(x,y,before)&&ground(xx,yy,after)){
         before.sub(after).multiplyScalar(gestures.pan).clampLength(0,offset.length()*.35)
         before.y=0
         camera.position.add(before);c.target.add(before)
         velocity.copy(before).multiplyScalar(1000/Math.max(16,t-last)).clampLength(0,.34*offset.length())
       }
       x=xx;y=yy;last=t
     }else{
       // Activating zoom must not lower the thresholds for rotation or tilt.
       const gate=sliding?1:gestures.slide
       const dx=Math.abs(xx-x)>=gate?xx-x:0,dy=Math.abs(yy-y)>=gate?yy-y:0
       const dl=Math.log(len/length),da=Math.atan2(Math.sin(ang-angle),Math.cos(ang-angle))
       const log=Math.abs(dl)>(pinching ? .009 : gestures.pinch)?dl:0
       const twist=Math.abs(da)>(twisting ? .014 : gestures.twist)?da:0
       if(!dx&&!dy&&!log&&!twist)return
       if(dx){x=xx;sliding=true}
       if(dy){y=yy;sliding=true}
       if(log){length=len;pinching=true}
       if(twist){angle=ang;twisting=true}
       polar.setFromVector3(offset)
       polar.theta-=dx/rect.width*gestures.yaw+twist
       polar.phi=MathUtils.clamp(polar.phi-dy/rect.height*gestures.tilt,c.minPolarAngle,c.maxPolarAngle)
       camera.position.setFromSpherical(polar).add(c.target)
       camera.lookAt(c.target);camera.updateMatrixWorld()
       const anchored=log!==0&&ground(xx,yy,before)
       polar.radius=MathUtils.clamp(polar.radius*Math.exp(-log*gestures.zoom),c.minDistance,c.maxDistance)
       camera.position.setFromSpherical(polar).add(c.target);camera.updateMatrixWorld()
       if(anchored&&ground(xx,yy,after)){
         before.sub(after).clampLength(0,polar.radius*.18);before.y=0
         camera.position.add(before);c.target.add(before)
       }
     }
     update()
   }
   function step(dt:number){
     sample()
     if(!fingers.size&&velocity.lengthSq()>.0004){
       const decay=Math.exp(-gestures.dragDecay*dt)
       before.copy(velocity).multiplyScalar((1-decay)/gestures.dragDecay)
       camera.position.add(before);c.target.add(before);velocity.multiplyScalar(decay)
       update()
     }
   }
   const down=(e:PointerEvent)=>{
     takeControl()
     if(e.pointerType!=='touch'){reset();blocked=false;return}
     // Block the native control at the canvas, leave R3F tap tracking active.
     c.enabled=false
     sample()
     if(!fingers.size){blocked=false;rect=el.getBoundingClientRect()}else blocked=true
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     el.setPointerCapture(e.pointerId)
     sample(true)
   }
   const move=(e:PointerEvent)=>{
     const p=fingers.get(e.pointerId)
     if(!p)return
     p.x=e.clientX;p.y=e.clientY
     if(!pending){pending=true;invalidate()}
   }
   const up=(e:PointerEvent)=>{
     if(!fingers.has(e.pointerId))return
     if(e.type==='pointerup')sample()
     lastUp=performance.now()
     if(e.type!=='pointerup'||lastUp-last>95||reduce.matches){velocity.setScalar(0);if(e.type!=='pointerup')blocked=true}
     fingers.delete(e.pointerId);if(!fingers.size)c.enabled=true;sample(true);invalidate()
   }
   const click=(e:MouseEvent)=>{
     if(blocked&&performance.now()-lastUp<650){e.stopImmediatePropagation();e.preventDefault()}
   }
   const abort=new AbortController(),options={capture:true,signal:abort.signal}
   el.addEventListener('pointerdown',down,options)

   el.addEventListener('pointermove',move,options)
   el.addEventListener('pointerup',up,options)
   el.addEventListener('pointercancel',up,options)
   el.addEventListener('lostpointercapture',up,options)
   el.addEventListener('click',click,options)
   el.addEventListener('wheel',reset,options)
   window.addEventListener('blur',reset,options)
   window.addEventListener('resize',reset,options)
   document.addEventListener('visibilitychange',reset,options)
   return {step,reset,dispose:()=>{reset();abort.abort()}}
}
