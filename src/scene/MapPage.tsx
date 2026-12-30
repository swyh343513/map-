import { useStudio, periods, weatherTypes } from './Studio'
import { useMemo } from 'react'
import { itinerary } from '../guide/itinerary'
import { readRoute } from '../guide/journey'
import { findPlaces, mapLayers, normalizeBuildings } from '../guide/directory'
import { signs } from './wayfinding'
import { useRecord } from '../guide/useJournal'
import { TrailPanel, useFlight } from './TrailPanel'
import { makePostcard } from './postcard'
import { PlaceActions } from '../guide/TripBook'
import {useGuestMode,useGuest} from '../gallery/guest'
import {previewOnly} from '../gallery/mode'
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { PhotoCapture } from './CampusScene'
import { Camera, Map as MapView, ArrowLeft, ChevronRight, Download, Eye, EyeOff, Globe2, MapPin, Maximize, Minus, Pencil, Plus, RotateCcw, Sun, Moon, Undo2, X } from 'lucide-react'
import { Link,useSearchParams } from 'react-router-dom'
import { places, regions, type Region } from './campus'
import { officialScenes, officialSceneUrl, officialMapUrl, officialTourUrl, type OfficialScene } from './officialTour'
import './map.css'
import './night.css'
import type { MapLayout, MapTransform } from './EditableGroup'

import { defaults, layoutKey, readLayout, validLayout } from './mapSettings'
import { NearbyFood } from '../food/NearbyFood'
import { SeasonPicker, useMapPreview, useSeason } from '../Season'

import Gallery from '../gallery/Album'
const CampusScene = lazy(() => import('./CampusScene'))

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <div className="scene-message" role="alert"><h2>3D场景加载遇到问题</h2><p>请使用支持 WebGL 的浏览器，并启用硬件加速。</p><button onClick={() => window.location.reload()}>重新加载</button></div>
    return this.props.children
  }
}

