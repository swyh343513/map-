import { useState } from 'react'

// Only non-sensitive preferences go here, never guest uploads or free-form names.
export function useLocalList(key: string) {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(data)) return data.filter((v) => typeof v === 'string')
    } catch {
      /* optional storage */
    }
    return []
  })
  const [temporary, setTemporary] = useState(false)
  function save(next: string[]) {
    setItems(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setTemporary(false)
    } catch {
      setTemporary(true)
    }
  }
  const toggle = (id: string) =>
    save(items.includes(id) ? items.filter((v) => v !== id) : [...items, id])
  return { items, save, toggle, temporary }
}
