import {useEffect,useMemo,type RefObject} from 'react'
import {defaultAvatar,hairTones,skinTones,validAvatar} from './avatarProfile'
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute,
  Group, MeshStandardMaterial, SRGBColorSpace, Vector3,
} from 'three'
import { outfits,outfitColor } from './walk'

// Model coordinates are millimetres, +Y up, -Z forward. Build each moving part
// as one indexed mesh so extra seams, hair and accessories don't add draw calls.
type Point = [number, number, number]
type Section = [y:number, widthRadius:number, depthRadius:number, z?:number, x?:number]
const tau = Math.PI * 2
const sides = [-1, 1]
const cream = '#fffaf1', ink = '#243149', gold = '#ffb74f'

class Part {
  vertices:number[] = []
  colors:number[] = []
  indices:number[] = []

  surface(color:string, rows:number, n:number, sample:(i:number,a:number)=>Point) {
    const c = new Color(color)
    const base = this.vertices.length / 3
    for(let i=0;i<rows;i++) {
      for(let j=0;j<n;j++) {
        this.vertices.push(...sample(i,tau*j/n))
        this.colors.push(c.r,c.g,c.b)
        if(i===0) continue
        const a=base+i*n+j, b=base+i*n+(j+1)%n
        this.indices.push(a-n,a,b, a-n,b,b-n)
      }
    }
  }

  // Cross sections, from bottom to top.
  profile(color:string, sections:Section[], n=20) {
    this.surface(color,sections.length,n,(i,a)=>{
      const [y,w,d,z=0,x=0]=sections[i]
      return [x+w*Math.sin(a),y,z-d*Math.cos(a)]
    })
  }

  oval(color:string, [x,y,z]:Point, [w,h,d]:Point, n=16) {
    this.surface(color,n/2+1,n,(i,a)=>{
      const b=i*tau/n-Math.PI/2
      return [x+w*Math.sin(a)*Math.cos(b),y+h*Math.sin(b),z-d*Math.cos(a)*Math.cos(b)]
    })
  }

  // Sweep a tapered strand along a curve with a parallel-transported frame.
  strand(color:string, points:Point[], radius:number, tip=radius, steps=8) {
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    const {normals,binormals}=curve.computeFrenetFrames(steps,false)
    const path=curve.getSpacedPoints(steps)
    this.surface(color,steps+1,10,(i,a)=>{
      const r=radius+(tip-radius)*(i/steps)**2
      return path[i].clone().addScaledVector(normals[i],r*Math.cos(a))
        .addScaledVector(binormals[i],-r*Math.sin(a)).toArray()
    })
  }

  finish() {
    const mesh=new BufferGeometry()
    mesh.setAttribute('position',new Float32BufferAttribute(this.vertices,3))
    mesh.setAttribute('color',new Float32BufferAttribute(this.colors,3))
    mesh.setIndex(this.indices)
    mesh.computeVertexNormals()
    return mesh
  }
}

