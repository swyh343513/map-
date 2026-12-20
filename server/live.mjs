import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'node:crypto'
import layout from '../public/campus-layout.json' with { type: 'json' }
import { lamps } from '../src/scene/planting.ts'
import {defaultAvatar,validAvatar} from '../src/scene/avatarProfile.ts'
import { buildWorld, chatRadius, distance, spawn, outfits, validLook, waveMs, actions, stamps, stampRadius } from '../src/scene/walk.ts'

const world=buildWorld(layout,lamps)
const limit=24
const clean=(value,max)=>typeof value==='string'
  ? Array.from(value.replace(/[\p{Cc}\p{Cf}]/gu,'').trim()).slice(0,max).join('') : ''

export function attachLive(server){
  const room=new WebSocketServer({noServer:true,maxPayload:2048})
  const members=new Map()
  let sequence=0
  function upgrade(req,socket,head){
    if(req.url!=='/campus-live')return
    const origin=req.headers.origin
    const allowed=process.env.CAMPUS_ORIGIN
    if(room.clients.size>=limit || (origin && !(allowed ? origin===allowed :
        [ `http://${req.headers.host}`, `https://${req.headers.host}` ].includes(origin)))){
      socket.destroy()
      return
    }
    room.handleUpgrade(req,socket,head,ws=>room.emit('connection',ws))
  }
  server.on('upgrade',upgrade)
  function send(ws,packet){
    if(ws.readyState!==WebSocket.OPEN)return
    if(ws.bufferedAmount>128*1024)return ws.terminate()
    ws.send(packet)
  }
  function publish(){
    const packet=JSON.stringify({type:'players',players:Array.from(members.values(),m=>m.player)})
    for(const ws of members.keys())send(ws,packet)
  }
  // Both browsers must still hold their respective halves of a friendship.
  function linked(a,b){
    return [...a.contacts].find(key=>b.contacts.has((key[0]==='a'?'b':'a')+key.slice(1)))
  }
  function syncFriends(){
    for(const [socket,member] of members){
      const online=[]
      for(const other of members.values()){
        if(other===member)continue
        const key=linked(member,other)
        if(key)online.push({key,id:other.player.id})
      }
      send(socket,JSON.stringify({type:'friends',online}))
    }
  }
  function freeSpot(){
    for(let i=0;i<limit;i++){
      const pos=spawn(i)
      if(world.walkable(pos.x,pos.z)&&![...members.values()].some(m=>distance(m.player,pos)<.7))return pos
    }
    return spawn(0)
  }
  room.on('connection',ws=>{
    const joined=setTimeout(()=>ws.close(1008),8000)
    let lastPong=Date.now(),count=0,windowStart=lastPong
    ws.on('pong',()=>{lastPong=Date.now()})
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{
      clearTimeout(joined)
      if(members.delete(ws)){publish();syncFriends()}
    })
    ws.on('message',(raw,binary)=>{
      const now=Date.now()
      if(now-windowStart>=1000){windowStart=now;count=0}
      if(binary||++count>50)return ws.close(1008)
      let msg
      try{msg=JSON.parse(raw.toString())}catch{return}
      const member=members.get(ws)
      if(!member){
        if(msg?.type!=='join')return
        clearTimeout(joined)
        const id=++sequence
        const look=validLook(msg.look)?msg.look:id%outfits.length
        const avatar=validAvatar(msg.avatar)?msg.avatar:defaultAvatar
        const player={id,name:clean(msg.name,12)||'同学',look,avatar,bike:false,seat:null,...freeSpot()}
        const contacts=new Set(Array.isArray(msg.contacts)?msg.contacts.slice(0,32).filter(k=>typeof k==='string'&&/^[ab][0-9a-f-]{36}$/.test(k)):[])
        members.set(ws,{player,contacts,requests:new Map(),lastInvite:0,lastChat:0,lastHome:0,lastWave:0,alive:()=>Date.now()-lastPong<35000})
        send(ws,JSON.stringify({type:'welcome',player}))
        publish()
        syncFriends()
      }else if(msg?.type==='move'){
        const {right,forward,yaw,run}=msg
        if(![right,forward,yaw].every(Number.isFinite)||Math.abs(right)>1||Math.abs(forward)>1||Math.abs(yaw)>Math.PI+.01)return
        member.motion={right,forward,yaw,run:run===true}
        member.until=now+550
      }else if(msg?.type==='home'&&now-member.lastHome>1500){
        member.lastHome=now
        member.motion=null
        Object.assign(member.player,freeSpot(),{seat:null,bike:false})
        publish()
      }else if(msg?.type==='bike'||msg?.type==='sit'){
        member.motion=null
        if(msg.type==='bike'){
          member.player.seat=null
          member.player.bike=!member.player.bike
        }else if(!world.sit(member.player,[...members.values()].map(m=>m.player))){
          return send(ws,JSON.stringify({type:'tip',text:'附近没有空座，请走近另一张长椅'}))
        }
        publish()
      }else if(msg?.type==='stamp'){
        const spot=Number.isInteger(msg.index)&&stamps[msg.index]
        if(spot&&distance(spot,member.player)<=stampRadius)send(ws,JSON.stringify({type:'stamped',index:msg.index}))
        else send(ws,JSON.stringify({type:'tip',text:'再靠近一点就能打卡了'}))
      }else if(msg?.type==='removeFriend'){
        if(!member.contacts.delete(msg.key))return
        const opposite=(msg.key[0]==='a'?'b':'a')+msg.key.slice(1)
        for(const [peer,other] of members){
          if(other.contacts.delete(opposite))send(peer,JSON.stringify({type:'removed',key:opposite}))
        }
        syncFriends()
      }else if(msg?.type==='invite'||msg?.type==='answer'){
        const target=[...members].find(([peer,m])=>peer!==ws&&m.player.id===msg.to)
        const kind=msg.kind
        const tip=text=>send(ws,JSON.stringify({type:'tip',text}))
        if(!target||!['friend','photo'].includes(kind))return
        const [peer,other]=target
        const id=member.player.id
        if(distance(member.player,other.player)>chatRadius)return tip('对方已离开附近')
        if(kind==='friend'&&(linked(member,other)||Math.max(member.contacts.size,other.contacts.size)>=32))return tip('已经是好友或好友列表已满')
        if(msg.type==='invite'){
          if(now-member.lastInvite<1500)return tip('请稍后再邀请')
          member.lastInvite=now
          other.requests.set(`${kind}:${id}`,now+30000)
          send(peer,JSON.stringify({type:'invite',kind,id}))
          return tip('邀请已发出，等待对方回应')
        }
        const key=`${kind}:${msg.to}`
        const expiry=member.requests.get(key)
        member.requests.delete(key)
        if(!expiry||expiry<now)return tip('邀请已过期')
        if(msg.accept!==true)return send(peer,JSON.stringify({type:'tip',text:'对方婉拒了邀请'}))
        other.requests.delete(`${kind}:${id}`)
        if(kind==='photo'){
          const shot=JSON.stringify({type:'photo',pair:[other.player,member.player],yaw:other.player.yaw})
          send(peer,shot);send(ws,shot)
        }else{
          const link=randomUUID()
          member.contacts.add('a'+link)
          other.contacts.add('b'+link)
          send(ws,JSON.stringify({type:'added',key:'a'+link,name:other.player.name}))
          send(peer,JSON.stringify({type:'added',key:'b'+link,name:member.player.name}))
          syncFriends()
        }
      }else if(msg?.type==='outfit'&&validLook(msg.look)){
        const avatar=validAvatar(msg.avatar)?msg.avatar:member.player.avatar
        if(member.player.look===msg.look&&member.player.avatar===avatar)return
        member.player.avatar=avatar
        member.player.look=msg.look
        publish()
      }else if((msg?.type==='wave'||msg?.type==='action')&&now-member.lastWave>=waveMs){
        const action=msg.type==='wave'?'wave':msg.action
        if(typeof action!=='string'||!Object.hasOwn(actions,action))return
        member.lastWave=now
        const packet=JSON.stringify({type:msg.type,id:member.player.id,action})
        for(const [peer,other] of members){
          if(distance(member.player,other.player)<=chatRadius)send(peer,packet)
        }
      }else if(msg?.type==='chat'||msg?.type==='direct'){
        const text=clean(msg.text,120)
        if(!text)return
        const {id,name}=member.player
        const notice=text=>send(ws,JSON.stringify({type:'notice',text}))
        if(now-member.lastChat<800)return notice('发得太快了，请稍后再试')
        // Direct messages have a separate packet type and never fall through to broadcast.
        if(msg.type==='direct'){
          const target=[...members].find(([peer,m])=>peer!==ws && m.player.id===msg.to)
          if(!target||target[0].readyState!==WebSocket.OPEN||(distance(member.player,target[1].player)>chatRadius&&!linked(member,target[1]))){
            return notice('对方已离开附近，私信未发送')
          }
          member.lastChat=now
          const packet=JSON.stringify({type:'direct',id,name,text,to:msg.to})
          send(target[0],packet)
          send(ws,packet)
          return
        }
        if('to' in msg)return
        member.lastChat=now
        const packet=JSON.stringify({type:'chat',id,name,text})
        for(const [peer,other] of members){
          if(distance(member.player,other.player)<=chatRadius)send(peer,packet)
        }
      }
    })
  })
  // Only accept movement intent. Position, speed and chat recipients are decided here.
  const tick=setInterval(()=>{
    let changed=false
    for(const m of members.values()){
      if(!m.motion||Date.now()>m.until)continue
      const {x,z,yaw}=m.player
      world.move(m.player,m.motion,.05)
      if(x!==m.player.x||z!==m.player.z||yaw!==m.player.yaw)changed=true
    }
    if(changed)publish()
  },50)
  const heartbeat=setInterval(()=>{
    for(const [ws,m] of members){
      for(const [key,expires] of m.requests)if(expires<Date.now())m.requests.delete(key)
      m.alive()?ws.ping():ws.terminate()
    }
  },15000)
  const dispose=()=>{
    clearInterval(tick)
    clearInterval(heartbeat)
    server.off('upgrade',upgrade)
    for(const ws of room.clients)ws.terminate()
    room.close()
  }
  server.once('close',dispose)
  return room
}
