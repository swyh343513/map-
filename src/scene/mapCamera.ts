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
export function homeView(aspect:number,scale:number){
 const cfg=DEFAULT_CAMERA_CONFIG
 const v=aspect<.91?cfg.portrait:cfg.landscape
 const range=v.distance*scale*MathUtils.clamp((aspect<.91?.51:1.25)/aspect,.95,1.24)
 const center=new Vector3().fromArray(v.target).multiplyScalar(scale)
 const eye=new Vector3().setFromSphericalCoords(range,rad(90-cfg.elevation),rad(v.azimuth)).add(center)
 return {center,eye}
}

export function useMapTouch(ref:RefObject<OrbitControls|null>,moving:RefObject<boolean>,editing:boolean){
 const {gl,invalidate}=useThree()
 const step=useRef<((dt:number)=>void)|null>(null)
 const cancel=useRef(()=>{})
 useFrame((_,dt)=>step.current?.(Math.min(dt,.04)),-.8)
 useEffect(()=>{
   const c=ref.current
   if(!c||editing)return
   const camera=c.object as PerspectiveCamera,el=gl.domElement
   const fingers=new Map<number,{x:number;y:number}>()
   const offset=new Vector3(),dir=new Vector3(),velocity=new Vector3(),before=new Vector3(),after=new Vector3()
   const polar=new Spherical()
   let rect=el.getBoundingClientRect(),x=0,y=0,length=0,angle=0,dx=0,dy=0,twist=0,log=0
   let dragged=false,blocked=false,active=false,last=0,lastUp=0
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   const reset=()=>{
     c.enabled=true
     fingers.clear();velocity.setScalar(0);active=false;dx=dy=twist=log=0
   }
   cancel.current=reset
   function ground(px:number,py:number,out:Vector3){
     dir.set(2*(px-rect.left)/rect.width-1,1-2*(py-rect.top)/rect.height,.5)
       .unproject(camera).sub(camera.position).normalize()
     if(dir.y>=-.055)return false
     out.copy(camera.position).addScaledVector(dir,-camera.position.y/dir.y)
     return true
   }
   function update(){
     camera.lookAt(c!.target)
     camera.updateMatrixWorld()
     c!.update()
     invalidate()
   }
   function flush(){
     if(!active)return
     active=false
     offset.subVectors(camera.position,c!.target)
     if(fingers.size===1){
       const t=performance.now()
       if(ground(x-dx,y-dy,before)&&ground(x,y,after)){
         before.sub(after).multiplyScalar(gestures.pan).clampLength(0,offset.length()*.35)
         before.y=0
         camera.position.add(before);c!.target.add(before)
         velocity.copy(before).multiplyScalar(1000/Math.max(16,t-last)).clampLength(0,.34*offset.length())
       }
       last=t
     }else if(fingers.size===2){
       polar.setFromVector3(offset)
       polar.theta-=dx/rect.width*gestures.yaw+twist
       polar.phi=MathUtils.clamp(polar.phi-dy/rect.height*gestures.tilt,c!.minPolarAngle,c!.maxPolarAngle)
       camera.position.setFromSpherical(polar).add(c!.target)
       camera.lookAt(c!.target);camera.updateMatrixWorld()
       const anchored=log!==0&&ground(x,y,before)
       polar.radius=MathUtils.clamp(polar.radius*Math.exp(-log*gestures.zoom),c!.minDistance,c!.maxDistance)
       camera.position.setFromSpherical(polar).add(c!.target);camera.updateMatrixWorld()
       if(anchored&&ground(x,y,after)){
         before.sub(after).clampLength(0,polar.radius*.18);before.y=0
         camera.position.add(before);c!.target.add(before)
       }
     }
     dx=dy=twist=log=0
     update()
   }
   step.current=dt=>{
     flush()
     if(!fingers.size&&velocity.lengthSq()>.0004&&!moving.current){
       const decay=Math.exp(-gestures.dragDecay*dt)
       before.copy(velocity).multiplyScalar((1-decay)/gestures.dragDecay)
       camera.position.add(before);c.target.add(before);velocity.multiplyScalar(decay)
       update()
     }
   }
   function sample(base=false){
     if(!fingers.size||fingers.size>2)return
     const it=fingers.values(),a=it.next().value!,b=it.next().value??a
     const xx=(a.x+b.x)/2,yy=(a.y+b.y)/2
     const len=Math.max(10,Math.hypot(b.x-a.x,b.y-a.y)),ang=Math.atan2(b.y-a.y,b.x-a.x)
     if(base){
       x=xx;y=yy;length=len;angle=ang;last=performance.now();dragged=false;velocity.setScalar(0);return
     }
     const two=fingers.size===2
     const dl=Math.log(len/length),da=Math.atan2(Math.sin(ang-angle),Math.cos(ang-angle))
     const gate=dragged?1:two?gestures.slide:gestures.tap
     if(Math.hypot(xx-x,yy-y)>=gate){
       if(!two||Math.abs(xx-x)>gate*.66){dx+=xx-x;x=xx}
       if(!two||Math.abs(yy-y)>gate*.66){dy+=yy-y;y=yy}
       active=true
     }
     if(two&&Math.abs(dl)>(dragged?.009:gestures.pinch)){log+=dl;length=len;active=true}
     if(two&&Math.abs(da)>(dragged?.014:gestures.twist)){twist+=da;angle=ang;active=true}
     if(active){blocked=dragged=true;invalidate()}
   }
   const down=(e:PointerEvent)=>{
     moving.current=false
     if(e.pointerType!=='touch'){reset();blocked=false;return}
     // Block the native control at the canvas, leave R3F tap tracking active.
     c.enabled=false
     flush()
     if(!fingers.size){blocked=false;rect=el.getBoundingClientRect()}else blocked=true
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     el.setPointerCapture(e.pointerId)
     sample(true)
   }
   const move=(e:PointerEvent)=>{
     const p=fingers.get(e.pointerId)
     if(!p)return
     p.x=e.clientX;p.y=e.clientY;sample()
   }
   const up=(e:PointerEvent)=>{
     if(!fingers.has(e.pointerId))return
     flush();lastUp=performance.now()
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
   return ()=>{reset();abort.abort();step.current=null;cancel.current=()=>{}}
 },[gl,editing,invalidate,ref,moving])
 return cancel
}
