import { useLayoutEffect, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import { shorelineBeds } from './planting'

const beds=shorelineBeds()
const greens=['#65aa66','#659452','#aabf54','#428c67']
const blossoms=['#ffbf80','#fa94a0','#fff1be','#f6aabe']

export function LakesideFlowers(){
  const bushes=useRef<InstancedMesh>(null)
  const flowers=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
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
  },[])
  return <group>
    <instancedMesh ref={bushes} args={[undefined,undefined,beds.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={1}/>
    </instancedMesh>
    <instancedMesh ref={flowers} args={[undefined,undefined,beds.length*5]} receiveShadow>
      <icosahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={1}/>
    </instancedMesh>
  </group>
}
