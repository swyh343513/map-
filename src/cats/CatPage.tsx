import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, ChevronLeft, ChevronRight, Images, PawPrint, Trash2, X } from 'lucide-react'
import { api, catTag } from '../gallery/api'
import { gallerySite, previewOnly } from '../gallery/mode'
import { currentGuest, hold, publish, release, useGuest } from '../gallery/guest'
import Upload from '../gallery/Upload'
import { places } from '../scene/campus'
import { db } from '../db'
import { examples, localPhoto, submission, type CatPhoto } from './album'
import { localCats, removeCat, saveCat } from './local'
import '../gallery/gallery.css'
import './cats.css'

type Mode = 'loading' | 'local' | 'guest' | 'member' | 'unavailable' | 'trial'
const placeName = (id?: string) => places.find(p => p.id === id)?.name

async function saveTrial(data: FormData, progress: (value: number) => void) {
  const key = currentGuest()?.key
  const url = hold(data.get('image') as File)
  const photo = new Image()
  photo.src = url
  try {
    await photo.decode()
    if (key !== currentGuest()?.key) throw Error()
    publish({
      kind:'photo', cat:true, url, title:String(data.get('title')).trim(),
      place:String(data.get('place')), text:String(data.get('description')), taken:String(data.get('taken')),
    })
  } catch {
    release(url)
    throw Error('游客体验已结束或图片无法读取')
  }
  progress(1)
  return 'trial'
}

function CatViewer({ photos, start, close }: { photos: CatPhoto[]; start: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const photo = photos[index]
  const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return <dialog className="cat-view" ref={dialog} aria-label="猫咪照片大图" onClose={close}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft') move(-1)
      if (e.key === 'ArrowRight') move(1)
    }}>
    <button className="cat-close" aria-label="关闭大图" onClick={close}><X/></button>
    <img key={photo.id} src={photo.full ?? photo.src} alt={photo.title}/>
    <div className="cat-view-nav">
      <button disabled={photos.length === 1} aria-label="上一张" onClick={() => move(-1)}><ChevronLeft/></button>
      <strong>{photo.title}</strong>
      <span>{index + 1} / {photos.length}</span>
      <button disabled={photos.length === 1} aria-label="下一张" onClick={() => move(1)}><ChevronRight/></button>
    </div>
    <div className="cat-caption">
      {photo.description && <p>{photo.description}</p>}
      {photo.label} {photo.taken}
      {photo.place && <Link to={`/map?place=${photo.place}`}>在地图查看{placeName(photo.place)} ↗</Link>}
    </div>
  </dialog>
}

function Archive() {
  const [items, setItems] = useState<{id:string; title:string; description:string}[]>([])
  useEffect(() => {
    let active = true
    db?.from('cats').select('id,title,description').order('created_at', { ascending:false }).limit(50)
      .then(({data}) => { if (active && data) setItems(data) })
    return () => { active = false }
  }, [])
  return items.length > 0 && <details className="cat-archive">
    <summary>往期猫咪档案</summary>
    {items.map(p => <article key={p.id}><h3>{p.title}</h3><p>{p.description}</p></article>)}
  </details>
}

export default function CatPage() {
  const guest = useGuest()
  return <CatBook key={guest?.key ?? 'regular'} guest={guest}/>
}

