import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLocalList } from '../guide/useLocalList'
import { animals } from '../guide/directory'
import { collections, portraits } from './album'
import type { Species } from './names'

export function PetProfile({
  kind,
  selected,
  select,
}: {
  kind: Species
  selected: string
  select: (name: string) => void
}) {
  const { items, toggle, temporary } = useLocalList('cv-pet-follows-v1')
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
          本机关注{' '}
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
        </div>
      )}
      {pet && (
        <section className="pet-profile" aria-label={`${selected}的档案`}>
          <img src={portraits[kind].get(selected)} alt="" />
          <div>
            <small>
              校园收录 / {String(index + 1).padStart(2, '0')}　{frames.length} 张
            </small>
            <h2>{selected}</h2>
            <p>{frames.map((p) => p.title).join(' · ')}</p>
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
          <div>
            <button aria-pressed={items.includes(pet.id)} onClick={() => toggle(pet.id)}>
              <Heart size={16} fill={items.includes(pet.id) ? 'currentColor' : 'none'} />
              {items.includes(pet.id) ? '已关注' : '本机关注'}
            </button>
            <button onClick={() => select(roster[(index + 1) % roster.length].name)}>
              下一份档案 →
            </button>
          </div>
        </section>
      )}
      {temporary && <p role="status">无法写入浏览器，关注仅本页有效。</p>}
    </>
  )
}
