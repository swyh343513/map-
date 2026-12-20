import {useEffect,useMemo,type RefObject} from 'react'
import {defaultAvatar,hairTones,skinTones,validAvatar} from './avatarProfile'
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute,
  Group, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3,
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
  if(cut===3){
    const root=cap?1485:1535
    p.oval(dark,[0,root,157],[64,55,55])
    p.oval('#4171b7',[0,root+4,193],[58,52,29])
    for(const s of sides){
      p.strand(brown,[[0,root,207],[s*32,root+3,256],[s*40,1350,287],[s*16+22,1180,282]],46,2,16)
      p.strand(light,[[s*11,root+19,218],[s*54,1446,283],[s*26+19,1258,304]],16,1,14)
      p.strand(dark,[[s*117,1440,-69],[s*132,1383,-74],[s*118,1303,-93]],14,1)
    }
  }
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

const white='#f7fbff'

function campusTop(color:string,style:number){
  const p=new Part()
  const dark='#'+new Color(color).multiplyScalar(.56).getHexString()
  p.profile(color,[[687,148,96],[702,170,110],[753,187,122],[840,179,115],
    [1000,195,125],[1080,211,121],[1127,212,97],[1160,182,84],[1193,88,73],[1195,65,60]],32)
  p.profile(dark,[[685,151,104],[695,170,112],[730,179,119]])
  if(style===3){
    // A white yoke and a standing zip collar on the campus track jacket.
    p.profile(white,[[971,198,130],[1000,201,130],[1080,217,127],[1127,218,102],[1160,187,90],[1196,89,76]],32)
    p.profile(white,[[943,195,128],[955,196,128]],32)
    p.profile(color,[[1162,111,96],[1219,94,80],[1223,66,62]])
    p.profile(white,[[1204,102,88],[1212,100,86]])
    p.strand(ink,[[0,692,-114],[0,750,-123],[0,854,-116],[0,1000,-131],[0,1080,-129],[0,1175,-97],[0,1220,-83]],5,5,24)
    p.oval('#aebcd0',[0,1143,-115],[8,18,5])
    for(const s of sides)p.strand(white,[[s*80,774,-109],[s*142,857,-74]],6)
    p.oval(color,[84,1051,-119],[29,29,6])
    p.oval(white,[84,1051,-124],[21,21,3])
    p.strand(color,[[69,1057,-128],[84,1045,-129],[99,1057,-128]],4)
  }else if(style===4){
    // Layer the hood behind the neck, with a pouch and drawstrings in front.
    p.oval(dark,[0,1160,73],[169,73,94],28)
    p.oval(color,[0,1142,95],[158,87,93],28)
    p.profile(color,[[782,107,13,-109],[799,130,22,-102],[857,90,28,-104],[913,74,20,-111],[918,1,1,-117]])
    for(const s of sides){
      p.strand(color,[[s*128,1180,69],[s*102,1198,-27],[s*63,1165,-89],[0,1133,-111]],33,18,16)
      p.strand(white,[[s*52,1151,-119],[s*50,1091,-132],[s*58,1015+s*13,-132]],5)
      p.oval(ink,[s*58,1016+s*13,-132],[6,13,5])
      p.strand(dark,[[s*117,807,-122],[s*82,867,-125]],5)
    }
  }else{
    // Folded shirt collar and a double-knit V neck.
    p.profile(white,[[1030,1,1,-127],[1110,67,19,-102],[1173,96,48,-54],[1215,73,62,-15],[1218,60,60]])
    for(const s of sides){
      p.strand(dark,[[s*96,1178,-67],[s*75,1129,-99],[0,1019,-128]],14)
      p.strand(white,[[s*96,1178,-81],[s*75,1129,-114],[0,1019,-142]],5)
      p.profile(white,[[1100,1,1,-126,s*59],[1150,33,12,-110,s*50],[1191,35,20,-75,s*51],[1211,16,13,-57,s*57]])
    }
    p.profile(white,[[664,152,104],[690,168,110]])
    p.profile(white,[[706,175,116],[716,178,118]])
    p.oval(dark,[0,1117,-123],[5,5,4])
  }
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
  }
  p.strand(cream,[[77,1077,-114],[96,1034,-113],[114,1077,-103]],7)
  return p.finish()
}