// Draw the eyes and expression once at high resolution. Front projection keeps
// the eyes flush against the cheeks, even when seen from the side.
function faceMaterial(code:string) {
  const [tone,,,eyes,gap,mouth,brow]=Array.from(code,Number)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')!
  ctx.scale(1.6,1.6)
  ctx.translate(160,160)
  ctx.fillStyle=skinTones[tone]
  ctx.fillRect(-160,-160,320,320)
  function fill(path:string,color:string) {
    ctx.fillStyle=color
    ctx.fill(new Path2D(path))
  }
  function dot(x:number,y:number,r:number,color:string) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
  }
  for(const side of sides) {
    ctx.save()
    ctx.scale(side,1)
    const blush=ctx.createRadialGradient(84,30,0,84,30,40)
    blush.addColorStop(0,'#ff827576')
    blush.addColorStop(1,'#ff827500')
    ctx.fillStyle=blush
    ctx.fillRect(40,-10,90,85)
    ctx.translate((gap-1)*6,0)
    ctx.save()
    ctx.translate(0,(1-brow)*5)
    fill(`M21 -32 Q23 -26 31 -27 Q66 ${-34-brow*6} 97 -31 Q78 ${-45-brow*6} 21 -32`,'#352534')
    ctx.restore()
    ctx.scale(1,.9+eyes*.28)
    const eye=new Path2D('M23 4 Q49 -22 90 -9 Q81 18 53 16 Q35 15 23 4')
    ctx.fillStyle='#fffafa'
    ctx.fill(eye)
    ctx.save()
    ctx.clip(eye)
    dot(53,0,18,'#211b2c')
    dot(53,1,15,'#714139')
    dot(53,6,10,'#be7840')
    dot(53,-2,11,'#1d1929')
    dot(53-6*side,-4,4.6,'#ffffff')
    dot(53+7*side,9,2.4,'#ffe9b0')
    ctx.restore()
    fill('M21 6 Q39 -20 80 -14 L97 -14 L88 -5 Q51 -15 21 6','#201928')
    fill('M86 -3 Q78 18 56 16 Q82 19 90 -8','#602f32')
    ctx.restore()
  }
  fill('M-7 39 Q-1 44 7 38 Q1 48 -7 39','#c47562')
  ctx.scale(.75+mouth*.25,1)
  fill('M-31 65 Q-5 74 33 59 Q10 80 -27 69 Z','#783936')
  fill('M-10 79 Q0 81 11 77 Q2 84 -10 79','#e99985')
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return new MeshStandardMaterial({map,roughness:.86})
}

function faceGeometry(jaw:number) {
  const face=new Part()
  face.profile(cream,[
    [1248+jaw*8,1,1,-84],[1253+jaw*8,23+jaw*9,30,-76],[1269+jaw*6,50+jaw*14,64,-56],[1300,85+jaw*14,92,-37],
    [1328,110+jaw*9,114,-23],[1340,122+jaw*4,121,-18],[1351,130,127,-14],[1360,132,130,-11],
    [1376,135,135,-7],[1390,137,139,-4],[1410,138,140,-4],[1445,137,141,-3],
    [1485,129,134],[1520,111,115],[1550,70,82],[1564,1,1],
  ],64)
  const uv:number[]=[]
  for(let i=0;i<face.vertices.length;i+=3) {
    const [x,y,z]=face.vertices.slice(i,i+3)
    if(z<0) face.vertices[i+2]-=17*Math.exp(-((x/14)**2+((y-1353)/19)**2))
    uv.push(.5+x/320,z<0 ? .5+(y-1390)/320 : 1)
  }
  const mesh=face.finish()
  mesh.setAttribute('uv',new Float32BufferAttribute(uv,2))
  return mesh
}

function ears(skin:string){
  const p=new Part()
  for(const s of sides) {
    p.oval(skin,[s*134,1367,-3],[25,38,20])
    p.oval('#'+new Color(skin).multiplyScalar(.55).getHexString(),[s*142,1369,-17],[11,21,6])
  }
  return p.finish()
}

