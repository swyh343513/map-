import { createServer } from 'node:http'
import { createReadStream, readdirSync, statSync } from 'node:fs'
import { extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { networkInterfaces } from 'node:os'
import { attachLive } from './live.mjs'

const base=fileURLToPath(new URL('../dist/',import.meta.url))
const files=new Map()
for(const path of readdirSync(base,{recursive:true})){
  const file=join(base,path)
  if(statSync(file).isFile())files.set('/'+path.split(sep).join('/'),file)
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg',
  '.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.woff2':'font/woff2'}
const server=createServer((req,res)=>{
  let path
  try{path=decodeURIComponent(req.url.split('?')[0])}catch{return res.writeHead(400).end()}
  const file=files.get(path==='/'?'/index.html':path)
  if(!file)return res.writeHead(404).end()
  res.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream')
  res.setHeader('X-Content-Type-Options','nosniff')
  createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
attachLive(server)
server.on('upgrade',(req,socket)=>{if(req.url!=='/campus-live')socket.destroy()})
const lan=process.argv.includes('--lan')
const port=Number(process.env.PORT??4173)
server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log(`CampusVerse  http://127.0.0.1:${port}/#/map`)
  if(lan)for(const nic of Object.values(networkInterfaces()).flat()){
    if(nic?.family==='IPv4'&&!nic.internal)console.log(`LAN  http://${nic.address}:${port}/#/map`)
  }
})
