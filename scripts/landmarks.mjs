import { pack } from './pack.mjs'
import { academicLandmarks } from './academic-landmarks.mjs'
import { mkdir,writeFile } from 'node:fs/promises'
import { Shape,ExtrudeGeometry,IcosahedronGeometry,BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

// GLTFExporter uses the browser FileReader API for binary output.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const batches=new Map()
function add(color,geometry){
  if(!batches.has(color))batches.set(color,[])
  if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i))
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
  await writeFile(`public/models/${name}.glb`,await pack(glb))
  console.log(name,root.children.length,'batches',glb.byteLength,'bytes');batches.clear()
}

// Lide. Work in each wing's own frame before batching by material.
function frame(x,z,yaw,build){
  const start=new Map([...batches].map(([k,v])=>[k,v.length]))
  build()
  for(const [k,parts] of batches)
    for(const geo of parts.slice(start.get(k)??0))geo.rotateY(yaw).translate(x,0,z)
}
const slate='#507589'
function office(w,d,n,bays,side=0){
  const h=n*.94+.36
  box(brick,0,h/2,0,w,h,d)
  box(stone,0,.19,0,w+.08,.38,d+.08)
  for(let floor=0;floor<n;floor++){
    const y=.4+floor*.94
    box(cream,0,y,0,w+.05,.065,d+.06)
    for(const f of [-1,1]){
      const z=f*(d/2+.024)
      for(let j=0;j<bays;j++){
        const x=w*((j+.5)/bays-.5)
        if(!side&&f===1&&floor<2&&Math.abs(x)<1.3)continue
        box(glass,x,y+.5,z,w/bays*.76,.66,.046)
        box(cream,x,y+.5,z*1.025,.025,.67,.03)
      }
      box(stone,0,y+.68,z*1.02,w,.032,.04)
    }
    if(side){
      box(cream,side*(w/2+.08),y,0,.21,.09,d)
      box(glass,side*(w/2+.01),y+.44,.43,.06,.68,.76)
      box(stone,side*(w/2+.18),y+.23,.43,.05,.28,.95)
    }
  }
  for(let i=0;i<=bays;i+=2)box(cream,w*(i/bays-.5),h/2,d/2+.075,.089,h,.13)
  hip(0,h+.12,0,w+.25,d+.25,.48,slate)
}
frame(0,-1.28,0,()=>office(9.8,2.7,7,18))
for(const sign of [-1,1]){
  frame(sign*5.82,.59,-sign*.65,()=>{
    office(2.9,2.52,sign<0?7:5,6,sign)
    box(terra,sign*.85,2.59,-1.26,.81,5.18,.38)
    for(let i=0;i<5;i++)box(glass,sign*.85,.82+.94*i,-1.46,.33,.59,.04)
  })
  for(let i=0;i<5;i++){
    box(stone,sign*4.93,.4+i*.94,-.61,1.24,.11,1.42)
    box(brick,sign*4.93,.58+i*.94,.085,1.24,.24,.07)
  }
  box(cream,sign*5.4,2.34,.04,.1,4.68,.1)
  box(cream,sign*1.34,1.65,.55,.2,3.3,1.06)
  box('#97b06b',sign*3.02,.11,1.81,1.96,.16,1.25)
}
box(glass,0,1.35,.12,2.52,1.96,.11)
for(let i=-3;i<=3;i++)box(cream,i*.36,1.35,.19,.04,1.96,.04)
box(cream,0,3.24,.61,2.88,.19,1.1)
for(let i=-8;i<=8;i++)box(stone,i*.14,2.85,1.03,.06,.69,.09)
for(let i=0;i<6;i++)box(stone,0,.035*(6-i),.73+i*.24,2.7+.07*i,.07*(6-i),.82)
box(glass,0,7.52,-1.28,3.72,.23,.83)
for(let i=-5;i<=5;i++)box(stone,i*.35,7.63,-1.28,.05,.04,.86)
await save('lide')