function CatBook({guest}: {guest: ReturnType<typeof useGuest>}) {
  const [mode, setMode] = useState<Mode>(guest ? 'trial' : previewOnly ? 'local' : 'loading')
  const [tab, setTab] = useState<'全部' | '示范照片' | '我的照片' | '同学投稿'>('全部')
  const [form, showForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, say] = useState('')
  const [problem, setProblem] = useState('')
  const [page, setPage] = useState(0)
  const [version, refresh] = useState(0)
  const [total, setTotal] = useState(0)
  const [photos, setPhotos] = useState<CatPhoto[]>([])
  const [viewer, open] = useState<{photos: CatPhoto[]; start: number}>()
  const local = mode === 'local' || mode === 'unavailable'
  const mine = tab === '我的照片'
  const showExamples = tab === '示范照片' || (tab === '全部' && page === 0)
  const visible = [...(tab === '示范照片' ? [] : photos), ...(showExamples ? examples : [])]

  useEffect(() => {
    window.scrollTo(0, 0)
    if (previewOnly || guest) return
    let active = true
    const check = () => {
      api('me').then(me => {
        if (active) setMode(me.id ? 'member' : 'guest')
      }).catch(() => { if (active) setMode(previous => previous === 'loading' ? 'unavailable' : previous) })
    }
    check()
    window.addEventListener('cv-session', check)
    return () => {
      active = false
      window.removeEventListener('cv-session', check)
    }
  }, [guest])

  useEffect(() => {
    if (mode === 'loading') return
    let active = true
    let urls: string[] = []
    setPhotos([])
    setTotal(0)
    setProblem('')
    async function load() {
      if (guest) {
        const items = guest.items.filter(item => item.kind === 'photo' && item.cat && item.mine)
        setPhotos(items.slice(page * 16, page * 16 + 16).map(item => ({
          id:`trial-${item.id}`, title:item.title, src:item.url, description:item.text,
          place:item.place, taken:item.taken, label:'游客体验 · 仅本次可见',
        })))
        setTotal(items.length)
      } else if (local) {
        const saved = await localCats()
        if (!active) return
        const batch = saved.reverse().slice(page * 16, page * 16 + 16).map(localPhoto)
        urls = batch.map(p => p.src)
        setPhotos(batch)
        setTotal(saved.length)
      } else {
        const params = new URLSearchParams({tag:catTag, mode:mine ? 'mine' : '', offset:String(page * 16)})
        const result = await api(`photos?${params}`)
        if (!active) return
        setPhotos(result.items.map(submission))
        setTotal(result.total)
      }
    }
    load().catch(() => {
      if (active) setProblem(local ? '本机相册读取失败，请检查浏览器储存权限。' : '校园相册加载失败，请稍后重试。')
    })
    return () => {
      active = false
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [mode, local, mine, page, version, guest])

  function reload() {
    setPage(0)
    refresh(n => n + 1)
  }
  async function remove(photo: CatPhoto) {
    if (photo.localId == null || !confirm(`从本机相册删除《${photo.title}》？`)) return
    try {
      await removeCat(photo.localId)
      say('已从本机相册删除。')
      reload()
    } catch {
      say('删除失败，请重试。')
    }
  }
  const tabs = ['全部', '示范照片', ...(!local && !guest ? ['同学投稿'] : []),
    ...(mode === 'member' || local || guest ? ['我的照片'] : [])] as (typeof tab)[]
  return <main className="cat-book">
    <section className="cat-head">
      <img alt="" src={`${import.meta.env.BASE_URL}images/campus-kitten.png`}/>
      <div className="eyebrow"><PawPrint size={16}/> PAW PRINTS　/　科大猫咪档案</div>
      <h1>校园猫咪</h1>
      <p>在校园的哪个角落，你和它打了个照面？</p>
      <div className="cat-actions">
        <button aria-expanded={form} disabled={mode === 'loading' || busy} onClick={() => { showForm(!form); say('') }}>
          {form ? <X size={18}/> : <Camera size={18}/>}{form ? '收起上传' : '上传猫咪照片'}
        </button>
        <Link to="/photos"><Images size={17}/>校园相册</Link>
      </div>
    </section>
    {form && <section className="cv cat-upload" aria-label="上传猫咪照片">
      {mode === 'guest' ? <p>登录校园相册后即可投稿。<button className="cv-primary" onClick={()=>window.dispatchEvent(new Event('cv-login'))}>登录或注册</button></p> :
        <>
          <p>{guest ? '游客照片仅在本次体验中可见，刷新或退出后自动清除。' : local ?
            `${mode === 'unavailable' ? '校园相册暂未连接。' : ''}照片仅保存在当前浏览器，清除网站数据后会丢失。` :
            '照片将自动标记为「校园猫咪」。通过审核后，会出现在校园相册和这里。'}</p>
          {local && gallerySite && <a href={`${gallerySite}/#/cats`}>前往校园相册登录投稿 ↗</a>}
          <Upload place="" cats={guest ? 'trial' : local ? 'local' : 'community'} submit={guest ? saveTrial : local ? saveCat : undefined}
            onBusy={setBusy} done={message => {
              say(message)
              showForm(false)
              setTab('我的照片')
              reload()
            }}/>
        </>}
    </section>}
    {notice && <p role="status" className="cat-message">{notice}</p>}
    <div className="cat-tabs" aria-label="筛选照片">
      {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => {
        setTab(name)
        setPage(0)
        say('')
      }}>{name}</button>)}
      <small>共 {tab === '示范照片' ? examples.length : total + (tab === '全部' ? examples.length : 0)} 张</small>
    </div>
    {problem && <p role="alert">{problem} <button onClick={reload}>重新加载</button></p>}
    <section className="cat-grid" aria-label="猫咪照片墙">
      {visible.map((photo, index) =>
        <article className="cat-card" key={photo.id} data-frame={photo.id}>
          <button className="cat-image" aria-label={`查看${photo.title}`} onClick={() => open({photos:visible, start:index})}>
            <img src={photo.src} alt={photo.title} loading={index < 3 ? 'eager' : 'lazy'}/>
            <strong>{photo.title}</strong>
          </button>
          <div className="cat-byline">
            <span>{[photo.label, placeName(photo.place)].filter(Boolean).join(' · ')}</span>
            {photo.localId != null && <button aria-label={`删除${photo.title}`} onClick={() => remove(photo)}><Trash2 size={16}/></button>}
          </div>
        </article>)}
    </section>
    {!visible.length && !problem && <p className="empty">{mine ? '还没有照片，上传你遇见的小猫吧。' : '还没有公开投稿，先看看示范照片吧。'}</p>}
    {total > 16 && tab !== '示范照片' && <div className="cat-pages">
      <button disabled={!page} onClick={() => setPage(page - 1)}>上一页</button>
      <button disabled={page * 16 + 16 >= total} onClick={() => setPage(page + 1)}>下一页</button>
    </div>}
    {mine && (mode === 'member' || guest) && <Link className="cat-manage" to="/account">去个人中心管理作品 ↗</Link>}
    {db && !guest && <Archive/>}
    {viewer && <CatViewer {...viewer} close={() => open(undefined)}/>}
  </main>
}
