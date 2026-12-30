import { useRecord } from './useJournal'

// Only non-sensitive preferences go here, never guest uploads or free-form names.
export function useLocalList(key: string) {
  const { value, save, temporary } = useRecord(key)
  const items: string[] = Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []
  const toggle = (id: string) =>
    save(items.includes(id) ? items.filter((v) => v !== id) : [...items, id])
  return { items, save, toggle, temporary }
}