// Island and bridge control points relative to (566,659) in the campus plan.
const white='#f5edd8',wood='#994739',jade='#297a72'
const island=[[561.4,650.4],[578.7,652.9],[579.3,657.2],[575.9,662.7],[556.4,667.1],[553.6,655.8],[559.3,651.1]]
const bridge=[[555.7,635.8],[556.1,638.9],[557.2,639.7],[556.8,641.7],[558.2,643.5],[557.9,645.2],[559.3,646.7],[558.9,648.7],[560,649.8],[561.4,650.4],[562,653.5]]
const local=([x,z])=>[(x-566)/5,(z-659)/5]
const edge=island.map(local)
const land=new Shape()
edge.forEach(([x,z],i)=>i?land.lineTo(x,-z):land.moveTo(x,-z))
const base=new ExtrudeGeometry(land,{depth:.34,bevelEnabled:false}).rotateX(-Math.PI/2)
base.setIndex(Array.from({length:base.attributes.position.count},(_,i)=>i))
add('#89a861',base)
bridge.map(local).forEach(([x,z],i,points)=>{
  if(!i)return
  const [u,v]=points[i-1],len=Math.hypot(x-u,z-v)
  frame((x+u)/2,(z+v)/2,Math.atan2(x-u,z-v),()=>{
    box(stone,0,.36,0,.39,.11,len+.12)
    for(const side of [-1,1]){
      box(white,side*.165,.405,-len/2,.045,.5,.045)
      box(white,side*.165,.62,0,.036,.044,len+.09)
    }
  })
})
// Sample the concave roof profile and lift only the four corners.
function eaves(r,y){
  const verts=[]
  for(let face=0;face<4;face++){
    const a=face*Math.PI/2
    function pt(i,j){
      const t=i/6,u=j/4-1,x=r*t*u,z=r*t
      return [x*Math.cos(a)+z*Math.sin(a),y+r*(.57*(1-t)**2+.21*t**4*u**4),z*Math.cos(a)-x*Math.sin(a)]
    }
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      verts.push(pt(i,j),pt(i+1,j),pt(i+1,j+1))
      if(i)verts.push(pt(i,j),pt(i+1,j+1),pt(i,j+1))
    }
  }
  const roof=new BufferGeometry()
  roof.setAttribute('position',new Float32BufferAttribute(verts.flat(),3))
  roof.setIndex(verts.map((_,i)=>i));roof.computeVertexNormals();add(jade,roof)
  box(jade,0,y+.55*r,0,.07,.18,.07)
}
function tower(levels){
  box(stone,0,.405,0,1.17,.15,1.17)
  for(let i=0;i<levels;i++){
    const y=.48+i*.76
    for(const f of [-1,1]){
      for(const s of [-1,1])box(white,s*.434,y+.37,f*.434,.067,.78,.067)
      box(wood,0,y+.68,f*.434,.99,.08,.08)
      box(white,0,y+.14,f*.45,.86,.04,.04)
      for(let j=-3;j<=3;j++)box(white,j*.115,y+.07,f*.45,.023,.14,.026)
      if(i)frame(0,0,f*Math.PI/2,()=>{
        box(wood,0,y+.34,.34,.71,.62,.035)
        for(let k=-3;k<=3;k++)box(white,k*.098,y+.4,.367,.029,.43,.03)
      })
    }
    box(wood,0,y+.715,0,1.04,.067,1.04)
    eaves(i?.66:.73,y+.75)
  }
}
frame(-1.38,.48,0,()=>tower(1))
frame(1.54,-.26,0,()=>tower(2))
function gallery(length){
  box(stone,0,.41,0,length,.14,.68)
  hip(0,1.14,0,length+.13,.89,.2,jade)
  for(const f of [-1,1]){
    box(wood,0,1.02,f*.27,length,.087,.06)
    box(white,0,.65,f*.27,length,.038,.035)
    const count=Math.ceil(length/.49)
    for(let i=0;i<=count;i++)box(white,length*(i/count-.5),.78,f*.27,.05,.61,.05)
  }
}
frame(-.43,.48,0,()=>gallery(1.23))
frame(.63,.11,.68,()=>gallery(1.38))
for(let i=0;i<28;i++){
  const [x,z]=edge[Math.floor(i/4)], [u,v]=edge[(Math.floor(i/4)+1)%edge.length]
  if(i<2||i>24)continue
  const t=(i%4)/4
  add(i%3?'#658947':'#99b654',new IcosahedronGeometry(.19+.046*Math.sin(i*5),0).translate(.92*(x+t*(u-x)),.394,.92*(z+t*(v-z))))
}
await save('hanxu')

await academicLandmarks({box,hip,save,glass,stone})
