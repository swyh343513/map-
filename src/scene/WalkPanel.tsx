import {Ink} from '../ScrollArt'
import {lazy,Suspense,useEffect,useRef,useState,type PointerEvent} from 'react'
import {Footprints,MessageCircle,MapPin,Send,X,Eye,Hand,Shirt,Check,LockKeyhole,Bike,Camera,Compass,UserPlus,ArrowUp} from 'lucide-react'
import {savedAvatar,savedLook,soloOnly,useWalk,type WalkSession} from './walkSession'
import {defaultAvatar,features,hairTones,skinTones} from './avatarProfile'
import {outfitStyles,outfits,palette,outfitColor,actions,stamps,stampRadius,distance,type Action} from './walk'
import type {PhotoCapture} from './CampusScene'
import './walk.css'
import { defaults } from './mapSettings'
import { filterFood, matchedDish, nearbyFood } from '../food/food'
import { SeasonPicker } from '../Season'

const StudentPreview=lazy(()=>import('./StudentPreview'))

function Wardrobe({look,change,avatar,apply}:{look:number;change:(update:(previous:number)=>number)=>void;avatar:string;apply:(code:string)=>void}){
  const color=look%outfits.length
  const accessory=Math.floor(look/outfits.length)
  const colors=palette(look)
  const [draft,setDraft]=useState<string|null>(null)
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const [angle,setAngle]=useState(0)
  const picker=useRef<HTMLInputElement>(null)
  const job=useRef(0)
  function close(){
    job.current++
    setDraft(null);setAngle(0);setStatus('');setBusy(false)
  }
  async function generate(file:File){
    const request=++job.current
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){
      setStatus('请选择 12 MB 以内的 JPG、PNG 或 WebP 照片。')
      return
    }
    setBusy(true)
    setStatus('正在本机定位五官，生成动漫造型…')
    try{
      const {photoAvatar}=await import('./photoAvatar')
      if(request!==job.current)return
      const code=await photoAvatar(file)
      if(request!==job.current)return
      setDraft(code);setAngle(0)
      setStatus('已生成 · 可继续微调，应用后生效')
    }catch(e){
      if(request===job.current)setStatus(e instanceof Error&&/^[\u4e00-\u9fff]/.test(e.message)?e.message:'加载失败，请刷新重试或手动调整。')
    }finally{
      if(request===job.current)setBusy(false)
    }
  }
  return <div className="walk-wardrobe">
    {draft&&<strong className="avatar-title">校园造型室</strong>}
    <div className="walk-preview" aria-hidden="true" style={{backgroundColor:colors[color][1]+'1c',color:colors[color][1]}}>
      <svg className="avatar-hills" viewBox="0 0 320 110" preserveAspectRatio="none">
        <path opacity=".09" d="M0 50Q16 57 36 39T66 42Q78 70 96 58T134 77L179 76Q202 67 233 45T269 43Q292 16 320 35V110H0Z"/>
        <path opacity=".14" d="M0 69Q20 79 40 66T75 73Q92 89 118 72L182 73Q214 82 240 60T272 58Q291 69 320 50V110H0Z"/>
        <path opacity=".18" d="M0 77Q30 62 69 86T143 92L200 91Q234 68 261 82T320 73V110H0Z"/>
      </svg>
      <span className="avatar-seal">湖南科技大学</span>
      <Suspense fallback={null}><StudentPreview look={look} avatar={draft??avatar} angle={draft?angle:undefined}/></Suspense>
    </div>
    {draft?<div className="avatar-editor">
      <div className="avatar-angle">{['左侧','正面','右侧'].map((name,i)=>
        <button type="button" key={name} aria-pressed={angle===i-1} onClick={()=>setAngle(i-1)}>{name}</button>)}</div>
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{
        const file=e.target.files?.[0];e.target.value=''
        if(file)void generate(file)
      }}/>
      <button type="button" className="avatar-photo" disabled={busy} onClick={()=>picker.current?.click()}><Camera size={16}/>{busy?'生成中…':'选择单人正脸照'}</button>
      <small>照片仅在本机处理，不上传、不保存。联机只同步造型选项。</small>
      {status&&<div role="status">{status}</div>}
      <fieldset disabled={busy}>
        {features.map(([name,...options],i)=><div key={name} className="avatar-option">
          <span>{name}</span>{options.map((title,n)=>
            <button type="button" key={title} aria-label={name+' · '+title} title={title} aria-pressed={Number(draft[i])===n}
              onClick={()=>setDraft(draft.slice(0,i)+n+draft.slice(i+1))}>
              {i<2?<i style={{backgroundColor:(i===0?skinTones:hairTones)[n]}}/>:title}
            </button>)}
        </div>)}
      </fieldset>
      <div className="avatar-footer">
        <button type="button" onClick={close}>取消</button>
        <button type="button" disabled={busy} onClick={()=>{setDraft(defaultAvatar);setStatus('已恢复默认预览')}}>恢复默认</button>
        <button type="button" disabled={busy} onClick={()=>{apply(draft);close()}}>应用造型</button>
      </div>
    </div>:<>
    <button type="button" className="avatar-photo" onClick={()=>setDraft(avatar)}><Camera size={16}/>照片生成学生形象</button>
    <div>校园穿搭 · {colors[color][0]} · {outfitStyles[accessory]}</div>
    <div className="walk-colors">{colors.map(([name,hex],i)=>
      <button key={name} type="button" title={name} aria-label={name} aria-pressed={color===i}
        style={{background:hex}} onClick={()=>change(previous=>previous-previous%outfits.length+i)}>
        {color===i&&<Check size={18}/>}
      </button>)}</div>
    <div className="walk-styles">{outfitStyles.map((name,i)=>
      <button key={name} type="button" aria-pressed={accessory===i}
        onClick={()=>change(previous=>i*outfits.length+previous%outfits.length)}>{name}</button>)}</div>
    </>}
  </div>
}

