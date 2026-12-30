import { useSyncExternalStore } from 'react'
import { currentGuest } from '../gallery/guest'
import { managed } from '../gallery/mode'
import { decodeSnapshot, type Snapshot } from './personal'

// A linked account has a separate, atomic browser record. The six original
// guest/local keys are never the target of a download or an automatic upload.
const fields: Record<string, Exclude<keyof Snapshot, 'format'>> = {
  'cv-classes-v1': 'book',
  'cv-profile-v1': 'profile',
  'cv-trip-v1': 'stops',
  'campus-stamps-v1': 'stamps',
  'campusverse-food-favorites-v1': 'favorites',
  'cv-pet-follows-v1': 'follows',
}
export const snapshotRecords = (s: Snapshot) =>
  Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, s[field]]))

type Copy = { version: number; snapshot: Snapshot; dirty: boolean }
type Status = {
  isolated: boolean
  owner: string
  name: string
  version: number
  updated: string | null
  remote?: Snapshot
  copy?: Copy
  busy: boolean
  error: string
  temporary: boolean
}
const empty: Status = {
  isolated: false,
  owner: '',
  name: '',
  version: 0,
  updated: null,
  busy: false,
  error: '',
  temporary: false,
}
const keyFor = (owner: string) => 'cv-personal-sync-v1:' + owner
const signal = 'cv-account-changed'
const listeners = new Set<() => void>()
let state = empty
let session = 0
let timer = 0
let request: AbortController | undefined
let needsPull = false
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export const usePersonalSync = () => useSyncExternalStore(subscribe, () => state)
export const activeOwner = () => (state.copy ? state.owner : '')
export const useRecordOwner = () => useSyncExternalStore(subscribe, activeOwner)
function update(patch: Partial<Status>) {
  const before = state
  state = { ...state, ...patch }
  if (before.copy !== state.copy) window.dispatchEvent(new Event('cv-journal'))
  listeners.forEach((f) => f())
}
export function accountRecord(key: string) {
  return fields[key] && state.copy ? JSON.stringify(state.copy.snapshot[fields[key]]) : undefined
}
function cached(owner: string): Copy | undefined {
  const raw = localStorage.getItem(keyFor(owner))
  if (!raw) return
  const copy = JSON.parse(raw)
  if (
    !Number.isSafeInteger(copy.version) ||
    copy.version < 0 ||
    typeof copy.dirty !== 'boolean' ||
    !decodeSnapshot(copy.snapshot)
  )
    throw Error('设备缓存异常，未覆盖任何记录。')
  return copy
}
function persist(copy: Copy, allowTemporary = false) {
  try {
    localStorage.setItem(keyFor(state.owner), JSON.stringify(copy))
    update({ copy, temporary: false, error: '' })
    return true
  } catch {
    update({
      ...(allowTemporary ? { copy, temporary: true } : {}),
      error: '设备空间不足，已暂停同步。请先导出个人备份。',
    })
    return false
  }
}
function queue() {
  clearTimeout(timer)
  timer = window.setTimeout(refreshPersonal, 850)
}
export function editAccount(records: Record<string, unknown>, allowTemporary = false) {
  const copy = state.copy
  if (!copy || currentGuest()) return false
  const data = { ...copy.snapshot }
  for (const [key, value] of Object.entries(records)) {
    if (!fields[key]) return false
    Object.assign(data, { [fields[key]]: value })
  }
  data.book = { ...data.book, tasks: data.book.tasks ?? [] }
  const saved = persist({ ...copy, snapshot: data, dirty: true }, allowTemporary)
  if (saved && !state.remote) queue()
  return saved
}

