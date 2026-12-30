import { LearningNotes, StudyBackup } from './LearningNotes'
import { useProfile } from './useProfile'
import { previewLessons } from './importLessons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, MapPin, X } from 'lucide-react'
import { places, regions } from '../scene/campus'
import { placeById } from './directory'
import { itinerary } from './itinerary'
import { routeUrl } from './journey'
import { useSchedule } from './useSchedule'
import {
  classesOn,
  minutes,
  shift,
  weekday,
  weekdays,
  timeText,
  overlaps,
  invalid,
  validDate,
  type Course,
} from './timetable'

const locations = regions
  .filter((r) => r.id !== 'all')
  .map((r) => (
    <optgroup key={r.id} label={r.name}>
      {places
        .filter((p) => p.region === r.id)
        .map((p) => (
          <option value={p.id} key={p.id}>
            {p.name}
          </option>
        ))}
    </optgroup>
  ))
const repeat = ['仅一次', '每周', '每两周']
function CourseForm({
  value,
  all,
  close,
  submit,
}: {
  value: Course
  all: Course[]
  close: () => void
  submit: (c: Course) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const [c, set] = useState(value)
  const [message, warn] = useState('')
  const patch = (update: Partial<Course>) => {
    set({ ...c, ...update })
    warn('')
  }
  const editing = all.some((item) => item.id === value.id)
  return (
    <dialog className="lesson-dialog" aria-label="课程信息" ref={dialog} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const error = invalid(c)
          if (error) return warn(error)
          const clash = all.find((item) => item.id !== c.id && overlaps(item, c))
          if (clash) return warn(`与「${clash.name}」时间冲突，请调整日期或时间。`)
          submit({ ...c, name: c.name.trim(), room: c.room.trim(), teacher: c.teacher.trim() })
        }}
      >
        <header>
          <h2>{editing ? '编辑课程' : '添加课程'}</h2>
          <button type="button" aria-label="关闭表单" onClick={close}>
            <X />
          </button>
        </header>
        <label>
          课程名称
          <input
            required
            maxLength={40}
            value={c.name}
            placeholder="例如 高等数学"
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <label>
          上课地标
          <select required value={c.place} onChange={(e) => patch({ place: e.target.value })}>
            <option value="">选择校园地点</option>
            {locations}
          </select>
        </label>
        <div>
          <label>
            教室号
            <input
              maxLength={24}
              placeholder="选填"
              value={c.room}
              onChange={(e) => patch({ room: e.target.value })}
            />
          </label>
          <label>
            教师
            <input
              maxLength={24}
              placeholder="选填"
              value={c.teacher}
              onChange={(e) => patch({ teacher: e.target.value })}
            />
          </label>
        </div>
        <div>
          <label>
            首次上课日期
            <input
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              required
              value={c.date}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
          <label>
            重复
            <select
              value={c.every}
              onChange={(e) => patch({ every: Number(e.target.value) as Course['every'] })}
            >
              {repeat.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        {c.every !== 0 && (
          <label>
            重复至（含当天）
            <input
              type="date"
              required
              min={c.date}
              max="2099-12-31"
              value={c.until}
              onChange={(e) => patch({ until: e.target.value })}
            />
          </label>
        )}
        <div>
          <label>
            开始时间
            <input
              type="time"
              required
              value={c.start}
              onChange={(e) => patch({ start: e.target.value })}
            />
          </label>
          <label>
            结束时间
            <input
              type="time"
              required
              value={c.end}
              onChange={(e) => patch({ end: e.target.value })}
            />
          </label>
        </div>
        {message && <p role="alert">{message}</p>}
        <button className="ink-link">{editing && value.every ? '保存整组修改' : '保存课程'}</button>
      </form>
    </dialog>
  )
}

