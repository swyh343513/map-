import { QuickFind } from './guide/QuickFind'
import { StudyDesk } from './guide/StudyDesk'
import { PersonalRail } from './guide/Preferences'
import { type CSSProperties } from 'react'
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
  Castle,
  Flower2,
  Sprout,
  Footprints,
  MapPin,
  School,
  Trees,
  Waves,
  Camera,
  PawPrint,
  Backpack,
  Images,
  ChevronRight,
} from 'lucide-react'
import { icons, useSeason } from './Season'
import { scenery, seasons } from './seasons'
import { stamps } from './guide/stamps'
import { useStamps, useTrip } from './guide/useJournal'
import { TripBook } from './guide/TripBook'
import { LakePrint } from './LakePrint'

function CampusDirectory() {
  const { collected } = useStamps()
  const { stops } = useTrip()
  const groups = [
    {
      title: '校园生活',
      links: [
        { to: '/services', title: '生活服务', detail: '自习、运动、医疗与办事', icon: MapPin },
        { to: '/guide', title: '新生指南', detail: '报到清单与入学路线', icon: Backpack },
        { to: '/cats', title: '校园萌宠', detail: '猫咪与小狗的照片档案', icon: PawPrint },
      ],
    },
    {
      title: '游览与记录',
      links: [
        {
          to: '/explore',
          title: '探索打卡',
          detail:
            (stops.length ? '行程 ' + stops.length + ' 站' : '多站行程') +
            ' · 印章 ' +
            collected.size +
            '/' +
            stamps.length,
          icon: Compass,
        },
        { to: '/map?view=scenic', title: '观景航拍', detail: '四季天气与明信片', icon: Camera },
        { to: '/photos', title: '校园相册', detail: '浏览照片与投稿', icon: Images },
      ],
    },
  ]
  return (
    <div className="campus-index">
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          {group.links.map(({ to, title, detail, icon: Icon }) => (
            <Link key={to} to={to}>
              <Icon size={21} />
              <span>
                <strong>{title}</strong>
                <small>{detail}</small>
              </span>
              <ChevronRight size={16} />
            </Link>
          ))}
        </nav>
      ))}
    </div>
  )
}

export function Home() {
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
            科大四季<span>智游</span>
          </h1>
          <p>{theme.line}</p>
        </div>
        <Link
          className="postcard-place"
          to={'/map?place=' + theme.place + (season === 'summer' ? '&time=night' : '')}
        >
          <MapPin size={15} />
          {theme.stop}
          <ArrowUpRight size={14} />
        </Link>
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
      <QuickFind />
      <StudyDesk />
      <CampusDirectory />
      <PersonalRail />
    </main>
  )
}

const marks = [
  Waves,
  Building2,
  Landmark,
  Flag,
  BookOpen,
  School,
  Trees,
  Library,
  Castle,
  Flower2,
  Sprout,
  Footprints,
]

export function Explore() {
  const { collected, temporary } = useStamps()
  const next = stamps.find((_, i) => !collected.has(i))
  const { theme } = useSeason()
  return (
    <main className="passport">
      <section>
        <div className="journal-kicker">
          <Compass size={21} /> 湖南科技大学 / 校园足迹
        </div>
        <h1>探索打卡</h1>
        <p>在三维地图打开地标详情，点「点亮印章」即可收藏。不需要定位，记录的是线上探索。</p>
        <Link to={next ? `/map?place=${next.place}` : '/map'}>
          {next ? `下一枚 · ${next.name}` : '已集齐 · 再逛逛'} <ArrowRight size={17} />
        </Link>
        <div className="stamp-count">
          <strong>{collected.size}</strong> / {stamps.length}
          <small>{temporary ? '本次已收集' : '本机已收集'}</small>
        </div>
      </section>
      <TripBook />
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
                <small>NO. {String(i + 1).padStart(2, '0')}</small>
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
                      去打卡 <ArrowUpRight size={14} />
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
