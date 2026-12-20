import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useSeason } from '../Season'
import { places } from '../scene/campus'
import { scenery, seasons, type Season } from '../seasons'
import './film.css'

// Stills exported with the map's own scenic camera. Keep them separate
// from student uploads, ratings and real-world photographs.
const frames = import.meta.glob<string>('./stills/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
})
const spots: [string, Season, string, ('day' | 'night')?][] = [
  ['peach-garden', 'spring', '桃花园的第一抹粉'],
  ['lake', 'summer', '月湖桥畔的夏夜流萤', 'night'],
  ['minghu', 'autumn', '沿着明湖收集秋色'],
  ['pavilion', 'winter', '飞檐下的初雪'],
  ['lide', 'spring', '记录下课时分'],
  ['library', 'summer', '灯火亮起的自习室', 'night'],
]

export default function CampusFilm() {
  const { season } = useSeason()
  const start = seasons.indexOf(season)
  const ordered = [...spots.slice(start, 4), ...spots.slice(0, start), ...spots.slice(4)]
  return (
    <div className="cv-film" aria-label="四季取景地">
      {ordered.map(([id, s, hint, time = 'day'], i) => (
        <Link key={id} to={`/map?place=${id}&season=${s}&time=${time}`}>
          <img src={frames[`./stills/${id}.webp`]} alt={hint} width="660" height="420" />
          <small>
            0{i + 1} / {scenery[s].name}季
          </small>
          <strong>{places.find((p) => p.id === id)?.name}</strong>
          <ArrowUpRight size={18} />
        </Link>
      ))}
    </div>
  )
}
