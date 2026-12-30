import { LearningNotes, StudyBackup } from './LearningNotes'
import { OutingRow } from './DateRoute'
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
import { usePersonalSync } from './personalSync'
import {
  classesOn,
  calendarDays,
  shiftMonth,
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
  const sync = usePersonalSync()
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
  const month = section === 'calendar'
  const [paste, openPaste] = useState(section === 'import')
  function closeImport() {
    openPaste(false)
    if (section === 'import') choose(date)
  }
  const [draft, edit] = useState<Course | null>(null)
  const lessons = classesOn(book, date)
  const outings = (book.outings ?? []).filter((o) => o.date === date)
  const entries = [
    ...lessons.map((course, index) => ({ start: course.start, course, index })),
    ...outings.map((outing) => ({ start: outing.start, outing })),
  ].sort((a, b) => a.start.localeCompare(b.start))
  const dayTasks = book.tasks?.filter((t) => t.date === date) ?? []
  function choose(day: string) {
    if (validDate(day))
      setParams(
        { ...(day === now.date ? {} : { date: day }), ...(month ? { section: 'calendar' } : {}) },
        { replace: true },
      )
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
        校园生活日历 · 北京时间
      </div>
      <header>
        <h1>我的课表</h1>
        <button className="paste-lessons" onClick={() => openPaste(true)}>
          导入 Excel 或粘贴课表 ↗
        </button>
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
            <button
              aria-label={month ? '上一月' : '上一周'}
              onClick={() => choose(month ? shiftMonth(date, -1) : shift(date, -7))}
            >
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
            <button
              aria-label={month ? '下一月' : '下一周'}
              onClick={() => choose(month ? shiftMonth(date, 1) : shift(date, 7))}
            >
              <ChevronRight />
            </button>
            <button onClick={() => choose(now.date)}>今天</button>
          </div>
          <div className="calendar-tools">
            <button
              onClick={() =>
                setParams(month ? { date } : { date, section: 'calendar' }, { replace: true })
              }
            >
              {month ? '切换周视图' : '切换月视图'}
            </button>
            <span>
              <i />
              课程 <i />
              考试与待办 <i />
              行程
            </span>
          </div>
          <nav
            className={month ? 'month-days' : 'week-days'}
            aria-label={month ? '本月日历' : '本周课表'}
          >
            {month && [...'一二三四五六日'].map((d) => <span key={d}>周{d}</span>)}
            {calendarDays(date, month).map((d) => {
              const count = classesOn(book, d).length
              const tasks = book.tasks?.filter((t) => t.date === d && !t.done).length ?? 0
              const trips = book.outings?.filter((o) => o.date === d).length ?? 0
              return (
                <button
                  key={d}
                  aria-pressed={date === d}
                  onClick={() => choose(d)}
                  disabled={!validDate(d)}
                  aria-current={d === now.date ? 'date' : undefined}
                  data-outside={month && d.slice(0, 7) !== date.slice(0, 7)}
                  aria-label={`${d} 周${weekdays[weekday(d)]}，${count} 节课，${tasks} 项待办，${trips} 条行程`}
                >
                  {!month && `周${weekdays[weekday(d)]}`}
                  <b>{month ? Number(d.slice(-2)) : d.slice(-2)}</b>
                  {!month && <small>{count ? `${count} 节` : '—'}</small>}
                  <span className="calendar-dots">
                    <i hidden={!count} />
                    <i hidden={!tasks} />
                    <i hidden={!trips} />
                  </span>
                </button>
              )
            })}
          </nav>
          <div className="agenda-head">
            <strong>
              {Number(date.slice(5, 7))} 月 {Number(date.slice(8))} 日 · 周{weekdays[weekday(date)]}
            </strong>
            <Link to={'/route?date=' + date}>安排路线 ↗</Link>
          </div>
          {!entries.length && !dayTasks.length && (
            <div className="day-off">
              <CalendarDays size={38} />
              <h2>这一天还没有课</h2>
              <p>选择上课日期，再添加课程。每周和隔周的课只需填写一次。</p>
              <Link to="/explore">看看校园主题路线 →</Link>
            </div>
          )}
          {entries.map((entry) => {
            if ('outing' in entry)
              return (
                <OutingRow
                  key={'outing-' + entry.outing.id}
                  item={entry.outing}
                  book={book}
                  save={save}
                />
              )
            const { course: c, index: i } = entry
            return (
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
            )
          })}
          <LearningNotes date={date} choose={choose} book={book} today={now.date} save={save} />
        </section>
        <aside>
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
            {temporary || sync.temporary
              ? '浏览器存储不可用，课表仅在本次打开期间保留。'
              : sync.copy ? (sync.error || (sync.remote ? '同步有冲突，请到个人中心核对。' : sync.copy.dirty ? '课表已保存，等待同步。' : '课表已开启账号同步。'))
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
          close={closeImport}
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
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState('')
  const [source, setSource] = useState('')
  async function load(file?: File) {
    if (!file || reading) return
    if (raw.trim() && !confirm('替换当前预览内容？已保存的课程不会改变。')) return
    setReading(true)
    setFileError('')
    try {
      const { readExcel } = await import('./importExcel')
      const result = await readExcel(file)
      setRaw(result.text)
      setSource(`已读取「${result.name}」，请核对下方预览。`)
    } catch (error) {
      setFileError(
        error instanceof Error && /[\u4e00-\u9fff]/.test(error.message)
          ? error.message
          : '无法读取工作表，请检查文件是否损坏或加密，也可以直接粘贴。',
      )
    } finally {
      setReading(false)
    }
  }
  const { courses, errors } = useMemo(() => previewLessons(raw, all), [raw, all])
  return (
    <dialog className="lesson-dialog" aria-label="批量添加课程" ref={dialog} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!reading && !fileError && courses.length && !errors.length)
            submit(courses.map((c) => ({ ...c, id: makeId() })))
        }}
      >
        <header>
          <h2>批量导入课表</h2>
          <button type="button" aria-label="关闭表单" onClick={close}>
            <X />
          </button>
        </header>
        <p>
          选择 Excel 文件或直接粘贴，每行一门课。仅读取第一张工作表，最多 80 门，全程在本机处理。
        </p>
        <label>
          选择 Excel 课表
          <input
            type="file"
            accept=".xlsx"
            disabled={reading}
            onClick={(e) => {
              e.currentTarget.value = ''
            }}
            onChange={(e) => {
              void load(e.currentTarget.files?.[0])
            }}
          />
        </label>
        <small>
          前五列必填：课程名称、首次日期、开始时间、结束时间、上课地标。后四列可选：教室、教师、重复、截止日期。空列请保留。
        </small>
        {!raw && (
          <button
            type="button"
            className="excel-example"
            disabled={reading}
            onClick={() => {
              setRaw(
                '课程名称\t首次日期\t开始时间\t结束时间\t上课地标\t教室\t教师\t重复\t截止日期\n高等数学\t2027-03-01\t08:00\t09:40\t八教\t302\t\t每周\t2027-06-14',
              )
              setSource('示例已填入，可复制到 Excel 或直接编辑。')
              setFileError('')
            }}
          >
            填入示例，查看列顺序
          </button>
        )}
        {fileError ? (
          <p role="alert">
            {fileError}{' '}
            {raw && (
              <button type="button" onClick={() => setFileError('')}>
                保留原预览
              </button>
            )}
          </p>
        ) : (
          (reading || source) && <small role="status">{reading ? '正在读取…' : source}</small>
        )}
        <label>
          课表内容
          <textarea
            rows={5}
            wrap="off"
            value={raw}
            disabled={reading}
            maxLength={30000}
            placeholder={'高数\t2027-03-01\t08:00\t09:40\t八教'}
            onChange={(e) => {
              setRaw(e.target.value)
              setFileError('')
              setSource('')
            }}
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
        <button
          className="ink-link"
          disabled={reading || !!fileError || !courses.length || !!errors.length}
        >
          确认添加 {courses.length} 门课
        </button>
      </form>
    </dialog>
  )
}
