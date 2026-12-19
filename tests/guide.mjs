import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {places} from '../src/scene/campus.ts'

const records = JSON.parse(readFileSync(new URL('../docs/landmark-sources.json', import.meta.url))).places
const index = new Map(records.map(r => [r.id, r]))
assert.equal(index.size, records.length)
assert.equal(records.length, places.length)
assert.equal(new Set(places.map(p => p.id)).size, places.length)
assert.equal(new Set(places.map(p => p.description.trim())).size, places.length)
for (const {id,name,description} of places) {
  const record = index.get(id)
  assert.equal(record?.name, name)
  assert.ok(description.trim().length && record.sources.length, id)
  if (record.mapOnly) assert.ok(record.pending, id)
  for (const {title,url} of record.sources) {
    assert.ok(title && /^https?:$/.test(new URL(url).protocol), id)
  }
}
console.log(places.length, 'unique guides matched to sources')