function hairstyle(cap:boolean,brown:string,cut:number) {
  const p=new Part()
  const dark='#'+new Color(brown).multiplyScalar(.45).getHexString()
  const light='#'+new Color(brown).multiplyScalar(1.6).getHexString()
  if(cut===2){
    p.profile(dark,[[1080,80,18,153],[1130,148,53,141],[1260,160,70,118],[1460,149,103,65]])
    for(const s of sides) {
      p.strand(brown,[[s*121,1460,65],[s*146,1300,78],[s*130,1160,152],[s*88,1050,172]],36,1,16)
      p.strand(light,[[s*100,1490,87],[s*95,1270,161],[s*118,1100,198]],17,1,16)
      p.strand(brown,[[s*117,1460,-47],[s*138,1320,-58],[s*114,1220,-101],[s*136,1110,-107]],24,1,16)
    }
  }
  // A short nape, swept crown and separate locks framing the temples.
  p.oval(dark,[0,1440,51],[149,157,cap?120:127],32)
  p.oval(dark,[0,1495,0],[155,113,155],32)
  for(const s of sides) {
    p.strand(dark,[[s*103,1495,-56],[s*133,1440,-62],[s*133,1364,-43]],31,1)
    p.strand(brown,[[s*102,1510,35],[s*143,1440,48],[s*143,1380,83]],27,1)
    p.strand(dark,[[s*87,1452,67],[s*120,1370,75],[s*122,1314,95]],24,1)
    for(let i=0;i<4;i++) {
      const x=s*(i*29+12)
      p.strand(i%2?brown:dark,[[x-23,1512,cap?70:104],[x+10,1420,158-i*i*4],[x-12,1287+i*7,115-i*i*3]],29,1)
    }
  }
  if(!cap) {
    p.strand(brown,[[-68,1519,59],[-26,1586,12],[84,1581,-18],[162,1495,-19]],44,2,14)
    p.strand(light,[[23,1541,32],[50,1612,26],[105,1628,22]],16,0)
    p.strand(brown,[[8,1547,35],[-57,1578,10],[-143,1521,-9],[-176,1474,3]],34,1)
  }
  const top=cap?1491:1554
  if(cut===1){
    for(let i=-3;i<=3;i++){
      const x=35*i,z=-146+4*i*i
      p.strand(i%2?brown:dark,[[x-14,top,-80],[x,1485,z+6],[x+16,1425-9*(i%2),z-8]],27,1)
    }
    return p.finish()
  }
  p.strand(brown,[[-63,top,-63],[-9,top-5,-118],[106,1486,-112],[154,1408,-68]],38,1,14)
  p.strand(dark,[[-56,top-6,-93],[8,1495,-135],[83,1465,-128],[114,1417,-108]],32,1,12)
  p.strand(brown,[[-53,top-12,-103],[-26,1487,-145],[28,1462,-148],[65,1454,-141]],24,1)
  p.strand(light,[[-27,top-8,-112],[50,top-26,-135],[123,1477,-104],[163,1446,-68]],24,1,12)
  p.strand(dark,[[-34,top-16,-109],[-49,1470,-137],[-10,1420,-152]],20,1)
  p.strand(brown,[[-69,top,-68],[-103,1498,-112],[-120,1403,-88]],34,1)
  p.strand(light,[[-65,top,-108],[-99,1481,-127],[-87,1432,-128]],20,1)
  return p.finish()
}

function headwear(style:number, color:string) {
  const p=new Part()
  if(style===0) {
    p.profile(color,[[1484,145,154],[1485,175,184],[1498,178,187],[1544,167,176],[1590,144,150],
      [1622,103,112],[1642,49,55],[1647,1,1]],36)
    p.oval(ink,[0,1646,0],[19,9,19])
    p.oval(ink,[0,1500,-152],[159,13,121],32)
    p.oval(color,[0,1508,-151],[160,13,123],32)
    p.strand(cream,[[-26,1589,-156],[0,1548,-177],[26,1589,-156]],7)
    p.oval(ink,[0,1514,178],[50,16,6])
    p.oval(gold,[28,1514,184],[10,12,3])
  } else {
    p.strand(ink,[[-178,1367,0],[-149,1565,0],[0,1631,0],[149,1565,0],[178,1367,0]],20,20,32)
    p.strand(cream,[[-183,1395,0],[-163,1577,0],[0,1644,0],[163,1577,0],[183,1395,0]],12,12,32)
    for(const s of sides) {
      p.oval(ink,[s*161,1370,0],[34,73,64],24)
      p.oval(color,[s*188,1370,0],[27,66,59],24)
      p.oval(cream,[s*208,1370,0],[9,40,36])
      p.oval(ink,[s*213,1370,0],[6,31,27])
    }
  }
  return p.finish()
}

const silk='#fff0ce',thread='#f6d499',jade='#89dac3'

function cloud(p:Part,x:number,y:number,z:number,s:number){
  p.strand(thread,[[x-59*s,y,z],[x-26*s,y+5,z],[x-18*s,y+22,z],[x,y+26,z],
    [x+10*s,y+43,z],[x+32*s,y+40,z],[x+39*s,y+23,z],[x+54*s,y+17,z],
    [x+51*s,y,z],[x+17*s,y,z],[x+9*s,y+12,z],[x+23*s,y+15,z]],4,2,32)
}

