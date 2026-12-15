import { Component, Suspense, lazy, useCallback, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronRight, Eye, EyeOff, Globe2, MapPin, Maximize, Minus, Plus, RotateCcw, Sun, Sunset, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { places, regions, type Region } from './campus'
import { officialScenes, officialSceneUrl, officialMapUrl, officialTourUrl, type OfficialScene } from './officialTour'
import './map.css'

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
  const [selected, setSelected] = useState<string | null>(null)
  const [region, setRegion] = useState<Region>('all')
  const [search, setSearch] = useState('')
  const [reset, setReset] = useState(0)
  const [zoom, setZoom] = useState(0)
  const [dusk, setDusk] = useState(false)
  const [labels, setLabels] = useState(true)
  const [quality, setQuality] = useState<'standard' | 'high'>('standard')
  const [ready, setReady] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const [tourOpen, setTourOpen] = useState(false)
  const [tourSearch, setTourSearch] = useState('')
  const [tourCategory, setTourCategory] = useState('')
  const onReady = useCallback(() => setReady(true), [])
  const place = places.find(item => item.id === selected)
  const placeScenes = officialScenes.filter(scene => scene.placeId === selected)
  const tourScenes = officialScenes.filter(scene => (!tourCategory || scene.category === tourCategory) && scene.name.includes(tourSearch.trim()))
  const visiblePlaces = places.filter(item =>
    (region === 'all' || item.region === region) && `${item.name}${item.category}`.includes(search.trim()))

  function selectPlace(id: string) {
    setTourOpen(false)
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

  function resetView() { setSelected(null); setTourOpen(false); setReset(value => value + 1) }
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

  return <main className="campus-map">
    <div className="scene-canvas"><SceneBoundary><Suspense fallback={<div className="scene-message">正在加载校园场景…</div>}><CampusScene selected={selected} region={region} onSelect={selectPlace} reset={reset} zoom={zoom} dusk={dusk} labels={labels} quality={quality} onReady={onReady}/></Suspense></SceneBoundary></div>
    <div className="map-heading"><Link to="/" className="map-back" aria-label="返回首页"><ArrowLeft size={18}/></Link><div><span>HUNAN UNIVERSITY OF SCIENCE AND TECHNOLOGY</span><h1>在科大，慢慢走。</h1><p>湖南科技大学 · 校园实景参考建模</p></div></div>
    <nav className="map-regions" aria-label="校园分区">{regions.map(item => <button key={item.id} aria-pressed={region===item.id} onClick={() => changeRegion(item.id)}>{item.name}</button>)}</nav>
    <label className="map-search"><span className="sr-only">搜索校园地点</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索教学楼、生活区…" aria-label="搜索校园地点"/></label>
    <button className="map-tour-button" aria-expanded={tourOpen} aria-controls="official-tour-panel" onClick={() => { setTourOpen(value => !value); setSelected(null) }}><Globe2 size={15}/>官网全景</button>
    <aside className="map-places" aria-label="校园地点"><div className="map-places-title"><MapPin size={16}/><h2>去哪里走走 · {visiblePlaces.length}</h2></div>{visiblePlaces.map(item => <button key={item.id} className={selected === item.id ? 'place-button active' : 'place-button'} onClick={() => selectPlace(item.id)}><span><strong>{item.name}</strong><small>{item.category}</small></span><ChevronRight size={15}/></button>)}{visiblePlaces.length===0 && <p className="map-no-results" role="status">没有找到这个地点，试试其他名称。</p>}</aside>
    {place && <aside className="map-detail" aria-live="polite">
      <button className="detail-close" aria-label="关闭地点详情" onClick={() => setSelected(null)}><X size={17}/></button>
      <span className="detail-category">{place.category}</span><h2>{place.name}</h2><p>{place.description}</p>
      {place.references && <div className="detail-references">
        <h3>实景参考</h3>
        {place.references.map(reference => <a key={reference.url} href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title} ↗</a>)}
      </div>}
      {placeScenes.length > 0 && <div className="detail-references detail-tour">
        <h3>官网实景全景</h3>
        {placeScenes.map(scene => <a key={scene.id} href={officialSceneUrl(scene.id)} target="_blank" rel="noopener noreferrer">{scene.name} ↗</a>)}
      </div>}
      <div className="detail-status">{place.modelStatus}</div>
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
    <div className="map-tools"><button onClick={() => setZoom(value => value + 1)} aria-label="放大" title="放大"><Plus size={18}/></button><button onClick={() => setZoom(value => value - 1)} aria-label="缩小" title="缩小"><Minus size={18}/></button><span/><button onClick={resetView} aria-label="重置视角" title="重置视角"><RotateCcw size={17}/></button><button onClick={() => setLabels(value => !value)} aria-label={labels ? '隐藏地点标签' : '显示地点标签'} title="地点标签" aria-pressed={labels}>{labels ? <Eye size={17}/> : <EyeOff size={17}/>}</button><button onClick={toggleFullscreen} aria-label="切换全屏" title="全屏"><Maximize size={17}/></button></div>
    <div className="map-environment"><button onClick={() => setDusk(value => !value)} aria-pressed={dusk}>{dusk ? <Sunset size={16}/> : <Sun size={16}/>} {dusk ? '暖霞' : '晴日'}</button><select aria-label="画质" value={quality} onChange={event => setQuality(event.target.value as 'standard' | 'high')}><option value="standard">流畅画质</option><option value="high">精细画质</option></select></div>
    <div className="map-bottom"><span className="map-ready"><i/>{ready ? '3D实时场景' : '场景加载中'}</span><span className="map-instructions">拖动旋转 · 滚轮缩放 · 右键平移<span>触屏可单指旋转、双指缩放和平移</span></span><span className="model-note">官网全景与地图参考 · 相对布局待校准</span></div>
    {fullscreenError && <p className="fullscreen-error" role="status">{fullscreenError}</p>}
  </main>
}
