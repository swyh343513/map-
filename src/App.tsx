import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { ArrowRight, Camera, Cat, Compass, Heart, Map, Menu, Mountain, Sparkles, UserRound, X, Upload, SkipBack, SkipForward, Play, Pause, Music2 } from 'lucide-react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import MapPage from './scene/MapPage'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const db: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null

const navigation = [
  { to: '/map', label: '校园地图', icon: Map },
  { to: '/photos', label: '校园相册', icon: Camera },
  { to: '/cats', label: '校园猫咪', icon: Cat },
  { to: '/explore', label: '探索打卡', icon: Compass },
]

function Header() {
  const [open, setOpen] = useState(false)
  return <header className="header"><Link className="brand" to="/"><span className="brand-icon"><Mountain size={22}/></span><span>CampusVerse<small>校园漫游</small></span></Link><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? '关闭菜单' : '打开菜单'}>{open ? <X/> : <Menu/>}</button><nav className={open ? 'nav open' : 'nav'}>{navigation.map(item => <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)}>{item.label}</NavLink>)}</nav><Link className="profile" to="/account"><UserRound size={17}/> 个人中心</Link></header>
}

function Home() {
  return <><section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={15}/> 遇见校园里的每一份美好</div><h1>把校园时光<br/><em>留在这里。</em></h1><p>在熟悉的校园里，发现新的风景。一起记录故事、邂逅猫咪，让每一次漫游都值得珍藏。</p><div className="hero-actions"><Link to="/map" className="button primary">开始探索 <ArrowRight size={17}/></Link><Link to="/photos" className="button secondary">看看校园故事</Link></div><div className="hero-note"><span>✳</span> 湖南科技大学 · 校园数字社区</div></div><div className="hero-art"><div className="art-sun"/><div className="art-hill hill-one"/><div className="art-hill hill-two"/><div className="art-lake"/><div className="art-path"/><div className="art-label"><span>一座校园，无数个故事</span><strong>你好，校园 👋</strong></div><div className="art-caption">校园场景正在建设中</div></div></section><section className="discover"><div className="section-head"><div><div className="eyebrow">EXPLORE CAMPUSVERSE</div><h2>从这里，发现校园</h2><p>那些熟悉的角落，藏着意想不到的美好。</p></div><span className="section-flower">✳</span></div><div className="cards">{navigation.map((item, index) => <Link className={`card card-${index}`} to={item.to} key={item.to}><span className="card-icon"><item.icon size={25}/></span><span className="card-arrow"><ArrowRight size={18}/></span><h3>{item.label}</h3><p>{['漫游校园，发现每一处风景', '收藏校园里的闪光瞬间', '认识校园里的毛茸茸朋友', '走过熟悉与未知的角落'][index]}</p></Link>)}</div></section><section className="closing"><div><span>TAKE A LITTLE WALK</span><h2>下次见面，在校园里。</h2><p>记录属于你的校园故事，慢慢发现这里的美好。</p></div><Link to="/explore" className="button primary">去探索 <ArrowRight size={17}/></Link></section></>
}

type RecordItem = { id: string; title: string; description: string | null; created_at: string; image_path?: string | null }
function Collection({ title, table, description }: { title: string; table: string; description: string }) {
  const [items, setItems] = useState<RecordItem[]>([])
  const [status, setStatus] = useState(db ? '正在加载…' : '请先配置 Supabase，连接后即可查看真实数据。')
  useEffect(() => {
    let active = true
    if (db) db.from(table).select('*').order('created_at', { ascending: false }).limit(50).then(({ data, error }) => { if (!active) return; if (error) setStatus(`加载失败：${error.message}`); else { const records = (data ?? []) as unknown as RecordItem[]; setItems(records); setStatus(records.length ? '' : '这里还没有内容。') } })
    return () => { active = false }
  }, [table])
  return <main className="inner"><div className="eyebrow">CAMPUSVERSE COMMUNITY</div><h1>{title}</h1><p className="intro">{description}</p>{status && <div className="empty">{status}</div>}<div className="list">{items.map(item => <article key={item.id}>{table === 'photos' && item.image_path && db && <img className="photo-image" src={db.storage.from('campus-photos').getPublicUrl(item.image_path).data.publicUrl} alt={item.title}/>}<h2>{item.title}</h2><p>{item.description}</p><small>{new Date(item.created_at).toLocaleDateString('zh-CN')}</small></article>)}</div></main>
}

