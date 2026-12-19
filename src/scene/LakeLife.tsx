import {useMemo,useRef,useEffect} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {Color,Frustum,Matrix4,InstancedMesh,MathUtils,Object3D,Vector3,Group,Mesh,MeshBasicMaterial} from 'three'
import {flight,tracks} from './lakeFlights'
import {useNight} from './DayNightController'
import {peaches} from './groves'
import type {MapLayout} from './EditableGroup'

const skip=()=>{}
const ivory=new Color('#faf7e9'),grey=new Color('#b7c5ca'),ink=new Color('#494644'),ochre=new Color('#db9b47')
const count=tracks.reduce((s,t)=>s+t.count,0)
const sites=[[-30.8,-54.2,4],[50.4,-15.9,6],[47.2,-5.4,6]]
export function LakeLife({low,layout}:{low:boolean;layout:MapLayout}){
 const body=useRef<InstancedMesh>(null),shade=useRef<InstancedMesh>(null),petals=useRef<InstancedMesh>(null)
 const rings=useRef<Group>(null),phase=useNight(),time=useRef(0)
 const wake=useThree(s=>s.invalidate)
 const motion=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)'),[])
 const state=useMemo(()=>({frustum:new Frustum(),matrix:new Matrix4(),p:new Vector3(),dir:new Vector3(),cam:new Vector3(),obj:new Object3D(),part:new Object3D(),dusk:-100,night:0,contact:-100,splash:new Vector3()}),[])
 const obstacles=useMemo(()=>['pavilion','lake-crossing','garden'].map((id,i)=>[layout[id]?.x??sites[i][0],layout[id]?.z??sites[i][1],sites[i][2]*Math.max(layout[id]?.scaleX??1,layout[id]?.scaleZ??1)]),[layout])
 useEffect(()=>{const update=()=>{if(body.current)body.current.visible=!motion.matches}
 const id=setInterval(()=>{if(!document.hidden&&!motion.matches&&state.cam.length()<flight.far+60)wake()},450)
 motion.addEventListener('change',update);return ()=>{clearInterval(id);motion.removeEventListener('change',update)}},[motion,wake,state])
 useFrame(({camera,invalidate},dt)=>{
   if(!body.current||!shade.current||!rings.current||!petals.current)return
   const birds=body.current,shadow=shade.current,flowers=petals.current
   const {p,dir,cam,obj,part}=state
   const t=time.current+=document.hidden||motion.matches?0:Math.min(.5,dt)
   if(phase.value>.18&&state.night<=.18)state.dusk=t
   state.night=phase.value
   birds.parent!.worldToLocal(cam.copy(camera.position))
   const visible=!motion.matches&&!document.hidden&&cam.length()<flight.far+60
   if(!visible){birds.visible=shadow.visible=flowers.visible=rings.current.visible=false;return}
   state.frustum.setFromProjectionMatrix(state.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(birds.parent!.matrixWorld))
   let n=0,b=0,f=0
   const dark=1-MathUtils.smoothstep(phase.value,.49,flight.nightCutoff)
   function shape(x:number,y:number,z:number,w:number,h:number,d:number,color:Color,bank=0,pitch=0){
     part.position.set(x,y,z);part.rotation.set(pitch,0,bank);part.scale.set(w,h,d)
     part.updateMatrix();part.matrix.premultiply(obj.matrix)
     birds.setMatrixAt(n,part.matrix);birds.setColorAt(n++,color)
   }
   for(let k=0;k<tracks.length&&dark>0;k++){
     const route=tracks[k],path=route.samples
     if(low&&k===1&&t-state.dusk>12)continue
     const range=cam.distanceTo(path[80])
     if(range>flight.far)continue
     const dusk=k===1&&t-state.dusk<route.duration
     const age=dusk?t-state.dusk:(t+route.start)%route.period
     for(let j=0;j<(low?Math.min(3,route.count):route.count);j++){
       const u=(age-.26*j+.065*Math.sin(t+j))/route.duration
       if(u<=0||u>=1)continue
       const a=u*160,i=Math.floor(a)
       p.lerpVectors(path[i],path[i+1],a-i)
       dir.subVectors(path[Math.min(160,i+2)],path[Math.max(0,i-1)]).normalize()
       const lateral=(j%2?1:-1)*Math.ceil(j/2)*flight.spacing
       p.x+=dir.z*lateral;p.z-=dir.x*lateral
       for(const [x,z,r] of obstacles){
         const dist=Math.hypot(p.x-x,p.z-z)
         p.y=Math.max(p.y,5*(1-MathUtils.smoothstep(dist,r*.57,r+1.6)))
       }
       if(!state.frustum.containsPoint(p))continue
       const size=flight.size*(1+1.25*MathUtils.smoothstep(range,28,125))*(1-MathUtils.smoothstep(range,137,flight.far))*dark*MathUtils.smoothstep(Math.min(u,1-u),0,.076)
       // A single lead bird trails its feet on alternating low passes.
       const skim=!low&&j===0&&(k===0||k===2)&&Math.floor((t+route.start)/route.period)%2===0
         ?1-MathUtils.smoothstep(Math.abs(a-(k===0?65:60)),0,7):0
       if(skim&&p.y<.55)p.y=MathUtils.lerp(p.y,.245,skim)
       const angle=t*(flight.beat+j*.38)+j*2
       const strength=MathUtils.smoothstep(Math.sin(t*1.69+j*.68)+dir.y,-flight.glide,.32)
       const flap=.13+strength*.78*Math.sin(angle)
       obj.position.copy(p);obj.position.y+=.014*strength*Math.sin(angle-.7)
       const next=path[Math.min(160,i+4)]
       const bank=MathUtils.clamp(2*(dir.x*(next.z-p.z)-dir.z*(next.x-p.x)-lateral),-.29,.29)
       obj.rotation.set(-Math.asin(dir.y),Math.atan2(dir.x,dir.z),bank,'YXZ')
       obj.scale.setScalar(size);obj.updateMatrix()
       shape(0,0,0,.22,.21,.56,ivory)
       if(range<59){
         shape(0,.094,.45,.11,.105,.33,ivory,0,-.34)
         shape(0,.193,.711,.145,.135,.176,ivory)
         shape(0,.18,.914,.05,.039,.172,ochre)
         shape(0,.02,-.51,.193,.063,.244,grey)
       }
       for(let side=-1;side<=1;side+=2){
         if(range<59){
           shape(.064*side,-.092-.144*skim,-.54,.022,.024,.39,ink,0,-.53*skim)
           if(skim>.8&&part.matrix.elements[13]+part.matrix.elements[9]<=.16&&t-state.contact>7){
             state.contact=t
             state.splash.set(p.x-dir.x*.17,.173,p.z-dir.z*.17)
           }
         }
         const x=Math.cos(flap)*.63,y=Math.sin(flap)*.63
         shape(side*(.09+x*.5),y*.5,0,.41,.063,.288,ivory,flap*side)
         const tip=flap*.6+.42*strength*Math.sin(angle-.75)
         shape(side*(.09+x+.25*Math.cos(tip)),y+.25*Math.sin(tip),-.076,.36,.041,.177,grey,tip*side)
       }
       if(!low&&p.y<1.4){
         part.position.set(p.x,.18,p.z)
         part.rotation.set(0,obj.rotation.y,0);part.scale.set(1,.001,.5).multiplyScalar(size*(1.4-p.y))
         part.updateMatrix();shadow.setMatrixAt(b++,part.matrix)
       }
     }
   }
   const nearGarden=Math.hypot(cam.x-4,cam.z+22,cam.y)<36
   if(!low&&nearGarden)for(let j=0;j<9;j++){
     const cycle=t+j*.36,u=(cycle%16)/4
     if(u>=1)continue
     const tree=peaches[(Math.floor(cycle/16)*7+j*3)%peaches.length]
     part.position.set(tree.x+.32*Math.sin(j+u*4)+u*.55,.035+tree.size*(1-u),tree.z+.32*Math.cos(j+u*3))
     part.rotation.set(u*8,j+u*5,u*3)
     part.scale.set(.032,.009,.022).multiplyScalar(Math.sin(Math.PI*u))
     part.updateMatrix();flowers.setMatrixAt(f++,part.matrix)
   }
   const contact=t-state.contact<4.95
   const age=contact?t-state.contact:t%19,moon=Math.floor(t/19)%2
   rings.current.position.set(moon?31:-35,.181,moon?12:-48)
   if(contact)rings.current.position.copy(state.splash)
   rings.current.visible=!low&&age<5&&cam.distanceTo(rings.current.position)<55
   if(rings.current.visible)for(let j=0;j<3;j++){
     const ring=rings.current.children[j] as Mesh
     const u=MathUtils.clamp((age-j*.56)/3.8,0,1)
     ring.scale.setScalar(.1+u*.86)
     ;(ring.material as MeshBasicMaterial).opacity=.21*Math.sin(Math.PI*u)
   }
   birds.count=n;birds.visible=n>0;shadow.count=b;shadow.visible=b>0;flowers.count=f;flowers.visible=f>0
   if(n){birds.instanceMatrix.needsUpdate=true;birds.instanceColor!.needsUpdate=true}
   if(b)shadow.instanceMatrix.needsUpdate=true
   if(f)flowers.instanceMatrix.needsUpdate=true
   if(n||f||rings.current.visible||nearGarden)invalidate()
 })
 return <>
   <instancedMesh name="lake-birds" visible={false} frustumCulled={false} raycast={skip} ref={body} args={[undefined,undefined,count*11]}>
     <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.9}/>
   </instancedMesh>
   <instancedMesh visible={false} frustumCulled={false} raycast={skip} ref={shade} args={[undefined,undefined,count]}>
     <icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#163644" transparent opacity={.13} depthWrite={false}/>
   </instancedMesh>
   <instancedMesh visible={false} frustumCulled={false} raycast={skip} ref={petals} args={[undefined,undefined,9]}>
     <icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#ffc7d5"/>
   </instancedMesh>
   <group visible={false} ref={rings}>{[0,1,2].map(j=><mesh key={j} raycast={skip} rotation-x={-Math.PI/2}>
     <ringGeometry args={[.974,1,48]}/><meshBasicMaterial transparent depthWrite={false} color="#d5f2f2"/>
   </mesh>)}</group>
 </>
}