// One request at a time. Versioned writes also protect against edits on another
// device, and session changes invalidate outstanding responses before applying them.
export async function refreshPersonal() {
  if (!managed || currentGuest() || state.busy || state.temporary) return
  const generation = session
  const { copy, owner } = state
  const sending = copy?.dirty && !state.remote && !needsPull
  const controller = (request = new AbortController())
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  update({ busy: true, error: '' })
  try {
    const url =
      '/api/personal' +
      (!sending && copy ? `?owner=${encodeURIComponent(owner)}&version=${copy.version}` : '')
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      ...(sending
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Campus': 'gallery' },
            body: JSON.stringify({ owner, version: copy.version, snapshot: copy.snapshot }),
          }
        : {}),
    })
    if (generation !== session || currentGuest()) return
    if (res.status === 401 || res.status === 403) {
      reset()
      if (res.status === 403) queue()
      return
    }
    if (res.status === 409) {
      // Fetch the conflicting version rather than retrying the same write.
      needsPull = true
      update({ error: '其他设备有新版本，正在核对记录。' })
      queue()
      return
    }
    if (!res.ok)
      throw Error(
        res.status === 400 || res.status === 413
          ? '记录格式、课程时间或大小不符合要求，请检查后重试。'
          : '同步服务暂不可用，稍后重试。',
      )
    const result = await res.json()
    if (generation !== session || currentGuest()) return
    if (!result.owner || !Number.isSafeInteger(result.version)) throw Error('未连接个人记录服务。')
    if (owner && owner !== result.owner) {
      reset()
      queue()
      return
    }
    if (state.temporary) return
    const local = cached(result.owner)
    const info = {
      isolated: result.isolated ?? state.isolated,
      owner: result.owner,
      name: result.name ?? state.name,
      version: result.version,
      updated: result.updated,
    }
    if (sending) {
      if (!local || local.version !== copy.version) {
        queue()
        return
      }
      const dirty = JSON.stringify(local.snapshot) !== JSON.stringify(copy.snapshot)
      update({ ...info, remote: undefined })
      persist({ ...local, version: result.version, dirty }, true)
      if (dirty) queue()
      return
    }
    if (result.version && !result.snapshot && local?.version !== result.version) {
      update({ copy: local })
      queue()
      return
    }
    const remote = result.snapshot && decodeSnapshot(result.snapshot)
    if (result.snapshot && !remote) throw Error('云端记录格式异常，保留本机记录。')
    needsPull = false
    update({ ...info, copy: local, remote: undefined })
    if (!local) {
      update({ remote: remote || undefined })
    } else if (local.version !== result.version) {
      if (!remote) throw Error('未找到云端版本，请核对账号。')
      const equal = JSON.stringify(decodeSnapshot(local.snapshot)) === JSON.stringify(remote)
      if (local.dirty && !equal) update({ remote })
      else persist({ snapshot: remote, version: result.version, dirty: false })
    } else if (local.dirty) queue()
  } catch (e) {
    if (generation === session)
      update({
        error:
          e instanceof TypeError || controller.signal.aborted
            ? '网络暂不可用，已保留本机修改，联网后重试。'
            : e instanceof Error
              ? e.message
              : '暂时无法同步。',
      })
  } finally {
    clearTimeout(timeout)
    if (generation === session) update({ busy: false })
  }
}

export function chooseRecords(direction: 'upload' | 'download', data: Snapshot) {
  if (!state.owner || state.busy || currentGuest()) return
  const snapshot = decodeSnapshot(direction === 'upload' ? data : state.remote)
  if (!snapshot) return update({ error: '个人记录格式不正确或课程时间冲突，请整理后再试。' })
  if (persist({ snapshot, version: state.version, dirty: direction === 'upload' })) {
    update({ remote: undefined })
    if (direction === 'upload') void refreshPersonal()
  }
}
export function disconnectRecords() {
  if (!state.copy || state.busy || state.copy.dirty) return
  try {
    localStorage.removeItem(keyFor(state.owner))
    update({ copy: undefined, remote: state.copy.snapshot, error: '' })
  } catch {
    update({ error: '无法移除设备缓存，请检查浏览器存储权限。' })
  }
}
function reset() {
  session++
  needsPull = false
  request?.abort()
  clearTimeout(timer)
  state = empty
  window.dispatchEvent(new Event('cv-journal'))
  listeners.forEach((f) => f())
}
export function startPersonalSync() {
  if (!managed || currentGuest()) return
  function restart() {
    reset()
    void refreshPersonal()
  }
  function changed() {
    try {
      localStorage.setItem(signal, String(Date.now()))
    } catch {
      /* storage unavailable */
    }
    restart()
  }
  function storage(e: StorageEvent) {
    if (!e.key || e.key === signal) restart()
    else if (e.key === keyFor(state.owner) && !state.temporary) {
      try {
        update({ copy: cached(state.owner) })
        queue()
      } catch {
        update({ error: '无法读取设备记录。' })
      }
    }
  }
  void refreshPersonal()
  window.addEventListener('cv-session', changed)
  window.addEventListener('storage', storage)
  window.addEventListener('online', refreshPersonal)
  window.addEventListener('focus', refreshPersonal)
  const poll = window.setInterval(() => {
    if (!document.hidden && state.copy && !state.remote) void refreshPersonal()
  }, 45000)
  return () => {
    reset()
    window.clearInterval(poll)
    window.removeEventListener('cv-session', changed)
    window.removeEventListener('storage', storage)
    window.removeEventListener('online', refreshPersonal)
    window.removeEventListener('focus', refreshPersonal)
  }
}