function pendant(p:Part,x:number,y:number,z:number){
  p.strand(thread,[[x,y+46,z],[x,y+15,z]],4)
  p.oval(jade,[x,y,z],[22,22,10])
  p.oval(ink,[x,y,z+Math.sign(z)*9],[8,8,3])
  p.oval(gold,[x,y-23,z],[8,7,8])
  for(const s of [-1,0,1])p.strand('#cd4331',[[x,y-28,z],[x+s*10,y-83,z]],5,3)
}

function silkJacket(color:string,style:number){
  const p=new Part()
  const cross=style===4,clouds=style===5
  const base=cross?silk:color
  p.profile(base,[[618,1,1],[620,202,134],[697,195,126],[814,175,111],
    [966,190,127],[1060,208,127],[1120,218,109],[1160,189,91],[1192,87,71],[1194,60,59]],32)
  p.profile(cross?color:ink,[[620,204,136],[649,201,134]])
  p.profile(thread,[[645,202,135],[651,201,134]])
  if(cross){
    p.profile(color,[[1150,92,89],[1210,88,78],[1214,60,57]])
    const inner:Point[]=[[73,1197,-55],[43,1128,-108],[0,1055,-126]]
    const outer:Point[]=[[-73,1197,-55],[-44,1128,-108],[0,1055,-132],[95,908,-104],[144,851,-70],[158,820,-32]]
    for(const edge of [inner,outer]){
      p.strand(color,edge,18,18,16)
      p.strand(thread,edge.map(([x,y,z])=>[x,y,z-18]),3,3,16)
    }
    for(const s of sides){
      const z=132*s
      p.strand(color,[[-89,864,z],[-70,932,z],[-79,1010,z]],3)
      for(const y of [924,971]){
        p.strand(color,[[-73,y,z],[-46,y+14,z],[-33,y+39,z]],7,0)
        p.strand(color,[[-73,y,z],[-98,y+15,z],[-115,y+12,z]],6,0)
      }
    }
  }else{
    p.profile(ink,[[1157,106,87],[1229,90,80],[1232,60,57]])
    p.profile(thread,[[1214,96,84],[1221,95,84]])
    p.strand(ink,[[0,1220,-85],[0,1154,-95],[0,1060,-126],[0,961,-127],[0,813,-112]],7,7,18)
    for(const [y,z] of [[1181,-99],[1095,-127],[1009,-134],[923,-128]]){
      for(const s of sides){
        p.strand(thread,[[s*6,y,z],[s*36,y+7,z+4],[s*48,y,z+6],[s*36,y-7,z+4],[s*6,y,z]],4)
      }
      p.oval(jade,[0,y,z-4],[12,11,9])
    }
    if(clouds){
      p.profile(silk,[[1050,213,132],[1060,215,132],[1120,224,114],[1160,195,96],[1194,92,76]],32)
      p.profile(thread,[[1043,212,133],[1054,216,134]],32)
      for(const s of sides)cloud(p,s*113,966,-117,s)
    }
  }
  p.profile(cross?color:ink,[[777,186,121],[839,183,119]])
  p.profile(thread,[[824,185,121],[830,185,121]])
  pendant(p,97,769,-123)
  // A gold moon over two embroidered clouds on the back.
  p.oval(thread,[0,987,129],[70,70,5],32)
  p.oval(base,[-17,1000,134],[55,55,4],32)
  cloud(p,59,969,141,1)
  cloud(p,-50,913,137,-1)
  pendant(p,-89,773,130)
  return p.finish()
}

