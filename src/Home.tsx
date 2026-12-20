import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  Compass,
  Flag,
  Landmark,
  Library,
  MapPin,
  School,
  Trees,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { icons, useSeason } from './Season'
import { scenery, seasons } from './seasons'
import { stamps } from './scene/walk'
import { readStamps } from './scene/walkSession'
import { LakePrint } from './LakePrint'

type Destination = { to: string; label: string; description: string; icon: LucideIcon }

export function Home({ navigation }: { navigation: Destination[] }) {
  const { mode, season, change, theme } = useSeason()
  return (
    <main
      className="journal"
      data-season={season}
      style={{ '--ink': theme.ink, '--paper': theme.paper } as CSSProperties}
    >
      <section className="postcard">
        <LakePrint />
        <div className="postcard-copy">
          <div className="journal-kicker">
            湖南科技大学 <i /> 湘潭
          </div>
          <h1>
            科大四季<span>漫游</span>
          </h1>
          <h2>{theme.title}</h2>
          <p>{theme.line}</p>
          <div className="journal-actions">
            <Link to="/map">
              进入校园 <ArrowRight size={18} />
            </Link>
            <Link to={`/map?place=${theme.place}${season === 'summer' ? '&time=night' : ''}`}>
              <MapPin size={16} />
              {theme.stop}
            </Link>
          </div>
        </div>
        <div className="season-strip" role="group" aria-label="选择校园季节">
          {seasons.map((s) => {
            const Icon = icons[s]
            return (
              <button
                key={s}
                aria-pressed={mode === s}
                data-current={s === season}
                onClick={() => change(s)}
              >
                <Icon size={16} />
                {scenery[s].name}
              </button>
            )
          })}
          <button aria-pressed={mode === 'auto'} onClick={() => change('auto')}>
            随月份
          </button>
        </div>
      </section>
      <section className="chapters">
        <h2>
          校园手记 <span> / CAMPUS INDEX</span>
        </h2>
        <div>
          {navigation.map(({ to, label, description, icon: Icon }, i) => (
            <Link key={to} to={to} className={`chapter chapter-${to.slice(1)}`}>
              <span>
                0{i + 1} <ArrowUpRight size={17} />
              </span>
              <strong>{label}</strong>
              <small>{description}</small>
              <Icon className="chapter-sketch" strokeWidth={1.25} />
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}

const marks = [Waves, Building2, Landmark, Flag, BookOpen, School, Trees, Library]

export function Explore() {
  const [collected] = useState(readStamps)
  const { theme } = useSeason()
  return (
    <main className="passport">
      <section>
        <div className="journal-kicker">
          <Compass size={21} /> 湖南科技大学 / 校园足迹
        </div>
        <h1>探索打卡</h1>
        <p>进入人物漫游，打开「校园生活 → 打卡」，跟着箭头到地标旁点亮印章。</p>
        <Link to="/map">
          前往地图 <ArrowRight size={17} />
        </Link>
        <div className="stamp-count">
          <strong>{collected.size}</strong> / {stamps.length}
          <small>本机已收集</small>
        </div>
      </section>
      <header>
        <h2>我的集章册</h2>
        <span>{theme.title} · 点击地标查看位置</span>
      </header>
      <ol>
        {stamps.map((spot, i) => {
          const Mark = marks[i]
          return (
            <li key={spot.name}>
              <Link to={`/map?place=${spot.place}`} data-collected={collected.has(i)}>
                <small>NO. 0{i + 1}</small>
                <div>
                  <Mark size={28} />
                  <strong>{spot.name}</strong>
                </div>
                <span>
                  {collected.has(i) ? (
                    <>
                      <Check size={14} /> 已点亮
                    </>
                  ) : (
                    <>
                      查看位置 <ArrowUpRight size={14} />
                    </>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
