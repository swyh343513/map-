import { type Assignment, readBook, overlaps, type Book } from './timetable.ts'
export function countdown(t: Assignment, today: string) {
  if (t.done) return '已完成'
  const diff = (Date.parse(t.date) - Date.parse(today)) / 86400000
  return diff === 0 ? '就在今天' : diff < 0 ? `已过 ${-diff} 天` : `还有 ${diff} 天`
}
export function decodeStudyFile(value: unknown): Book | null {
  const file = value as { format?: string; book?: Book }
  const raw = file?.book
  if (
    file?.format !== 'campus-study-1' ||
    !raw ||
    !Array.isArray(raw.courses) ||
    raw.courses.length > 1000 ||
    !Array.isArray(raw.tasks) ||
    (raw.outings !== undefined && (!Array.isArray(raw.outings) || raw.outings.length > 500))
  )
    return null
  const book = readBook(raw),
    tasks = book.tasks ?? []
  if (
    raw.courses.length !== book.courses.length ||
    tasks.length !== raw.tasks.length ||
    (book.outings?.length ?? 0) !== (raw.outings?.length ?? 0) ||
    new Set(book.outings?.map((o) => o.id)).size !== (book.outings?.length ?? 0) ||
    book.origin !== raw.origin
  )
    return null
  if (
    new Set(tasks.map((t) => t.id)).size !== tasks.length ||
    new Set(book.courses.map((c) => c.id)).size !== book.courses.length
  )
    return null
  for (let i = 0; i < book.courses.length; i++) {
    const a = book.courses[i]
    for (let j = 0; j < i; j++) if (overlaps(a, book.courses[j])) return null
  }
  return {
    ...book,
    courses: book.courses.map(
      ({ id, name, place, room, teacher, start, end, every, date, until }) => ({
        id,
        name,
        place,
        room,
        teacher,
        start,
        end,
        every,
        date,
        until,
      }),
    ),
  }
}
