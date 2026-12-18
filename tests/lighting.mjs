import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lampSites} from '../src/scene/lampSites.ts'
import {openSpace,treePositions} from '../src/scene/planting.ts'
const layout=JSON.parse(readFileSync(new URL('../public/campus-layout.json',import.meta.url)))
const sites=lampSites(layout)
assert.deepEqual(sites,lampSites(layout))
for(const [i,s] of sites.entries()){
 if(s.type==='existing')continue
 assert.ok(openSpace(s.x,s.z,.21))
 assert.ok(treePositions.every((tree,j)=>{
   const p=layout['tree-'+j]??tree
   return Math.hypot(s.x-p.x,s.z-p.z)>=.84
 }))
 assert.ok(sites.slice(0,i).every(p=>Math.hypot(p.x-s.x,p.z-s.z)>=4.06))
}
for(const type of ['field','path','road'])assert.ok(sites.some(p=>p.type===type))
console.log('PASS',sites.length,'campus lights')
