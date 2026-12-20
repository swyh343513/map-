import {previewOnly,managed} from '../gallery/mode'
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { PhotoCapture } from './CampusScene'
import { Camera, Map as MapView, ArrowLeft, ChevronRight, Download, Eye, EyeOff, Globe2, MapPin, Maximize, Minus, Pencil, Plus, RotateCcw, Sun, Moon, Undo2, X } from 'lucide-react'
import { Link,useSearchParams } from 'react-router-dom'
import { places, regions, type Region } from './campus'
import { officialScenes, officialSceneUrl, officialMapUrl, officialTourUrl, type OfficialScene } from './officialTour'
import './map.css'
import './night.css'
import { WalkEntry, WalkPanel } from './WalkPanel'
import { WalkSession } from './walkSession'
import type { MapLayout, MapTransform } from './EditableGroup'

declare const __PUBLISHED_CAMPUS_LAYOUT__: unknown
// Resolve the published transforms before the first frame, including offline builds.
const published=typeof __PUBLISHED_CAMPUS_LAYOUT__==='undefined'
  ? (window as Window & {campusLayout?:unknown}).campusLayout
  : __PUBLISHED_CAMPUS_LAYOUT__
const defaults:MapLayout=validLayout(published)?published:{}
const revision=Array.from(JSON.stringify(defaults)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
const layoutKey='campusverse-map-layout-plan-v5-'+revision.toString(16)
function validLayout(input:unknown):input is MapLayout{
  if(!input || typeof input!=='object' || Array.isArray(input))return false
  return Object.entries(input).every(([id,v])=>{
    if(!/^[a-z0-9-]+$/.test(id)||!v||typeof v!=='object')return false
    const kind=v.kind
    if(id.startsWith('added-') !== (typeof kind==='string' && kind.length>0))return false
    return [v.x,v.z,v.scaleX,v.scaleZ,v.rotation].every(Number.isFinite)
      && Math.max(Math.abs(v.x),Math.abs(v.z))<=1000 && v.scaleX>0 && v.scaleX<=10 && v.scaleZ>0 && v.scaleZ<=10
      && (!kind||['tree','pavilion','crown-pavilion','lamp','bridge'].includes(kind)||places.some(p=>p.model&&kind==='building:'+p.model))
  })
}
const Entry=lazy(()=>import("../gallery/Access").then(x=>({default:x.Entry})))
const Gallery=lazy(()=>previewOnly ? import('../gallery/Preview') : import('../gallery/Gallery'))
const CampusScene = lazy(() => import('./CampusScene'))

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <div className="scene-message" role="alert"><h2>3D场景加载遇到问题</h2><p>请使用支持 WebGL 的浏览器，并启用硬件加速。</p><button onClick={() => window.location.reload()}>重新加载</button></div>
    return this.props.children
  }
}

