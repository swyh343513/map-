import {useProfile} from '../guide/useProfile'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Check, Copy, CupSoda, Dice5, Heart, MapPin, Navigation, Sandwich, Search, Soup, Store, Users, Utensils, X } from 'lucide-react'
import { places, regions } from '../scene/campus'
import { readLayout } from '../scene/mapSettings'
import { categories, drawFood, filterFood, foodChoices, foodSources, matchedDish, nearbyFood, pointOf, type Category, type FoodPick, type Recommendation } from './food'
import './food.css'
import { useLocalList } from '../guide/useLocalList'
import { todayNumber } from '../guide/directory'
import { MealPlan } from './MealPlan'
import { filterDishes } from './menu'

const favoritesKey = 'campusverse-food-favorites-v1'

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

const icons = { 食堂: Soup, 小吃街: Store, 快餐: Sandwich, 聚餐: Users, 甜品茶饮: CupSoda }

function FoodCard({spot, match, saved, onSave}: {spot: Recommendation; match?: string; saved: boolean; onSave: () => void}) {
  const [dish, setDish] = useState(match)
  const [copy, setCopy] = useState<'done'|'manual'|null>(null)
  const term = spot.type === '小吃街' ? dish ?? spot.keyword : [spot.keyword, dish].filter(Boolean).join(' ')
  const keyword = `湘潭 湖南科技大学 ${term}`
  const note = dish && spot.notes?.[dish]
  const price = (dish && spot.prices?.[dish]) || spot.price
  useEffect(() => { setCopy(null) }, [keyword])
  async function copyKeyword() {
    try {
      await navigator.clipboard.writeText(keyword)
      setCopy('done')
    } catch { setCopy('manual') }
  }
  const Icon = icons[spot.type]
  return <article className="food-card" data-type={spot.type}>
    <div className="food-card-top">
      <span className="food-symbol"><Icon/></span>
      <div><h3>{spot.name}</h3><small>{spot.location} · {spot.distance === 0 ? '所选地标' : `约 ${Math.ceil(spot.distance)} 格`}</small></div>
      <button className="food-save" aria-label={`收藏${spot.name}`} aria-pressed={saved} onClick={onSave}>
        <Heart fill={saved?'currentColor':'none'} size={19}/>
      </button>
    </div>
    <ul>{spot.dishes.map(item=><li key={item}>
      <button aria-pressed={dish===item} onClick={()=>setDish(dish===item ? undefined : item)}>{item}</button>
    </li>)}</ul>
    {(note || spot.brandMenu) && <small className="food-note">{note || '品牌点单参考 · 以门店供应为准'}</small>}
    {price && <small className="food-price">往期参考 · {price}</small>}
    <div className="food-actions">
      <Link to={`/map?place=${spot.anchor}`}><MapPin size={15}/>{spot.approximate ? spot.place.name : '地图定位'}</Link>
      <button onClick={copyKeyword}>{copy==='done'?<Check size={14}/>:<Copy size={14}/>}复制美团搜索词</button>
    </div>
    {spot.source && (spot.archive || price || (dish && (!spot.sourcedDishes || spot.sourcedDishes.includes(dish)))) && <a className="food-evidence"
      target="_blank" rel="noopener noreferrer" href={spot.source[1]}>{spot.source[0]} ↗</a>}
    {copy && <div role="status" className="food-keyword">
      {copy==='done'?'已复制，去美团粘贴搜索':'请手动复制到美团搜索'}
      <strong>{keyword}</strong>
    </div>}
  </article>
}

