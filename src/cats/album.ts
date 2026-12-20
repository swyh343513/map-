import { image } from '../gallery/api'
import type { LocalCat } from './local'
import { catalog } from './catalog'

export type CatPhoto = {
  id: string
  catName: string
  title: string
  description: string
  src: string
  full?: string
  place?: string
  taken?: string
  label: string
  localId?: number
  wide?: boolean
}

const frames = import.meta.glob<string>('./photos/*.webp', { eager: true, import: 'default' })
const icons = import.meta.glob<string>('./portraits/*.webp', { eager: true, import: 'default' })
export const portraits = new Map(catalog.map(cat => [cat.name, icons[`./portraits/${cat.id}.webp`]]))
export const collection: CatPhoto[] = catalog.flatMap(cat => cat.titles.map((title, i) => {
  const id = `${cat.id}-${String(i + 1).padStart(2, '0')}`
  return {
    id, catName: cat.name, title, description: '', src: frames[`./photos/${id}.webp`],
    label: '校园收录', wide: cat.wide,
  }
}))

export type CatCount = { catName: string; count: number }
export function countCats(photos: { catName: string }[], extra: CatCount[] = []) {
  const counts = new Map<string, number>()
  for (const { catName } of photos) counts.set(catName, (counts.get(catName) ?? 0) + 1)
  for (const { catName, count } of extra) counts.set(catName, (counts.get(catName) ?? 0) + count)
  return Array.from(counts, ([catName, count]) => ({ catName, count }))
}

type Submission = Pick<CatPhoto, 'id' | 'catName' | 'title' | 'place' | 'description' | 'taken'> & {
  name: string
  status: 'approved' | 'pending' | 'rejected' | 'hidden'
}
const states = { approved: '已发布', pending: '待审核', rejected: '已退回', hidden: '已下架' }
export function submission(p: Submission): CatPhoto {
  return {
    id: p.id, catName: p.catName, title: p.title, description: p.description, place: p.place, taken: p.taken,
    src: image(p.id), full: image(p.id, true), label: `${p.name} · ${states[p.status]}`,
  }
}

export function localPhoto(p: LocalCat): CatPhoto {
  return {
    id: `local-${p.id}`, localId: p.id, catName: p.catName, title: p.title, description: p.description,
    place: p.place, taken: p.taken, src: URL.createObjectURL(p.blob), label: '仅本机可见',
  }
}
