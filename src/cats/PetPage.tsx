import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useSearchParams } from 'react-router-dom'
import { Camera, ChevronLeft, ChevronRight, Images, PawPrint, Trash2, X } from 'lucide-react'
import { api } from '../gallery/api'
import { gallerySite, previewOnly } from '../gallery/mode'
import { currentGuest, hold, publish, release, useGuest } from '../gallery/guest'
import Upload from '../gallery/Upload'
import { places } from '../scene/campus'
import { db } from '../db'
import { collections, countPets, localPhoto, portraits, submission, type AlbumResult, type Journal, type PetCount, type PetPhoto } from './album'
import { petNameOf, nameHint, pets, type Species } from './names'
import { localPets, removePet, savePet } from './local'
import dogCover from '../dogs/photos/ba-jie-ba-yi-01.webp'
import '../gallery/gallery.css'
import './cats.css'
import { PetProfile } from './PetProfile'
import { PetDiscussion } from './PetDiscussion'

type Mode = 'loading' | 'local' | 'guest' | 'member' | 'unavailable' | 'trial'
const placeName = (id?: string) => places.find(p => p.id === id)?.name
const subjects = ({ names }: PetPhoto) => names.length === 2 ?
  `${names[0]}（左） · ${names[1]}（右）` : names.join('、')
const caption = (p: PetPhoto) => p.title === subjects(p) ? p.title : `${subjects(p)} · ${p.title}`
const pageSize = 16

async function saveTrial(kind: Species, data: FormData, progress: (value: number) => void) {
  const { field } = pets[kind]
  const name = petNameOf(data.get(field))
  if (!name) throw Error(nameHint(kind))
  const key = currentGuest()?.key
  const url = hold(data.get('image') as File)
  const photo = new Image()
  photo.src = url
  try {
    await photo.decode()
    if (key !== currentGuest()?.key) throw Error()
    publish({
      kind:'photo', [field]:name, url, title:String(data.get('title')).trim(),
      place:String(data.get('place')), text:String(data.get('description')), taken:String(data.get('taken')),
    })
  } catch {
    release(url)
    throw Error('游客体验已结束或图片无法读取')
  }
  progress(1)
  return 'trial'
}

