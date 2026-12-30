import { useMemo, useEffect, useState } from 'react'
import { readBook, campusNow } from './timetable'
import { useRecord } from './useJournal'
export function useSchedule() {
  const record = useRecord('cv-classes-v1')
  const [now, setNow] = useState(() => campusNow())
  useEffect(() => {
    const tick = () => setNow(campusNow())
    const id = window.setInterval(tick, 15000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const book = useMemo(() => readBook(record.value), [record.value])
  return { book, now, save: record.save, temporary: record.temporary }
}
