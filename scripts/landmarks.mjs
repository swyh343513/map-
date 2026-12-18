import { academicLandmarks } from './academic-landmarks.mjs'
import { mkdir,writeFile } from 'node:fs/promises'
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

// GLTFExporter uses the browser FileReader API for binary output.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const batches=new Map()
function add(color,geometry){
  if(!batches.has(color))batches.set(color,[])
  geometry.deleteAttribute('uv')
  batches.get(color).push(geometry)
}
function box(color,x,y,z,w,h,d){add(color,new BoxGeometry(w,h,d).translate(x,y,z))}
const brick='#b85942', terra='#d77a56', cream='#f6dfa9', glass='#375964', tile='#4784a2', stone='#d6c5aa'
function hip(x,y,z,w,d,rise,color){
  const a=w/2,b=d/2,c=Math.max(0,a-b)
  const left=[-c,rise,0],right=[c,rise,0],A=[-a,0,b],B=[a,0,b],C=[a,0,-b],D=[-a,0,-b]
  const vertices=[A,B,left,B,C,right,C,D,right,D,A,left]
  if(c>0)vertices.push(left,B,right,right,D,left)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices.flat(),3))
  geometry.setIndex(vertices.map((_,i)=>i));geometry.computeVertexNormals()
  add(color,geometry.translate(x,y,z))
  box(color,x,y-.055,z,w,.12,d)
  box(cream,x,y-.142,z,w-.08,.06,d-.08)
  if(c>0)box(color,x,y+rise,z,c*2+.22,.1,.12)
}
async function save(name){
  const root=new Group();root.name=name
  for(const [color,parts] of batches){
    const material=new MeshStandardMaterial({color,roughness:color===glass ? .26 : .82,metalness:color===glass ? .16 : 0})
    const mesh=new Mesh(mergeGeometries(parts),material)
    mesh.name=`${name}-${color.slice(1)}`;root.add(mesh)
  }
  const glb=await new GLTFExporter().parseAsync(root,{binary:true})
  await mkdir('public/models',{recursive:true})
  await writeFile(`public/models/${name}.glb`,new Uint8Array(glb))
  console.log(name,root.children.length,'batches',glb.byteLength,'bytes');batches.clear()
}

// Lide Hall. The taller west block is offset towards the lake.
function wing(x,z,w,d,n,bays){
  const top=n*.94+.4
  box(stone,x,.2,z,w+.22,.4,d+.22)
  box(brick,x,top/2,z,w,top,d)
  for(const side of [-1,1]){
    const face=z+side*d/2
    for(let i=0;i<n;i++){
      const y=.88+.94*i
      box(glass,x,y,face+side*.015,w-.29,.69,.05)
      box(cream,x,y-.355,face+side*.07,w-.25,.05,.15)
      box('#8fa9a9',x,y+.14,face+side*.05,w-.29,.036,.04)
      const count=Math.ceil(d/.86)
      for(let j=0;j<count;j++)box(glass,x+side*(w/2+.01),y,z+d*((j+.5)/count-.5),.04,.63,d/count*.6)
    }
    for(let j=0;j<=bays;j++){
      const u=x+(w-.24)*(j/bays-.5)
      box(terra,u,top/2+.2,face+side*.095,.15,top-.4,.21)
      if(j<bays)box('#acaf9c',u+(w-.24)/(2*bays),top/2+.2,face+side*.045,.033,top-.4,.04)
    }
  }
  box(cream,x,top-.04,z,w+.24,.1,d+.32)
  hip(x,top+.19,z,w+.4,d+.48,.59,tile)
}
wing(-1.1,0,10.4,3.5,7,17)
wing(-6.9,.55,3.7,5.25,7,4)
wing(7.26,.23,3.89,4.1,6,6)
for(let j=0;j<7;j++){
  const y=.45+j*.94
  box(cream,-6.9,y,3.32,2.45,.085,.46)
  box('#5c4540',-6.9,y+.19,3.47,2.34,.29,.07)
  box(cream,-6.9,y+.37,3.47,2.34,.04,.07)
  if(j<6){
    box(stone,4.71,y,0,1.68,.14,2.8)
    for(const side of [-1,1])box(brick,4.71,y+.22,side*1.36,1.68,.33,.09)
  }
}
// Projecting portal, recessed glazing, overhead sun fins and split steps.
for(const x of [-3.17,.97])box(terra,x,1.73,2.37,.41,3.46,1.18)
box(terra,-1.1,3.47,2.37,4.56,.36,1.18)
box(glass,-1.1,1.67,2.035,3.76,2.88,.18)
for(let i=-3;i<=3;i++)box(cream,-1.1+i*.58,1.67,2.14,.052,2.88,.08)
box(cream,-1.1,1.94,2.59,3.83,.1,1.36)
for(let i=-5;i<=5;i++)box(brick,-1.1+i*.32,3,2.56,.11,.63,.89)
for(let i=0;i<7;i++)box(stone,-1.1,(7-i)*.037,2.62+i*.24,3.76,(7-i)*.074,.85)
// Connect the topographic plan's entrance to the inner loop road.
box(stone,-1.1,.04,6.55,4.22,.08,4.96)
for(let i=0;i<6;i++)box('#b9ab95',-1.1,.085,4.57+i*.82,4.22,.01,.042)
for(const side of [-1,1]){
  const u=-1.1+side*3.48
  box(stone,u,.135,4.73,2.21,.27,2.14)
  box('#74a657',u,.325,4.73,2.04,.24,1.99)
  for(let i=-2;i<=2;i++)box('#e89c74',u+.38*i,.48,5.47,.28,.16,.32)
}
await save('lide')

// Hanxu covered walkway with a two-storey endpoint and a smaller waterside pavilion.
const jade='#297884', white='#faf0d4', red='#954935'
box(stone,0,.18,0,12.7,.36,2.55)
for(let j=-4;j<=4;j++){
  const x=j*1.08
  for(const s of [-1,1]){
    box(white,x,1.23,s*.95,.13,1.84,.13)
    box(cream,x,2.07,s*.95,.42,.13,.21)
    box(red,x,.5,s*.95,.24,.28,.24)
  }
}
for(const s of [-1,1]){
  box(white,0,.61,s*.95,9.4,.11,.13)
  box(red,0,2.22,s*.95,9.4,.18,.19)
  box(cream,0,2.34,s*.95,9.4,.07,.25)
}
hip(0,2.48,0,10.45,2.85,.61,jade)
for(const s of [-1,1]){
  const x=s*5.18
  for(const i of [-1,1])for(const j of [-1,1]){
    box(white,x+i*.98,1.57,j*1.17,.19,2.55,.19)
    box(red,x+i*.98,2.55,j*1.17,.38,.19,.39)
  }
  if(s===1){
    box(white,x,2.72,0,2.37,.26,2.72)
    box(red,x,1.5,0,1.85,2.4,1.62)
    box(glass,x,3.45,0,1.98,1.24,2.24)
    for(const j of [-1,1])for(let i=-2;i<=2;i++)box(white,x+i*.5,3.44,j*1.16,.12,1.31,.14)
    hip(x,4.22,0,3.2,3.37,.88,jade)
  }else hip(x,2.94,0,3.15,3.43,.85,jade)
}
await save('hanxu')

await academicLandmarks({box,hip,save,glass,stone})
