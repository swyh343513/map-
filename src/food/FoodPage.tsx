import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Check, Copy, Dice5, Heart, MapPin, Navigation, Search, Soup, Store, Utensils, X } from 'lucide-react'
import { places, regions } from '../scene/campus'
import { readLayout } from '../scene/mapSettings'
import { categories, filterFood, guideUrl, matchedDish, nearbyFood, pointOf, type Category, type Recommendation } from './food'
import './food.css'

const favoritesKey = 'campusverse-food-favorites-v1'
function readFavorites(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
    if (Array.isArray(saved)) return saved.filter(id => typeof id === 'string')
  } catch { /* Storage can be disabled. */ }
  return []
}

function NoodleBowl() {
  return <svg className="food-art" viewBox="0 0 340 220" aria-hidden="true">
    <circle cx="172" cy="119" r="98" fill="#ffda8b"/>
    <ellipse cx="172" cy="195" rx="111" ry="11" fill="#dd9f62" opacity=".36"/>
    <g stroke="#813e24" strokeWidth="6" strokeLinecap="round">
      <path d="M188 115 275 16M200 118 302 34"/>
    </g>
    <rect x="132" y="178" width="78" height="19" rx="7" fill="#20594c"/>
    <path d="M60 107Q77 192 171 190T282 107" fill="#388369"/>
    <path d="M62 119Q180 173 280 118L275 132Q166 182 68 133" fill="#9ac9a0"/>
    <ellipse cx="171" cy="107" rx="112" ry="36" fill="#fffcef"/>
    <ellipse cx="171" cy="110" rx="103" ry="27" fill="#d87237"/>
    <g stroke="#ffd681" fill="none" strokeWidth="5" strokeLinecap="round">
      {[0,9,18,27].map(y=><path key={y} transform={`translate(0 ${y})`} d="M106 93q17-16 46 0t49 0 36 2"/>)}
    </g>
    <g transform="rotate(-24 122 98)">
      <ellipse cx="122" cy="98" rx="33" ry="23" fill="#fff9de"/>
      <ellipse cx="122" cy="98" rx="16" ry="13" fill="#ffac26"/>
    </g>
    <path d="M221 116Q177 81 209 75Q220 73 221 95Q238 61 248 80Q255 91 232 102Q267 96 260 110Q255 118 221 116" fill="#4d985d"/>
    <path d="M181 111l10-4m-52 17 9-6m55 9 8-4m-47 4 6-3" stroke="#256747" strokeWidth="6"/>
    <g fill="none" stroke="#fffdf6" strokeWidth="5" strokeLinecap="round">
      <path d="M133 60c-17-16 11-17-2-34m28 41c-14-15 16-24 1-45m25 40c-12-13 7-15 1-26"/>
    </g>
    <path fill="#d77a3d" d="m52 44 4 12 12 4-12 4-4 12-4-12-12-4 12-4zm241 92 4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/>
  </svg>
}

function FoodCard({spot, match, saved, onSave}: {spot: Recommendation; match?: string; saved: boolean; onSave: () => void}) {
  const [copy, setCopy] = useState<'done'|'manual'|null>(null)
  const keyword = `湘潭 湖南科技大学 ${match && spot.type === '小吃街' ? match : spot.keyword}`
  useEffect(() => { setCopy(null) }, [keyword])
  async function copyKeyword() {
    try {
      await navigator.clipboard.writeText(keyword)
      setCopy('done')
    } catch { setCopy('manual') }
  }
  const street = spot.type === '小吃街'
  return <article className="food-card" data-street={street}>
    <div className="food-card-top">
      <span className="food-symbol">{street ? <Store/> : <Soup/>}</span>
      <div><h3>{spot.name}</h3><small>{spot.location} · {spot.distance === 0 ? '所选地标' : `约 ${Math.ceil(spot.distance)} 格`}</small></div>
      <button className="food-save" aria-label={`收藏${spot.name}`} aria-pressed={saved} onClick={onSave}>
        <Heart fill={saved?'currentColor':'none'} size={19}/>
      </button>
    </div>
    <ul>{spot.dishes.map(dish=><li key={dish}>{dish === match ? <strong>{dish}</strong> : dish}</li>)}</ul>
    <div className="food-actions">
      <Link to={`/map?place=${spot.anchor}`}><MapPin size={15}/>{spot.approximate ? spot.place.name : '地图定位'}</Link>
      <button onClick={copyKeyword}>{copy==='done'?<Check size={14}/>:<Copy size={14}/>}复制美团搜索词</button>
    </div>
    {copy && <div role="status" className="food-keyword">
      {copy==='done'?'已复制，去美团粘贴搜索':'请手动复制到美团搜索'}
      <strong>{keyword}</strong>
    </div>}
  </article>
}