export function WalkEntry({join,ready}:{join:(name:string,look:number,avatar:string)=>void;ready:boolean}){
  const modal=useRef<HTMLDialogElement>(null)
  const [name,setName]=useState('')
  const [look,setLook]=useState(savedLook)
  const [avatar,setAvatar]=useState(savedAvatar)
  const [open,setOpen]=useState(false)
  return <>
    <button className="walk-entry" disabled={!ready} onClick={()=>{setOpen(true);modal.current?.showModal()}}><Ink kind="walk"/>人物漫游</button>
    <dialog ref={modal} className="walk-dialog" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <form onSubmit={e=>{e.preventDefault();if(e.currentTarget.querySelector('.avatar-editor'))return;modal.current?.close();join(name.trim()||'同学',look,avatar)}}>
        <button type="button" aria-label="取消漫游" onClick={()=>modal.current?.close()}><X size={19}/></button>
        <small>月湖南岸 · 集合点</small>
        <h2>{soloOnly?'漫游校园':'和同学逛校园'}</h2>
        <label>漫游昵称<input maxLength={12} placeholder="输入昵称，或以「同学」加入" value={name} onChange={e=>setName(e.target.value)}/></label>
        {open&&<Wardrobe look={look} change={setLook} avatar={avatar} apply={setAvatar}/>}
        <p>{soloOnly?'当前为单人模式，可体验角色生成、换装、骑行和校园打卡。多人聊天需要连接联机服务。':'在线时，其他玩家能看到你的昵称和游戏位置。可在附近群聊或单独私聊，服务器不保存聊天记录。'}</p>
        <button className="walk-primary">{soloOnly?'单人探索':'进入校园'}</button>
      </form>
    </dialog>
  </>
}

function Joystick({room}:{room:WalkSession}){
  const knob=useRef<HTMLSpanElement>(null)
  const pointer=useRef<number|null>(null)
  function move(e:PointerEvent<HTMLDivElement>){
    if(pointer.current!==e.pointerId)return
    const rect=e.currentTarget.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const size=Math.max(32,Math.hypot(x,y))
    room.stick={x:x/size,y:y/size}
    knob.current!.style.transform=`translate(${32*x/size}px,${32*y/size}px)`
  }
  return <div aria-label="移动摇杆" className="walk-stick" onPointerDown={e=>{
    pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)
  }} onPointerMove={move} onLostPointerCapture={e=>{
    if(pointer.current!==e.pointerId)return
    pointer.current=null
    room.stick={x:0,y:0}
    knob.current!.style.transform=''
  }}><span ref={knob}/></div>
}

