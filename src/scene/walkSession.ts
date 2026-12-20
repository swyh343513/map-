import { useSyncExternalStore } from 'react'
import {defaultAvatar,validAvatar} from './avatarProfile'
import { buildWorld, chatRadius, distance, spawn, validLook, waveMs, defaultLook, type Motion, type Player } from './walk'
import type { MapLayout } from './EditableGroup'
import type { Point } from './campus'
import { stamps, stampRadius, type Action, type Portrait, type Position } from './walk'

type Invite={id:number;kind:'friend'|'photo';expires:number}
function loadList(key:string){
  try{const a=JSON.parse(localStorage.getItem(key)??'[]');if(Array.isArray(a))return a}catch{}
  return []
}
export function readStamps(){
  return new Set<number>(loadList('campus-stamps-v1').filter(i=>Number.isInteger(i)&&stamps[i]))
}

type Message={id:number;name:string;text:string;to?:number}
const lookKey='campus-walk-look'
const avatarKey='campus-avatar-v1'
export function savedAvatar(){
  try {
    const code=localStorage.getItem(avatarKey)
    if(validAvatar(code))return code
  }catch{}
  return defaultAvatar
}
export function savedLook(){
  try{
    const look=JSON.parse(localStorage.getItem(lookKey)??'null')
    if(validLook(look))return look
  }catch{}
  return defaultLook
}
type Status='connecting'|'online'|'offline'|'retry'
const staticSite=location.protocol==='file:'||location.hostname.endsWith('.github.io')
const endpoint=import.meta.env.VITE_CAMPUS_WS_URL || (staticSite?'':
  `${location.protocol==='https:'?'wss':'ws'}://${location.host}/campus-live`)
export const soloOnly=!endpoint