function Transfer({ from, to, previous }: { from: string; to: Course; previous?: Course }) {
  const {
    profile: { bike },
  } = useProfile()
  const plan = useMemo(
    () => (from && from !== to.place ? itinerary([from, to.place], bike) : null),
    [from, to.place, bike],
  )
  if (!from) return null
  if (!plan)
    return <small>{from === to.place ? '同一地标，注意确认教室号。' : '暂时无法估算路程。'}</small>
  const gap = previous ? minutes(to.start) - minutes(previous.end) : null
  return (
    <div className="transfer">
      <Link to={routeUrl(plan.ids, bike)}>
        从{placeById(from).name}
        {bike ? '骑行' : '步行'}约 {plan.minutes} 分钟 ↗
      </Link>
      {gap === null ? (
        <span>建议 {timeText(minutes(to.start) - plan.minutes - 5)} 出发</span>
      ) : gap < plan.minutes ? (
        <strong>课间仅 {gap} 分钟，可能赶不及</strong>
      ) : (
        <span>预计余 {gap - plan.minutes} 分钟</span>
      )}
    </div>
  )
}
export default function Schedule() {
  const { profile } = useProfile()
  const { book, now, save, temporary } = useSchedule()
  const [params, setParams] = useSearchParams()
  const section = params.get('section')
  useEffect(() => {
    const target =
      section === 'tasks' ? '.learning-notes' : section === 'backup' ? '.study-backup' : ''
    if (!target) return
    const frame = requestAnimationFrame(() =>
      document.querySelector(target)?.scrollIntoView({ block: 'center' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [section])
  const chosen = params.get('date') || ''
  const date = validDate(chosen) ? chosen : now.date
  const monday = shift(date, -((weekday(date) + 6) % 7))
  const [paste, openPaste] = useState(false)
  const [draft, edit] = useState<Course | null>(null)
  const lessons = classesOn(book, date)
  function choose(day: string) {
    if (validDate(day)) setParams(day === now.date ? {} : { date: day }, { replace: true })
  }
  function submit(course: Course) {
    save({ ...book, courses: [...book.courses.filter((c) => c.id !== course.id), course] })
    choose(course.date)
    edit(null)
  }
  function remove(c: Course) {
    if (confirm(`删除「${c.name}」${c.every ? '的全部重复课程' : ''}？`))
      save({ ...book, courses: book.courses.filter((k) => k.id !== c.id) })
  }
  return (
    <main className="handbook schedule">
      <div className="eyebrow">
        <CalendarDays size={17} />
        学习日历 · 北京时间
      </div>
      <header>
        <h1>我的课表</h1>
        <button
          className="ink-link"
          onClick={() =>
            edit({
              id: makeId(),
              name: '',
              place: '',
              teacher: '',
              room: '',
              date,
              until: '',
              every: 0,
              start: '',
              end: '',
            })
          }
        >
          <Plus size={17} />
          添加课程
        </button>
      </header>
      <div className="schedule-grid">
        <section>
          <div className="date-control">
            <button aria-label="上一周" onClick={() => choose(shift(date, -7))}>
              <ChevronLeft />
            </button>
            <input
              aria-label="查看日期"
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              value={date}
              onChange={(e) => choose(e.target.value)}
            />
            <button aria-label="下一周" onClick={() => choose(shift(date, 7))}>
              <ChevronRight />
            </button>
            <button onClick={() => choose(now.date)}>今天</button>
          </div>
          <nav aria-label="本周课表">
            {Array.from({ length: 7 }, (_, i) => {
              const d = shift(monday, i),
                count = classesOn(book, d).length
              return (
                <button key={d} aria-pressed={date === d} onClick={() => choose(d)}>
                  周{weekdays[weekday(d)]}
                  <b>{d.slice(-2)}</b>
                  <small>{count ? `${count} 节` : '—'}</small>
                </button>
              )
            })}
          </nav>
          {!lessons.length && (
            <div className="day-off">
              <CalendarDays size={38} />
              <h2>这一天还没有课</h2>
              <p>选择上课日期，再添加课程。每周和隔周的课只需填写一次。</p>
              <Link to="/explore">看看校园主题路线 →</Link>
            </div>
          )}
          {lessons.map((c, i) => (
            <article key={c.id}>
              <Transfer
                from={lessons[i - 1]?.place || book.origin || profile.origin}
                to={c}
                previous={lessons[i - 1]}
              />
              <div className="lesson">
                <time>
                  {c.start}
                  <small>{c.end}</small>
                </time>
                <div>
                  <small>
                    {date === now.date && c.start <= now.time && now.time < c.end
                      ? '上课中 · '
                      : ''}
                    {repeat[c.every]}
                    {c.every !== 0 && ` · 至 ${c.until}`}
                    {c.teacher && ` · ${c.teacher}`}
                  </small>
                  <h2>{c.name}</h2>
                  <Link to={`/map?place=${c.place}`}>
                    <MapPin size={14} /> {placeById(c.place).name} {c.room} ↗
                  </Link>
                  <div className="lesson-links">
                    <Link to={`/food?place=${c.place}`}>附近吃什么</Link>
                    <button onClick={() => edit(c)}>编辑</button>
                    <button onClick={() => remove(c)}>删除</button>
                  </div>
                </div>
              </div>
            </article>
          ))}
          <LearningNotes date={date} choose={choose} book={book} today={now.date} save={save} />
        </section>
        <aside>
          <button className="paste-lessons" onClick={() => openPaste(true)}>
            从表格批量粘贴课表 ↗
          </button>
          <h2>出发前</h2>
          <label>
            每天第一节课从哪里出发？
            <select value={book.origin} onChange={(e) => save({ ...book, origin: e.target.value })}>
              <option value="">
                {profile.origin ? '常用 · ' + placeById(profile.origin).name : '暂不设置'}
              </option>
              {locations}
            </select>
          </label>
          <p>
            首节课预留 5 分钟，之后按两次上课地点估算课间{profile.bike ? '骑行' : '步行'}
            时间。基于校园模型，不含楼内用时。
          </p>
          <p role="status">
            {temporary
              ? '浏览器存储不可用，课表仅在本次打开期间保留。'
              : '仅保存在本机浏览器，不会上传。共用设备请留意个人信息。'}
          </p>
          {book.courses.length > 0 && (
            <details>
              <summary>管理全部课程 · {book.courses.length}</summary>
              {book.courses.map((c) => (
                <div key={c.id}>
                  <button onClick={() => choose(c.date)}>
                    {c.name} · {c.date}
                  </button>
                  <button onClick={() => edit(c)}>编辑</button>
                  <button onClick={() => remove(c)}>删除</button>
                </div>
              ))}
            </details>
          )}
          <StudyBackup book={book} save={save} />
        </aside>
      </div>
      {paste && (
        <PasteForm
          all={book.courses}
          close={() => openPaste(false)}
          submit={(items) => {
            save({ ...book, courses: [...book.courses, ...items] })
            choose(items[0].date)
            openPaste(false)
          }}
        />
      )}
      {draft && (
        <CourseForm value={draft} all={book.courses} close={() => edit(null)} submit={submit} />
      )}
    </main>
  )
}

const makeId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
function PasteForm({
  all,
  close,
  submit,
}: {
  all: Course[]
  close: () => void
  submit: (items: Course[]) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const [raw, setRaw] = useState('')
  const { courses, errors } = useMemo(() => previewLessons(raw, all), [raw, all])
  return (
    <dialog className="lesson-dialog" aria-label="批量添加课程" ref={dialog} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (courses.length && !errors.length) submit(courses.map((c) => ({ ...c, id: makeId() })))
        }}
      >
        <header>
          <h2>粘贴课表</h2>
          <button type="button" aria-label="关闭表单" onClick={close}>
            <X />
          </button>
        </header>
        <p>
          从表格复制，不含表头。前五列必填：课程名称、首次日期、开始时间、结束时间、上课地标。后四列可选：教室、教师、重复、截止日期。空列请保留。
        </p>
        <label>
          课表内容
          <textarea
            rows={5}
            value={raw}
            maxLength={30000}
            placeholder={'高数\t2027-03-01\t08:00\t09:40\t八教'}
            onChange={(e) => setRaw(e.target.value)}
          />
        </label>
        <small>
          日期用 2027-03-01 格式。重复填「每周」或「每两周」并指定截止日期，否则按单次添加。
        </small>
        {errors.length > 0 && <p role="alert">{errors.join(' ')}</p>}
        {courses.length > 0 && (
          <ol>
            {courses.map((c) => (
              <li key={c.id}>
                {c.name} · {placeById(c.place).name} {c.room} {c.teacher}
                <br />
                {c.date} {c.start}–{c.end} · {repeat[c.every]} {c.until}
              </li>
            ))}
          </ol>
        )}
        <button className="ink-link" disabled={!courses.length || !!errors.length}>
          确认添加 {courses.length} 门课
        </button>
      </form>
    </dialog>
  )
}
