import {useGuest,useGuestMode} from './gallery/guest'
import {Entry} from './gallery/Access'
import {managed} from './gallery/mode'
import { startPersonalSync, useRecordOwner } from './guide/personalSync'
import Gallery from './gallery/Album'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowRight, Sparkles, Map, Mountain, UserRound, SkipBack, SkipForward, Play, Pause, Music2, Utensils, House, Signpost, CalendarDays } from 'lucide-react'
import { Preferences } from './guide/Preferences'
import {db} from './db'
import {lazy,Suspense} from 'react'
import { SeasonProvider } from './Season'
import { Home, Explore } from './Home'
import { Guide, Services } from './guide/Guide'
const MapPage=lazy(()=>import('./scene/MapPage'))
const Chat=lazy(()=>import('./guide/ChatPage'))
const Schedule=lazy(()=>import('./guide/Schedule'))
const RoutePage=lazy(()=>import('./guide/RoutePage'))
const PersonalBook=lazy(()=>import('./guide/PersonalBook'))

const FoodPage=lazy(()=>import('./food/FoodPage'))
const PetPage=lazy(()=>import('./cats/PetPage'))
const navigation = [
  { to: '/', label: '首页', short: '首页', icon: House },
  { to: '/map', label: '校园地图', short: '地图', icon: Map },
  { to: '/route', label: '路线规划', short: '路线', icon: Signpost },
  { to: '/schedule', label: '我的课表', short: '课表', icon: CalendarDays },
  { to: '/food', label: '校园美食', short: '美食', icon: Utensils },
]

function Header() {
  const guest = useGuest()
  const { pathname } = useLocation()
  return (
    <header className="header">
      <Link className="brand" to="/" aria-label="科大智游首页">
        <span className="brand-icon"><Mountain size={22} /></span>
        <span>CampusVerse<small>科大智游</small></span>
      </Link>
      <nav className={pathname === '/map' ? 'main-nav' : 'main-nav campus-dock'} aria-label="主导航">
        {navigation.map(({ to, label, short, icon: Icon }) => (
          <NavLink key={to} to={to} end aria-label={label}>
            <Icon size={20} /><span>{label}</span><small>{short}</small>
          </NavLink>
        ))}
      </nav>
      <div className="header-tools">
        <Preferences />
        <Entry />
        <Link className="profile account-link" aria-label={guest ? '游客个人中心' : '个人中心'} to="/account">
          {guest ? <span>{guest.avatar}</span> : <UserRound size={17} />}<span>个人中心</span>
        </Link>
      </div>
    </header>
  )
}

