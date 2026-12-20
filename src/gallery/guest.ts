import { useSyncExternalStore } from 'react'

export type Note = { id: number; text: string; mine: boolean; reply?: number }
export type Item = {
  id: number
  kind: 'photo' | 'post' | 'review'
  catName?: string
  dogName?: string
  taken?: string
  place: string
  title: string
  text: string
  url: string
  mine: boolean
  liked: boolean
  notes: Note[]
}
export const badges = [
  [1, '🌱 初识科大'],
  [5, '📷 校园记录者'],
  [15, '🗺️ 校园探索家'],
] as const
function fresh() {
  const sample: Item = {
    id: 1,
    kind: 'photo',
    place: 'minghu',
    title: '湖边的小伙伴 · 示例插画',
    text: '校园猫咪',
    url: (import.meta.env?.BASE_URL ?? './') + 'images/campus-kitten.png',
    mine: false,
    liked: false,
    notes: [{ id: 2, text: '你也喜欢在明湖边散步吗？', mine: false }],
  }
  return {
    key: ++seq,
    authMode: 'guest' as const,
    name: '校园游客',
    avatar: '🐱',
    items: [
      sample,
      {
        ...sample,
        id: 3,
        kind: 'post' as const,
        place: '校园生活',
        title: '周末散步路线 · 示例',
        text: '从明湖出发，你会往哪里走？',
        url: '',
        notes: [{ id: 4, text: '我想去月湖看松林。', mine: false }],
      },
    ],
    notice: '欢迎体验科大光影！',
    published: false,
  }
}
type Session = ReturnType<typeof fresh>
let state: Session | null = null,
  seq = 10,
  timer: number | undefined
const listeners = new Set<() => void>()
function emit() {
  listeners.forEach((f) => f())
}
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export const currentGuest = () => state
export const useGuest = () => useSyncExternalStore(subscribe, currentGuest)
export const useGuestMode = () => useSyncExternalStore(subscribe, () => !!state)
const urls = new Set<string>()
export function hold(file: File) {
  if (!state) throw Error('体验已结束')
  const url = URL.createObjectURL(file)
  urls.add(url)
  return url
}
export function release(url: string) {
  if (urls.delete(url)) URL.revokeObjectURL(url)
}
function clear() {
  window.clearTimeout(timer)
  urls.forEach(release)
  state = null
}
export function startGuest() {
  clear()
  state = fresh()
  notify(state.notice)
}
export function endGuest() {
  if (state) {
    clear()
    emit()
  }
}
// A page restored from the browser's back-forward cache must also start clean.
window.addEventListener('pagehide', endGuest)
if (import.meta.hot) import.meta.hot.dispose(endGuest)
function update(patch: Partial<Session>) {
  if (state) {
    state = { ...state, ...patch }
    emit()
  }
}
export function notify(notice: string) {
  window.clearTimeout(timer)
  update({ notice })
  timer = window.setTimeout(() => update({ notice: '' }), 3400)
}
export function profile(name: string, avatar: string) {
  if (name.trim()) update({ name: name.trim(), avatar })
}
export const footprints = (items: Item[]) =>
  new Set(items.filter((i) => i.mine && i.kind === 'photo').map((i) => i.place))
function change(id: number, fn: (item: Item) => Item) {
  if (state)
    update({ items: state.items.map((i) => (i.id === id ? fn(i) : i)) })
}
function published(award = '') {
  if (!state) return
  const tip = state.published
    ? ''
    : '当前为游客体验模式，内容仅自己可见，刷新后自动清除。'
  if (award || tip) notify([award, tip].filter(Boolean).join(' · '))
  update({ published: true })
}
export function publish(
  data: Pick<Item, 'kind' | 'place' | 'title' | 'text' | 'url' | 'catName' | 'dogName' | 'taken'>,
  edit?: number,
) {
  if (!state) return
  if (edit) {
    change(edit, (i) => {
      if (!i.mine || i.kind !== 'post' || data.kind !== 'post') return i
      if (i.url !== data.url) release(i.url)
      return { ...i, ...data }
    })
    return
  }
  const before = footprints(state.items)
  const items = [
    { ...data, id: ++seq, mine: true, liked: false, notes: [] },
    ...state.items,
  ]
  const after = footprints(items)
  const award = badges.find(([n]) => before.size < n && after.size >= n)
  update({ items })
  published(award ? '解锁成就 ' + award[1] : '')
}
export function remove(i: Item) {
  const saved = state?.items.find((row) => row.id === i.id)
  if (!state || !saved?.mine) return
  release(saved.url)
  update({ items: state.items.filter((x) => x.id !== i.id) })
}
export function like(id: number) {
  change(id, (i) => ({ ...i, liked: !i.liked }))
}
export function comment(id: number, text: string, reply?: number) {
  if (!text.trim()) return
  change(id, (i) => ({
    ...i,
    notes: [...i.notes, { id: ++seq, mine: true, text: text.trim(), reply }],
  }))
  published()
}
export function erase(id: number, note: number) {
  change(id, (i) => ({
    ...i,
    notes: i.notes.filter((n) => !n.mine || n.id !== note),
  }))
}
