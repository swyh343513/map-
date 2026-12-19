import {CatmullRomCurve3,Vector3} from 'three'
import {insidePolygon,waters} from './campusLayout.ts'

export const flight={size:.21,beat:13,glide:.72,spacing:.46,nightCutoff:.91,far:174,
  routes:[
    {lake:1,count:4,speed:2.2,period:32,start:3,path:[[-41,6,-56],[-38,3,-52],[-36,.67,-48],[-32,.36,-47],[-30,.62,-49],[-32,2,-51],[-37,5,-53],[-40,7,-59]]},
    {lake:1,count:4,speed:2.45,period:32,start:20,path:[[-26,7,-63],[-27,4,-59],[-30,3.7,-57],[-35,3,-56],[-38,3.3,-52],[-37,6,-46]]},
    {lake:0,count:4,speed:2.3,period:30,start:5,path:[[14,6,10],[20,3,11],[25,.63,11],[31,.36,12],[36,.54,12],[41,2,10],[46,5,9],[52,7,7]]},
    {lake:0,count:5,speed:2.55,period:30,start:20,path:[[68,7,-15],[64,4,-10],[63,1,-5],[65,.56,-1],[63,1,2],[58,3,4],[51,6,4]]}
  ]
}
// Cache arc-length samples and lift the complete formation near shore.
export const tracks=flight.routes.map(r=>{
 const curve=new CatmullRomCurve3(r.path.map(p=>new Vector3(...p)))
 const samples=curve.getSpacedPoints(160)
 for(let i=0;i<samples.length;i++){
   const p=samples[i]
   if(!insidePolygon(p.x,p.z,waters[r.lake])){
     for(let j=Math.max(0,i-32);j<=Math.min(160,i+32);j++){
       samples[j].y=Math.max(samples[j].y,5.7*Math.exp(-((i-j)**2)/260))
     }
   }
 }
 return {...r,samples,duration:curve.getLength()/r.speed}
})