function Photos(){return <Suspense><Gallery/></Suspense>}
function Account() {
  const [params] = useSearchParams()
  const guest = useGuestMode()
  const tab = params.get('view')
  const album = tab === 'album' || (!tab && (guest || managed || !!db))
  return <>
    <nav className="account-tabs" aria-label="个人中心栏目">
      <Link aria-current={!album ? 'page' : undefined} to="/account?view=local">{managed && !guest ? '记录与同步' : '本机记录'}</Link>
      <Link aria-current={album ? 'page' : undefined} to="/account?view=album">{guest ? '游客资料与作品' : '相册与账号'}</Link>
    </nav>
    {album ? <AlbumAccount/> : <PersonalBook/>}
  </>
}
function AlbumAccount() {
  const guest=useGuestMode()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  async function signIn(event: React.FormEvent) { event.preventDefault(); if (!db) { setMessage('请先配置 Supabase。'); return }; const callback = new URL(window.location.pathname, window.location.origin); callback.hash = '/account'; const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: callback.toString() } }); setMessage(error ? error.message : '登录链接已发送，请在此浏览器打开邮件链接。') }
  return <><Suspense><Gallery account/></Suspense>{!guest&&db&&!managed&&<main className="inner"><div className="eyebrow">YOUR CAMPUS STORY</div><h1>个人中心</h1><p className="intro">登录后，继续记录你的校园故事。</p><form className="account-form" onSubmit={signIn}><label htmlFor="email">邮箱地址</label><input id="email" type="email" required placeholder="输入你的邮箱" value={email} onChange={e => setEmail(e.target.value)}/><button className="button primary" type="submit">发送登录链接 <ArrowRight size={17}/></button>{message && <p role="status">{message}</p>}</form></main>}</>
}
const musicTracks=[
  {title:'二次元空间 - 太空漫步',src:`${import.meta.env.BASE_URL}music/二次元空间 - 太空漫步.mp3`},
  {title:'Christina Kuong - Forest Mixtape',src:`${import.meta.env.BASE_URL}music/Christina Kuong-Forest Mixtape(1).mp3`}
]
function MusicKitten({active}:{active:boolean}){
 // Clip in the original PNG coordinates. Small overlaps keep joints covered.
 return <div className="music-cat-art" data-active={active} aria-hidden="true">
  <Sparkles className="music-sparkle sparkle-left" size={14}/>
  <svg className="music-kitten" viewBox="0 0 248 127" focusable="false">
   <defs>
    <image id="kitten-art" href={`${import.meta.env.BASE_URL}images/campus-kitten.png`} width="248" height="127"/>
    <clipPath id="kitten-tail"><path d="M207 50H248V127H194V91H208Z"/></clipPath>
    <clipPath id="kitten-left"><path d="M0 0H44L43 14Q24 20 13 39H0Z"/></clipPath>
    <clipPath id="kitten-right"><path d="M65 0H106V31Q91 20 65 16Z"/></clipPath>
    <clipPath id="kitten-back"><path d="M98 12H171Q176 28 195 45Q160 45 143 77H98Z"/></clipPath>
    <clipPath id="kitten-rest">
     <path d="M0 37H14Q26 19 43 13V0H66V15Q91 19 103 28L102 25V72H137Q155 35 184 39Q170 28 166 14V0H210V82L198 103H0Z"/>
    </clipPath>
   </defs>
   <g className="kitten-tail"><use href="#kitten-art" clipPath="url(#kitten-tail)"/></g>
   <g className="kitten-back"><use href="#kitten-art" clipPath="url(#kitten-back)"/></g>
   <g className="kitten-ear left-ear"><use href="#kitten-art" clipPath="url(#kitten-left)"/></g>
   <g className="kitten-ear right-ear"><use href="#kitten-art" clipPath="url(#kitten-right)"/></g>
   <use href="#kitten-art" clipPath="url(#kitten-rest)"/>
   <text className="kitten-sleep" x="6" y="8" fill="#c5dbff" fontSize="13" fontWeight="700">Zzz</text>
   <g className="kitten-blink">
    <ellipse cx="28" cy="51" rx="8.8" ry="9" fill="#fff7ef"/>
    <ellipse cx="64" cy="51" rx="10.5" ry="9.5" fill="#fff8f1"/>
    <path d="M23 51Q28 56 34 51M57 51Q64 56 71 51" fill="none" stroke="#855139" strokeWidth="1.9" strokeLinecap="round"/>
   </g>
  </svg>
  <span className="music-heart">♥</span>
  <Music2 className="music-sparkle sparkle-right" size={13}/>
  <Music2 className="kitten-note note-left" size={11}/>
  <Music2 className="kitten-note note-right" size={12}/>
 </div>
}

