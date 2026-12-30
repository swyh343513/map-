import { previewLessons } from '../src/guide/importLessons.ts'
import assert from 'node:assert/strict'
import {
  campusNow,
  classesOn,
  invalid,
  nextClass,
  overlaps,
  readBook,
  shift,
  timeText,
} from '../src/guide/timetable.ts'
import { mapLayers, mentionedPlaces, placeById } from '../src/guide/directory.ts'
import { localQuestion, understand } from '../server/assistant.mjs'
const now = campusNow(Date.UTC(2026, 11, 31, 16))
assert.deepEqual(now, { date: '2027-01-01', time: '00:00' })
const c = {
  id: 'a',
  date: now.date,
  until: shift(now.date, 28),
  start: '08:00',
  end: '09:00',
  name: '高数',
  teacher: '',
  room: '',
  place: 'teaching8',
  every: 2,
}
assert.equal(invalid(c), '')
assert.ok(invalid({ ...c, date: '2027-02-29' }))
assert.ok(invalid({ ...c, start: '09:01' }))
assert.ok(invalid({ ...c, place: 'unknown' }))
const row = '大学英语\t2027-01-01\t8:00\t09:40\t八教\t302\t\t每周\t2027-02-01'
assert.equal(previewLessons(row, []).courses[0].place, 'teaching8')
assert.equal(previewLessons(row, [c]).errors.length, 1)
assert.equal(previewLessons(row + '\n' + row, []).errors.length, 1)
assert.equal(previewLessons('bad row', []).errors.length, 1)
const b = { ...c, id: 'b', date: shift(c.date, 7) }
assert.ok(!overlaps(c, b))
assert.ok(overlaps(c, { ...b, every: 1 }))
assert.ok(!overlaps(c, { ...b, every: 0 }))
assert.ok(!overlaps(c, { ...c, start: '09:00', end: '10:00' }))
assert.ok(overlaps(c, { ...c, every: 0, date: c.until }))
assert.ok(!overlaps(c, { ...c, every: 0, date: shift(c.until, 14) }))
const book = readBook({ courses: [null, {}, c, b], origin: 'wrong' })
assert.deepEqual(book, { courses: [c, b], origin: '' })
assert.equal(classesOn(book, b.date)[0], b)
assert.equal(nextClass(book, now).course, c)
assert.equal(nextClass(book, { ...now, time: '08:59' }).course, c)
assert.equal(nextClass(book, { ...now, time: '09:00' }).course, b)
assert.equal(nextClass(book, { date: c.until, time: '09:00' }), undefined)
assert.equal(timeText(-5), '前一天 23:55')
assert.deepEqual(mentionedPlaces('从八区路过八区食堂到八教、北图'), [
  'dorm8',
  'dining8',
  'teaching8',
  'north-library',
])
for (const group of mapLayers) for (const id of group.ids) assert.ok(placeById(id))
assert.equal(localQuestion({ action: 'map', ids: ['missing'] }), null)
assert.equal(localQuestion({ action: 'route', ids: ['east', 'east'] }), null)
assert.equal(localQuestion({ action: 'tomorrow' }), '明天有哪些课')
assert.equal(localQuestion({ action: 'url', url: 'external' }), null)
assert.equal(await understand('test', {}, () => assert.fail()), null)
const env = {
  CAMPUS_AI_ENDPOINT: 'https://example.invalid',
  CAMPUS_AI_MODEL: 'example',
  CAMPUS_AI_KEY: 'test',
}
assert.equal(
  await understand('怎么走', env, async (url, init) => {
    assert.equal(url, env.CAMPUS_AI_ENDPOINT)
    const payload = JSON.parse(init.body)
    assert.deepEqual(payload.messages[1], { role: 'user', content: '怎么走' })
    return {
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                action: 'route',
                ids: ['east', 'lake', 'lide'],
                bike: true,
              }),
            },
          },
        ],
      }),
    }
  }),
  '骑行东门到月湖到立德楼',
)
console.log(
  'PASS schedule dates, recurrence, transfer, layers and optional model intent adapter (mock)',
)
