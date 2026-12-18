import { useThree } from '@react-three/fiber'
import { useNight } from './DayNightController'
import { illuminate } from './BuildingLightSystem'
import { useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { BufferGeometry, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Batch = {
  geometry: BufferGeometry
  material: MeshStandardMaterial
  castShadow: boolean
  receiveShadow: boolean
}

// Each landmark keeps its own click target while sharing geometry by material.
export function BakedBuilding({ model: Model }: { model: ComponentType }) {
  const phase=useNight()
  const gl=useThree(s=>s.gl)
  const source = useRef<Group>(null)
  const [batches, setBatches] = useState<Batch[]>([])
  useLayoutEffect(() => {
    if (!source.current) return
    const root = source.current
    root.updateWorldMatrix(true,true)
    const inverse = root.matrixWorld.clone().invert()
    const materialGroups = new Map<string, Omit<Batch, 'geometry'> & { geometries: BufferGeometry[] }>()
    root.traverse(object => {
      if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) return
      const material = object.material
      const key = [material.roughness,material.metalness,material.side,object.castShadow,object.receiveShadow].join('/')
      let batch = materialGroups.get(key)
      if (!batch) {
        batch = {geometries:[],material:material.clone(),castShadow:object.castShadow,receiveShadow:object.receiveShadow}
        materialGroups.set(key,batch)
      }
      const local = new Matrix4().multiplyMatrices(inverse,object.matrixWorld)
      const sourceGeometry = object.geometry
      function addGeometry(matrix: Matrix4) {
        const geometry = sourceGeometry.index ? sourceGeometry.toNonIndexed() : sourceGeometry.clone()
        const colors=new Float32Array(geometry.attributes.position.count*3)
        for(let i=0;i<colors.length;i+=3)material.color.toArray(colors,i)
        geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
        batch!.material.color.set(0xffffff)
        batch!.material.vertexColors=true
        geometry.applyMatrix4(matrix)
        batch!.geometries.push(geometry)
      }
      if (object instanceof InstancedMesh) {
        const instance = new Matrix4()
        for (let index=0;index<object.count;index++) {
          object.getMatrixAt(index,instance)
          addGeometry(new Matrix4().multiplyMatrices(local,instance))
        }
      } else addGeometry(local)
    })
    const merged: Batch[] = []
    for (const batch of materialGroups.values()) {
      const geometry = mergeGeometries(batch.geometries)
      batch.geometries.forEach(part => part.dispose())
      if (!geometry) throw new Error('校园建筑几何体合并失败')
      geometry.computeBoundingSphere()
      illuminate(batch.material,phase,"academic")
      merged.push({geometry,material:batch.material,castShadow:batch.castShadow,receiveShadow:batch.receiveShadow})
    }
    gl.shadowMap.needsUpdate=true
    setBatches(merged)
    return () => merged.forEach(batch => {
      batch.geometry.dispose()
      batch.material.dispose()
    })
  }, [Model])
  return <group>
    {batches.length === 0 && <group ref={source} visible={false}><Model/></group>}
    {batches.map((batch,index) => <mesh key={index} geometry={batch.geometry} material={batch.material} castShadow={batch.castShadow} receiveShadow={batch.receiveShadow} dispose={null}/>)}
  </group>
}
