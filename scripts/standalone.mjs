import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'

// Use the same HTML entry as the web build. Embed only assets used by the app.
const destination=process.argv[2] ?? 'standalone/CampusVerse.html'
const resources=new Map()
for(const path of ['models/library.glb','models/northLibrary.glb','models/teaching8.glb','models/teaching9.glb','models/lide.glb','models/hanxu.glb','models/hanxuFar.glb','fonts/helvetiker_regular.typeface.json','music/二次元空间 - 太空漫步.mp3','music/Christina Kuong-Forest Mixtape(1).mp3']){
  const mime=path.endsWith('.glb')?'model/gltf-binary':path.endsWith('.mp3')?'audio/mpeg':'application/json'
  const data=await readFile('public/'+path)
  resources.set('`${import.meta.env.BASE_URL}'+path+'`',JSON.stringify(`data:${mime};base64,${data.toString('base64')}`))
}
const embeddedLayout=JSON.parse(await readFile('public/campus-layout.json','utf8'))
const {output}=await build({
  configLoader:'native',
  plugins:[{
    name:'campus-offline-assets', enforce:'pre',
    transform(code,id){
      if(!id.endsWith('.tsx'))return
      for(const [from,to] of resources){
        if(code.includes(from)){ code=code.replaceAll(from,to); resources.delete(from) }
      }
      return code
    },
  }],
  build:{assetsInlineLimit:(file)=>file.endsWith(".woff2") || file.endsWith(".webp") ? true : undefined,write:false,cssCodeSplit:false,modulePreload:false,rollupOptions:{output:{inlineDynamicImports:true}}},
})
if(resources.size)throw new Error('Missing embedded asset references: '+[...resources.keys()])
const entry=output.find(f=>f.type==='chunk'&&f.isEntry)
const css=output.find(f=>f.fileName.endsWith('.css'))
const html=output.find(f=>f.fileName==='index.html')
if(output.length!==3||!entry||!css||!html)throw new Error('Unexpected standalone build output')
const kitten=await readFile('public/images/campus-kitten.png')
const notices=await Promise.all(['MaShanZheng','ZCOOLXiaoWei','ZCOOLKuaiLe','LXGWWenKai'].map(font =>
  readFile(`public/fonts/${font}-OFL.txt`,'utf8')))
const bundled=entry.code.replaceAll('./images/campus-kitten.png','data:image/png;base64,'+kitten.toString('base64'))
const script=`if(!location.hash) location.hash='/map';\nwindow.campusLayout=${JSON.stringify(embeddedLayout)};\n${bundled}`
const page=String(html.source)
  .replace('</head>',()=>`<!-- Display fonts: ${notices.join('\n')} -->\n</head>`)
  .replace(/<link rel="stylesheet"[^>]*>/,()=>`<style>${css.source}</style>`)
  .replace(/<script type="module"[^>]*><\/script>/,()=>`<script type="module">${script.replace(/<\/script/gi,'<\\/script')}</script>`)
if(!page.includes('window.campusLayout=') || page.includes('./assets/'))throw new Error('Standalone entry still uses external files')
await mkdir(dirname(destination),{recursive:true})
await writeFile(destination,page)
console.log('Standalone:',destination)