function Photos() {
  const [userId, setUserId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    if (!db) return
    db.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data } = db.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  async function uploadPhoto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!db || !userId || !file) return
    const form = event.currentTarget
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 8 * 1024 * 1024) { setMessage('请选择 JPG、PNG、WebP 或 GIF 图片，且文件不超过 8 MB。'); return }
    setBusy(true); setMessage('')
    const path = `${userId}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`
    const { error: uploadError } = await db.storage.from('campus-photos').upload(path, file, { contentType: file.type, upsert: false })
    if (uploadError) { setMessage(`上传失败：${uploadError.message}`); setBusy(false); return }
    const { error: saveError } = await db.from('photos').insert({ title: title.trim(), description: description.trim() || null, image_path: path, user_id: userId })
    if (saveError) { await db.storage.from('campus-photos').remove([path]); setMessage(`保存失败：${saveError.message}`) }
    else { form.reset(); setTitle(''); setDescription(''); setFile(null); setMessage('照片已发布。'); setRefresh(value => value + 1) }
    setBusy(false)
  }
  return <div className="photo-page"><div className="eyebrow">CAMPUSVERSE COMMUNITY</div><h1>校园相册</h1><p className="intro">把校园里的光影和故事，留在这里。</p>
    {!db ? <div className="empty">请先配置 Supabase，连接后即可上传和查看照片。</div> : !userId ? <div className="empty">登录后即可分享照片。<Link to="/account" className="photo-login">前往邮箱登录</Link></div> : <form className="photo-form" onSubmit={uploadPhoto}><h2><Upload size={18}/>分享一张校园照片</h2><label>照片<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" required onChange={e => setFile(e.target.files?.[0] ?? null)}/><small>支持 JPG、PNG、WebP、GIF，最大 8 MB。</small></label><label>标题<input required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} placeholder="给这张照片起个名字"/></label><label>描述（选填）<textarea maxLength={500} value={description} onChange={e => setDescription(e.target.value)} placeholder="记录拍摄地点或当时的故事"/></label><button className="button primary" disabled={busy || !file}>{busy ? '正在上传…' : '发布照片'}</button>{message && <p role="status">{message}</p>}</form>}
    <Collection key={refresh} title="校园相册" table="photos" description="最近分享的校园照片" />
  </div>
}
function Explore() { return <main className="inner"><div className="eyebrow">GO OUT AND EXPLORE</div><h1>探索打卡</h1><p className="intro">走出教室，发现校园里值得停留的地方。</p><div className="empty">打卡地点与记录功能正在建设。</div></main> }
function Account() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  async function signIn(event: React.FormEvent) { event.preventDefault(); if (!db) { setMessage('请先配置 Supabase。'); return }; const callback = new URL(window.location.pathname, window.location.origin); callback.hash = '/account'; const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: callback.toString() } }); setMessage(error ? error.message : '登录链接已发送，请在此浏览器打开邮件链接。') }
  return <main className="inner"><div className="eyebrow">YOUR CAMPUS STORY</div><h1>个人中心</h1><p className="intro">登录后，继续记录你的校园故事。</p><form className="account-form" onSubmit={signIn}><label htmlFor="email">邮箱地址</label><input id="email" type="email" required placeholder="输入你的邮箱" value={email} onChange={e => setEmail(e.target.value)}/><button className="button primary" type="submit">发送登录链接 <ArrowRight size={17}/></button>{message && <p role="status">{message}</p>}</form></main>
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
 const [index,setIndex]=useState(0),[playing,setPlaying]=useState(true),[open,setOpen]=useState(false),[blocked,setBlocked]=useState(false)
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
   top:Math.max(8,Math.min(top,window.innerHeight-player.offsetHeight-8))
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
export default function App() { return <><Header/><GlobalMusicPlayer/><Routes><Route path="/" element={<Home/>}/><Route path="/map" element={<MapPage/>}/><Route path="/photos" element={<Photos/>}/><Route path="/cats" element={<Collection title="校园猫咪" table="cats" description="认识校园里毛茸茸的小伙伴。"/>}/><Route path="/explore" element={<Explore/>}/><Route path="/account" element={<Account/>}/><Route path="*" element={<main className="inner"><h1>页面未找到</h1><Link to="/">返回首页</Link></main>}/></Routes><footer><div><strong>CampusVerse</strong><span>校园里的美好，值得被看见。</span></div><p>Made with <Heart size={13}/> for campus life</p></footer></> }
