import { useMemo, useEffect } from 'react'
import { BoxGeometry, CanvasTexture, CylinderGeometry, TorusGeometry, SRGBColorSpace, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { courtSites, metresPerUnit } from './campusLayout'

// Draw in metres. The surrounding apron is separate from the playing lines.
function surface(tennis:boolean){
  const canvas=document.createElement('canvas'), c=canvas.getContext('2d')!
  const width=tennis?17:18
  canvas.width=width*32
  canvas.height=31*32
  c.scale(32,32)
  c.fillStyle='#bf7760'
  c.fillRect(0,0,width,31)
  c.translate(width/2,15.5)
  c.fillStyle=tennis?'#518899':'#498873'
  c.strokeStyle='#fff9df'
  c.lineWidth=.10
  if(tennis){
    c.fillRect(-7,-14,14,28)
    c.strokeRect(-5.485,-11.885,10.97,23.77)
    c.strokeRect(-4.115,-11.885,8.23,23.77)
    c.strokeRect(-4.115,-6.4,8.23,12.8)
    c.fillStyle=c.strokeStyle
    c.fillRect(-.05,-6.4,.1,12.8)
  }else{
    c.fillRect(-7.5,-14,15,28)
    c.strokeRect(-7.5,-14,15,28)
    c.fillStyle=c.strokeStyle
    c.fillRect(-7.5,-.05,15,.10)
    const circle=(y:number)=>{c.beginPath();c.arc(0,y,1.8,0,Math.PI*2);c.stroke()}
    circle(0)
    for(let half=0;half<2;half++){
      c.fillStyle='#77aa8a'
      c.fillRect(-2.45,-14,4.9,5.8)
      c.strokeRect(-2.45,-14,4.9,5.8)
      circle(-8.2)
      const a=Math.acos(6.6/6.75)
      c.beginPath();c.moveTo(6.6,-14)
      c.arc(0,-12.425,6.75,a,Math.PI-a)
      c.lineTo(-6.6,-14);c.stroke()
      c.rotate(Math.PI)
    }
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

function fixtures(tennis:boolean){
  const parts:BufferGeometry[]=[]
  const block=(x:number,y:number,z:number,w:number,h:number,d:number)=>parts.push(new BoxGeometry(w,h,d).translate(x,y,z))
  if(tennis)block(0,.48,0,12.5,.96,.06)
  else for(const s of [-1,1]){
    block(0,1.81,s*14.95,.17,3.62,.17)
    block(0,3.56,s*13.9,.12,.12,2.16)
    block(0,3.475,s*12.8,1.8,1.05,.08)
    block(0,3.05,s*12.72,.14,.05,.21)
    parts.push(new TorusGeometry(.225,.03,5,16).rotateX(Math.PI/2).translate(0,3.05,s*12.425))
    parts.push(new CylinderGeometry(.22,.14,.4,8,1,true).translate(0,2.84,s*12.425))
  }
  return mergeGeometries(parts)
}

export function Courts({select}:{select:()=>void}){
  const assets=useMemo(()=>[false,true].map(t=>({map:surface(t),gear:fixtures(t)})),[])
  useEffect(()=>()=>assets.forEach(a=>{a.map.dispose();a.gear.dispose()}),[assets])
  return <group>{courtSites.map(({position:[x,z],cols,rows,turn,tennis},i)=>{
    const {map,gear}=assets[Number(tennis)],w=tennis?17:18
    return <group key={i} position={[x,.11,z]} rotation={[0,turn?Math.PI/2:0,0]} scale={1/metresPerUnit}
      onClick={i>=8&&i<=10?e=>{e.stopPropagation();select()}:undefined}>
      {Array.from({length:cols*rows},(_,j)=><group key={j} position={[(j%cols-(cols-1)/2)*w,0,(Math.floor(j/cols)-(rows-1)/2)*31]}>
        <mesh receiveShadow rotation={[-Math.PI/2,0,0]}><planeGeometry args={[w,31]}/><meshStandardMaterial map={map} roughness={.94}/></mesh>
        <mesh geometry={gear} castShadow><meshStandardMaterial color="#eae3ce"/></mesh>
      </group>)}
    </group>
  })}</group>
}
