import { useNight } from './DayNightController'
import { illuminate } from './BuildingLightSystem'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useMemo,useEffect } from 'react'
import { Mesh } from 'three'

const assets = {
  library: `${import.meta.env.BASE_URL}models/library.glb`,
  northLibrary: `${import.meta.env.BASE_URL}models/northLibrary.glb`,
  teaching8: `${import.meta.env.BASE_URL}models/teaching8.glb`,
  teaching9: `${import.meta.env.BASE_URL}models/teaching9.glb`,
  lide: `${import.meta.env.BASE_URL}models/lide.glb`,
  hanxuFar: `${import.meta.env.BASE_URL}models/hanxuFar.glb`,
  hanxu: `${import.meta.env.BASE_URL}models/hanxu.glb`,
}

// Start the small downloads in parallel, outside the first scene commit.
for(const url of Object.values(assets))useGLTF.preload(url,false,true)

export function Landmark({ name }: {name: keyof typeof assets}) {
  const phase=useNight()
  const {gl,invalidate}=useThree()
  useEffect(()=>{gl.shadowMap.needsUpdate=true;invalidate()},[gl,invalidate])
  const {scene}=useGLTF(assets[name], false, false)
  // Each editable copy owns its transforms and shares immutable GPU resources.
  const instance=useMemo(()=>{
    const copy=scene.clone(true)
    copy.traverse(child=>{
      if(!(child instanceof Mesh))return
      child.castShadow=child.receiveShadow=true
      if(name.startsWith('hanxu')&&['f5edd8','994739','297a72'].includes(child.material.color.getHexString())){
        child.material=child.material.clone()
        child.userData.ownGlass=true
        const strength=child.material.color.getHexString()==='297a72'?.035:.33
        child.material.onBeforeCompile=(shader:import('three').WebGLProgramParametersWithUniforms)=>{
          shader.uniforms.night=phase
          shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.51,.18)*smoothstep(.33,.82,night)*${strength};`)
        }
        child.material.customProgramCacheKey=()=> 'pavilion-'+strength
      }
      if(['375964','478996'].includes(child.material.color?.getHexString())){
        child.material=child.material.clone()
        illuminate(child.material,phase,name==='lide'?'office':name.toLowerCase().includes('library')?'library':'academic')
        child.userData.ownGlass=true
      }
    })
    return copy
  },[scene,name,phase])
  useEffect(()=>()=>instance.traverse(child=>{
    if(child instanceof Mesh&&child.userData.ownGlass)child.material.dispose()
  }),[instance])
  return <primitive object={instance} dispose={null}/>
}