function PetViewer({ photos, start, close, label, member }: { photos: PetPhoto[]; start: number; close: () => void; label: string; member: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const photo = photos[index]
  const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(() => { if (dialog.current) dialog.current.scrollTop = 0 }, [index])
  return <dialog className="cat-view" ref={dialog} aria-label={`${label}照片大图`} onClose={close}
    onKeyDown={e => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowLeft') move(-1)
      if (e.key === 'ArrowRight') move(1)
    }}>
    <button className="cat-close" aria-label="关闭大图" onClick={close}><X/></button>
    <img key={photo.id} src={photo.full ?? photo.src} alt={caption(photo)}/>
    <div className="cat-view-nav">
      <button disabled={photos.length === 1} aria-label="上一张" onClick={() => move(-1)}><ChevronLeft/></button>
      <strong>{caption(photo)}</strong>
      <span>{index + 1} / {photos.length}</span>
      <button disabled={photos.length === 1} aria-label="下一张" onClick={() => move(1)}><ChevronRight/></button>
    </div>
    <div className="cat-caption">
      {photo.description && <p>{photo.description}</p>}
      {photo.label} {photo.taken}
      {photo.place && <Link to={`/map?place=${photo.place}`}>在地图查看{placeName(photo.place)} ↗</Link>}
    </div>
    {photo.published && <PetDiscussion key={photo.id} photo={photo.id} member={member} login={() => {
      close()
      window.dispatchEvent(new Event('cv-login'))
    }}/>}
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

export default function PetPage({kind}: {kind: Species}) {
  const guest = useGuest()
  return <PetBook key={`${kind}-${guest?.key ?? 'regular'}`} guest={guest} kind={kind}/>
}

function PetBook({guest, kind}: {guest: ReturnType<typeof useGuest>; kind: Species}) {
  const { label, field, tag, route } = pets[kind]
  const [mode, setMode] = useState<Mode>(guest ? 'trial' : previewOnly ? 'local' : 'loading')
  const [member, setMember] = useState('')
  const [tab, setTab] = useState<'全部' | '校园收录' | '我的照片' | '同学投稿'>('全部')
  const [params, setParams] = useSearchParams()
  const [trialPet, setTrialPet] = useState(()=>{
    const name=petNameOf(params.get(kind))
    return portraits[kind].has(name)?name:''
  })
  const selected = guest ? trialPet : petNameOf(params.get(kind))
  const [form, showForm] = useState(false)
  const upload = useRef<HTMLElement>(null)
  const [busy, setBusy] = useState(false)
  const [notice, say] = useState('')
  const [problem, setProblem] = useState('')
  const [page, setPage] = useState(0)
  const [version, refresh] = useState(0)
  const [counts, setCounts] = useState<PetCount[]>([])
  const [journal, setJournal] = useState<Journal>()
  const [loading, setLoading] = useState(true)
  const [photos, setPhotos] = useState<PetPhoto[]>([])
  const [viewer, open] = useState<{photos: PetPhoto[]; start: number}>()
  const local = mode === 'local' || mode === 'unavailable'
  const mine = tab === '我的照片'
  const online = mode === 'member' || mode === 'guest'
  const timeline = !!selected && !mine && tab !== '校园收录'
  const onlyCollection = tab === '校园收录'
  const curated = onlyCollection || tab === '全部' ? collections[kind] : []
  const groups = countPets(curated, onlyCollection ? [] : counts)
  const matches = (p: { names: string[] }) => !selected || p.names.includes(selected)
  const total = onlyCollection ? 0 : counts.reduce((n, pet) => !selected || selected === pet.name ? n + pet.count : n, 0)
  const chosen = curated.filter(matches)
  const showCollection = timeline ? (page + 1) * pageSize >= total : page === 0
  const visible = [...(onlyCollection ? [] : photos.filter(p => matches(p) && (!online || mine || p.published))), ...(showCollection ? chosen : [])]
  // A shared portrait belongs to both albums but appears once on the wall.
  const displayed = chosen.length + total

  function selectPet(name: string) {
    setPage(0)
    if (guest) {
      setTrialPet(name)
      // Clear a previous deep link without adding a guest's own pet name to the URL.
      if (params.has(kind)) setParams({}, {replace:true})
    }
    else setParams(name ? { [kind]: name } : {}, { replace: true })
  }

  const trial = !!guest
  useEffect(() => {
    window.scrollTo(0, 0)
    if (previewOnly || trial) return
    let active = true
    const check = () => {
      api('me').then(me => {
        if (!active) return
        setMember(me.id ?? '')
        setMode(me.id ? 'member' : 'guest')
        if (!me.id) {
          setTab(current => current === '我的照片' ? '全部' : current)
          open(undefined)
        }
      }).catch(() => { if (active) setMode(previous => previous === 'loading' ? 'unavailable' : previous) })
    }
    check()
    window.addEventListener('cv-session', check)
    return () => {
      active = false
      window.removeEventListener('cv-session', check)
    }
  }, [trial])

  const guestItems = guest?.items
  useEffect(() => {
    if (mode === 'loading') return
    let active = true
    let urls: string[] = []
    setPhotos([])
    setJournal(undefined)
    setLoading(true)
    setProblem('')
    async function load() {
      const offset = page * pageSize
      function batch<T extends { names: string[]; taken?: string }>(items: T[]) {
        setCounts(countPets(items))
        const matched = items.filter(matches)
        if (timeline) {
          matched.sort((a, b) => (b.taken || '').localeCompare(a.taken || ''))
          setJournal({ latest: matched[0]?.taken })
        }
        return matched.slice(offset, offset + pageSize)
      }
      if (guestItems) {
        const items = guestItems.flatMap(item => {
          const name = item[field]
          return item.kind === 'photo' && item.mine && name ? [{
            id:`trial-${item.id}`, names:[name], title:item.title, src:item.url, description:item.text,
            place:item.place, taken:item.taken, label:'游客体验 · 仅本次可见',
          }] : []
        })
        setPhotos(batch(items))
      } else if (local) {
        const saved = await localPets(kind)
        if (!active) return
        const items = batch(saved.reverse()).map(localPhoto)
        urls = items.map(p => p.src)
        setPhotos(items)
      } else {
        const query = new URLSearchParams({[route]:'1', [field]:selected, mode:mine ? 'mine' : '', offset:String(offset)})
        if (timeline) query.set('sort', '偶遇')
        const result: AlbumResult = await api(`photos?${query}`)
        if (!active) return
        if (!Array.isArray(result.groups)) throw Error('请更新校园相册服务')
        if (timeline) setJournal({contributors: result.contributors, latest: result.latest})
        setPhotos(result.items.filter(item => item[field]).map(item => submission(item, kind)))
        setCounts(result.groups.flatMap(group => {
          const name = group[field]
          return name ? [{name, count:group.count}] : []
        }))
      }
    }
    load().catch(() => {
      if (active) {
        setCounts([])
        setProblem(local ? '本机相册读取失败，请检查浏览器储存权限。' : '校园相册加载失败，请稍后重试。')
      }
    }).finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [mode, member, local, mine, page, version, guestItems, selected, kind, route, field, timeline])

  function reload() {
    setPage(0)
    refresh(n => n + 1)
  }
  function record() {
    showForm(true)
    say('')
    requestAnimationFrame(() => {
      upload.current?.scrollIntoView({ block: 'center' })
      upload.current?.querySelector<HTMLElement>('[name=location],button')?.focus({ preventScroll:true })
    })
  }
  async function remove(photo: PetPhoto) {
    if (photo.localId == null || !confirm(`从本机相册删除《${caption(photo)}》？`)) return
    try {
      await removePet(photo.localId)
      if (selected && displayed === 1) selectPet('')
      say('已从本机相册删除。')
      reload()
    } catch {
      say('删除失败，请重试。')
    }
  }
  const tabs = ['全部', '校园收录', ...(!local && !guest ? ['同学投稿'] : []),
    ...(mode === 'member' || local || guest ? ['我的照片'] : [])] as (typeof tab)[]
  return <main className="cat-book" data-pet={kind}>
    <section className="cat-head">
      {kind === 'dog' ? <img className="dog-cover" alt="左边是八戒，右边是八一" src={dogCover}/> :
        <img alt="" src={`${import.meta.env.BASE_URL}images/campus-kitten.png`}/>}
      <nav className="pet-species" aria-label="校园萌宠">
        <NavLink to="/cats">猫咪</NavLink>
        <NavLink to="/dogs">小狗</NavLink>
      </nav>
      <h1>{tag}</h1>
      <p>点一点头像，翻开它的校园相册。</p>
      <div className="cat-actions">
        <button aria-expanded={form} disabled={mode === 'loading' || busy} onClick={() => { showForm(!form); say('') }}>
          {form ? <X size={18}/> : <Camera size={18}/>}{form ? '收起上传' : `上传${label}照片`}
        </button>
        <Link to="/photos"><Images size={17}/>校园相册</Link>
      </div>
    </section>
    {form && <section className="cv cat-upload" ref={upload} aria-label={`上传${label}照片`}>
      {mode === 'guest' ? <p>登录校园相册后即可投稿。<button className="cv-primary" onClick={()=>window.dispatchEvent(new Event('cv-login'))}>登录或注册</button></p> :
        <>
          <p>{guest ? '游客照片仅在本次体验中可见，刷新或退出后自动清除。' : local ?
            `${mode === 'unavailable' ? '校园相册暂未连接。' : ''}照片仅保存在当前浏览器，清除网站数据后会丢失。` :
            `照片将自动标记为「${tag}」。通过审核后，会出现在校园相册和这里。`}</p>
          {selected && <p>记录与「{selected}」的偶遇，填上拍摄日期就能按时间回看。请勿透露窝点或投喂位置。</p>}
          {local && gallerySite && <a href={`${gallerySite}/#/${route}`}>前往校园相册登录投稿 ↗</a>}
          <Upload place="" album={guest ? 'trial' : local ? 'local' : 'community'} kind={kind}
            submit={guest ? saveTrial.bind(null,kind) : local ? savePet.bind(null,kind) : undefined}
            selectedPet={selected} petNames={counts.map(pet => pet.name)}
            onBusy={setBusy} done={(message, name) => {
              say(message)
              showForm(false)
              setTab('我的照片')
              selectPet(name)
              reload()
            }}/>
        </>}
    </section>}
    {notice && <p role="status" className="cat-message">{notice}</p>}
    <div className="cat-tabs" role="group" aria-label="照片来源">
      {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => {
        setTab(name)
        setPage(0)
        say('')
      }}>{name}</button>)}
      <small aria-live="polite">{selected ? `「${selected}」` : `${groups.length} 只${label}`} · {displayed} 张照片</small>
    </div>
    {(groups.length > 0 || selected) && <div className="cat-roster" role="group" aria-label={`按${label}名字筛选`}>
      <button aria-pressed={!selected} onClick={() => selectPet('')}><PawPrint size={22}/>全部{label}</button>
      {groups.map(({name, count}) => {
        const portrait = portraits[kind].get(name)
        return <button key={name} aria-pressed={selected === name} onClick={() => selectPet(name)}>
          {portrait ? <img src={portrait} alt=""/> : <span className="cat-initial">{Array.from(name)[0]}</span>}
          <span>{name}<small>{count} 张</small></span>
        </button>
      })}
    </div>}
    {!mine && <PetProfile kind={kind} selected={selected} select={selectPet} online={online && !onlyCollection}
      count={total} journal={journal} record={busy || mode === 'loading' ? undefined : record}
      refresh={reload} view={(photos, start) => open({ photos, start })}/>}
    {problem && !onlyCollection && <p role="alert">{problem} <button onClick={reload}>重新加载</button></p>}
    {timeline && total > 0 && <div className="pet-history">
      <h3>偶遇时间线</h3><small>按拍摄日期倒序 · 未注明日期的照片排在最后</small>
    </div>}
    <section className={`cat-grid${timeline && total > 0 ? ' pet-timeline' : ''}`} aria-label={`${label}照片墙`} aria-busy={!onlyCollection && loading}>
      {visible.map((photo, index) =>
        <article className={`cat-card${photo.wide ? ' cat-wide' : ''}`} key={photo.id} data-frame={photo.id}>
          <button className="cat-image" aria-label={`查看${caption(photo)}`} onClick={() => open({photos:visible, start:index})}>
            <img src={photo.src} alt={caption(photo)} loading={index < 4 ? 'eager' : 'lazy'}/>
            {timeline && total > 0 ? <>
              <small>{photo.taken || (photo.label === '校园收录' ? '校园相册' : '未注明拍摄日期')}</small>
              <strong>{photo.title}</strong>
              {photo.description && <span>{photo.description}</span>}
            </> : <>
              <strong>{subjects(photo)}</strong>
              {photo.title !== subjects(photo) && <span>{photo.title}</span>}
            </>}
          </button>
          <div className="cat-byline">
            <span>{[photo.label, placeName(photo.place)].filter(Boolean).join(' · ')}</span>
            {photo.localId != null && <button aria-label={`删除${photo.title}`} onClick={() => remove(photo)}><Trash2 size={16}/></button>}
          </div>
        </article>)}
    </section>
    {!visible.length && (onlyCollection || (!loading && !problem)) && <p className="empty">{selected ?
      `这里还没有「${selected}」的照片。` : mine ? `还没有照片，上传你遇见的${label}吧。` : '还没有公开投稿，先看看校园收录吧。'}</p>}
    {total > pageSize && !onlyCollection && <div className="cat-pages">
      <button disabled={!page} onClick={() => setPage(page - 1)}>上一页</button>
      <button disabled={(page + 1) * pageSize >= total} onClick={() => setPage(page + 1)}>下一页</button>
    </div>}
    {mine && (mode === 'member' || guest) && <Link className="cat-manage" to="/account">去个人中心管理作品 ↗</Link>}
    {kind === 'cat' && db && !guest && <Archive/>}
    {viewer && <PetViewer {...viewer} label="萌宠" member={member} close={() => open(undefined)}/>}
  </main>
}
