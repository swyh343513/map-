import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import layout from '../public/campus-layout.json' with {type:'json'}
import {attachLive} from '../server/live.mjs'
import {buildWorld,chatRadius,distance,spawn,stamps,outfitColor} from '../src/scene/walk.ts'
import {lamps} from '../src/scene/planting.ts'

const world=buildWorld(layout,lamps)
for(const p of [...world.seats,...stamps])assert.ok(world.walkable(p.x,p.z))
const rider={...spawn(0),bike:true}
world.move(rider,{right:1,forward:0,run:true,yaw:0},.05)
assert.equal(distance(rider,spawn(0)),.5)
for(let i=0;i<24;i++)assert.ok(world.walkable(spawn(i).x,spawn(i).z))
assert.ok(!world.walkable(33.2,1),'立德楼')
assert.ok(!world.walkable(33,12),'月湖')
assert.ok(!world.walkable(999,999),'边界')
const start=spawn(0)
const p={...start}
world.move(p,{right:1,forward:1,run:true,yaw:0},.05)
assert.ok(Math.abs(distance(p,start)-.24)<1e-6)

const server=createServer()
attachLive(server)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const clients=[]
async function wait(check){
  for(let i=0;i<300;i++){
    if(check())return
    await delay(20)
  }
  assert.fail(`Timed out: ${check}`)
}
async function join(name,look,contacts=[],avatar){
  const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/campus-live`)
  const client={ws,send:data=>ws.send(JSON.stringify(data)),players:[],messages:[],direct:[],waves:[],notices:[]}
  client.events=[]
  clients.push(client)
  ws.on('message',data=>{
    const msg=JSON.parse(data.toString())
    if(msg.type!=='players')client.events.push(msg)
    if(msg.type==='players')client.players=msg.players
    if(msg.type==='welcome')client.me=msg.player
    if(msg.type==='chat')client.messages.push(msg)
    if(msg.type==='direct')client.direct.push(msg)
    if(msg.type==='wave')client.waves.push(msg.id)
    if(msg.type==='notice')client.notices.push(msg.text)
  })
  await once(ws,'open')
  client.send({type:'join',name,look,contacts,avatar})
  await wait(()=>client.me)
  return client
}
try{
  const a=await join('小林',1,[],'21202112'),b=await join('小周',1,[],{invalid:true})
  await wait(()=>a.players.length===2&&b.players.length===2)
  assert.equal(b.players[0].avatar,'21202112')
  assert.equal(a.players[1].avatar,'10111110')
  a.send({type:'outfit',look:1,avatar:'15020121'})
  await wait(()=>b.players[0].avatar==='15020121')
  a.send({type:'outfit',look:2,avatar:'99999999'})
  await wait(()=>b.players[0].look===2)
  assert.equal(b.players[0].avatar,'15020121')
  assert.notEqual(a.me.id,b.me.id)
  assert.equal(outfitColor(18),'#2161bb')
  assert.ok(distance(a.me,b.me)>.6)
  a.send({type:'chat',text:'你好！',id:b.me.id})
  await wait(()=>b.messages.length===1)
  assert.equal(b.messages[0].id,a.me.id)
  const c=await join('小星',8)
  await wait(()=>b.players.length===3)
  assert.equal(b.players.find(p=>p.id===c.me.id).look,8)
  c.send({type:'outfit',look:16})
  c.send({type:'outfit',look:99})
  c.send({type:'wave'})
  c.send({type:'wave'})
  c.send({type:'direct',to:a.me.id,text:'一起去月湖？'})
  await wait(()=>a.direct.length===1&&c.direct.length===1&&b.waves.length===1)
  assert.equal(a.direct[0].id,c.me.id)
  assert.equal(a.direct[0].to,a.me.id)
  assert.deepEqual(a.direct,c.direct)
  assert.deepEqual(b.waves,[c.me.id])
  assert.equal(b.players.find(p=>p.id===c.me.id).look,16)
  const run=()=>a.send({type:'move',right:-1,forward:0,run:true,yaw:0})
  run()
  const timer=setInterval(run,180)
  try{await wait(()=>b.players.slice(1).every(p=>distance(b.players[0],p)>chatRadius+.2))}
  finally{clearInterval(timer)}
  c.send({type:'direct',to:a.me.id,text:'远处私信'})
  c.send({type:'wave'})
  await wait(()=>c.notices.length===1&&b.waves.length===2)
  assert.equal(a.waves.length,1)
  assert.equal(a.direct.length,1)
  assert.equal(b.direct.length,0)
  a.send({type:'chat',text:'远处消息'})
  await wait(()=>a.messages.length===2)
  a.send({type:'home'})
  await wait(()=>distance(...b.players)<3)
  assert.equal(b.messages.length,1)
  b.send({type:'chat',text:'欢迎回来'})
  await wait(()=>a.messages.at(-1)?.text==='欢迎回来')
  c.ws.close()
  await wait(()=>a.players.length===2)
  b.ws.close()
  await wait(()=>a.players.length===1)
  const d=await join('小乔'),e=await join('小吴')
  assert.equal(d.me.look,18)
  d.send({type:'outfit',look:32,avatar:'10111113'})
  await wait(()=>a.players[1]?.avatar==='10111113')
  assert.equal(a.players[1].look,32)
  const received=(client,type)=>client.events.findLast(m=>m.type===type)
  a.send({type:'stamp',index:0})
  a.send({type:'stamp',index:5})
  await wait(()=>received(a,'stamped')&&received(a,'tip'))
  assert.equal(received(a,'stamped').index,0)
  a.send({type:'bike'})
  await wait(()=>d.players[0].bike)
  a.send({type:'sit'})
  await wait(()=>a.players[0].seat===0)
  d.send({type:'sit'})
  await wait(()=>a.players[1].seat===1)
  e.send({type:'sit'})
  await wait(()=>received(e,'tip'))
  assert.equal(e.players[2].seat,null)
  assert.equal(a.players[0].bike,false)
  d.send({type:'action',action:'dance'})
  await wait(()=>received(a,'action')?.action==='dance')
  a.send({type:'invite',kind:'friend',to:d.me.id})
  await wait(()=>received(d,'invite'))
  d.send({type:'answer',kind:'friend',to:a.me.id,accept:true})
  await wait(()=>received(a,'friends').online.length===1&&received(d,'added'))
  const saved=received(d,'added').key
  assert.equal(received(e,'friends').online.length,0)
  d.send({type:'invite',kind:'photo',to:a.me.id})
  await wait(()=>received(a,'invite')?.kind==='photo')
  a.send({type:'answer',kind:'photo',to:d.me.id,accept:false})
  await wait(()=>received(d,'tip'))
  assert.equal(received(d,'photo'),undefined)
  e.send({type:'invite',kind:'photo',to:a.me.id})
  await wait(()=>received(a,'invite')?.id===e.me.id)
  a.send({type:'answer',kind:'photo',to:e.me.id,accept:true})
  await wait(()=>received(a,'photo')&&received(e,'photo'))
  assert.deepEqual(received(a,'photo').pair.map(p=>p.id),[e.me.id,a.me.id])
  assert.equal(received(e,'photo').pair[1].avatar,'15020121')
  assert.equal(received(d,'photo'),undefined)
  d.ws.close()
  await wait(()=>received(a,'friends').online.length===0)
  const restored=await join('小乔',2,[saved])
  await wait(()=>received(a,'friends').online[0]?.id===restored.me.id)
  const ride=()=>restored.send({type:'move',right:-1,forward:0,run:true,yaw:0})
  restored.send({type:'bike'})
  ride()
  const cycling=setInterval(ride,180)
  try{await wait(()=>distance(a.players[0],a.players.at(-1))>chatRadius+1)}
  finally{clearInterval(cycling)}
  restored.send({type:'direct',to:a.me.id,text:'远程好友消息'})
  await wait(()=>a.direct.at(-1)?.text==='远程好友消息')
  assert.equal(e.direct.length,0)
  restored.send({type:'removeFriend',key:saved})
  await wait(()=>received(a,'removed'))
  assert.equal(received(a,'removed').key,received(a,'added').key)
  a.send({type:'direct',to:restored.me.id,text:'解除后不可远程发送'})
  await wait(()=>a.notices.length>0)
  assert.equal(restored.direct.length,1)
  console.log('PASS campus movement, chat scope, actions, bike, seats, stamps, mutual friends, reconnect and consent for photos')
}finally{
  clients.forEach(c=>c.ws.terminate())
  server.close()
}
