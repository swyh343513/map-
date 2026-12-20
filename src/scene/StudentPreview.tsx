import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import type { Group } from 'three'
import { StudentAvatar } from './StudentAvatar'

export default function StudentPreview({look,avatar,angle=-.24}:{look:number;avatar:string;angle?:number}){
  const limbs=useRef<(Group|null)[]>([])
  return <Canvas frameloop="demand" dpr={2} camera={{position:[0,0,1.8],fov:25}}>
    <hemisphereLight intensity={1.8} groundColor="#ffe2ce"/>
    <directionalLight position={[-2,3,4]} intensity={2.2}/>
    <directionalLight position={[1,2,-2]} intensity={2.4}/>
    <group rotation-y={Math.PI+angle} position-y={-1.32}>
      <StudentAvatar look={look} avatar={avatar} limbs={limbs}/>
    </group>
  </Canvas>
}
