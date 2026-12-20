import { useLayoutEffect, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import { shorelineBeds } from './planting'
import { useSeason } from '../Season'

const beds=shorelineBeds()
const reeds=shorelineBeds(1)
export function LakesideFlowers(){
  const {theme,season}=useSeason()
  const rushes=useRef<InstancedMesh>(null)
  const bushes=useRef<InstancedMesh>(null)
  const flowers=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
    const greens=theme.leaves
    const blossoms=season==='summer'?['#ffbf80','#fa94a0','#fff1be','#f6aabe']:theme.flowers
    if(!bushes.current||!flowers.current)return
    const transform=new Object3D()
    const plant=(mesh:InstancedMesh,index:number,x:number,y:number,z:number,r:number,h:number,color:string)=>{
      transform.position.set(x,y,z)
      transform.scale.set(r,h,r)
      transform.rotation.y=index*1.24
      transform.updateMatrix()
      mesh.setMatrixAt(index,transform.matrix)
      mesh.setColorAt(index,new Color(color))
    }
    if(rushes.current){
      const mesh=rushes.current
      reeds.forEach(({x,z,radius},i)=>{
        for(let j=0;j<7;j++){
          const angle=j*2.4+i
          transform.rotation.z=.32*Math.sin(angle)
          const height=radius*(.58+.23*Math.sin(j*4+i))
          plant(mesh,i*7+j,x+Math.cos(angle)*radius*.49,height*.42,z+Math.sin(angle)*radius*.49,.10,height,greens[(j+i)%4])
        }
      })
      transform.rotation.z=0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
    beds.forEach(({x,z,radius:r},i)=>{
      plant(bushes.current!,i,x,r*.39,z,r,r*.78,greens[i%4])
      for(let j=0;j<5;j++){
        const angle=i+j*2.4, offset=r*Math.sqrt(j/6)
        plant(flowers.current!,i*5+j,x+Math.cos(angle)*offset,r*(.39+.78*Math.sqrt(1-j/6)),z+Math.sin(angle)*offset,
          .115,.095,blossoms[Math.floor(i/3)%4])
      }
    })
    for(const mesh of [bushes.current,flowers.current]){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  },[theme,season])
  return <group>
    <instancedMesh ref={rushes} args={[undefined,undefined,reeds.length*7]} receiveShadow>
      <coneGeometry args={[1,1,4]}/><meshStandardMaterial roughness={1}/>
    </instancedMesh>
    <instancedMesh ref={bushes} args={[undefined,undefined,beds.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={1}/>
    </instancedMesh>
    <instancedMesh ref={flowers} args={[undefined,undefined,beds.length*5]} receiveShadow>
      <icosahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={1}/>
    </instancedMesh>
  </group>
}