export default function FoodPage() {
  const [params, setParams] = useSearchParams()
  const {profile}=useProfile()
  const origin = places.find(p => p.id === (params.get('place')||profile.origin)) ?? places.find(p => p.id === 'lake')!
  const [layout] = useState(readLayout)
  const [category, setCategory] = useState<Category>('全部')
  const navigate=useNavigate()
  const query=params.get('q') ?? ''
  const setQuery=(q:string)=>setParams(q?{place:origin.id,q}:{place:origin.id},{replace:true})
  const [tag,setTag]=useState(()=>!query&&!params.has('place')?profile.dish:'不限')
  const {items:favorites,toggle:toggleFavorite,temporary} = useLocalList(favoritesKey)
  const [onlySaved, setOnlySaved] = useState(false)
  const [history, setHistory] = useState<FoodPick[]>([])
  const spots=nearbyFood(pointOf(origin,layout),layout,true)
  const matches = filterFood(filterDishes(spots,tag), category, query, onlySaved ? favorites : undefined)
  const results = matches.filter(spot => !spot.archive)
  const archived = matches.filter(spot => spot.archive)
  const choices = foodChoices(results, query)
  const daily=useLocalList('cv-daily-dishes-v1')
  const day=todayNumber()+'|'
  const drawn=daily.items.filter(item=>item.startsWith(day))
  const fresh=choices.filter(c=>!drawn.includes(day+c.dish))
  function draw() {
    const next=drawFood(fresh.length?fresh:choices,history)
    setHistory(next)
    if(next.length && fresh.length) daily.save([...drawn,day+next[0].dish])
  }
  const pick = history[0]
  const chosen = results.find(spot => spot.id === pick?.id)
  useEffect(() => { window.scrollTo(0,0) }, [])
  useEffect(() => { setHistory([]) }, [origin,category,query,onlySaved,tag])

  function toggle(id: string) {
    toggleFavorite(id)
    if (onlySaved) setHistory([])
  }
  function card(spot: Recommendation) {
    const match = spot === chosen ? pick.dish : matchedDish(spot,query)
    return <FoodCard key={`${spot.id}-${tag}-${match ?? ''}`} spot={spot} match={match}
      saved={favorites.includes(spot.id)} onSave={()=>toggle(spot.id)}/>
  }
  return <main className="food-page">
    <section className="food-hero">
      <div className="eyebrow"><Utensils size={15}/>湖南科技大学 · 校园美食</div>
      <h1>今天吃什么？</h1>
      <div className="food-location">
        <label><MapPin size={18}/>从
          <select aria-label="选择出发地标" value={origin.id} onChange={e=>setParams({...Object.fromEntries(params),place:e.target.value},{replace:true})}>
            {regions.filter(r=>r.id!=='all').map(r=><optgroup key={r.id} label={r.name}>
              {places.filter(p=>p.region===r.id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>)}
          </select>
        </label>
        <button onClick={draw} disabled={!choices.length || (!!chosen && choices.length === 1)}>
          <Dice5 size={18}/>{chosen && choices.length > 1 ? '换一道' : '帮我选'}
        </button>
      </div>
      <NoodleBowl/>
    </section>
    <div className="food-filters">
      <div>{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}
        <button aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}><Heart size={14}/>收藏 {favorites.length}</button>
      </div>
      <label><Search size={17}/><input type="search" placeholder="搜店名、菜名或地点" aria-label="搜索美食" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <MealPlan origin={origin.id} choices={choices} spots={spots} tag={tag} change={setTag}/>
    {!!drawn.length && !!choices.length && <p className="draw-count">{fresh.length?`优先抽取今天未选过的菜品 · 当前还剩 ${new Set(fresh.map(p=>p.dish)).size} 道`:'今天已抽完当前候选，再抽会重复。'}{daily.temporary?'（仅本页有效）':''}</p>}
    {chosen && <div role="status" className="food-choice">
      <span>去 <strong>{chosen.name}</strong> 试试 <strong>{pick.dish}</strong>
        <small>{[chosen.location, chosen.notes?.[pick.dish], chosen.brandMenu && '品牌点单参考'].filter(Boolean).join(' · ')}</small>
      </span>
      <Link to={`/map?place=${chosen.anchor}`}>看{chosen.approximate?'集合点':'地图'}<ArrowUpRight size={16}/></Link>
      {origin.id!==chosen.anchor && <button onClick={()=>navigate(`/route?from=${origin.id}&to=${chosen.anchor}${profile.bike?'&mode=bike':''}`)}>规划路线</button>}
      <button aria-label="关闭推荐" onClick={()=>setHistory([])}><X size={16}/></button>
    </div>}
    <div className="food-summary">
      <h2><Navigation size={17}/>附近推荐 · {results.length}</h2>
      <span>按地标直线距离排序，店铺和街区定位到集合点。点菜名查看详情，价格和供应以现场为准。</span>
    </div>
    {temporary && <p role="status">当前浏览器无法保存收藏，离开页面后会清空。</p>}
    <section className="food-grid" aria-label="附近推荐">
      {results.map(card)}
    </section>
    {archived.length > 0 && <details className="food-archive" open={!!query.trim() || onlySaved || !results.length}>
      <summary>往期窗口与周边店铺 · {archived.length} 条</summary>
      <p>来自校园随笔和商户目录，尚未确认是否仍在营业。可收藏或复制搜索词核对，不参与「帮我选」和餐单。</p>
      <section className="food-grid" aria-label="往期美食资料">{archived.map(card)}</section>
    </details>}
    {!matches.length && <div className="food-empty" role="status">
      {onlySaved && !favorites.length ? '还没有收藏，点美食卡片上的爱心即可收藏。' : '没有符合条件的美食，换个关键词试试。'}
      <button onClick={()=>{setOnlySaved(false);setCategory('全部');setTag('不限');setQuery('')}}>查看全部</button>
    </div>}
    <div className="food-source">
      <p>店名和菜品来自往期公开资料。美团搜索词供自行查询，菜单和营业情况以现场为准。</p>
      <details><summary>查看推荐来源</summary>
        {foodSources.map(([label,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}
      </details>
    </div>
  </main>
}
