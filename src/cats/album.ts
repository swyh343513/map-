import { image } from '../gallery/api'
import type { LocalPet } from './local'
import { catalog } from './catalog'
import { dogPhotos } from '../dogs/catalog'
import { pets, type Species } from './names'

export type PetPhoto = {
  id: string
  names: string[]
  title: string
  description: string
  src: string
  full?: string
  place?: string
  taken?: string
  label: string
  localId?: number
  published?: boolean
  wide?: boolean
}

const frames = import.meta.glob<string>(['./photos/*.webp', '../dogs/photos/*.webp'], { eager: true, import: 'default' })
export { portraits } from './portraits'
const catPhotos = catalog.flatMap(cat => cat.titles.map((title, i) => {
  const id = `${cat.id}-${String(i + 1).padStart(2, '0')}`
  return {
    id, names: [cat.name], title, description: '', src: frames[`./photos/${id}.webp`],
    label: '校园收录', wide: cat.wide,
  }
}))
export const collections: Record<Species, PetPhoto[]> = {
  cat: catPhotos,
  dog: dogPhotos.map(photo => ({
    ...photo, description: '', label: '校园收录', src: frames[`../dogs/photos/${photo.id}.webp`],
  })),
}

export type PetCount = { name: string; count: number }
export function countPets(photos: { names: string[] }[], extra: PetCount[] = []) {
  const counts = new Map<string, number>()
  for (const { names } of photos) {
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  for (const { name, count } of extra) counts.set(name, (counts.get(name) ?? 0) + count)
  return Array.from(counts, ([name, count]) => ({ name, count }))
}

export type Submission = Pick<PetPhoto, 'id' | 'title' | 'place' | 'description' | 'taken'> & {
  catName: string | null
  dogName: string | null
  name: string
  status: 'approved' | 'pending' | 'rejected' | 'hidden'
}
export type Journal = { contributors?: number; latest?: string }
export type PetUpdate = Submission & { posted: number | string }
export type AlbumResult = Journal & {
  items: Submission[]
  groups: { catName?: string; dogName?: string; count: number }[]
}
const states = { approved: '已发布', pending: '待审核', rejected: '已退回', hidden: '已下架' }
export function submission(p: Submission, kind: Species): PetPhoto {
  return {
    id: p.id, names: [p[pets[kind].field]!], title: p.title, description: p.description, place: p.place, taken: p.taken,
    src: image(p.id), full: image(p.id, true), label: `${p.name} · ${states[p.status]}`, published: p.status === 'approved',
  }
}

export function localPhoto(p: LocalPet): PetPhoto {
  return {
    id: `local-${p.id}`, localId: p.id, names: p.names, title: p.title, description: p.description,
    place: p.place, taken: p.taken, src: URL.createObjectURL(p.blob), label: '仅本机可见',
  }
}