function jacket(color:string) {
  const p=new Part()
  p.profile(color,[[692,151,101],[715,169,109],[750,183,120],[845,175,107],
    [1000,193,126],[1080,210,120],[1127,211,96],[1160,181,83],[1194,87,73],[1196,65,60]],32)
  p.profile(ink,[[687,156,106],[699,172,112],[738,181,119]])
  p.profile(cream,[[707,175,115],[717,178,117]])
  p.profile(ink,[[1153,102,91],[1193,113,98],[1217,96,80],[1219,69,65]])
  p.profile(cream,[[1192,114,100],[1201,108,95]])
  // White tee visible through the open jacket.
  p.profile(cream,[[678,34,6,-110],[754,35,13,-116],[845,35,12,-105],
    [1000,49,12,-122],[1080,60,13,-115],[1161,73,26,-81],[1187,55,29,-72],[1191,1,1,-65]])
  p.strand('#d3dae6',[[-61,1176,-96],[0,1153,-110],[61,1176,-96]],6)
  for(const s of sides) {
    p.strand(ink,[[s*36,687,-108],[s*39,762,-115],[s*38,845,-105],
      [s*53,997,-122],[s*65,1081,-115],[s*86,1187,-78]],9,9,18)
    p.strand(cream,[[s*83,805,-105],[s*140,868,-71]],6)
    p.strand(ink,[[s*126,1035,135],[s*148,1166,44],[s*145,1165,-58],
      [s*151,1066,-92],[s*155,902,-73],[s*138,820,82]],21,17,22)
  }
  p.strand(cream,[[77,1077,-114],[96,1034,-113],[114,1077,-103]],7)
  // Backpack with a reinforced base, front pocket and zipper pulls.
  p.strand(ink,[[-46,1101,141],[0,1164,141],[46,1101,141]],12)
  p.profile('#354563',[[726,1,1,157],[733,112,56,157],[756,149,81,157],
    [836,154,87,157],[1047,148,78,145],[1108,122,57,139],[1130,62,41,139],[1134,1,1,139]],32)
  p.profile(ink,[[721,1,1,166],[730,124,64,166],[750,150,84,164],[786,154,88,162]])
  p.profile('#506284',[[768,88,24,230],[793,116,42,226],[895,116,42,223],
    [921,93,31,219],[925,1,1,219]],24)
  p.strand(ink,[[-108,878,238],[0,884,266],[108,878,238]],7)
  p.strand(gold,[[73,884,258],[79,847,267]],7)
  p.oval(gold,[0,1016,228],[35,34,8])
  p.strand(ink,[[-17,1026,236],[0,997,236],[17,1026,236]],5)
  return p.finish()
}

function upperArm(color:string,traditional:boolean) {
  const p=new Part()
  p.profile(traditional?color:cream,[[-282,1,1,8],[-268,44,48,8],[-244,61,67,8],
    [-219,68,73,8],[-176,66,73,7],[-62,74,83],[0,71,76],[39,57,62],[58,27,36],[61,1,1]])
  if(traditional)return p.finish()
  p.profile(color,[[-155,71,78,6],[-134,72,80,4]])
  p.profile(color,[[-125,73,81,4],[-114,74,81,3]])
  return p.finish()
}

function forearm(color:string,skin:string,traditional:boolean) {
  const p=new Part()
  if(traditional){
    p.profile(color,[[-391,54,58,-13],[-384,85,86,-8],[-323,83,85,-2],
      [-223,68,74,8],[-186,56,61,8],[-161,1,1,8]])
    p.profile(ink,[[-399,59,65,-13],[-390,88,89,-9],[-349,86,89,-5]])
    p.profile(thread,[[-358,88,90,-6],[-349,88,90,-5]])
    p.profile(silk,[[-425,47,51,-23],[-393,64,68,-12]])
  }else{
    p.profile(cream,[[-394,46,51,-15],[-362,65,68,-7],[-280,63,69,6],
    [-221,68,73,8],[-186,56,61,8],[-161,1,1,8]])
    p.profile(color,[[-428,42,43,-24],[-415,53,56,-21],[-378,58,60,-9]])
    p.profile(ink,[[-412,55,58,-20],[-402,57,59,-17]])
  }
  p.oval(skin,[0,-458,-32],[42,62,46])
  p.oval(skin,[0,-449,-71],[21,34,21])
  return p.finish().translate(0,220,-8)
}

function trousers() {
  const p=new Part()
  p.profile(ink,[[-362,1,1],[-352,44,55],[-321,70,72],[-266,74,78],[-78,87,98],[5,86,92],[55,67,70],[75,1,1]])
  return p.finish()
}

