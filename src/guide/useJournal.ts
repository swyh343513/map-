import { useMemo, useSyncExternalStore } from 'react'
import { stampIndices, validStops } from './journey'
import { stamps } from './stamps'
import { accountRecord, activeOwner, editAccount, useRecordOwner } from './personalSync'

// A blocked storage write falls back to this tab, including across page changes.
const memory = new Map<string, string>()
// Restore a validated snapshot as a group. Don't silently import into temporary storage.
export function restoreRecords(records: Record<string, unknown>) {
  if (activeOwner()) return editAccount(records)
  const undo: [string, string | null][] = []
  try {
    for (const [key, value] of Object.entries(records)) {
      const previous = localStorage.getItem(key)
      localStorage.setItem(key, JSON.stringify(value))
      undo.push([key, previous])
    }
  } catch {
    for (const [key, previous] of undo.reverse()) {
      if (previous === null) localStorage.removeItem(key)
      else localStorage.setItem(key, previous)
    }
    return false
  }
  for (const [key] of undo) memory.delete(key)
  window.dispatchEvent(new Event('cv-journal'))
  return true
}
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener('cv-journal', refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener('cv-journal', refresh)
  }
}
export function useRecord(key: string) {
  const owner = useRecordOwner()
  const raw = useSyncExternalStore(subscribe, () => {
    try {
      return accountRecord(key) ?? memory.get(key) ?? localStorage.getItem(key) ?? '[]'
    } catch {
      return memory.get(key) ?? '[]'
    }
  })
  const value: unknown = useMemo(() => {
    try {
      return JSON.parse(raw)
    } catch {
      return []
    }
  }, [raw])
  function save(items: unknown) {
    if (owner !== activeOwner()) return
    if (accountRecord(key) !== undefined) {
      editAccount({[key]:items},true)
      return
    }
    const data = JSON.stringify(items)
    try {
      localStorage.setItem(key, data)
      memory.delete(key)
    } catch {
      memory.set(key, data)
    }
    window.dispatchEvent(new Event('cv-journal'))
  }
  return { value, save, temporary: accountRecord(key) === undefined && memory.has(key) }
}
export function useStamps() {
  const record = useRecord('campus-stamps-v1')
  const collected = stampIndices(record.value)
  return {
    collected,
    temporary: record.temporary,
    collect: (i: number) => {
      if (stamps[i] && !collected.has(i)) record.save([...collected, i])
    },
  }
}
export function useTrip() {
  const record = useRecord('cv-trip-v1')
  return {
    stops: validStops(record.value),
    save: (ids: string[]) => record.save(validStops(ids)),
    temporary: record.temporary,
  }
}