export default function MapPage() {
  const [walk,setWalk]=useState<WalkSession|null>(null)
  const exitWalk=useCallback(()=>setWalk(null),[])
  const [selected, setSelected] = useState<string | null>(null)
  const [region, setRegion] = useState<Region>('all')
  const [search, setSearch] = useState('')
  const [reset, setReset] = useState(0)
  const [zoom, setZoom] = useState(0)
  const [overhead,setOverhead]=useState(false)
  const [dusk, setDusk] = useState(()=>{
    try{return localStorage.getItem('campus-night')==='1'}catch{return false}
  })
  useEffect(()=>{
    function toggle(e:KeyboardEvent){
      if(e.repeat||e.isComposing||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.key.toLowerCase()!=='n')return
      if(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select,[role="textbox"]')))return
      setDusk(v=>!v)
    }
    window.addEventListener('keydown',toggle)
    return ()=>window.removeEventListener('keydown',toggle)
  },[])
  useEffect(()=>{
    try{localStorage.setItem('campus-night',dusk?'1':'0')}catch{}
  },[dusk])
  const [scenic,setScenic]=useState(false)
  const [photoError,setPhotoError]=useState(false)
  const capture=useRef<PhotoCapture|null>(null)
  useEffect(()=>{
    if(!scenic)return
    function exit(event:KeyboardEvent){if(event.key==='Escape')setScenic(false)}
    window.addEventListener('keydown',exit)
    return ()=>window.removeEventListener('keydown',exit)
  },[scenic])
  async function savePhoto(){
    setPhotoError(false)
    try{
      if(!capture.current)throw new Error('场景尚未加载')
      const url=URL.createObjectURL(await capture.current())
      const link=document.createElement('a')
      link.download=['CampusVerse',place?.name??regions.find(item=>item.id===region)?.name,dusk?'夜晚':'白天',Date.now()].join('-')+'.png'
      link.href=url
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),10000)
    }catch{setPhotoError(true)}
  }
  const [labels, setLabels] = useState(true)
  const [quality, setQuality] = useState<'low'|'standard'|'high'>(()=>{
    const cores=navigator.hardwareConcurrency||4
    const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory??8
    return cores<=4||memory<=4||matchMedia('(max-width: 600px)').matches?'low':'standard'
  })
  const [ready, setReady] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const [tourOpen, setTourOpen] = useState(false)
  const [tourSearch, setTourSearch] = useState('')
  const [tourCategory, setTourCategory] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [addModelKind,setAddModelKind]=useState<string|null>(null)
  const [modelScale,setModelScale]=useState(1)
  const [addedCount,setAddedCount]=useState(0)
  const [layout,setLayout]=useState<MapLayout>(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem(layoutKey)??'null')
      if(validLayout(saved))return saved
    } catch { /* Storage may be disabled. */ }
    return defaults
  })
  const [storageError,setStorageError]=useState(false)
  const [editTarget, setEditTarget] = useState<{id:string;title:string}|null>(null)
  const redoStack=useRef<MapLayout[]>([])
  const history = useRef<MapLayout[]>([])
  const edited=useRef(false)
  useEffect(()=>{if(edited.current)try{localStorage.setItem(layoutKey,JSON.stringify(layout))}catch{setStorageError(true)}},[layout])
  const beginEdit = useCallback(() => { edited.current=true; redoStack.current=[]; history.current = [...history.current.slice(-49), layout] }, [layout])
  const changeLayout = useCallback((id:string,value:MapTransform) => setLayout(current => ({...current,[id]:value})),[])
  function adjustLayout(patch:Partial<MapTransform>) { if(!editTarget) return; beginEdit(); const current=layout[editTarget.id] ?? {x:0,z:0,scaleX:1,scaleZ:1,rotation:0}; setLayout(value=>({...value,[editTarget.id]:{...current,...patch}})) }
  function undoEdit() { const previous=history.current.pop(); if(previous){redoStack.current.push(layout);setLayout(previous)} }
  function redoEdit(){
    const next=redoStack.current.pop()
    if(next){history.current.push(layout);setLayout(next);setEditTarget(null)}
  }
  function exportLayout() { const blob=new Blob([JSON.stringify(layout,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download='campus-layout.json'; link.click(); URL.revokeObjectURL(url) }
  function importLayout(file?:File) { if(!file) return; if(file.size>1024*1024){window.alert('布局文件过大，请导入 1 MB 以内的文件');return} file.text().then(text=>{ const parsed=JSON.parse(text) as MapLayout; if(!validLayout(parsed)) throw new Error('文件格式不正确'); beginEdit(); setLayout(parsed);setEditTarget(null) }).catch(()=>window.alert('布局文件无法读取，请选择导出的 campus-layout.json')) }
  const onReady = useCallback(() => setReady(true), [])
  const place = places.find(item => item.id === selected)
  const placeScenes = officialScenes.filter(scene => scene.placeId === selected)
  const tourScenes = officialScenes.filter(scene => (!tourCategory || scene.category === tourCategory) && scene.name.includes(tourSearch.trim()))
  const visiblePlaces = places.filter(item =>
    (region === 'all' || item.region === region) && [item.name,item.category,...(item.aliases??[])].join(" ").includes(search.trim()))

  const [params]=useSearchParams()
  const [layer,setLayer]=useState(false)
  const [album,setAlbum]=useState('')
  const [preview,setPreview]=useState('')
  useEffect(()=>{
    const id=params.get('place')
    if(id&&places.some(p=>p.id===id))selectPlace(id)
  },[params])
  function selectPlace(id: string) {
    setAlbum('');setPreview('')
    setTourOpen(false)
    if(editMode)setEditMode(false)
    setSelected(id)
    setReset(value => value + 1)
  }

  function changeRegion(value: Region) {
    setTourOpen(false)
    setRegion(value)
    setSelected(null)
    setSearch('')
    setReset(value => value + 1)
  }

  function resetView() { setRegion("all"); setOverhead(false); setSelected(null); setTourOpen(false); setReset(value => value + 1) }
  function locateTourScene(scene: OfficialScene) {
    const target = places.find(item => item.id === scene.placeId)
    if (!target) return
    setRegion(target.region)
    setSearch('')
    selectPlace(target.id)
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.querySelector('.campus-map')?.requestFullscreen()
      setFullscreenError('')
    } catch { setFullscreenError('当前浏览器无法进入全屏，请使用页面视图。') }
  }

  return <main data-night={dusk} className={walk?'campus-map walking':scenic?'campus-map scenic':'campus-map'}>
    <div className="scene-canvas"><SceneBoundary><Suspense fallback={<div className="scene-message">正在加载地图引擎…</div>}><CampusScene walk={walk} photos={layer&&!editMode&&!scenic&&!walk} onAlbum={(id,cover)=>{selectPlace(id);setAlbum(id);setPreview(cover||'')}} photoRef={capture} overhead={overhead} selected={editMode?null:selected} region={region} onSelect={editMode||scenic||walk ? ()=>{} : selectPlace} reset={reset} zoom={zoom} dusk={dusk} labels={labels && !editMode && !scenic && !walk} quality={quality} onReady={onReady} editMode={editMode} layout={walk?defaults:layout} onLayoutChange={changeLayout} onEditPick={(id,title)=>setEditTarget({id,title})} onEditStart={beginEdit} editSelectionId={editTarget?.id} addModelKind={addModelKind} modelScale={walk?1:modelScale} onAddModel={(x,z,kind)=>{beginEdit();const id='added-'+Date.now()+'-'+addedCount;setAddedCount(n=>n+1);setLayout(current=>({...current,[id]:{x,z,scaleX:1,scaleZ:1,rotation:0,kind}}));setEditTarget({id,title:'新建模型'});setAddModelKind(null)}}/></Suspense></SceneBoundary></div>
    {walk?<WalkPanel session={walk} exit={exitWalk} capture={capture}/>:<>
    {!scenic&&!editMode&&<WalkEntry ready={ready} join={async(name,look,avatar)=>{
      const {lamps}=await import('./planting')
      resetView()
      setWalk(new WalkSession(name,defaults,look,lamps,avatar))
    }}/>}
    <div className="map-heading"><Link to="/" className="map-back" aria-label="返回首页"><ArrowLeft size={18}/></Link><div><span>HUNAN UNIVERSITY OF SCIENCE AND TECHNOLOGY</span><h1>湖南科技大学</h1><p>湘潭 · 主校区漫游</p>{!editMode&&<p className="touch-hint">单指平移 · 双指缩放、旋转和调俯仰</p>}</div></div>
    <nav className="map-regions" aria-label="校园分区">{regions.map(item => <button key={item.id} aria-pressed={region===item.id} onClick={() => changeRegion(item.id)}>{item.name}</button>)}</nav>
    <label className="map-search"><span className="sr-only">搜索校园地点</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索教学楼、生活区…" aria-label="搜索校园地点"/></label>
    {!editMode&&!scenic&&<button className="map-tour-button scenic-open" disabled={!ready} onClick={()=>{setTourOpen(false);setScenic(true);setPhotoError(false)}}><Camera size={15}/>观景</button>}
    {scenic&&<div className="scenic-bar">
      <button className="time-toggle" title="切换昼夜 (N)" aria-pressed={dusk} onClick={()=>setDusk(v=>!v)}>{dusk?<Moon size={16}/>:<Sun size={16}/>} {dusk?'夜晚':'白天'}</button>
      <button className="photo-save" onClick={savePhoto}><Camera size={16}/>保存照片</button>
      <button onClick={()=>setScenic(false)}><X size={16}/>退出观景</button>
      {photoError&&<span role="alert">无法保存，请重试或使用系统截图。</span>}
    </div>}
    <button className="map-tour-button" aria-expanded={tourOpen} aria-controls="official-tour-panel" onClick={() => { setEditMode(false);setTourOpen(value => !value); setSelected(null) }}><Globe2 size={15}/>官网全景</button>
    <aside className="map-places" aria-label="校园地点"><div className="map-places-title"><MapPin size={16}/><h2>校园地点 · {visiblePlaces.length}</h2></div>{visiblePlaces.map(item => <button key={item.id} className={selected === item.id ? 'place-button active' : 'place-button'} onClick={() => selectPlace(item.id)}><span><strong>{item.name}</strong><small>{item.category}</small></span><ChevronRight size={15}/></button>)}{visiblePlaces.length===0 && <p className="map-no-results" role="status">没有找到这个地点，试试其他名称。</p>}</aside>
    {place && <aside key={place.id} className="map-detail" aria-live="polite">
      <button className="detail-close" aria-label="关闭地点详情" onClick={() => setSelected(null)}><X size={17}/></button>
      <span className="detail-category">{place.category}</span><h2>{place.name}</h2><Suspense fallback={<p>{place.description}</p>}><Gallery key={place.id+album+preview} place={place.id} initial={album===place.id?'光影相册':''} preview={preview} focus={selectPlace}><p>{place.description}</p>
      {place.references && <div className="detail-references">
        <h3>实景参考</h3>
        {place.references.map(reference => <a key={reference.url} href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title} ↗</a>)}
      </div>}
      {placeScenes.length > 0 && <div className="detail-references detail-tour">
        <h3>官网实景全景</h3>
        {placeScenes.map(scene => <a key={scene.id} href={officialSceneUrl(scene.id)} target="_blank" rel="noopener noreferrer">{scene.name} ↗</a>)}
      </div>}
      <div className="detail-status">{place.modelStatus}</div></Gallery></Suspense>
    </aside>}
    {tourOpen && <aside className="map-detail tour-panel" id="official-tour-panel" aria-label="官网全景目录">
      <button className="detail-close" aria-label="关闭官网全景目录" onClick={() => setTourOpen(false)}><X size={17}/></button>
      <span className="detail-category">湖南科技大学 · 云游科大</span>
      <h2>官网全景 · {officialScenes.length}</h2>
      <div className="tour-filters">
        <input type="search" aria-label="搜索官网全景" placeholder="搜索建筑、学院、实验室…" value={tourSearch} onChange={event => setTourSearch(event.target.value)}/>
        <select aria-label="全景分类" value={tourCategory} onChange={event => setTourCategory(event.target.value)}>
          <option value="">全部分类</option>
          {[...new Set(officialScenes.map(scene => scene.category))].map(category => <option key={category}>{category}</option>)}
        </select>
      </div>
      <div className="tour-list">
        {tourScenes.map(scene => <div className="tour-item" key={scene.id}>
          <a href={officialSceneUrl(scene.id)} target="_blank" rel="noopener noreferrer"><strong>{scene.name} ↗</strong><small>{scene.category}</small></a>
          {scene.placeId && <button onClick={() => locateTourScene(scene)} aria-label={`定位${scene.name}`}><MapPin size={14}/></button>}
        </div>)}
        {tourScenes.length === 0 && <p role="status">没有找到对应全景，试试其他名称。</p>}
      </div>
      <div className="tour-sources"><a href={officialTourUrl} target="_blank" rel="noopener noreferrer">进入官网全景 ↗</a><a href={officialMapUrl} target="_blank" rel="noopener noreferrer">官网校园地图 ↗</a></div>
      <div className="detail-status">公开目录核对于2026年12月6日。全景在新标签页打开，标有定位按钮的条目可返回三维场景中的对应地点。</div>
    </aside>}
    <div className="map-tools">{managed&&!editMode&&<Suspense><Entry map/></Suspense>}{!previewOnly&&!editMode&&<button title="照片图层" aria-label="照片图层" aria-pressed={layer} onClick={()=>setLayer(!layer)}><Camera size={17}/></button>}<button aria-label={overhead?"恢复鸟瞰":"正上方俯视"} title={overhead?"恢复鸟瞰":"正上方俯视"} aria-pressed={overhead} onClick={()=>setOverhead(value=>!value)}><MapView size={18}/></button><button onClick={() => setZoom(value => value + 1)} aria-label="放大" title="放大"><Plus size={18}/></button><button onClick={() => setZoom(value => value - 1)} aria-label="缩小" title="缩小"><Minus size={18}/></button><span/><button onClick={resetView} aria-label="重置视角" title="重置视角"><RotateCcw size={17}/></button><button onClick={() => setLabels(value => !value)} aria-label={labels ? '隐藏地点标签' : '显示地点标签'} title="地点标签" aria-pressed={labels}>{labels ? <Eye size={17}/> : <EyeOff size={17}/>}</button><button onClick={toggleFullscreen} aria-label="切换全屏" title="全屏"><Maximize size={17}/></button></div>
    <div className="map-environment"><button className="time-toggle" aria-keyshortcuts="N" title="切换昼夜 (N)" onClick={() => setDusk(value => !value)} aria-pressed={dusk}>{dusk ? <Moon size={16}/> : <Sun size={16}/>} {dusk ? '夜晚' : '白天'}</button><select aria-label="画质" value={quality} onChange={event => setQuality(event.target.value as 'low'|'standard'|'high')}><option value="low">节能画质</option><option value="standard">均衡画质</option><option value="high">精细画质</option></select></div>
    <button className="map-editor-toggle" aria-pressed={editMode} onClick={() => {setEditMode(value=>!value);setTourOpen(false);setSelected(null);setAddModelKind(null)}}><Pencil size={15}/>{editMode?'退出编辑':'编辑地图'}</button>
    {editMode && <aside className="map-editor-panel"><strong>{editTarget?.title ?? '编辑模式'}</strong><p>选模型后在地图上点击放置；拖动物件可移动。</p><label>添加模型<select value={addModelKind??''} onChange={e=>setAddModelKind(e.target.value||null)}><option value="">选择后点击地图</option><option value="tree">树木</option>{places.filter((place,index,list)=>place.model && list.findIndex(item=>item.model===place.model)===index).map(place=><option key={place.model} value={`building:${place.model}`}>{place.name}</option>)}<option value="lamp">路灯</option><option value="pavilion">涵虚阁</option><option value="crown-pavilion">六角亭</option><option value="bridge">桥梁</option></select></label><label>预览比例 <input type="range" min="0.6" max="1.8" step="0.05" value={modelScale} onChange={e=>setModelScale(Number(e.target.value))}/>{Math.round(modelScale*100)}%</label>{editTarget && <><label>横向尺寸 <input type="range" min="0.35" max="2.5" step="0.05" value={layout[editTarget.id]?.scaleX??1} onChange={e=>adjustLayout({scaleX:Number(e.target.value)})}/></label><label>纵向尺寸 <input type="range" min="0.35" max="2.5" step="0.05" value={layout[editTarget.id]?.scaleZ??1} onChange={e=>adjustLayout({scaleZ:Number(e.target.value)})}/></label><label>方向 <input type="range" min={-3.14} max={3.14} step="0.05" value={layout[editTarget.id]?.rotation??0} onChange={e=>adjustLayout({rotation:Number(e.target.value)})}/></label></>}<div className="editor-actions"><button onClick={()=>{undoEdit();setEditTarget(null)}} disabled={!history.current.length}><Undo2 size={14}/>撤销</button><button onClick={redoEdit} disabled={!redoStack.current.length}>重做</button><button onClick={exportLayout}><Download size={14}/>导出布局</button><label className="editor-import">导入布局<input type="file" accept="application/json,.json" onChange={e=>{importLayout(e.target.files?.[0]);e.target.value=''}}/></label></div><small>{storageError?'本机存储不可用，请导出备份。':'物件修改自动保存在本机。预览比例仅本次有效。'}导出后提交 campus-layout.json 才能让访客看到。</small></aside>}
    <div className="map-bottom"><span className="map-ready"><i/>{ready ? '3D实时场景' : '场景加载中'}</span><span className="map-instructions">拖动旋转 · 滚轮缩放 · 右键平移<span>单指平移 · 双指捏合缩放 · 双指横滑旋转、竖滑调俯仰</span></span><span className="model-note">校方索引图与鸟瞰图 · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者</a></span></div>
    {fullscreenError && <p className="fullscreen-error" role="status">{fullscreenError}</p>}
    </>}
  </main>
}
