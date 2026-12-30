import { useRef, useState } from 'react'
import { countdown, decodeStudyFile } from './assignments'
import { activeOwner } from './personalSync'
import type { Book, Assignment } from './timetable'

export function LearningNotes({
  date,
  choose,
  book,
  today,
  save,
}: {
  date: string
  choose: (day: string) => void
  book: Book
  today: string
  save: (b: Book) => void
}) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<Assignment['kind']>('作业')
  const tasks = book.tasks ?? []
  const [showAll, setShowAll] = useState(false)
  const sorted = tasks
    .filter((t) => showAll || t.date === date)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date))
  const update = (items: Assignment[]) => save({ ...book, tasks: items })
  return (
    <section className="learning-notes" aria-label="学习待办">
      <header>
        <h2>考试与待办</h2>
        {tasks.some((t) => t.date !== date) && (
          <button onClick={() => setShowAll(!showAll)}>
            {showAll ? '只看当天' : `全部 ${tasks.length} 项`}
          </button>
        )}
      </header>
      <p>
        新事项将记录在所选日期 <b>{date}</b>，切换上方日历可更改日期。
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          update([
            ...tasks,
            {
              id: crypto.randomUUID?.() ?? String(Date.now()),
              kind,
              date,
              title: name.trim(),
              done: false,
            },
          ])
          setName('')
        }}
      >
        <select
          aria-label="事项类型"
          value={kind}
          onChange={(e) => setKind(e.target.value as Assignment['kind'])}
        >
          <option>作业</option>
          <option>考试</option>
          <option>待办</option>
        </select>
        <input
          aria-label="事项名称"
          placeholder="写下考试、作业或计划"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
        />
        <button className="ink-link" disabled={!name.trim()}>
          添加
        </button>
      </form>
      {sorted.map((t) => (
        <div className="assignment" data-done={t.done} key={t.id}>
          <input
            type="checkbox"
            aria-label={'完成' + t.title}
            checked={t.done}
            onChange={() => update(tasks.map((v) => (v.id === t.id ? { ...v, done: !v.done } : v)))}
          />
          <button onClick={() => choose(t.date)}>
            {t.kind} · {t.title}
            <small>
              {t.date}　{countdown(t, today)}
            </small>
          </button>
          <button
            aria-label={'删除' + t.title}
            onClick={() => {
              if (confirm(`删除「${t.title}」？`)) update(tasks.filter((v) => v.id !== t.id))
            }}
          >
            移除
          </button>
        </div>
      ))}
    </section>
  )
}
export function StudyBackup({ book, save }: { book: Book; save: (b: Book) => void }) {
  const [notice, tell] = useState('')
  const file = useRef<HTMLInputElement>(null)
  function download() {
    const blob = new Blob(
      [JSON.stringify({ format: 'campus-study-1', book: { ...book, tasks: book.tasks ?? [] } })],
      { type: 'application/json' },
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = '科大智游-学习备份.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  async function restore(f?: File) {
    if (!f) return
    tell('')
    try {
      if (f.size > 1024 * 1024) throw Error()
      const data = decodeStudyFile(JSON.parse(await f.text()))
      if (!data) throw Error()
      if (
        !confirm(
          `备份内有 ${data.courses.length} 组课程、${data.tasks?.length ?? 0} 项待办、${data.outings?.length ?? 0} 条日历行程。将替换当前课表、首节课出发地、待办和日历行程。${activeOwner()?'此更改也会同步至账号。':''}确定恢复？`,
        )
      )
        return
      save(data)
      tell('学习备份已恢复。')
    } catch {
      tell('无法恢复：请选择 1 MB 内的学习备份，课程不能冲突。原数据未改变。')
    }
  }
  return (
    <div className="study-backup">
      <p>备份含课程、出发地、待办和日历行程，请妥善保管。</p>
      <button onClick={download}>导出学习备份</button>
      <button onClick={() => file.current?.click()}>恢复备份</button>
      <input
        hidden
        ref={file}
        type="file"
        accept=".json"
        aria-label="选择学习备份"
        onChange={(e) => {
          void restore(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {notice && <p role="status">{notice}</p>}
    </div>
  )
}
