import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Mesh } from 'three'

const assets = {
  library: `${import.meta.env.BASE_URL}models/library.glb`,
  northLibrary: `${import.meta.env.BASE_URL}models/northLibrary.glb`,
  teaching8: `${import.meta.env.BASE_URL}models/teaching8.glb`,
  teaching9: `${import.meta.env.BASE_URL}models/teaching9.glb`,
  lide: `${import.meta.env.BASE_URL}models/lide.glb`,
  hanxu: `${import.meta.env.BASE_URL}models/hanxu.glb`,
}

export function Landmark({ name }: {name: keyof typeof assets}) {
  const {scene}=useGLTF(assets[name], false, false)
  // Each editable copy owns its transforms and shares immutable GPU resources.
  const instance=useMemo(()=>{
    const copy=scene.clone(true)
    copy.traverse(child=>{
      if(child instanceof Mesh)child.castShadow=child.receiveShadow=true
    })
    return copy
  },[scene])
  return <primitive object={instance} dispose={null}/>
}
