import { useMemo, useSyncExternalStore } from 'react'
import { stampIndices, validStops } from './journey'
import { stamps } from './stamps'

// A blocked storage write falls back to this tab, including across page changes.
const memory = new Map<string, string>()
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener('cv-journal', refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener('cv-journal', refresh)
  }
}
export function useRecord(key: string) {
  const raw = useSyncExternalStore(subscribe, () => {
    try {
      return memory.get(key) ?? localStorage.getItem(key) ?? '[]'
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
    const data = JSON.stringify(items)
    try {
      localStorage.setItem(key, data)
      memory.delete(key)
    } catch {
      memory.set(key, data)
    }
    window.dispatchEvent(new Event('cv-journal'))
  }
  return { value, save, temporary: memory.has(key) }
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