function GlobalMusicPlayer(){
 const [audible,setAudible]=useState(false)
 const audio=useRef<HTMLAudioElement>(null)
 const drag=useRef<{pointerId:number;startX:number;startY:number;left:number;top:number}|null>(null)
 const panel=useRef<HTMLDivElement>(null)
 const [position,setPosition]=useState<{left:number;top:number}>()
 const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[open,setOpen]=useState(false),[blocked,setBlocked]=useState(false)
 useEffect(()=>{
  const el=audio.current
  if(!el)return
  el.volume=.55
  if(!playing){el.pause();return}
  let active=true
  setBlocked(false)
  void el.play().then(()=>{if(active)setBlocked(false)}).catch(()=>{if(active){setPlaying(false);setBlocked(true)}})
  return()=>{active=false}
 },[playing,index])
 useEffect(()=>{
  const player=panel.current!
  const clamp=(left:number,top:number)=>({
   left:Math.max(8,Math.min(left,window.innerWidth-player.offsetWidth-8)),
   top:Math.max(8,Math.min(top,window.innerHeight-player.offsetHeight-(document.querySelector('.campus-dock')?.clientHeight ?? 0)-8))
  })
  const fit=()=>setPosition(p=>p && clamp(p.left,p.top))
  const observer=new ResizeObserver(fit)
  observer.observe(player)
  window.addEventListener('resize',fit)
  const move=(event:PointerEvent)=>{
   const d=drag.current
   if(!d||event.pointerId!==d.pointerId)return
   setPosition(clamp(d.left+event.clientX-d.startX,d.top+event.clientY-d.startY))
  }
  const up=(event:PointerEvent)=>{if(drag.current?.pointerId===event.pointerId)drag.current=null}
  window.addEventListener('pointermove',move)
  window.addEventListener('pointerup',up)
  window.addEventListener('pointercancel',up)
  return()=>{observer.disconnect();window.removeEventListener('resize',fit);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up)}
 },[])
 const startDrag=(event:React.PointerEvent<HTMLDivElement>)=>{
  if((event.target as HTMLElement).closest('button'))return
  const {left,top}=event.currentTarget.getBoundingClientRect()
  drag.current={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,left,top}
 }
 const change=(step:number)=>setIndex(i=>(i+step+musicTracks.length)%musicTracks.length)
 return <div className="global-music-player" ref={panel} style={position} onPointerDown={startDrag} title="按住面板空白处可拖动">
  <audio ref={audio} src={musicTracks[index].src} preload="none"
   onPlaying={()=>setAudible(true)} onPause={()=>setAudible(false)}
   onWaiting={()=>setAudible(false)} onEmptied={()=>setAudible(false)}
   onError={()=>setAudible(false)} onEnded={()=>{setAudible(false);change(1)}}/>
  <div className="music-capsule">
  <MusicKitten active={playing && audible}/>
  <div className="global-music-controls">
   <button aria-label="上一首" title="上一首" onClick={()=>change(-1)}><SkipBack size={17}/></button>
   <button className="music-play-toggle" aria-label={playing?'暂停':'播放'} title={playing?'暂停':'播放'} onClick={()=>{setBlocked(false);setPlaying(v=>!v)}}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
   <button aria-label="下一首" title="下一首" onClick={()=>change(1)}><SkipForward size={17}/></button>
   <button className="music-list-toggle" aria-label={open?'收起歌曲列表':'显示歌曲名称和切换列表'} title="显示歌曲列表" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Music2 size={16}/></button>
  </div>
  </div>
  {blocked&&<div className="global-music-hint" role="status">浏览器拦截了自动播放，点击播放按钮即可开始</div>}
  {open&&<div className="global-music-list">{musicTracks.map((track,i)=><button key={track.src} className={index===i?'active':''} onClick={()=>{setIndex(i);setPlaying(true);setOpen(false)}}>{track.title}</button>)}</div>}
 </div>
}
function Site() {
  const {pathname}=useLocation()
  const guest=useGuestMode()
  const owner=useRecordOwner()
  useEffect(()=>{if(!guest) return startPersonalSync()},[guest])
  useEffect(()=>{window.scrollTo(0,0)},[pathname])
  return <SeasonProvider>
    <Header key={owner}/>
    <Suspense fallback={<main className="inner" role="status">正在打开校园…</main>}>
      <Routes key={owner}>
        <Route path="/" element={<Home/>}/>
        <Route path="/map" element={<MapPage/>}/>
        <Route path="/assistant" element={<Chat/>}/>
        <Route path="/schedule" element={<Schedule/>}/>
        <Route path="/route" element={<RoutePage/>}/>
        <Route path="/guide" element={<Guide/>}/>
        <Route path="/services" element={<Services/>}/>
        <Route path="/food" element={<FoodPage/>}/>
        <Route path="/photos" element={<Photos/>}/>
        <Route path="/cats" element={<PetPage kind="cat"/>}/>
        <Route path="/dogs" element={<PetPage kind="dog"/>}/>
        <Route path="/explore" element={<Explore/>}/>
        <Route path="/account" element={<Account/>}/>
        <Route path="*" element={<main className="inner"><h1>页面未找到</h1><Link to="/">返回首页</Link></main>}/>
      </Routes>
    </Suspense>
    <footer><div><strong>CampusVerse</strong><span>校园里的美好，值得被看见。</span></div><GlobalMusicPlayer/></footer>
  </SeasonProvider>
}
const Review=lazy(()=>import('./gallery/Review'))
export default function App(){
 const guest=useGuestMode()
 return (managed||location.hostname.endsWith('.github.io'))?<Routes><Route path="/review/*" element={guest?<main className="inner">游客无法进入审核后台。<Link to="/account">返回个人中心</Link></main>:<Suspense><Review/></Suspense>}/><Route path="*" element={<Site/>}/></Routes>:<Site/>
}
