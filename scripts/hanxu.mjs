import {BufferGeometry,Float32BufferAttribute,TorusGeometry,IcosahedronGeometry,TubeGeometry,CatmullRomCurve3,Vector3} from 'three'

export function hanxu({add,box,frame,white,wood,jade,stone},far=false){
 const gold='#d6a23e',trim='#436d68'
 function rod(points,r,color=jade){
   add(color,new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),points.length+1,r,5))
 }
 // Hip roof swept from the short ridge to four flared eaves.
 function roof(y,w,d,rise,ridge){
   for(let k=0;k<4;k++){
     const end=k%2,side=k<2?1:-1
     function point(u,t){
       const x=end?ridge+(w-ridge)*t:u*(ridge+(w-ridge)*t)
       const z=end?-u*d*t:d*t
       return [side*x,y+rise*(1-t)**1.85+.127*t**3*u**6,side*z]
     }
     const positions=[],indices=[]
     for(let i=0;i<=20;i++)for(let j=0;j<=8;j++){
       positions.push(...point(i/10-1,j/8))
       const a=i*9+j
       if(i&&j)indices.push(a-10,a-9,a,a-10,a,a-1)
     }
     const g=new BufferGeometry()
     g.setAttribute('position',new Float32BufferAttribute(positions,3))
     g.setIndex(indices);g.computeVertexNormals()
     const normals=g.attributes.normal
     for(let j=0;j<normals.count;j++){
       if(!normals.getX(j)&&!normals.getY(j)&&!normals.getZ(j))normals.setXYZ(j,0,1,0)
     }
     add(jade,g)
     const tiles=far?1:end?10:20
     for(let i=0;i<tiles;i++){
       const path=Array.from({length:7},(_,j)=>point(2*i/tiles-1,j/6))
       rod(path,i?.011:.024,i%2?trim:jade)
       if(!i){
         const [x,h,z]=path[6]
         rod([path[5],path[6],[x*1.06,h+.065,z*1.06],[x*1.05,h+.119,z*1.05]],.018)
       }
     }
     for(const [offset,color] of [[.023,wood],[.063,white]]){
       rod(Array.from({length:17},(_,i)=>{const [x,h,z]=point(i/8-1,1);return [x,h-offset,z]}),.027,color)
     }
   }
   box(jade,0,y+rise,0,2*ridge,.046,.048)
   for(const a of [-1,1])add(jade,new IcosahedronGeometry(.039,1).translate(a*ridge,y+rise+.042,0))
 }
 function fret(x,y,z,length,n,color){
   if(far)return box(color,x,y,z,length,.05,.02)
   const step=length/n
   for(let i=0;i<n;i++){
     const u=x-length/2+(i+.5)*step
     box(color,u,y,z,step*.7,.012,.018)
     for(const f of [-1,1]){
       box(color,u+f*step*.34,y+f*.019,z,.012,.048,.018)
       box(color,u+f*step*.17,y+f*.041,z,step*.42,.012,.018)
     }
   }
 }
 function screen(x,z,y,w,h,color,octagon){
   for(let i=0;i<=6;i++)box(color,x+w*(i/6-.5),y,z,.017,h,.019)
   for(let j=0;j<=4;j++)box(color,x,y+h*(j/4-.5),z,w,.016,.019)
   if(octagon&&!far)for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     const u=x+(i-1)*w/3,v=y+(j-.5)*h/2
     add(color,new TorusGeometry(w*.134,.009,4,8).rotateZ(Math.PI/8).translate(u,v,z))
   }
 }
 function pavilion(tall){
   const h=tall?1.93:1.18
   box(stone,0,.363,0,1.32,.087,1.28)
   for(const x of [-.49,.49])for(const z of [-.47,.47]){
     box(white,x,(h+.4)/2,z,.066,h-.4,.066)
     box(stone,x,.451,z,.091,.1,.091)
     box(white,x,h-.066,z,.117,.088,.11)
   }
   if(tall)box(stone,0,1.09,0,1.1,.185,1.09)
   for(let k=0;k<4;k++)frame(0,0,k*Math.PI/2,()=>{
     box(white,0,h-.068,.47,1.14,.073,.077)
     if(tall)screen(0,.47,1.52,.925,.69,wood,true)
     else {
       if(!far)for(const x of [-.29,0,.29])for(const f of [-1,1])
         add(gold,new TorusGeometry(.036,.007,4,12).translate(x+f*.019,h-.13,.47))
       box(white,0,h-.182,.47,1,.031,.046)
       fret(0,h-.239,.47,.92,8,gold)
     }
   })
   if(!tall)screen(0,.465,.706,.54,.59,white,false)
   else screen(0,-.47,.701,.91,.61,wood,true)
   box(white,0,h-.02,0,1.23,.038,1.22)
   roof(h,.747,.72,.315,.169)
 }
 frame(-1.38,.48,0,()=>pavilion(false))
 frame(1.54,-.26,0,()=>pavilion(true))
 function walk(length,n,lattice){
   box(stone,0,.371,0,length,.069,.63)
   box(white,0,1.008,0,length,.061,.69)
   for(const f of [-1,1]){
     const z=f*.274
     for(let j=0;j<=n;j++)box(white,length*(j/n-.5),.706,z,.047,.62,.047)
     fret(0,.935,z,length,n*4,gold)
     box(stone,0,.523,z,length,.024,.071)
     fret(0,.462,z,length,n*3,wood)
   }
   if(lattice)screen(0,-.27,.715,length,.54,white,false)
   roof(1.055,length/2+.025,.381,.155,length/2-.13)
 }
 frame(-.055,.48,0,()=>walk(1.65,5,false))
 frame(.94,.103,.91,()=>walk(.99,3,true))
 // Waterside terrace on piles. Leave the bridge entrance open.
 box(stone,-1.38,.363,1.103,1.52,.081,.334)
 for(let j=0;j<=6;j++){
   const x=-2.115+j*.245
   box(stone,x,.484,1.222,.037,.255,.037)
   if(j%2===0)box(stone,x,.185,1.185,.085,.33,.092)
 }
 box(stone,-1.38,.576,1.222,1.51,.031,.036)
 for(let j=0;j<3;j++)box(stone,-1.398,.354+j*.01,-.177+j*.05,.51,.031,.081)
 for(let i=0;i<6;i++)add('#89a861',new IcosahedronGeometry(.137,1).translate(-.71+.266*i,.464,.91))
}
