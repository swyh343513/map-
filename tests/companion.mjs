import assert from 'node:assert/strict'
import { deadline, parseRequest } from '../src/guide/requestPlan.ts'
import { readProfile } from '../src/guide/profile.ts'
import { countdown, decodeStudyFile } from '../src/guide/assignments.ts'
import { nextClass } from '../src/guide/timetable.ts'
import { makeMenu } from '../src/food/menu.ts'

assert.deepEqual(
  readProfile({
    identity: '不存在',
    origin: 'invalid',
    interests: 42,
    dish: true,
    bike: 'false',
    meal: -10,
  }),
  readProfile(null),
)
const profile = readProfile({
  identity: '新生',
  origin: 'dorm8',
  interests: ['摄影', '摄影', '其他'],
  dish: '粉面',
  meal: 30,
})
assert.deepEqual(profile.interests, ['摄影'])
const now = { date: '2027-01-01', time: '13:00' }
const current = {
  id: '1',
  place: 'dorm8',
  date: now.date,
  until: '',
  every: 0,
  name: '高数',
  start: '12:00',
  end: '13:55',
  teacher: '',
  room: '',
}
const second = { ...current, id: '2', place: 'lide', name: '英语', start: '14:00', end: '15:00' }
const task = { id: 'a', title: '高数复习', date: '2027-01-02', kind: '作业', done: false }
const book = { origin: 'lide', courses: [current, second], tasks: [task] }
assert.equal(nextClass(book, now).course, current)
assert.equal(nextClass(book, now, true).course, second)
const ask = (q, last) => parseRequest(q, last, profile, book, now)
assert.equal(deadline('下午两点半'), '14:30')
assert.equal(deadline('早上8:30'), '08:30')
assert.equal(deadline('24:61'), null)
assert.match(ask('25:00到八教'), /时间/)
const route = ask('明天下午两点在立德楼上课，现在在八区，顺路吃什么？')
assert.equal(route.from, 'dorm8')
assert.equal(route.to, 'lide')
assert.equal(route.date, '2027-01-02')
assert.equal(route.at, '14:00')
assert.equal(route.eat, true)
assert.equal(route.dish, '粉面')
assert.equal(route.meal, 30)
const changed = ask('改成骑行', ask('换一家', route))
assert.equal(changed.alternative, 1)
assert.equal(changed.bike, true)
assert.equal(ask('只留15分钟吃饭', changed).meal, 15)
assert.equal(ask('直接去', changed).eat, false)
assert.equal(ask('今天吃什么', changed), undefined)
assert.equal(ask('改到后天', changed).date, '2027-01-03')
const lesson = ask('下一节课前顺路吃饭')
assert.equal(lesson.course, '英语')
assert.equal(lesson.notBefore, '13:55')
assert.equal(ask('改成骑行', lesson).notBefore, '13:55')
assert.equal(ask('改从东门出发', lesson).notBefore, undefined)
assert.match(ask('用餐预留 200 分钟', lesson), /180/)
assert.equal(countdown(task, now.date), '还有 1 天')
assert.equal(countdown(task, task.date), '就在今天')
assert.equal(countdown(task, '2027-01-04'), '已过 2 天')
assert.equal(countdown({ ...task, done: true }, now.date), '已完成')
const decode = (changes) =>
  decodeStudyFile({ format: 'campus-study-1', book: { ...book, ...changes } })
assert.deepEqual(decode({}), book)
assert.equal(decode({ tasks: [task, task] }), null)
assert.equal(decode({ tasks: [{ ...task, date: '2027-02-29' }] }), null)
assert.equal(decode({ courses: [current, { ...second, id: '1' }] }), null)
assert.equal(decode({ courses: [current, { ...second, start: '13:30' }] }), null)
const dishes = [1, 1, 2, 3, 4, 5, 6, 7, 8].map((dish) => ({ dish }))
assert.deepEqual(
  makeMenu(dishes, () => 0, 7).map((p) => p.dish),
  [1, 2, 3, 4, 5, 6, 7],
)
assert.equal(makeMenu(dishes.slice(0, 2), () => 0, 7).length, 1)
console.log('PASS companion requests, class gaps, backup validation, weekly menu')