function Chat({room,close}:{room:WalkSession;close:()=>void}){
  const [target,setTarget]=useState(0)
  const [drafts,setDrafts]=useState<Record<number,string>>({})
  const draft=drafts[target]??''
  const setDraft=(value:string)=>setDrafts(d=>({...d,[target]:value}))
  const log=useRef<HTMLDivElement>(null)
  const text=useRef<HTMLInputElement>(null)
  const online=room.status==='online'
  const enabled=online&&(target===0||room.nearby.has(target)||room.friends.has(target))
  const contacts=new Set([...room.nearby,...room.friends.keys(),...room.unread])
  if(target)contacts.add(target)
  const history=room.messages.filter(m=>target===0?m.to===undefined:m.to!==undefined&&(m.id===target||m.to===target))
  const display=(id:number)=>{
    const name=room.others.get(id)?.name??room.messages.find(m=>m.id===id)?.name??'已离开'
    return `${name} · ${id}`
  }
  useEffect(()=>{
    if(log.current)log.current.scrollTop=log.current.scrollHeight
    if(room.unread.delete(target))room.refresh()
  },[room,room.messages,target])
  useEffect(()=>{if(enabled)text.current?.focus()},[target,enabled])
  return <section className="walk-chat">
    <header>{target?<span><LockKeyhole size={14}/> 私聊 · {display(target)}</span>:`附近聊天 · ${room.nearby.size} 人`}
      <button aria-label="关闭聊天" onClick={close}><X size={17}/></button></header>
    {!!contacts.size&&<div className="walk-contacts" aria-label="选择聊天对象">
      <button aria-pressed={!target} onClick={()=>setTarget(0)}>附近所有人</button>
      {[...contacts].map(id=><button key={id} aria-pressed={target===id} onClick={()=>setTarget(id)}>
          <i style={{background:outfitColor(room.others.get(id)?.look??0)}}/>{room.friends.has(id)&&'★ '}{display(id)}
        {room.unread.has(id)&&<em>新</em>}
      </button>)}
    </div>}
    {target!==0&&room.nearby.has(target)&&<div className="walk-social">
      <button className="walk-face" onClick={()=>{room.face(target);close()}}><Eye size={14}/>看向对方</button>
      {!room.friends.has(target)&&<button onClick={()=>room.invite(target,'friend')}><UserPlus size={14}/>加好友</button>}
      <button onClick={()=>room.invite(target,'photo')}><Camera size={14}/>合影</button>
    </div>}
    <div ref={log} role="log">
      {!online?<p>联机后可聊天，请通过运行中的校园服务进入。</p>:
        target?<p>{enabled?'仅你和对方可见，不显示头顶气泡。':'对方已离开附近，暂时无法发送。'}</p>:
        !room.nearby.size?<p>附近暂时没人，和朋友约在月湖南岸集合吧。</p>:<p>点选昵称可私聊，选择「附近所有人」可群聊。</p>}
      {history.map((msg,i)=><div key={i}><b>{msg.id===room.self.id?'我':`${msg.name} · ${msg.id}`}</b> {msg.text}</div>)}
    </div>
    {room.notice&&<p role="status">{room.notice}</p>}
    <form onSubmit={e=>{e.preventDefault();if(room.chat(draft,target))setDraft('');text.current?.focus()}}>
      <input ref={text} onFocus={room.stop} maxLength={120} value={draft} disabled={!enabled} onChange={e=>setDraft(e.target.value)}
        placeholder={target?'发送私信…':'跟附近的同学打个招呼…'} aria-label={target?'私聊消息':'附近消息'}/>
      <button aria-label="发送消息" disabled={!enabled||!draft.trim()}><Send size={17}/></button>
    </form>
  </section>
}

function usePosition(room:WalkSession){
  const [,render]=useState(0)
  useEffect(()=>{
    const timer=window.setInterval(()=>render(n=>n+1),250)
    return ()=>clearInterval(timer)
  },[])
  return room.self
}

function Guide({room}:{room:WalkSession}){
  const me=usePosition(room)
  const dest=room.destination!
  const index=stamps.findIndex(spot=>spot===dest)
  if(index>=0&&!room.collected.has(index)&&distance(me,dest)<=stampRadius){
    return <button className="walk-guide" onClick={()=>room.stamp(index)}><Check size={16}/>{dest.name} · 立即打卡</button>
  }
  const angle=Math.atan2(dest.x-me.x,me.z-dest.z)-room.yaw
  return <button className="walk-guide" onClick={()=>{room.destination=null;room.refresh()}}>
    <ArrowUp size={17} style={{transform:`rotate(${angle}rad)`}}/>{dest.name} · {Math.ceil(distance(me,dest))} 格<X size={15}/>
  </button>
}

