import { mentionedPlaces } from './directory.ts'
import { invalid, overlaps, type Course } from './timetable.ts'

// Preserve empty clipboard fields so room and teacher can be omitted.
export function previewLessons(input: string, existing: Course[]) {
  const lines = input.split(/\r?\n/).filter((row) => row.trim())
  const header = /^(课程名称|课程名|课程)\t(首次日期|首次上课日期|上课日期|日期)\t/.test(
    lines[0]?.trim() ?? '',
  )
  if (header) lines.shift()
  const courses: Course[] = []
  const errors: string[] = []
  if (lines.length > 80) return { courses, errors: ['一次最多导入 80 行。'] }
  if (header && !lines.length) return { courses, errors: ['只有表头，请在下一行填写课程。'] }
  for (const [i, row] of lines.entries()) {
    const fields = row.split('\t').map((cell) => cell.trim())
    const [name, date, start, end, location, room = '', teacher = '', frequency = '', until = ''] =
      fields
    const error = (text: string) => errors.push(`第 ${i + 1 + Number(header)} 行：${text}`)
    if (fields.length < 5 || fields.length > 9) {
      error('请按列顺序从表格复制 5 至 9 列。')
      continue
    }
    const ids = mentionedPlaces(location)
    if (ids.length !== 1) {
      error('请填写一个明确的地标，例如第八教学楼。')
      continue
    }
    if (!['', '仅一次', '每周', '每两周'].includes(frequency)) {
      error('重复请填写仅一次、每周或每两周。')
      continue
    }
    if (until && (!frequency || frequency === '仅一次')) {
      error('填写了截止日，请指定重复周期。')
      continue
    }
    const course: Course = {
      id: 'row-' + i,
      name,
      date,
      start: start.padStart(5, '0'),
      end: end.padStart(5, '0'),
      place: ids[0],
      room,
      teacher,
      every: frequency === '每周' ? 1 : frequency === '每两周' ? 2 : 0,
      until,
    }
    const reason = invalid(course)
    if (reason) {
      error(reason)
      continue
    }
    const clash = [...existing, ...courses].find((c) => overlaps(course, c))
    if (clash) {
      error(`与「${clash.name}」时间冲突。`)
      continue
    }
    courses.push(course)
  }
  return { courses, errors }
}
