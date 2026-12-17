import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

for (const [name,width,height] of [['lide',19,9],['hanxu',14,6]]) {
  const binary=await readFile(new URL(`../public/models/${name}.glb`,import.meta.url))
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(binary).buffer,'')
  const bounds=new Box3().setFromObject(scene)
  assert.ok(Math.abs(bounds.min.y)<.001, `${name} must sit on the ground`)
  assert.ok(bounds.max.x-bounds.min.x<=width && bounds.max.y<height, `${name} size`)
  let count=0
  scene.traverse(node=>{
    if(!node.isMesh)return
    count++
    const geometry=node.geometry
    assert.ok(geometry.getAttribute('position').array.every(Number.isFinite))
    assert.ok(geometry.index.count%3===0)
  })
  assert.ok(count>0&&count<=12)
  console.log('PASS',name,count,'mesh batches')
}