function Activities({room,close}:{room:WalkSession;close:()=>void}){
  const me=usePosition(room)
  const [tab,select]=useState<'play'|'stamps'|'friends'|'food'>('play')
  const [removing,setRemoving]=useState('')
  const [foodQuery,setFoodQuery]=useState('')
  const food = tab==='food' ? filterFood(nearbyFood(me,defaults),'全部',foodQuery) : []
  const seated=me.seat!=null
  return <section className="walk-chat walk-life">
    <header>校园生活<button aria-label="关闭校园生活" onClick={close}><X size={16}/></button></header>
    <div className="walk-styles">
      <button aria-pressed={tab==='play'} onClick={()=>select('play')}>活动</button>
      <button aria-pressed={tab==='stamps'} onClick={()=>select('stamps')}>打卡 {room.collected.size}/{stamps.length}</button>
      <button aria-pressed={tab==='friends'} onClick={()=>select('friends')}>好友 {room.contacts.size}</button>
      <button aria-pressed={tab==='food'} onClick={()=>select('food')}>美食</button>
    </div>
    {tab==='food'&&<>
      <input className="walk-food-search" type="search" aria-label="搜索附近美食" placeholder="搜菜名、店名或地点"
        value={foodQuery} onChange={e=>setFoodQuery(e.target.value)}/>
      <p>{food.length ? `${food.length} 处推荐，按距离排序。店铺和街区指引到集合点。` : '没有找到美食，换个关键词试试。'}</p>
      {food.map(spot=>{
        const dish = matchedDish(spot,foodQuery)
        return <div className="life-row walk-food" key={spot.id}>
          <span>{spot.name} · {dish ?? spot.dishes.slice(0,2).join('、')}
            <small>{[spot.location,dish && spot.notes?.[dish],spot.brandMenu && '点单参考'].filter(Boolean).join(' · ')}</small>
            {spot.approximate && <small>集合点 · {spot.place.name}</small>}
          </span>
          <button onClick={()=>{room.guide(spot.target);close()}}>
            指引 · {Math.ceil(distance(me,spot.target))} 格
          </button>
        </div>
      })}
    </>}
    {tab==='play'&&<>
      <div className="life-row"><span>校园季节</span><SeasonPicker/></div>
      <div className="life-grid">
        <button onClick={()=>{room.travel('bike');close()}}><Bike size={17}/>{me.bike?'下车步行':'骑自行车'}</button>
        <button onClick={()=>{
          if(seated||room.closeToSeat)room.travel('sit')
          else room.guide({...room.world.seats[room.closestSeat],name:'最近长椅'})
          close()
        }}>{seated?'起身':room.closeToSeat?'坐下休息':'寻找长椅'}</button>
        {(Object.keys(actions) as Action[]).map(action=><button key={action} disabled={room.waves.has(me.id)||(action==='jump'&&(seated||me.bike))}
          onClick={()=>{room.perform(action);close()}}>{actions[action]}</button>)}
      </div>
      <p>按 B 切换骑行，靠近长椅后按 E 坐下或起身。想合影？在附近聊天里选中同学的昵称。</p>
    </>}
    {tab==='stamps'&&<>
      <p>箭头指向目标，距离按地图格数显示。到达后点亮印章，进度保存在本机。</p>
      {stamps.map((spot,index)=>{const d=distance(me,spot),done=room.collected.has(index)
        return <div className="life-row" key={spot.name}><span>{done?'✓ ':''}{spot.name}</span>
          <button onClick={()=>{
            if(d<=stampRadius&&!done)room.stamp(index)
            else{room.guide(spot);close()}
          }}>{d<=stampRadius&&!done?'打卡':`指引 · ${Math.ceil(d)} 格`}</button></div>
      })}
    </>}
    {tab==='friends'&&<>
      <p>在附近聊天中选昵称申请好友。双方使用原浏览器和昵称重逢时，可以跨校园私聊。</p>
      {[...room.contacts].map(([key,name])=>{
        const id=[...room.friends].find(([,k])=>k===key)?.[0]
        const friend=id?room.others.get(id):undefined
        return <div className="life-row" key={key}>
          <span>{name} · {friend?'在线':'离线'}</span>
          {friend&&<button onClick={()=>{room.guide(friend);close()}}>找好友</button>}
          <button onClick={()=>removing===key?room.remove(key):setRemoving(key)}>{removing===key?'确认解除':'解除'}</button>
        </div>
      })}
    </>}
  </section>
}