function backpack(){
  const p=new Part()
  for(const s of sides){
    p.strand(ink,[[s*126,1035,135],[s*148,1166,44],[s*145,1165,-58],
      [s*151,1066,-98],[s*155,902,-73],[s*138,820,82]],21,17,22)
    p.strand('#566681',[[s*151,1088,-119],[s*152,1030,-115],[s*153,973,-108]],8)
  }
  // Backpack with a reinforced base, front pocket and zipper pulls.
  p.strand(ink,[[-46,1101,141],[0,1164,141],[46,1101,141]],12)
  p.profile('#354563',[[726,1,1,157],[733,112,56,157],[756,149,81,157],
    [836,154,87,157],[1047,148,78,145],[1108,122,57,139],[1130,62,41,139],[1134,1,1,139]],32)
  p.profile(ink,[[721,1,1,166],[730,124,64,166],[750,150,84,164],[786,154,88,162]])
  p.profile('#506284',[[768,88,24,230],[793,116,42,226],[895,116,42,223],
    [921,93,31,219],[925,1,1,219]],24)
  p.strand(ink,[[-108,878,238],[0,884,266],[108,878,238]],7)
  p.strand(gold,[[73,884,258],[79,847,267]],7)
  // Water bottle in the side pocket.
  p.profile('#b3ddda',[[797,31,31,151,151],[959,31,31,151,151],[976,20,20,151,151]])
  p.profile(white,[[973,22,22,151,151],[997,23,23,151,151],[999,1,1,151,151]])
  p.profile(ink,[[779,18,20,151,149],[813,40,45,151,149],[896,41,44,151,149]])
  return p.finish()
}

// A generic campus pass with no names, numbers or user photos.
function passStrap(){
  const p=new Part()
  for(const s of sides){
    p.strand('#254e87',[[s*94,1184,-50],[s*87,1133,-111],[s*53,1030,-145],[0,888,-147]],7)
  }
  p.oval('#b4c9da',[0,884,-147],[11,18,6])
  return p.finish()
}

function studentPrint(card:boolean){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=card?320:160
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=card?'#f4fcff':'#203450'
  ctx.beginPath()
  ctx.roundRect(0,0,512,canvas.height,28)
  ctx.fill()
  ctx.fillStyle=card?'#2562a2':'#fdf4df'
  ctx.textAlign='center'
  if(card){
    ctx.fillRect(0,25,512,76)
    ctx.fillRect(32,136,112,137)
    for(const y of [148,198,248])ctx.fillRect(175,y,285,15)
    ctx.fillStyle='white'
    ctx.font='bold 54px sans-serif'
    ctx.fillText('湖南科技大学',256,82)
  }else{
    ctx.font='bold 90px sans-serif'
    ctx.fillText('湖南科大',256,111)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return new MeshStandardMaterial({map,alphaTest:.5})
}

const passPlane=new PlaneGeometry(112,70), patchPlane=new PlaneGeometry(147,46)
let passPrint:MeshStandardMaterial|undefined,bagPrint:MeshStandardMaterial|undefined

function upperArm(color:string,style:number) {
  const p=new Part()
  const fabric=style===4?color:style>=3?white:cream
  p.profile(fabric,[[-282,1,1,8],[-268,44,48,8],[-244,61,67,8],
    [-219,68,73,8],[-176,66,73,7],[-62,74,83],[0,71,76],[39,57,62],[58,27,36],[61,1,1]])
  if(style<4){
    p.profile(color,[[-155,71,78,6],[-134,72,80,4]])
    p.profile(color,[[-125,73,81,4],[-114,74,81,3]])
  }
  if(style===3)p.profile(color,[[-220,69,75,8],[-174,70,76,7],[-163,68,76,6]])
  return p.finish()
}

function forearm(color:string,skin:string,style:number) {
  const p=new Part()
  const fabric=style===5?white:style>=3?color:cream
  p.profile(fabric,[[-394,46,51,-15],[-362,65,68,-7],[-280,63,69,6],
    [-221,68,73,8],[-186,56,61,8],[-161,1,1,8]])
  p.profile(style===5?white:color,[[-428,42,43,-24],[-415,53,56,-21],[-378,58,60,-9]])
  if(style!==5)p.profile(style===3?white:ink,[[-412,55,58,-20],[-402,57,59,-17]])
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
  const campus=style>=3
  const sleeveKey=`${style<3?0:style}-${color}`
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
    <mesh geometry={campus?piece('top'+look,()=>campusTop(color,style)):piece('jacket'+color,()=>jacket(color))} material={cloth}/>
    <mesh geometry={piece('bag',backpack)} material={cloth}/>
    <mesh geometry={patchPlane} material={bagPrint??=studentPrint(false)} position={[0,995,236]}/>
    {campus&&style!==4&&<>
      <mesh geometry={piece('lanyard',passStrap)} material={cloth}/>
      <mesh geometry={passPlane} material={passPrint??=studentPrint(true)} position={[0,842,-147]} rotation-y={Math.PI}/>
    </>}
    {sides.map((s,i)=><group key={s}>
      <group position={[s*210,1100,0]} ref={g=>{limbs.current[i]=g}}>
        <mesh geometry={piece('arm'+sleeveKey,()=>upperArm(color,style))} material={cloth}/>
        <group position={[0,-220,8]} ref={g=>{limbs.current[i+6]=g}}>
          <mesh geometry={piece('forearm'+sleeveKey+tone,()=>forearm(color,skin,style))} material={cloth}/>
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
