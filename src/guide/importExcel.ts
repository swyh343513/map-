import { strFromU8, unzipSync } from 'fflate'
import { shift, timeText } from './timetable'

function xml(data: Uint8Array) {
  if (!data) throw Error()
  const text = strFromU8(data)
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error()
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.querySelector('parsererror')) throw Error()
  return doc
}

const nodes = (root: Document | Element, name: string) =>
  Array.from(root.getElementsByTagNameNS('*', name))
const richText = (root: Element) =>
  nodes(root, 't')
    .map((t) => t.textContent)
    .join('')

// Only convert Excel serials in the known date/time columns, never classroom numbers.
function cellText(cell: Element, column: number, shared: string[], epoch: string) {
  const type = cell.getAttribute('t') || 'n'
  const value = nodes(cell, 'v')[0]?.textContent?.trim() ?? ''
  if (nodes(cell, 'f').length || type === 'e')
    throw Error('请将公式和错误单元格替换为普通值后再导入。')
  if (type === 'inlineStr') return richText(cell)
  if (!value) return ''
  if (type === 's') {
    const text = shared[Number(value)]
    if (text === undefined) throw Error()
    return text
  }
  if (type === 'd' && (column === 1 || column === 8)) return value.split('T')[0]
  if (type === 'n' && Number.isFinite(Number(value))) {
    const n = Number(value)
    if ((column === 1 || column === 8) && n >= 1 && n <= 74000 && Number.isInteger(n))
      return shift(epoch, n)
    if ((column === 2 || column === 3) && n >= 0 && n < 1 && Math.round(n * 1440) < 1440)
      return timeText(Math.round(n * 1440))
  }
  return value
}

export async function readExcel(file: File) {
  if (!/\.xlsx$/i.test(file.name) || file.size > 2 * 1024 * 1024)
    throw Error('请选择 2 MB 以内的 .xlsx 文件。旧版 .xls 请先另存为 .xlsx。')
  const bytes = new Uint8Array(await file.arrayBuffer())
  let remaining = 4 * 1024 * 1024
  function extract(...names: string[]) {
    const wanted = new Set(names)
    return unzipSync(bytes, {
      filter: (entry) => {
        if (!wanted.delete(entry.name)) return false
        remaining -= entry.originalSize
        if (remaining < 0) throw Error('工作表内容过多，请只保留课表数据后重试。')
        return true
      },
    })
  }
  const meta = extract('xl/workbook.xml', 'xl/_rels/workbook.xml.rels')
  const workbook = xml(meta['xl/workbook.xml'])
  const first = nodes(workbook, 'sheet')[0]
  const id = Array.from(first.attributes).find((a) => a.localName === 'id')?.value
  const rel = nodes(xml(meta['xl/_rels/workbook.xml.rels']), 'Relationship').find(
    (r) => r.getAttribute('Id') === id,
  )
  const path = rel?.getAttribute('Target')?.replace(/^\/?xl\//, '')
  if (
    !path ||
    !/^worksheets\/[^/\\:]+\.xml$/.test(path) ||
    rel?.getAttribute('TargetMode') === 'External'
  )
    throw Error()
  const epoch = /^(1|true)$/.test(nodes(workbook, 'workbookPr')[0]?.getAttribute('date1904') ?? '')
    ? '1904-01-01'
    : '1899-12-30'
  const parts = extract('xl/' + path, 'xl/sharedStrings.xml')
  const shared = parts['xl/sharedStrings.xml']
    ? nodes(xml(parts['xl/sharedStrings.xml']), 'si').map(richText)
    : []
  const sheet = xml(parts['xl/' + path])
  const rows: string[] = []
  for (const row of nodes(sheet, 'row')) {
    const fields: string[] = []
    for (const cell of nodes(row, 'c')) {
      const ref = cell.getAttribute('r')
      const col = ref ? (/^[A-I]\d+$/.test(ref) ? ref.charCodeAt(0) - 65 : 9) : fields.length
      const text = cellText(cell, col, shared, epoch)
        .trim()
        .replace(/[\r\n\t]+/g, ' ')
      if (!text) continue
      if (col > 8) throw Error('只支持 A 至 I 列，请按示例整理第一张工作表。')
      fields[col] = text
    }
    if (!fields.length) continue
    if (rows.length >= 81) throw Error('一次最多导入 80 行课程。')
    rows.push(fields.join('\t'))
  }
  if (!rows.length) throw Error('第一张工作表没有可导入的课程。')
  const text = rows.join('\n')
  if (text.length > 30000) throw Error('课表内容过长，请分批导入。')
  return { text, name: first.getAttribute('name') || '第一张工作表' }
}