// Rendering reads positions directly. Only membership, chat and HUD changes need React updates.
export class WalkSession {
  self:Player
  others=new Map<number,Player>()
  messages:Message[]=[]
  bubbles=new Map<number,Message>()
  status:Status=endpoint?'connecting':'offline'
  nearby=new Set<number>()
  waves=new Map<number,number>()
  gestures=new Map<number,Action>()
  invitations:Invite[]=[]
  friends=new Map<number,string>()
  contacts=new Map<string,string>()
  private contactKey:string
  collected=readStamps()
  portrait:Portrait|null=null
  tip=''
  private tipUntil=0
  destination:(Position & {name:string})|null=null
  closestSeat=0
  closeToSeat=false
  unread=new Set<number>()
  notice=''
  private look:number
  first=false
  pitch=.16
  yaw=0
  stick={x:0,y:0}
  keys=new Set<string>()
  world:ReturnType<typeof buildWorld>
  private ws?:WebSocket
  private listeners=new Set<()=>void>()
  private version=0
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}}
  snapshot=()=>this.version
  refresh=()=>{this.version++;this.listeners.forEach(fn=>fn())}
  constructor(name:string,layout:MapLayout,look:number,lamps:Point[],avatar:string){
    this.look=look
    this.self={id:0,name,look,avatar,bike:false,seat:null,...spawn(0)}
    this.contactKey='campus-friends-v1-'+name
    for(const item of loadList(this.contactKey)){
      if(Array.isArray(item)&&typeof item[0]==='string'&&typeof item[1]==='string')this.contacts.set(item[0],item[1])
    }
    this.world=buildWorld(layout,lamps)
    this.dress(look)
  }
  stop=()=>{
    this.keys.clear()
    this.stick={x:0,y:0}
  }
  view=()=>{
    this.first=!this.first
    this.pitch=this.first?0:.16
    this.refresh()
  }
  face(id:number){
    const other=this.others.get(id)
    if(!other||!this.nearby.has(id))return
    this.stop()
    if(distance(this.self,other)>.05){
      this.yaw=Math.atan2(other.x-this.self.x,this.self.z-other.z)
    }
    this.pitch=this.first?0:.11
  }
  home=()=>{
    this.stop()
    this.yaw=0
    this.pitch=this.first?0:.16
    if(this.status==='online')this.send({type:'home'})
    else Object.assign(this.self,spawn(0),{bike:false,seat:null})
    this.destination=null
    this.refresh()
  }
  private send(data:object){
    if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(data))
  }
  dress=(look:number,avatar=this.self.avatar)=>{
    if(!validLook(look)||!validAvatar(avatar))return
    this.look=this.self.look=look
    this.self.avatar=avatar
    try{
      localStorage.setItem(lookKey,JSON.stringify(look))
      localStorage.setItem(avatarKey,avatar)
    }catch{this.show('本次造型已应用，浏览器无法保存')}
    if(this.status==='online')this.send({type:'outfit',look,avatar})
    this.refresh()
  }
  show(text:string){
    this.tip=text
    this.tipUntil=performance.now()+2800
    this.refresh()
  }
  travel=(type:'bike'|'sit')=>{
    this.stop()
    if(this.status==='online'){this.send({type});return}
    if(type==='bike'){this.self.seat=null;this.self.bike=!this.self.bike}
    else if(!this.world.sit(this.self,[]))return this.show('靠近长椅后就能坐下')
    if(this.self.seat!=null)this.yaw=this.self.yaw+(this.first?0:1.25)
    this.refresh()
  }
  guide=(target:Position & {name:string})=>{
    this.destination=target
    this.yaw=Math.atan2(target.x-this.self.x,this.self.z-target.z)
    this.refresh()
  }
  stamp(index:number){
    if(this.status==='online')this.send({type:'stamp',index})
    else if(distance(stamps[index],this.self)<=stampRadius)this.collect(index)
  }
  private collect(index:number){
    this.collected.add(index)
    this.destination=null
    try{localStorage.setItem('campus-stamps-v1',JSON.stringify([...this.collected]))}
    catch{return this.show('本次已打卡，浏览器无法保存进度')}
    this.show(`已点亮 ${stamps[index].name} · ${this.collected.size}/${stamps.length}`)
  }
  invite=(to:number,kind:Invite['kind'])=>this.send({type:'invite',to,kind})
  answer=(invite:Invite,accept:boolean)=>{
    this.invitations=this.invitations.filter(i=>i!==invite)
    this.send({type:'answer',kind:invite.kind,to:invite.id,accept})
    this.refresh()
  }
  remove=(key:string)=>{
    this.send({type:'removeFriend',key})
    this.contacts.delete(key)
    this.saveContacts()
  }
  private saveContacts(){
    try{localStorage.setItem(this.contactKey,JSON.stringify([...this.contacts]))}
    catch{this.show('当前浏览器无法保存好友')}
    this.refresh()
  }
  endPhoto=()=>{this.portrait=null;this.refresh()}
  wave=()=>this.perform('wave')
  perform=(action:Action)=>{
    if(this.waves.has(this.self.id))return
    this.gestures.set(this.self.id,action)
    this.waves.set(this.self.id,performance.now())
    if(this.status==='online')this.send(action==='wave'?{type:'wave'}:{type:'action',action})
    this.refresh()
  }
  chat(text:string,to:number){
    if(this.status!=='online'||!text.trim()||(to!==0&&!this.nearby.has(to)&&!this.friends.has(to)))return false
    this.notice=''
    this.send(to===0?{type:'chat',text:text.trim()}:{type:'direct',to,text:text.trim()})
    return true
  }
  private players(list:Player[]){
    const remaining=new Set(this.others.keys())
    const nearby=new Set<number>()
    let changed=false
    const me=list.find(p=>p.id===this.self.id)
    if(!me)return
    if(me.seat!==this.self.seat||me.bike!==this.self.bike)changed=true
    if(me.seat!=null&&me.seat!==this.self.seat)this.yaw=me.yaw+(this.first?0:1.25)
    Object.assign(this.self,me,{look:this.look,avatar:this.self.avatar})
    for(const p of list){
      if(p.id===me.id)continue
      if(distance(me,p)<=chatRadius)nearby.add(p.id)
      remaining.delete(p.id)
      const old=this.others.get(p.id)
      if(old){
        if(old.look!==p.look||old.avatar!==p.avatar||old.bike!==p.bike||old.seat!==p.seat)changed=true
        Object.assign(old,p)
      }
      else{this.others.set(p.id,p);changed=true}
    }
    remaining.forEach(id=>{this.others.delete(id);this.bubbles.delete(id);this.waves.delete(id)})
    if(this.destination&&'id' in this.destination&&remaining.has(Number(this.destination.id)))this.destination=null
    if(changed||remaining.size||this.nearby.size!==nearby.size||[...nearby].some(id=>!this.nearby.has(id))){
      this.nearby=nearby
      this.refresh()
    }
  }
  start=()=>{
    let disposed=false,retry=0,attempt=0,last='',lastTime=0
    const timers=new Set<number>()
    const message=(msg:Message)=>{
      this.messages=[...this.messages.slice(-39),msg]
      if(msg.to!==undefined){
        if(msg.id!==this.self.id)this.unread.add(msg.id)
      }else if(msg.id){
        this.bubbles.set(msg.id,msg)
        const timer=window.setTimeout(()=>{
          timers.delete(timer)
          if(this.bubbles.get(msg.id)===msg){this.bubbles.delete(msg.id);this.refresh()}
        },4500)
        timers.add(timer)
      }
      this.refresh()
    }
    const disconnected=()=>{
      if(disposed)return
      this.others.clear()
      this.bubbles.clear()
      this.nearby.clear()
      this.waves.clear()
      this.gestures.clear()
      this.friends.clear()
      this.destination=null
      this.invitations=[]
      this.unread.clear()
      this.messages=[]
      this.notice=''
      this.status='retry'
      this.refresh()
      retry=window.setTimeout(connect,Math.min(15000,1500*2**attempt++))
    }
    const connect=()=>{
      if(!endpoint||disposed)return
      let ws:WebSocket
      try{ws=new WebSocket(endpoint)}catch{disconnected();return}
      this.ws=ws
      const timeout=window.setTimeout(()=>ws.close(),7000)
      ws.onopen=()=>{if(!disposed)this.send({type:'join',name:this.self.name,look:this.look,avatar:this.self.avatar,contacts:[...this.contacts.keys()]})}
      ws.onclose=()=>{clearTimeout(timeout);disconnected()}
      ws.onmessage=event=>{
        if(disposed)return
        const msg=JSON.parse(event.data)
        if(msg.type==='welcome'){
          clearTimeout(timeout)
          Object.assign(this.self,msg.player,{avatar:this.self.avatar})
          this.waves.clear()
          this.status='online'
          if(msg.player.look!==this.look||msg.player.avatar!==this.self.avatar)this.dress(this.look)
          this.yaw=0
          last=''
          attempt=0
          this.refresh()
        }else if(msg.type==='players')this.players(msg.players)
        else if(msg.type==='chat'||msg.type==='direct')message(msg)
        else if(msg.type==='stamped')this.collect(msg.index)
        else if(msg.type==='tip')this.show(msg.text)
        else if(msg.type==='friends'){
          this.friends=new Map(msg.online.map((p:{id:number;key:string})=>[p.id,p.key]))
          this.refresh()
        }else if(msg.type==='added'||msg.type==='removed'){
          if(msg.type==='added')this.contacts.set(msg.key,msg.name)
          else this.contacts.delete(msg.key)
          this.saveContacts()
          this.show(msg.type==='added'?`已和 ${msg.name} 成为好友`:'好友关系已解除')
        }else if(msg.type==='invite'){
          this.invitations=this.invitations.filter(i=>i.id!==msg.id||i.kind!==msg.kind)
          this.invitations.push({...msg,expires:Date.now()+30000})
          this.refresh()
        }else if(msg.type==='photo'){
          this.stop()
          this.tip=''
          this.portrait=msg
          this.refresh()
        }else if((msg.type==='wave'||msg.type==='action')&&this.others.has(msg.id)){
          this.gestures.set(msg.id,msg.action??'wave')
          this.waves.set(msg.id,performance.now())
          this.refresh()
        }else if(msg.type==='notice'){this.notice=msg.text;this.refresh()}
      }
    }
    const initial=window.setTimeout(connect,0)
    const tick=window.setInterval(()=>{
      if(this.tip&&performance.now()>this.tipUntil){this.tip='';this.refresh()}
      if(this.invitations.some(i=>i.expires<Date.now()||!this.others.has(i.id))){
        this.invitations=this.invitations.filter(i=>i.expires>=Date.now()&&this.others.has(i.id))
        this.refresh()
      }
      const seats=this.world.seats
      const closest=seats.reduce((best,s,i)=>distance(this.self,s)<distance(this.self,seats[best])?i:best,0)
      const close=distance(this.self,seats[closest])<=3.3
      if(this.closestSeat!==closest||this.closeToSeat!==close){
        this.closestSeat=closest;this.closeToSeat=close;this.refresh()
      }
      for(const [id,start] of this.waves){
        if(performance.now()-start>=waveMs){this.waves.delete(id);this.gestures.delete(id);this.refresh()}
      }
      const key=(k:string)=>Number(this.keys.has(k))
      const turn=key('ArrowRight')-key('ArrowLeft')
      if(turn)this.yaw+=turn*.09
      const clamp=(a:number)=>Math.max(-1,Math.min(1,a))
      const m:Motion={
        forward:clamp(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-this.stick.y),
        right:clamp(key('KeyD')-key('KeyA')+this.stick.x),
        yaw:Math.atan2(Math.sin(this.yaw),Math.cos(this.yaw)),
        run:!!(key('ShiftLeft')||key('ShiftRight'))||Math.hypot(this.stick.x,this.stick.y)>.9
      }
      if(this.status!=='online'){this.world.move(this.self,m,.05);return}
      const next=JSON.stringify(m)
      if(next!==last||((m.forward||m.right)&&Date.now()-lastTime>200)){
        this.send({type:'move',...m})
        last=next
        lastTime=Date.now()
      }
    },50)
    return ()=>{
      disposed=true
      window.clearTimeout(initial)
      window.clearTimeout(retry)
      window.clearInterval(tick)
      timers.forEach(timer=>clearTimeout(timer))
      this.ws?.close()
      this.stop()
    }
  }
}

export function useWalk(session:WalkSession){
  useSyncExternalStore(session.subscribe,session.snapshot)
  return session
}
