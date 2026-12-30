import { useState } from 'react'
import { Camera, ChevronDown, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '../gallery/GalleryControls'
import { useLocalList } from '../guide/useLocalList'
import { useRecordOwner } from '../guide/personalSync'
import { animals } from '../guide/directory'
import {
  collections,
  portraits,
  submission,
  type Journal,
  type PetPhoto,
  type PetUpdate,
} from './album'
import { pets, type Species } from './names'

type View = (photos: PetPhoto[], start: number) => void

function FollowUpdates({
  follows,
  view,
  reload,
}: {
  follows: typeof animals
  view: View
  reload: () => void
}) {
  const [version, refresh] = useState(0)
  const { data, error } = useData('pet-updates', version)
  const updates = ((data ?? []) as PetUpdate[]).flatMap((row) => {
    const pet = follows.find((p) => row[pets[p.kind].field] === p.name)
    if (!pet || row.status !== 'approved') return []
    const date = new Date(row.posted).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })
    return [{ photo: submission(row, pet.kind), author: row.name, date }]
  })
  return (
    <section className="pet-updates" aria-label="关注动态">
      <div>
        <small>每只萌宠最近公开的 3 张照片</small>
        <button
          onClick={() => {
            refresh((n) => n + 1)
            reload()
          }}
        >
          刷新
        </button>
      </div>
      {error ? (
        <p role="alert">暂时无法读取动态，请稍后刷新。</p>
      ) : !data ? (
        <p>正在读取动态…</p>
      ) : !updates.length ? (
        <p>还没有新投稿。照片通过审核后会出现在这里。</p>
      ) : (
        <ul>
          {updates.map(({ photo, author, date }, i) => (
            <li key={photo.id}>
              <button
                onClick={() =>
                  view(
                    updates.map((item) => item.photo),
                    i,
                  )
                }
              >
                <img src={photo.src} alt="" loading="lazy" />
                <span>
                  <strong>{photo.names[0]}</strong>
                  {photo.title !== photo.names[0] && ` · ${photo.title}`}
                  <small>
                    {author} · {date} 发布
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function PetProfile({
  kind,
  selected,
  select,
  online,
  journal,
  count,
  record,
  refresh,
  view,
}: {
  kind: Species
  selected: string
  select: (name: string) => void
  online: boolean
  journal?: Journal
  count: number
  record?: () => void
  refresh: () => void
  view: View
}) {
  const [showUpdates, expand] = useState(false)
  const { items, toggle, temporary } = useLocalList('cv-pet-follows-v1')
  const followLabel = useRecordOwner() ? '账号关注' : '本机关注'
  const roster = animals.filter((p) => p.kind === kind)
  const index = roster.findIndex((p) => p.name === selected)
  const pet = roster[index]
  const follows = animals.filter((p) => items.includes(p.id))
  const frames = collections[kind].filter((p) => p.names.includes(selected))
  const group = frames.find((p) => p.names.length > 1)
  return (
    <>
      {follows.length > 0 && (
        <div className="following">
          {online && (
            <button aria-expanded={showUpdates} onClick={() => expand(!showUpdates)}>
              关注动态 <ChevronDown size={15} />
            </button>
          )}
          {followLabel}{' '}
          {follows.map((p) =>
            p.kind === kind ? (
              <button key={p.id} onClick={() => select(p.name)}>
                {p.name}
              </button>
            ) : (
              <Link key={p.id} to={p.url}>
                {p.name} ↗
              </Link>
            ),
          )}
          {online && showUpdates && (
            <FollowUpdates follows={follows} view={view} reload={refresh} />
          )}
        </div>
      )}
      {(pet || (selected && count > 0)) && (
        <section className="pet-profile" aria-label={`${selected}的档案`}>
          {pet ? (
            <img src={portraits[kind].get(selected)} alt="" />
          ) : (
            <span className="cat-initial">{Array.from(selected)[0]}</span>
          )}
          <div>
            <small>
              {pet
                ? `校园收录 / ${String(index + 1).padStart(2, '0')}　${frames.length} 张`
                : `${pets[kind].label}档案`}
            </small>
            <h2>{selected}</h2>
            {journal && count > 0 ? (
              <p>
                {online && journal.contributors ? `${journal.contributors} 位同学记录 · ` : ''}
                {count} 张{online ? '公开投稿' : '个人照片'}
                {journal.latest && <small>最近拍摄 · {journal.latest}</small>}
              </p>
            ) : (
              <p>{frames.map((p) => p.title).join(' · ')}</p>
            )}
            {group && (
              <p>
                合照从左至右：
                {group.names.map((name) => (
                  <button key={name} onClick={() => select(name)}>
                    {name}
                  </button>
                ))}
              </p>
            )}
          </div>
          <div className="pet-tools">
            {record && (
              <button className="pet-record" onClick={record}>
                <Camera size={16} />
                记录偶遇
              </button>
            )}
            {pet && (
              <button aria-pressed={items.includes(pet.id)} onClick={() => toggle(pet.id)}>
                <Heart size={16} fill={items.includes(pet.id) ? 'currentColor' : 'none'} />
                {items.includes(pet.id) ? '已关注' : followLabel}
              </button>
            )}
          </div>
        </section>
      )}
      {temporary && <p role="status">无法写入浏览器，关注仅本页有效。</p>}
    </>
  )
}
