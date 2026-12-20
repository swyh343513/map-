import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Group, PerspectiveCamera } from 'three'
import { useWalk, type WalkSession } from './walkSession'
import { StudentAvatar } from './StudentAvatar'
import { distance, lakeBench, outfitColor, waveMs, type Player } from './walk'

type Props={session:WalkSession;ground:(x:number,z:number)=>number}

function LakeBench(){
  return <group position={[lakeBench.x,0,lakeBench.z]}>
    {[0,1,2].map(i=><mesh key={i} position={[0,.65,(i-1)*.2]}>
      <boxGeometry args={[1.85,.12,.18]}/><meshStandardMaterial color="#ac7850"/>
    </mesh>)}
    {[.91,1.12].map(h=><mesh key={h} position={[0,h,.28]}>
      <boxGeometry args={[1.85,.17,.08]}/><meshStandardMaterial color="#bd8959"/>
    </mesh>)}
    {[-.73,.73].map(x=><group key={x} position-x={x}>
      <mesh position-y={.32}><boxGeometry args={[.09,.64,.53]}/><meshStandardMaterial color="#465954"/></mesh>
      <mesh position={[0,.9,.32]}><boxGeometry args={[.07,.56,.08]}/><meshStandardMaterial color="#465954"/></mesh>
    </group>)}
  </group>
}

function Bike({color}:{color:string}){
  return <group>
    {[-.42,.38].map(z=><group key={z} position={[0,.22,z]} rotation-y={Math.PI/2}>
      <mesh><torusGeometry args={[.2,.024,6,22]}/><meshStandardMaterial color="#233542"/></mesh>
      {[0,1,2,3].map(i=><mesh key={i} rotation-z={i*Math.PI/4}>
        <boxGeometry args={[.012,.39,.012]}/><meshStandardMaterial color="#d2dcd8"/>
      </mesh>)}
    </group>)}
    {[[.23,.16,.45,1.57],[.38,.22,.43,-.91],[.43,.025,.46,-.24],[.49,-.16,.43,-1.22],[.51,-.38,.63,.16],[.38,-.16,.45,.92]].map(([y,z,len,r],i)=>
      <mesh key={i} position={[0,y,z]} rotation-x={r}><cylinderGeometry args={[.025,.025,len,7]}/><meshStandardMaterial color={color}/></mesh>)}
    <mesh position={[0,.61,.07]}><boxGeometry args={[.19,.07,.22]}/><meshStandardMaterial color="#334353"/></mesh>
    <mesh position={[0,.82,-.33]}><boxGeometry args={[.48,.044,.045]}/><meshStandardMaterial color="#334353"/></mesh>
  </group>
}

