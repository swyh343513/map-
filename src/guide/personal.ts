import { animals, foods } from './directory.ts'
import { readProfile, type Profile } from './profile.ts'
import { validStops, stampIndices } from './journey.ts'
import { decodeStudyFile } from './assignments.ts'
import type { Book } from './timetable.ts'

export type Snapshot = {
  format: 'campus-personal-1'
  profile: Profile
  book: Book
  stops: string[]
  stamps: number[]
  favorites: string[]
  follows: string[]
}

function validList(input: unknown, allowed: string[]) {
  return (
    Array.isArray(input) &&
    input.length <= allowed.length &&
    input.every((id) => allowed.includes(id)) &&
    new Set(input).size === input.length
  )
}

// Validate the entire file before presenting the overwrite prompt. Never use supplied
// storage keys, URLs, photo records, account information or arbitrary profile fields.
export function decodeSnapshot(input: unknown): Snapshot | null {
  const data = input as Snapshot
  if (data?.format !== 'campus-personal-1' || !data.profile) return null
  const profile = readProfile(data.profile)
  for (const key of Object.keys(profile) as (keyof Profile)[]) {
    if (JSON.stringify(profile[key]) !== JSON.stringify(data.profile[key])) return null
  }
  const book = decodeStudyFile({ format: 'campus-study-1', book: data.book })
  if (
    !book ||
    !validList(
      data.favorites,
      foods.map((v) => v.id),
    ) ||
    !validList(
      data.follows,
      animals.map((v) => v.id),
    ) ||
    !Array.isArray(data.stops) ||
    validStops(data.stops).length !== data.stops.length ||
    !Array.isArray(data.stamps) ||
    stampIndices(data.stamps).size !== data.stamps.length
  )
    return null
  return {
    format: 'campus-personal-1',
    profile,
    book: { ...book, tasks: book.tasks ?? [] },
    stops: data.stops,
    stamps: data.stamps,
    favorites: data.favorites,
    follows: data.follows,
  }
}