function MapAccount(){
 const guest=useGuest()
 return <button className="map-account" aria-label={guest?'游客中心':'登录或个人中心'} onClick={()=>guest?location.hash='/account':window.dispatchEvent(new Event('cv-login'))}>{guest?.avatar||'👤'}</button>
}
export default function MapPage() {
  const {season}=useSeason()
  const guest=useGuestMode()
  const [selected, setSelected] = useState<string | null>(null)
  const [region, setRegion] = useState<Region>('all')
  const [search, setSearch] = useState('')
  const [reset, setReset] = useState(0)
  const [zoom, setZoom] = useState(0)
  const [overhead,setOverhead]=useState(false)
  const [previewTime,clearTime] = useMapPreview('time')
  const [savedNight, setSavedNight] = useState(()=>{
    try{return localStorage.getItem('campus-night')==='1'}catch{return false}
  })
  const [params,setParams]=useSearchParams()
  const [scenic,setScenic]=useState(()=>params.get('view')==='scenic'&&!params.has('from'))
  const studio=useStudio(scenic,()=>setReset(n=>n+1))
  const period=studio.tone??(previewTime==='night'||(previewTime!=='day'&&savedNight)?'night':'day')
  const dusk = period==='night'
  const setTone=studio.setTone
  const exitScene=useCallback(()=>{
    setScenic(false)
    if(params.has('view')){const next=new URLSearchParams(params);next.delete('view');setParams(next,{replace:true})}
  },[params,setParams])
  const toggleTime = useCallback(()=>{
    setTone(undefined)
    clearTime()
    setSavedNight(!dusk)
    try{localStorage.setItem('campus-night',dusk?'0':'1')}catch{}
  },[clearTime,dusk,setTone])
  useEffect(()=>{
    function toggle(e:KeyboardEvent){
      if(e.repeat||e.isComposing||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.key.toLowerCase()!=='n')return
      if(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select,[role="textbox"]')))return
      toggleTime()
    }
    window.addEventListener('keydown',toggle)
    return ()=>window.removeEventListener('keydown',toggle)
  },[toggleTime])
  const [photoError,setPhotoError]=useState(false)
  const capture=useRef<PhotoCapture|null>(null)
  useEffect(()=>{
    if(!scenic)return
    function exit(event:KeyboardEvent){if(event.key==='Escape')exitScene()}
    window.addEventListener('keydown',exit)
    return ()=>window.removeEventListener('keydown',exit)
  },[scenic,exitScene])
  const [saving,setSaving]=useState(false)
  async function savePhoto(card=false){
    if(saving)return
    setSaving(true)
    setPhotoError(false)
    try{
      if(!capture.current)throw new Error('场景尚未加载')
      const photo=await capture.current()
      const title=studio.label || place?.name || regions.find(item=>item.id===region)?.name || '科大四季'
      const url=URL.createObjectURL(card?await makePostcard(photo,title,season,periods[period]+(studio.weather==='season'?'':' · '+weatherTypes[studio.weather])):photo)
      const link=document.createElement('a')
      link.download=[card?'科大明信片':'CampusVerse',title,season,periods[period],Date.now()].join('-')+'.png'
      link.href=url
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),10000)
    }catch{setPhotoError(true)}finally{setSaving(false)}
  }
  const [labels, setLabels] = useState(true)
  const setting = useRecord('cv-map-quality-v1')
  const preference = setting.value === 'low' || setting.value === 'standard' || setting.value === 'high' ? setting.value : 'auto'
  const [automatic] = useState<'low'|'standard'>(()=>{
    const cores=navigator.hardwareConcurrency||4
    const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory??8
    return cores<=4||memory<=4||matchMedia('(max-width: 600px)').matches?'low':'standard'
  })
  const quality = preference === 'auto' ? automatic : preference
  const [ready, setReady] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const [tourOpen, setTourOpen] = useState(false)
  const [tourSearch, setTourSearch] = useState('')
  const [tourCategory, setTourCategory] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [addModelKind,setAddModelKind]=useState<string|null>(null)
  const [modelScale,setModelScale]=useState(1)
  const [addedCount,setAddedCount]=useState(0)
  const [layout,setLayout]=useState<MapLayout>(readLayout)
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
  const [themeLayer,setThemeLayer]=useState('')
  const group = mapLayers.find(g=>g.name===themeLayer)
  const visiblePlaces = useMemo(()=>findPlaces(search, places.filter(item =>
    (!group || group.ids.includes(item.id)) && (region === 'all' || item.region === region)
  )),[search,group,region])
  const filterIds = useMemo(()=>group || search.trim() ? visiblePlaces.map(p=>p.id) : undefined,[group,search,visiblePlaces])
  const list = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const searching = !!search.trim() && !place && !tourOpen && !editMode && !scenic
  const canExpand = searching && !visiblePlaces.length && (group || region !== 'all') && findPlaces(search).length > 0
  useEffect(()=>{list.current?.scrollTo(0,0)},[visiblePlaces,searching])
  function updateSearch(value:string) {
    setSearch(value)
    setSelected(null)
    setTourOpen(false)
  }
  function submitSearch() {
    const term = normalizeBuildings(search.trim())
    if (!term) return
    const exact = visiblePlaces.filter(p => [p.name, ...p.name.split(' · ')]
      .some(name => normalizeBuildings(name) === term))
    if (exact.length === 1) selectPlace(exact[0].id)
    else if (visiblePlaces.length === 1) selectPlace(visiblePlaces[0].id)
    else input.current?.blur()
  }

  const plan=useMemo(()=>params.has('from') && params.has('to')? itinerary(readRoute(params),params.get('mode')==='bike'):null,[params])
  const {flight,play,setStop}=useFlight(plan)
  const requestedPlace=flight?null:params.get('place')
  useEffect(()=>{
    if(plan){setSelected(null);setRegion('all');setEditMode(false);setScenic(false);setModelScale(1)}
  },[plan])
  const [layer,setLayer]=useState(false)
  const [album,setAlbum]=useState('')
  const [preview,setPreview]=useState('')
  useEffect(()=>{
    if(requestedPlace&&places.some(p=>p.id===requestedPlace)){
      window.scrollTo(0,0)
      selectPlace(requestedPlace)
    }
  },[requestedPlace])
  function selectPlace(id: string) {
    input.current?.blur()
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

  function resetView() { setThemeLayer(''); setSearch(''); setRegion("all"); setOverhead(false); setSelected(null); setTourOpen(false); setReset(value => value + 1) }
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

  return <main data-weather={studio.weather} data-period={period} data-night={dusk} data-season={season} className={flight?'campus-map on-trail':scenic?'campus-map scenic':'campus-map'}>
    <div className="scene-canvas"><SceneBoundary><Suspense fallback={<div className="scene-message">正在加载地图引擎…</div>}><CampusScene period={period} weather={studio.weather} aerial={studio.aerial} filterIds={filterIds} route={flight} photos={!flight&&!guest&&layer&&!editMode&&!scenic} onAlbum={(id,cover)=>{selectPlace(id);setAlbum(id);setPreview(cover||'')}} photoRef={capture} overhead={overhead} selected={editMode?null:selected} region={region} onSelect={flight||editMode||scenic ? ()=>{} : selectPlace} reset={reset} zoom={zoom} dusk={dusk} labels={!flight && labels && !editMode && !scenic} quality={quality} onReady={onReady} editMode={!flight && editMode} layout={flight?defaults:layout} onLayoutChange={changeLayout} onEditPick={(id,title)=>setEditTarget({id,title})} onEditStart={beginEdit} editSelectionId={editTarget?.id} addModelKind={addModelKind} modelScale={modelScale} onAddModel={(x,z,kind)=>{beginEdit();const id='added-'+Date.now()+'-'+addedCount;setAddedCount(n=>n+1);setLayout(current=>({...current,[id]:{x,z,scaleX:1,scaleZ:1,rotation:0,kind}}));setEditTarget({id,title:'新建模型'});setAddModelKind(null)}}/></Suspense></SceneBoundary></div>
    {flight?<TrailPanel flight={flight} play={play} setStop={setStop} ready={ready} refit={()=>setReset(n=>n+1)}/>:<>
    {!scenic&&!editMode&&!place&&<Link className="passport-link" to="/explore">集章册</Link>}
    <div className="map-heading"><Link to="/" className="map-back" aria-label="返回首页"><ArrowLeft size={18}/></Link><div><span>HUNAN UNIVERSITY OF SCIENCE AND TECHNOLOGY</span><h1>湖南科技大学</h1><p>湘潭 · 主校区全景</p>{!editMode&&<p className="touch-hint">单指平移 · 双指缩放、旋转和调俯仰</p>}</div></div>
    <nav className="map-regions" aria-label="校园分区">{regions.map(item => <button key={item.id} aria-pressed={region===item.id} onClick={() => changeRegion(item.id)}>{item.name}</button>)}</nav>
    <div className="map-search">
      <input ref={input} type="search" value={search} enterKeyHint="search" autoComplete="off"
        onFocus={e=>{if(search && !editMode){e.target.select();updateSearch(search)}}}
        onChange={event => updateSearch(event.target.value)}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing || e.keyCode===229)return
          if(e.key==='Enter'){e.preventDefault();submitSearch()}
          if(e.key==='Escape'){e.preventDefault();updateSearch('');e.currentTarget.blur()}
        }}
        placeholder="搜八教、南图、食堂…" aria-label="搜索校园地点"/>
      {search && <button aria-label="清空地点搜索" onClick={()=>updateSearch('')}><X size={16}/></button>}
    </div>
    {!editMode&&!scenic&&<button className="map-tour-button scenic-open" disabled={!ready} onClick={()=>{setTourOpen(false);setScenic(true);setPhotoError(false)}}><Camera size={15}/>观景</button>}
    <SeasonPicker/>
    {scenic&&studio.panel(period)}
    {scenic&&<div className="scenic-bar">
      <button className="photo-save" disabled={saving} onClick={()=>savePhoto()}><Camera size={16}/>保存照片</button>
      <button className="postcard-save" disabled={saving} onClick={()=>savePhoto(true)}><Download size={16}/>存明信片</button>
      <button onClick={exitScene}><X size={16}/>退出观景</button>
      {photoError&&<span role="alert">无法保存，请重试或使用系统截图。</span>}
    </div>}
    <button className="map-tour-button" aria-expanded={tourOpen} aria-controls="official-tour-panel" onClick={() => { setEditMode(false);setTourOpen(value => !value); setSelected(null) }}><Globe2 size={15}/>官网全景</button>
    <aside ref={list} className={searching?'map-places searching':'map-places'} aria-label="校园地点"><select className="theme-layer" aria-label="校园主题图层" value={themeLayer} onChange={e=>{setThemeLayer(e.target.value);updateSearch('')}}>
      <option value="">全部图层</option>{mapLayers.map(g=><option key={g.name}>{g.name}</option>)}
    </select>
      <div className="map-places-title"><MapPin size={16}/><h2 aria-live="polite">{searching?'搜索结果':'校园地点'} · {visiblePlaces.length}</h2></div>
      {visiblePlaces.map(item => {
        const sign = signs[item.id]
        return <button key={item.id} data-kind={sign.kind} className={selected === item.id ? 'place-button active' : 'place-button'} onClick={() => selectPlace(item.id)}>
          <sign.Icon size={16} aria-hidden/>
          <span><strong>{item.name}</strong><small>{sign.subtitle}</small></span>
          <ChevronRight size={15}/>
        </button>
      })}
      {visiblePlaces.length===0 && <div className="map-no-results" role="status">
        {canExpand ? <>当前范围内没有匹配地点。<button onClick={()=>{setThemeLayer('');setRegion('all');input.current?.blur()}}>搜全校</button></> :
          search.trim() ? '未找到地点，试试楼名或简称。' : '本区暂无这类地点。'}
      </div>}
    </aside>
    {place && <aside key={place.id} className="map-detail" aria-live="polite">
      <button className="detail-close" aria-label="关闭地点详情" onClick={() => setSelected(null)}><X size={17}/></button>
      <span className="detail-category">{signs[place.id].subtitle}</span><h2>{place.name}</h2>
      <PlaceActions id={place.id} select={selectPlace}/>
      <div className="route-links"><Link to={`/route?to=${place.id}`}>到这里 →</Link><Link to={`/route?from=${place.id}`}>从这里出发 ↗</Link></div>
      <NearbyFood place={place} layout={layout}/>
      <Suspense fallback={<p className="place-story">{place.description}</p>}><Gallery key={place.id+album+preview} place={place.id} initial={album===place.id?'光影相册':''} preview={preview} focus={selectPlace}><p className="place-story">{place.description}</p>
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
    <div className="map-tools">{!editMode&&<MapAccount/>}{!guest&&!previewOnly&&!editMode&&<button title="照片图层" aria-label="照片图层" aria-pressed={layer} onClick={()=>setLayer(!layer)}><Camera size={17}/></button>}<button aria-label={overhead?"恢复鸟瞰":"正上方俯视"} title={overhead?"恢复鸟瞰":"正上方俯视"} aria-pressed={overhead} onClick={()=>setOverhead(value=>!value)}><MapView size={18}/></button><button onClick={() => setZoom(value => value + 1)} aria-label="放大" title="放大"><Plus size={18}/></button><button onClick={() => setZoom(value => value - 1)} aria-label="缩小" title="缩小"><Minus size={18}/></button><span/><button onClick={resetView} aria-label="重置视角" title="重置视角"><RotateCcw size={17}/></button><button onClick={() => setLabels(value => !value)} aria-label={labels ? '隐藏地点标签' : '显示地点标签'} title="地点标签" aria-pressed={labels}>{labels ? <Eye size={17}/> : <EyeOff size={17}/>}</button><button onClick={toggleFullscreen} aria-label="切换全屏" title="全屏"><Maximize size={17}/></button></div>
    <div className="map-environment"><button className="time-toggle" aria-keyshortcuts="N" title="切换昼夜 (N)" onClick={toggleTime} aria-pressed={dusk}>{dusk ? <Moon size={16}/> : <Sun size={16}/>} {dusk ? '夜晚' : '白天'}</button><select aria-label="画质" value={preference} onChange={event => setting.save(event.target.value)}><option value="auto">自动画质</option><option value="low">节能画质</option><option value="standard">均衡画质</option><option value="high">精细画质</option></select></div>
    <button className="map-editor-toggle" aria-pressed={editMode} onClick={() => {setEditMode(value=>!value);setTourOpen(false);setSelected(null);setAddModelKind(null)}}><Pencil size={15}/>{editMode?'退出编辑':'编辑地图'}</button>
    {editMode && <aside className="map-editor-panel"><strong>{editTarget?.title ?? '编辑模式'}</strong><p>选模型后在地图上点击放置；拖动物件可移动。</p><label>添加模型<select value={addModelKind??''} onChange={e=>setAddModelKind(e.target.value||null)}><option value="">选择后点击地图</option><option value="tree">树木</option>{places.filter((place,index,list)=>place.model && list.findIndex(item=>item.model===place.model)===index).map(place=><option key={place.model} value={`building:${place.model}`}>{place.name}</option>)}<option value="lamp">路灯</option><option value="pavilion">涵虚阁</option><option value="crown-pavilion">六角亭</option><option value="bridge">桥梁</option></select></label><label>预览比例 <input type="range" min="0.6" max="1.8" step="0.05" value={modelScale} onChange={e=>setModelScale(Number(e.target.value))}/>{Math.round(modelScale*100)}%</label>{editTarget && <><label>横向尺寸 <input type="range" min="0.35" max="2.5" step="0.05" value={layout[editTarget.id]?.scaleX??1} onChange={e=>adjustLayout({scaleX:Number(e.target.value)})}/></label><label>纵向尺寸 <input type="range" min="0.35" max="2.5" step="0.05" value={layout[editTarget.id]?.scaleZ??1} onChange={e=>adjustLayout({scaleZ:Number(e.target.value)})}/></label><label>方向 <input type="range" min={-3.14} max={3.14} step="0.05" value={layout[editTarget.id]?.rotation??0} onChange={e=>adjustLayout({rotation:Number(e.target.value)})}/></label></>}<div className="editor-actions"><button onClick={()=>{undoEdit();setEditTarget(null)}} disabled={!history.current.length}><Undo2 size={14}/>撤销</button><button onClick={redoEdit} disabled={!redoStack.current.length}>重做</button><button onClick={exportLayout}><Download size={14}/>导出布局</button><label className="editor-import">导入布局<input type="file" accept="application/json,.json" onChange={e=>{importLayout(e.target.files?.[0]);e.target.value=''}}/></label></div><small>{storageError?'本机存储不可用，请导出备份。':'物件修改自动保存在本机。预览比例仅本次有效。'}导出后提交 campus-layout.json 才能让访客看到。</small></aside>}
    <div className="map-bottom"><span className="map-ready"><i/>{ready ? '3D实时场景' : '场景加载中'}</span><span className="map-instructions">拖动旋转 · 滚轮缩放 · 右键平移<span>单指平移 · 双指捏合缩放 · 双指横滑旋转、竖滑调俯仰</span></span><span className="model-note">校方索引图与鸟瞰图 · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者</a></span></div>
    {fullscreenError && <p className="fullscreen-error" role="status">{fullscreenError}</p>}
    </>}
  </main>
}
