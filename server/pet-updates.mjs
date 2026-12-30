import { catalog } from '../src/cats/catalog.ts'
import { dogs } from '../src/dogs/catalog.ts'

// A small public digest. Never put a student's follow list in a request or
// in server logs. Rank by publication, not by the optional shooting date.
export const petNames = [...catalog, ...dogs].map(p => p.name)
export function petUpdates(parameter) {
  const slots = petNames.map((_, i) => parameter(i + 1))
  return `with recent as (
    select id, title, description, taken, place, name, "catName", "dogName", status,
      coalesce(published, time) as posted,
      row_number() over (
        partition by "catName", "dogName" order by coalesce(published, time) desc, id
      ) as position
    from cards where status='approved' and
      ("catName" in (${slots.slice(0, catalog.length)}) or "dogName" in (${slots.slice(catalog.length)}))
  ) select * from recent where position <= 3 order by posted desc, id`
}
