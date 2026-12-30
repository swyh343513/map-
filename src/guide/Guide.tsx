import { routeUrl } from './journey'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Backpack, MapPin, Route, Search } from 'lucide-react'
import { findPlaces, placeById, services, trails } from './directory'
import { useLocalList } from './useLocalList'

const tasks = [
  '核对学校最新报到通知，确认日期、校区和学院接待点',
  '按通知备齐录取通知书、身份证及所需材料',
  '确认交通方式、到达校门与行李安排',
  '按学院指引完成报到和住宿手续',
  '了解校园卡、校园网和图书馆的使用方式',
  '提前走一遍宿舍到第一堂课教室的路',
]
export function Guide() {
  const { items, toggle, temporary } = useLocalList('cv-arrival-v1')
  const done = tasks.filter((t) => items.includes(t)).length
  return (
    <main className="handbook">
      <div className="eyebrow">
        <Backpack size={18} /> 科大智游 · 入学手记
      </div>
      <h1>新生指南</h1>
      <div className="guide-columns">
        <section className="paper-list">
          <h2>
            报到清单{' '}
            <small>
              {done} / {tasks.length}
            </small>
          </h2>
          <progress value={done} max={tasks.length} />
          {tasks.map((t) => (
            <label key={t}>
              <input type="checkbox" checked={items.includes(t)} onChange={() => toggle(t)} />
              <span>{t}</span>
            </label>
          ))}
          <p role="status">
            {temporary ? '浏览器未允许保存，仅本页有效。' : '进度仅保存在本机。'}
            本清单供准备参考，报到地点、材料和流程以学校当年通知为准。
          </p>
          <Link className="ink-link" to="/services">
            查校门、宿舍和生活服务 <ArrowRight size={16} />
          </Link>
        </section>
        <section className="trails">
          <h2>带你逛科大</h2>
          <p>展开一条路线，查看全程或分段指引。</p>
          {trails.map(({ name, stops }, i) => (
            <article key={name}>
              <details>
                <summary>
                  0{i + 1}　{name}
                </summary>
                <Link to={routeUrl(stops)}>规划完整行程 →</Link>
                {stops.slice(1).map((id, j) => (
                  <Link key={id} to={`/route?from=${stops[j]}&to=${id}`}>
                    <Route size={16} />
                    {placeById(stops[j]).name.split(' · ')[0]} →{' '}
                    {placeById(id).name.split(' · ')[0]}
                  </Link>
                ))}
              </details>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
export function Services() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const group = services.find((g) => g.name === params.get('group'))
  const available = (group ? [group] : services).flatMap((g) =>
    g.ids.map((id) => ({ place: placeById(id), name: g.name })),
  )
  const matches = new Set(
    findPlaces(
      query,
      available.map((v) => v.place),
    ),
  )
  const list = available.filter(
    ({ place, name }) => matches.has(place) || name.includes(query.trim()),
  )
  return (
    <main className="handbook">
      <div className="eyebrow">
        <MapPin size={18} /> 科大智游 · 地点索引
      </div>
      <h1>生活服务</h1>
      <label className="service-search">
        <Search size={19} />
        <input
          aria-label="搜索服务地点"
          type="search"
          placeholder="输入医院、宿舍、图书馆…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="guide-tabs">
        {['全部', ...services.map((s) => s.name)].map((name) => (
          <button
            key={name}
            aria-pressed={(group?.name ?? '全部') === name}
            onClick={() => {
              setParams(name === '全部' ? {} : { group: name }, { replace: true })
              setQuery('')
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <p>共 {list.length} 处 · 开放时间和服务范围请以学校公告为准。</p>
      <div className="service-results">
        {list.map(({ place, name }) => (
          <article key={place.id}>
            <small>{name}</small>
            <h3>{place.name}</h3>
            <Link to={`/map?place=${place.id}`}>三维地图 ↗</Link>
            <Link to={`/route?to=${place.id}`}>到这里 →</Link>
          </article>
        ))}
      </div>
      {!list.length && <p role="status">没有找到，试试切换到「全部」或缩短关键词。</p>}
    </main>
  )
}