function shin(color:string) {
  const p=new Part()
  p.profile(ink,[[-215,53,53],[-189,60,60],[-163,56,65,5],[-88,70,75,7],[-24,68,73],[0,70,72],[31,59,64],[54,1,1]])
  p.profile('#39455b',[[-235,51,54],[-211,59,62],[-197,62,65]])
  p.profile(cream,[[-287,53,54],[-229,49,51]])
  p.profile(color,[[-255,54,56],[-246,53,54]])
  p.profile(cream,[[-355,1,1,-45],[-354,62,116,-45],[-346,73,128,-45],
    [-321,74,128,-45],[-294,69,119,-43],[-283,65,83,-17],[-257,62,64],[-253,48,49]],24)
  p.profile('#aebbd0',[[-331,75,129,-45],[-323,76,130,-45]],24)
  p.oval(color,[0,-286,53],[51,22,17])
  for(const y of [-292,-279]) p.strand('#bdc9da',[[-39,y,y+186],[0,y+5,y+181],[39,y,y+186]],5)
  return p.finish()
}

// Shared across walkers, keyed by the finite wardrobe rather than player IDs.
const cloth=new MeshStandardMaterial({vertexColors:true,roughness:.8})
const pieces=new Map<string,BufferGeometry>()
function piece(key:string,build:()=>BufferGeometry) {
  if(!pieces.has(key)) pieces.set(key,build())
  return pieces.get(key)!
}

export function StudentAvatar({look,limbs,avatar}:{look:number;avatar:string;limbs:RefObject<(Group|null)[]>}) {
  const color=outfitColor(look)
  const style=Math.floor(look/outfits.length)
  const traditional=style>=3
  const sleeve=style===4?silk:color
  const code=validAvatar(avatar)?avatar:defaultAvatar
  const [tone,hair,jaw,,,,,cut]=Array.from(code,Number)
  const skin=skinTones[tone]
  const expression=useMemo(()=>faceMaterial(code),[code])
  useEffect(()=>()=>{expression.map?.dispose();expression.dispose()},[expression])
  return <group scale={.001} dispose={null}>
    <mesh geometry={piece('face'+jaw,()=>faceGeometry(jaw))} material={expression}/>
    <mesh geometry={piece('ears'+tone,()=>ears(skin))} material={cloth}/>
    <mesh geometry={piece(`hair${style===0}${hair}${cut}`,()=>hairstyle(style===0,hairTones[hair],cut))} material={cloth}/>
    {style<2&&<mesh geometry={piece('gear'+look,()=>headwear(style,color))} material={cloth}/>}
    <mesh geometry={piece('body'+tone,()=>{
      const p=new Part()
      p.oval(ink,[0,685,0],[167,104,105],24)
      p.profile(skin,[[1140,75,68],[1220,62,60],[1320,70,66]])
      return p.finish()
    })} material={cloth}/>
    <mesh geometry={traditional?piece('silk'+look,()=>silkJacket(color,style)):piece('jacket'+color,()=>jacket(color))} material={cloth}/>
    {sides.map((s,i)=><group key={s}>
      <group position={[s*210,1100,0]} ref={g=>{limbs.current[i]=g}}>
        <mesh geometry={piece('arm'+sleeve,()=>upperArm(sleeve,traditional))} material={cloth}/>
        <group position={[0,-220,8]} ref={g=>{limbs.current[i+6]=g}}>
          <mesh geometry={piece('forearm'+sleeve+tone,()=>forearm(sleeve,skin,traditional))} material={cloth}/>
        </group>
      </group>
      <group position={[s*86,665,0]} rotation={[0,-s*.1,s*.046]} ref={g=>{limbs.current[i+2]=g}}>
        <mesh geometry={piece('thigh',trousers)} material={cloth}/>
        <group position={[0,-310,0]} ref={g=>{limbs.current[i+4]=g}}>
          <mesh geometry={piece('shin'+color,()=>shin(color))} material={cloth}/>
        </group>
      </group>
    </group>)}
  </group>
}
