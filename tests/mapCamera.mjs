import assert from 'node:assert/strict'
import { PerspectiveCamera, Spherical, Vector3 } from 'three'
import { bindMapTouch, homeView, shouldRefit } from '../src/scene/mapCamera.ts'

const portrait={aspect:.5,isMobile:true}, landscape={aspect:2,isMobile:false}
assert.equal(shouldRefit(portrait,landscape,false),true)
assert.equal(shouldRefit(landscape,portrait,true),false)
assert.equal(shouldRefit(portrait,{aspect:.55,isMobile:true},false),false)
assert.equal(shouldRefit({aspect:.9,isMobile:true},{aspect:.92,isMobile:true},false),true)

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} differs from ${b}`)
for (const aspect of [.5, 1.8]) {
  const {eye,center}=homeView(aspect,1)
  const offset=eye.clone().sub(center)
  close(Math.asin(offset.y/offset.length())*180/Math.PI,40)
  close(homeView(aspect,1.5).eye.distanceTo(eye.multiplyScalar(1.5)),0)
}

globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
const reduced={matches:false}
globalThis.matchMedia=()=>reduced
const canvas=Object.assign(new EventTarget(),{
  getBoundingClientRect:()=>({left:0,top:0,width:400,height:800}),
  setPointerCapture(){}
})
const camera=new PerspectiveCamera(32,.5,.6,3600)
const {eye,center}=homeView(.5,1)
camera.position.copy(eye)
camera.lookAt(center)
camera.updateMatrixWorld()
const controls={
  enabled:true,object:camera,target:center,minDistance:12,maxDistance:2200,
  minPolarAngle:.001,maxPolarAngle:Math.PI/2.35,update(){}
}
const view=()=>new Spherical().setFromVector3(camera.position.clone().sub(center))
const touch=bindMapTouch(controls,canvas,()=>{},()=>{})
function send(type,pointerId,clientX,clientY){
  const event=new Event(type,{cancelable:true})
  canvas.dispatchEvent(Object.assign(event,{pointerType:'touch',pointerId,clientX,clientY}))
  return event
}
const frame=()=>touch.step(1/60)
const initial=view()
const ray=new Vector3(.015,0,.5).unproject(camera).sub(eye)
const anchor=eye.clone().addScaledVector(ray,-eye.y/ray.y)
send('pointerdown',1,100,400)
send('pointerdown',2,300,400)
assert.equal(controls.enabled,false)
// A slightly uneven pinch arrives as two separate moves in one frame.
send('pointermove',1,80,400)
send('pointermove',2,326,400)
frame()
assert.ok(view().radius<initial.radius)
close(view().theta,initial.theta)
close(view().phi,initial.phi)
anchor.project(camera)
close(anchor.x,.015)
close(anchor.y,0)

const zoomed=view()
send('pointermove',1,100,420)
send('pointermove',2,346,420)
frame()
assert.ok(view().theta<zoomed.theta)
assert.ok(view().phi<zoomed.phi)
close(view().radius,zoomed.radius)

send('pointerup',2)
const start=center.clone()
send('pointermove',1,103,420)
frame()
close(center.distanceTo(start),0)
send('pointermove',1,135,420)
send('pointerup',1)
assert.ok(center.distanceTo(start)>0)
assert.equal(controls.enabled,true)
assert.equal(send('click').defaultPrevented,true)

send('pointerdown',3,200,400)
send('pointermove',3,203,401)
send('pointerup',3)
assert.equal(send('click').defaultPrevented,false)
for(const type of ['pointercancel','pointerup']){
  reduced.matches=type==='pointerup'
  send('pointerdown',4,150,400)
  send('pointermove',4,200,400)
  frame()
  send(type,4)
  const stopped=center.clone()
  frame()
  close(center.distanceTo(stopped),0)
}
send('pointerdown',5,150,400)
window.dispatchEvent(new Event('blur'))
assert.equal(controls.enabled,true)
touch.dispose()
send('pointerdown',6,200,400)
assert.equal(controls.enabled,true)
console.log('PASS camera home, viewport changes, pinch, rotation, tilt, pan, tap and cancellation')
