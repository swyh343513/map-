import { places, mapPoint } from '../src/scene/campus.ts'
import { housingBlocks, roads, walkingPaths, courts, waters, campusOutline, insidePolygon } from '../src/scene/campusLayout.ts'
import { treePositions, lamps, dryLand, shorelineBeds } from '../src/scene/planting.ts'
import { Vector3, CatmullRomCurve3 } from 'three'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const objects=[
  ...places.filter(p=>p.model||p.id.endsWith('-field')).map(p=>[p.id,p.position[0],p.position[2],...p.footprint]),
  ...housingBlocks.map(p=>[p.id,...p.position,p.width,p.depth]),
  ...courts.map((p,i)=>['court'+i,...p,4.7,7.8]),
]
const ids=[...places,...housingBlocks].map(p=>p.id)
assert.equal(new Set(ids).size,ids.length,'Duplicate editor IDs')
for(const {id,placeId} of housingBlocks)assert.ok(places.some(p=>p.id===placeId),`Missing district for ${id}`)
for(const [id,x,y] of [['north',640,911],['east',1188,865],['south',978,1623],['lake',928,925]]){
  const position=places.find(p=>p.id===id).position
  assert.deepEqual([position[0],position[2]],mapPoint(x,y),id)
}
const samplePath=points=>new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),false,'catmullrom',.14).getPoints(250)
const samples=roads.flatMap(samplePath)
const walk=walkingPaths.flatMap(samplePath)
for(const [id,x,z,w,d] of objects.filter(([id])=>['teaching8','teaching9','library','north-library'].includes(id))){
  assert.ok(!walk.some(p=>Math.abs(p.x-x)<w/2-.01 && Math.abs(p.z-z)<d/2-.01), 'Footpath inside '+id)
  assert.ok(walk.some(p=>Math.hypot(p.x-x,p.z-z-d/2)<.12),'Missing entrance path '+id)
}
const treeHash=createHash('sha256').update(JSON.stringify(treePositions.map(({x,z})=>[x,z]))).digest('hex')
assert.equal(treeHash,'cac2ed9dc445573b381ccfaea65ed426e224ccbc6938f4da8a6066ba6c4e7d21','Recheck saved tree IDs before moving trees')
for(const [i,[id,x,z,w,d]] of objects.entries()){
  for(const [other,u,v,a,b] of objects.slice(i+1)){
    assert.ok(Math.abs(x-u)>=(a+w)/2-.01||Math.abs(z-v)>=(d+b)/2-.01,`Intersection ${id} ${other}`)
  }
  if(!id.includes('perimeter'))assert.ok(insidePolygon(x,z,campusOutline),`Outside ${id}`)
  if(!['north','south','east'].includes(id)){
    assert.ok(!samples.some(p=>Math.abs(p.x-x)<w/2+.5&&Math.abs(p.z-z)<d/2+.5),`Road ${id}`)
  }
  for(const [j,poly] of waters.entries()){
    for(const s of [0,-1,1])for(const t of [0,-1,1]){
      assert.ok(!insidePolygon(x+s*w/2,z+t*d/2,poly),`Water ${id} ${j}`)
    }
  }
}
assert.ok(treePositions.length>0&&lamps.length>0)
for(const [i,{x,z}] of treePositions.entries()){
  assert.ok(dryLand(x,z,1.7),`Tree ${i} on shore`)
  for(let j=0;j<i;j++)assert.ok(Math.hypot(x-treePositions[j].x,z-treePositions[j].z)>=2.55,`Tree spacing ${i} ${j}`)
}
for(const [x,z] of lamps)assert.ok(dryLand(x+.65,z,1.75),'Wet bench')
const beds=shorelineBeds()
assert.ok(beds.length>0)
assert.deepEqual(beds,shorelineBeds(),'Shoreline should be deterministic')
for(const [i,{x,z,radius}] of beds.entries()){
  assert.ok(dryLand(x,z,radius+.5),'Wet flower bed')
  for(const previous of beds.slice(0,i))assert.ok(Math.hypot(x-previous.x,z-previous.z)>=1.18,'Bed spacing')
}
console.log('PASS',beds.length,'shoreline beds',places.length,'places',objects.length,'footprints',roads.length,'roads',waters.length,'waters',housingBlocks.length,'residences',treePositions.length,'trees',lamps.length,'benches')