export default function FoodPage() {
  const [params, setParams] = useSearchParams()
  const origin = places.find(p => p.id === params.get('place')) ?? places.find(p => p.id === 'lake')!
  const [layout] = useState(readLayout)
  const [category, setCategory] = useState<Category>('全部')
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState(readFavorites)
  const [onlySaved, setOnlySaved] = useState(false)
  const [temporary, setTemporary] = useState(false)
  const [pick, setPick] = useState('')
  const results = filterFood(nearbyFood(pointOf(origin,layout),layout), category, query, onlySaved ? favorites : undefined)
  const chosen = results.find(spot => spot.id === pick)
  useEffect(() => { window.scrollTo(0,0) }, [])
  useEffect(() => { setPick('') }, [origin,category,query,onlySaved])

  function toggle(id: string) {
    const next = favorites.includes(id) ? favorites.filter(f=>f!==id) : [...favorites,id]
    setFavorites(next)
    try { localStorage.setItem(favoritesKey, JSON.stringify(next)) }
    catch { setTemporary(true) }
  }
  function decide() {
    const options = results.slice(0,3).filter(spot=>spot.id!==pick)
    if (options.length) setPick(options[Math.floor(Math.random()*options.length)].id)
  }
  return <main className="food-page">
    <section className="food-hero">
      <div className="eyebrow"><Utensils size={15}/>湖南科技大学 · 校园美食</div>
      <h1>今天吃什么？</h1>
      <div className="food-location">
        <label><MapPin size={18}/>从
          <select aria-label="选择出发地标" value={origin.id} onChange={e=>setParams({place:e.target.value},{replace:true})}>
            {regions.filter(r=>r.id!=='all').map(r=><optgroup key={r.id} label={r.name}>
              {places.filter(p=>p.region===r.id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>)}
          </select>
        </label>
        <button onClick={decide} disabled={!results.length}><Dice5 size={18}/>帮我选</button>
      </div>
      <NoodleBowl/>
    </section>
    <div className="food-filters">
      <div>{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}
        <button aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}><Heart size={14}/>收藏 {favorites.length}</button>
      </div>
      <label><Search size={17}/><input type="search" placeholder="搜菜名、食堂或小吃街" aria-label="搜索美食" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    {chosen && <div role="status" className="food-choice">
      <span>附近就选 <strong>{chosen.name}</strong>，试试{matchedDish(chosen,query)??chosen.dishes[0]}</span>
      <Link to={`/map?place=${chosen.anchor}`}>看{chosen.approximate?'集合点':'地图'}<ArrowUpRight size={16}/></Link>
      <button aria-label="关闭推荐" onClick={()=>setPick('')}><X size={16}/></button>
    </div>}
    <div className="food-summary">
      <h2><Navigation size={17}/>附近推荐 · {results.length}</h2>
      <span>按校园地图直线距离排序，格数不代表实际路程。小吃街和南园食府定位到附近集合点。</span>
    </div>
    {temporary && <p role="status">当前浏览器无法保存收藏，离开页面后会清空。</p>}
    <section className="food-grid" aria-label="附近推荐">
      {results.map(spot=><FoodCard key={spot.id} spot={spot} match={matchedDish(spot,query)} saved={favorites.includes(spot.id)} onSave={()=>toggle(spot.id)}/>)}
    </section>
    {!results.length && <div className="food-empty" role="status">
      {onlySaved && !favorites.length ? '还没有收藏，点美食卡片上的爱心就能保存在本机。' : '没有符合条件的美食，换个关键词试试。'}
      <button onClick={()=>{setOnlySaved(false);setCategory('全部');setQuery('')}}>查看全部</button>
    </div>}
    <p className="food-source">参考 <a href={guideUrl} target="_blank" rel="noopener noreferrer">湖南科技大学《科大美食指南》↗</a>（《科学与人文》2025 年总第 78 期，第 6–7 页，PDF 约 46 MB）。
      菜品和店名为往期资料，非美团实时榜单。可复制搜索词到美团核实，供应和营业情况以现场为准。</p>
  </main>
}