export function WalkPanel({session,exit,capture}:{session:WalkSession;exit:()=>void;capture:React.RefObject<PhotoCapture|null>}){
  const room=useWalk(session)
  const [panel,setPanel]=useState<'chat'|'dress'|'life'|null>(null)
  const portrait=room.portrait
  const invite=room.invitations[0]
  const [photoStatus,setPhotoStatus]=useState('')
  useEffect(()=>{if(portrait){setPanel(null);setPhotoStatus('')}},[portrait])
  async function download(){
    try{
      if(!capture.current)throw new Error()
      const url=URL.createObjectURL(await capture.current())
      const link=document.createElement('a')
      link.href=url;link.download=`CampusVerse-双人合影-${Date.now()}.png`;link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),10000)
      setPhotoStatus('已生成照片')
    }catch{setPhotoStatus('保存失败，请重试')}
  }
  const online=room.status==='online'
  const waving=room.waves.has(room.self.id)
  useEffect(session.start,[session])
  useEffect(()=>{
    if(panel)room.stop()
    const key=(e:KeyboardEvent)=>{
      if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLSelectElement)return
      if(portrait){if(e.key==='Escape')room.endPhoto();return}
      if(e.key==='Escape'){if(panel)setPanel(null);else exit();return}
      if(e.target instanceof HTMLInputElement)return
      if(e.code==='KeyV'&&!e.repeat)room.view()
      if(e.code==='KeyH'&&!e.repeat)room.wave()
      if(e.code==='KeyB'&&!e.repeat)room.travel('bike')
      if(e.code==='KeyE'&&!e.repeat)room.travel('sit')
      if(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();setPanel('chat')}
      if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){
        e.preventDefault()
        room.keys.add(e.code)
      }
    }
    const up=(e:KeyboardEvent)=>room.keys.delete(e.code)
    window.addEventListener('keydown',key)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',room.stop)
    document.addEventListener('visibilitychange',room.stop)
    return ()=>{
      window.removeEventListener('keydown',key)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',room.stop)
      document.removeEventListener('visibilitychange',room.stop)
    }
  },[room,exit,panel,portrait])
  if(portrait)return <div className="walk-ui"><div className="walk-photo">
    {photoStatus&&<span role="status">{photoStatus}</span>}
    <button onClick={download}><Camera size={17}/>保存合影</button>
    <button onClick={room.endPhoto}>返回漫游</button>
  </div></div>
  return <div className="walk-ui">
    <div className="walk-top">
      <div className="walk-status" data-online={online}><strong>{room.self.name}{online&&` · ${room.self.id}`}</strong>
        <span>{online?`${room.others.size+1} 人在线 · 附近 ${room.nearby.size} 人`:
          room.status==='offline'?'离线 · 单人探索':room.status==='retry'?'单人探索 · 正在重连':'正在连接…'}</span>
      </div>
      <button onClick={room.home}><MapPin size={16}/>集合点</button>
      <button onClick={room.view}><Eye size={16}/>{room.first?'第三人称':'第一人称'}</button>
      <button onClick={exit}><X size={16}/>退出</button>
    </div>
    <Joystick room={room}/>
    {room.destination&&!panel&&<Guide room={room}/>}
    {room.tip&&<div className="walk-tip" role="status">{room.tip}</div>}
    {invite&&<div className="walk-request"><span>{room.others.get(invite.id)?.name} · {invite.id} {invite.kind==='photo'?'邀请你合影':'申请加你为好友'}</span>
      <button onClick={()=>room.answer(invite,true)}>同意</button>
      <button onClick={()=>room.answer(invite,false)}>婉拒</button></div>}
    {!panel?<><div className="walk-help">WASD 移动 · B 骑行 · E 休息 · V 切换视角 · 回车聊天</div>
      <div className="walk-actions">
        <button onClick={()=>setPanel('dress')}><Shirt size={17}/>换装</button>
        <button onClick={room.wave} disabled={waving}><Hand size={17}/>{waving?'挥手中':'挥手'}</button>
        <button className="life-open" onClick={()=>setPanel('life')}><Compass size={17}/>校园生活</button>
        {(room.self.seat!=null||room.self.bike)&&<button onClick={()=>room.travel(room.self.bike?'bike':'sit')}>{room.self.bike?'下车':'起身'}</button>}
        <button className="walk-chat-button" onClick={()=>setPanel('chat')}><MessageCircle size={18}/>附近聊天
          {!!room.unread.size&&<em aria-label="未读私聊">{room.unread.size}</em>}
        </button>
      </div></>:panel==='life'?<Activities room={room} close={()=>setPanel(null)}/>:panel==='chat'?<Chat key={online?room.self.id:'offline'} room={room} close={()=>setPanel(null)}/>:
      <section className="walk-chat">
        <header>我的穿搭<button aria-label="关闭换装" onClick={()=>setPanel(null)}><X size={17}/></button></header>
        <Wardrobe look={room.self.look} change={update=>room.dress(update(room.self.look))}
          avatar={room.self.avatar} apply={code=>room.dress(room.self.look,code)}/>
        <p>穿搭会自动保存在这台设备上。</p>
      </section>}
  </div>
}
