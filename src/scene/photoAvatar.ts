import {detectAllFaces,nets,tf,TinyFaceDetectorOptions} from '@vladmandic/face-api'
import detector from '@vladmandic/face-api/model/tiny_face_detector_model.bin?inline'
import detectorInfo from '@vladmandic/face-api/model/tiny_face_detector_model-weights_manifest.json'
import landmarks from '@vladmandic/face-api/model/face_landmark_68_tiny_model.bin?inline'
import landmarkInfo from '@vladmandic/face-api/model/face_landmark_68_tiny_model-weights_manifest.json'

// Inline both weight files so the identical code also runs from file://.
function weights(data:string, manifest:typeof detectorInfo) {
  const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))
  return tf.io.decodeWeights(bytes.buffer,manifest[0].weights as Parameters<typeof tf.io.decodeWeights>[1])
}
async function init(){
  // The bundled build exposes backend selection but omits it from its typings.
  if('setBackend' in tf&&typeof tf.setBackend==='function')await tf.setBackend('cpu')
  nets.tinyFaceDetector.loadFromWeightMap(weights(detector,detectorInfo))
  nets.faceLandmark68TinyNet.loadFromWeightMap(weights(landmarks,landmarkInfo))
}
let ready:Promise<void>|undefined

type Point={x:number;y:number}
function deriveStyle(points:Point[],image:ImageData){
  const p=(i:number)=>points[i]
  const span=(a:number,b:number)=>Math.hypot(p(a).x-p(b).x,p(a).y-p(b).y)
  const width=span(0,16)
  if(width<72||Math.abs(span(0,30)-span(30,16))>width*.45||
     Math.abs(p(36).y-p(45).y)>width*.26)
    throw Error('请使用更近的正脸照，保持双眼水平、下巴完整。')
  const tier=(x:number,a:number,b:number)=>x<a?0:x>b?2:1
  const jaw=tier(span(4,12)/span(27,8),.88,1.02)
  const eyes=tier((span(37,41)+span(44,46))/(span(36,39)+span(42,45)),.275,.365)
  const gap=tier(span(39,42)/width,.19,.23)
  const mouth=tier(span(48,54)/width,.34,.405)
  const brow=tier((span(19,37)+span(24,44))/(2*width),.105,.14)

  // Sample small patches relative to the eye line, using medians to limit
  // the influence of stray highlights, glasses and individual pixels.
  const {data,width:w,height:h}=image
  const sample=(x:number,y:number)=>{
    const pixels:number[][]=[]
    const radius=Math.round(width*.035)
    for(let j=Math.round(y)-radius;j<=y+radius;j+=2){
      for(let i=Math.round(x)-radius;i<=x+radius;i+=2){
        if(i<0||j<0||i>=w||j>=h)continue
        const k=(j*w+i)*4
        pixels.push([data[k],data[k+1],data[k+2]])
      }
    }
    return pixels.sort((a,b)=>a[1]-b[1])[pixels.length>>1]
  }
  const light=([r,g,b]:number[])=>.3*r+.6*g+.1*b
  const cheeks=[36,45].map(i=>sample(p(i).x,p(i).y+width*.14)).filter(Boolean)
  if(!cheeks.length)throw Error('请确保脸部完整入镜。')
  const tone=cheeks.reduce((n,c)=>n+light(c),0)/cheeks.length
  const skin=[208,166,128,90].filter(t=>tone<t).length
  const cx=p(27).x, top=p(27).y
  const roots=[-.29,0,.29].map(dx=>sample(cx+width*dx,top-width*.38)).filter(Boolean)
  const hair=roots.sort((a,b)=>light(a)-light(b))[0]
  let color=0,style=0
  if(hair){
    const [r,g,b]=hair
    const lum=light(hair)
    color=lum<59?0:b>r+15?5:r>g+43&&g<b+26?2:lum>148?(r>b+26?3:4):1
    const matches=(x:number,y:number)=>{
      const c=sample(cx+width*x,top+width*y)
      return c&&Math.abs(light(c)-lum)<32&&light(c)<tone*.82
    }
    if(matches(-.52,.53)&&matches(.52,.53))style=2
    else if(matches(0,-.14))style=1
  }
  return [skin,color,jaw,eyes,gap,mouth,brow,style].join('')
}

export async function photoAvatar(file:File) {
  const image=await createImageBitmap(file).catch(()=>{throw Error('照片无法打开，请换一张 JPG、PNG 或 WebP。')})
  const canvas=document.createElement('canvas')
  try {
    const scale=Math.min(1,960/Math.max(image.width,image.height))
    canvas.width=Math.max(1,Math.round(image.width*scale))
    canvas.height=Math.max(1,Math.round(image.height*scale))
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    image.close()
    const faces=await (async()=>{
      try {
        await (ready??=init())
        return await detectAllFaces(canvas,new TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.48})).withFaceLandmarks(true)
      }catch{
        ready=undefined
        throw Error('本机分析暂时不可用，请重试或手动调整。')
      }
    })()
    if(!faces.length)throw Error('没有找到清晰的脸，请换一张光线充足的正脸照。')
    if(faces.length>1)throw Error('检测到多人，请裁剪后只保留一张脸。')
    return deriveStyle(faces[0].landmarks.positions,ctx.getImageData(0,0,canvas.width,canvas.height))
  }finally{
    image.close()
    canvas.width=canvas.height=0
  }
}