function Walker({player,session,ground,slot}:Props & {player:Player;slot?:number}){
  const root=useRef<Group>(null)
  const figure=useRef<Group>(null)
  const limbs=useRef<(Group|null)[]>([])
  const phase=useRef(0)
  const local=player===session.self
  const look=player.look??0
  const tint=outfitColor(look)
  const wave=session.waves.get(player.id)
  const bubble=session.bubbles.get(player.id)
  const posing=slot!==undefined
  const seated=!posing&&player.seat!=null
  const riding=!posing&&player.bike
  const liftY=seated ? .105 : riding ? .015 : 0
  useFrame(({camera,size},dt)=>{
    const body=root.current!
    const p=body.position
    const gap=distance(player,p)
    const blend=gap>1.5?1:1-Math.exp(-dt*19)
    p.x+=(player.x-p.x)*blend
    p.z+=(player.z-p.z)*blend
    if(posing&&session.portrait){
      const {pair,yaw}=session.portrait
      const c=Math.cos(yaw),s=Math.sin(yaw),x=pair[0].x,z=pair[0].z
      p.set(x+(slot-.5)*.76*c,ground(x,z)+.052,z+(slot-.5)*.76*s)
      body.rotation.y=Math.PI-yaw
      body.visible=true
      if(slot===0){
        const range=Math.max(1.88,1.87*size.height/size.width)
        camera.position.set(x-s*range,p.y+1.13,z+c*range)
        camera.lookAt(x,p.y+.84,z)
      }
      const side=slot===0?1:-1
      limbs.current[1-slot]!.rotation.z=side*1.94
      limbs.current[7-slot]!.rotation.z=side*.86
      limbs.current[slot]!.rotation.z=-side*.09
      return
    }
    p.y=ground(p.x,p.z)+.052
    const yaw=local?session.yaw:player.yaw
    const diff=-(seated?player.yaw:yaw)-body.rotation.y
    body.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*blend
    phase.current+=gap*blend*6
    const swing=Math.sin(phase.current)*Math.min(.62,gap*3.2)
    const action=session.gestures.get(player.id)
    const t=wave===undefined?0:Math.min(1,(performance.now()-wave)/waveMs)
    const lift=Math.sin(Math.min(1,t*6,(1-t)*6)*Math.PI/2)
    const beat=Math.sin(t*Math.PI*8)*lift
    const model=figure.current!
    model.position.y=liftY+(!riding&&!seated&&action==='jump' ? .57*Math.abs(Math.sin(2*Math.PI*t)):0)
    model.rotation.x=action==='bow'?-.72*lift:0
    model.rotation.z=action==='dance' ? .23*beat:0
    limbs.current.forEach((limb,i)=>{
      if(!limb)return
      const sign=i%2===0?-1:1
      const pedal=sign*Math.sin(phase.current)
      if(i>=6){
        limb.rotation.x=seated ? .85 : riding ? .36 : .12+Math.abs(swing)*.38
        limb.rotation.z=action==='wave'&&i===7 ? lift*(.87+.35*Math.sin(t*Math.PI*10)) : 0
        return
      }
      if(i>=4){
        limb.rotation.x=seated ? -1.43 : riding ? -1.29-.58*pedal : -Math.max(0,sign*swing)*.65
        return
      }
      const walking=swing*(i===0||i===3?1:-1)
      limb.rotation.x=seated?(i<2 ? .22 : 1.54):riding?(i<2 ? .67 : .96+.48*pedal):walking
      limb.rotation.z=i<2 ? sign*.08 : sign*.046
      if(i>=2)return
      if(action==='wave'&&i===1)limb.rotation.z+=lift*1.88
      if(action==='cheer'||action==='jump')limb.rotation.z=sign*(2.42*lift+.22*beat)
      if(action==='dance')limb.rotation.z=sign*1.55*lift+beat*.66
    })
    if(!local){
      // Keep a nearby classmate from filling the follow camera when we sit down.
      const {position:eye}=camera
      const dx=eye.x-session.self.x,dz=eye.z-session.self.z
      const along=((p.x-session.self.x)*dx+(p.z-session.self.z)*dz)/(dx*dx+dz*dz||1)
      const blocking=along>.25&&along<1.1&&Math.abs((p.x-eye.x)*dz-(p.z-eye.z)*dx)<.36*Math.hypot(dx,dz)
      body.visible=!blocking&&distance(session.self,p)<45
      return
    }
    const offset=riding&&!session.first ? .39 : 0
    const dx=Math.sin(yaw+offset),dz=-Math.cos(yaw+offset)
    let back=0
    if(!session.first){
      // Keep the next spawn slot in view on portrait screens.
      const range=Math.max(2.86,Math.min(6,2.6*size.height/size.width))
      for(let d=.15;d<=range;d+=.15){
        if(session.world.solid(p.x-dx*d,p.z-dz*d))break
        back=d
      }
    }
    body.visible=back>.48
    const pitch=session.pitch
    const eye=p.y+liftY+(session.first ? 1.39 : 1.03)
    camera.position.set(p.x-dx*back,Math.max(p.y+.25,eye+Math.tan(pitch)*back),p.z-dz*back)
    camera.lookAt(p.x+Math.sin(yaw),eye-Math.tan(pitch),p.z-Math.cos(yaw))
  })
  return <group ref={root}>
    <mesh rotation-x={-Math.PI/2} position-y={.012}><circleGeometry args={[.25,40]}/><meshBasicMaterial color="#162f36" transparent opacity={.23} depthWrite={false}/></mesh>
    {riding&&<Bike color={tint}/>}
    <group ref={figure}>
      <StudentAvatar look={look} avatar={player.avatar} limbs={limbs}/>
    </group>
    {!local&&!posing&&<Html center position={[0,1.89+liftY,0]} zIndexRange={[2,1]} pointerEvents="none">
      <div className="walker-tag">{bubble&&<span>{bubble.text}</span>}<b>{wave!==undefined&&'👋 '}{player.name} · {player.id}</b></div>
    </Html>}
  </group>
}

export function WalkScene({session,ground}:Props){
  const {camera,gl,invalidate}=useThree()
  useWalk(session)
  useLayoutEffect(()=>{
    const cam=camera as PerspectiveCamera
    const {near,fov}=cam
    cam.near=.04
    cam.fov=64
    cam.updateProjectionMatrix()
    const canvas=gl.domElement
    let drag:number|undefined,x=0,y=0
    const down=(e:PointerEvent)=>{
      if(session.portrait||drag!==undefined||e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      drag=e.pointerId;x=e.clientX;y=e.clientY
    }
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==drag)return
      session.yaw-=(e.clientX-x)*.006
      session.pitch=Math.max(session.first?-.95:-.18,Math.min(.94,session.pitch-(e.clientY-y)*.005))
      x=e.clientX;y=e.clientY
    }
    const up=(e:PointerEvent)=>{if(drag===e.pointerId)drag=undefined}
    canvas.addEventListener('pointerdown',down)
    canvas.addEventListener('pointermove',move)
    canvas.addEventListener('lostpointercapture',up)
    invalidate()
    return ()=>{
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('lostpointercapture',up)
      cam.near=near
      cam.fov=fov
      cam.updateProjectionMatrix()
    }
  },[camera,gl,invalidate,session])
  useFrame(()=>invalidate())
  if(session.portrait)return <>
    {session.portrait.pair.map((player,i)=><Walker key={`pose${i}`} slot={i} player={player} session={session} ground={ground}/>)}
  </>
  return <>
    <LakeBench/>
    <Walker player={session.self} session={session} ground={ground}/>
    {[...session.others.values()].map(p=><Walker key={p.id} player={p} session={session} ground={ground}/>)}
  </>
}
