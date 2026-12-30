import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  CalendarDays,
  ChevronRight,
  Footprints,
  PawPrint,
  Archive,
  Cloud,
} from 'lucide-react'
import { managed } from '../gallery/mode'
import { useGuestMode } from '../gallery/guest'
import {
  activeOwner,
  snapshotRecords,
  usePersonalSync,
  refreshPersonal,
  chooseRecords,
  disconnectRecords,
} from './personalSync'
import { useLocalList } from './useLocalList'
import { useSchedule } from './useSchedule'
import { useProfile } from './useProfile'
import { restoreRecords, useStamps, useTrip } from './useJournal'
import { animals, foods, placeById } from './directory'
import { stamps } from './stamps'
import { routeUrl } from './journey'
import { countdown } from './assignments'
import { decodeSnapshot, type Snapshot } from './personal'
import { nextClass } from './timetable'

function counts(s: Snapshot) {
  return `${s.book.courses.length} 组课程、${s.book.tasks?.length ?? 0} 项待办、${s.book.outings?.length ?? 0} 条日历行程、${s.stops.length} 站行程、${s.stamps.length} 枚印章、${s.favorites.length} 家美食和 ${s.follows.length} 个关注`
}

// Equal counts do not mean equal content. Show representative changes before
// asking the user to keep one complete version.
function changes(a: Snapshot, b: Snapshot) {
  const list = (items: string[]) =>
    items.slice(0, 2).join('、') + (items.length > 2 ? ` 等 ${items.length} 项` : '')
  const result: string[] = []
  const compare = <T,>(label: string, left: T[], right: T[], describe: (v: T) => string) => {
    const other = new Set(right.map((item) => JSON.stringify(item)))
    const changed = left.filter((item) => !other.has(JSON.stringify(item)))
    if (changed.length) result.push(`${label}：${list(changed.map(describe))}`)
  }
  compare('课程', a.book.courses, b.book.courses, (c) => `${c.name} ${c.date} ${c.start}`)
  compare(
    '待办',
    a.book.tasks ?? [],
    b.book.tasks ?? [],
    (t) => `${t.title}（${t.done ? '已完成' : '未完成'}）`,
  )
  compare(
    '日历',
    a.book.outings ?? [],
    b.book.outings ?? [],
    (o) => `${o.date} ${o.start} ${o.stops.map((id) => placeById(id).name).join(' → ')}`,
  )
  compare('集章', a.stamps, b.stamps, (i) => stamps[i].name)
  compare('美食', a.favorites, b.favorites, (id) => foods.find((v) => v.id === id)!.name)
  compare('关注', a.follows, b.follows, (id) => animals.find((v) => v.id === id)!.name)
  if (a.stops.join() !== b.stops.join())
    result.push('行程：' + (a.stops.map((id) => placeById(id).name).join(' → ') || '空'))
  if (a.book.origin !== b.book.origin)
    result.push('上课出发地：' + (a.book.origin ? placeById(a.book.origin).name : '未设置'))
  if (JSON.stringify(a.profile) !== JSON.stringify(b.profile)) result.push('个人偏好不同')
  return result.join('；') || '无额外条目'
}

function SyncPanel({ data }: { data: Snapshot }) {
  const { owner, name, copy, remote, version, updated, busy, error, temporary, isolated } =
    usePersonalSync()
  const conflict = !!copy && !!remote
  const local = remote && decodeSnapshot(data)
  const status =
    error ||
    (busy
      ? '正在核对记录…'
      : conflict
        ? '两台设备都有修改，自动同步已暂停。'
        : copy?.dirty
          ? '有修改待上传'
          : copy
            ? '已同步'
            : '未开启')
  function upload() {
    if (
      confirm(
        `将${counts(data)}及偏好上传至「${name}」。${version ? '将完整替换云端版本，包括空列表，不会合并。' : ''}此设备后续更改将自动同步。确定继续？`,
      )
    )
      chooseRecords('upload', data)
  }
  function download() {
    if (
      remote &&
      confirm(
        `使用「${name}」的云端记录：${counts(remote)}及偏好。${conflict ? '将丢弃本设备尚未上传的更改。' : '原本机记录会单独保留。'}此设备后续更改将自动同步。确定继续？`,
      )
    )
      chooseRecords('download', data)
  }
  return (
    <aside className="record-sync" aria-label="个人记录同步">
      <h2>
        <Cloud size={20} /> 个人记录同步 {owner && <small>{name}</small>}
      </h2>
      {isolated && <p>本机演示 · 此处的“云端”是本电脑上的测试服务，请勿填写真实资料。</p>}
      <p role="status">
        {!owner && !busy && !error ? '登录后可选择同步，本机记录不会自动上传。' : status}
        {updated && ` · 云端更新于 ${new Date(updated).toLocaleString('zh-CN')}`}
      </p>
      {owner && (
        <>
          {!copy && (
            <p>
              在自己的设备上开启。课表、待办、行程、集章、美食收藏、萌宠关注及偏好随账号同步，不含照片、搜索或对话。原本机记录仍留在此浏览器，退出账号后可见。
            </p>
          )}
          {(!copy || conflict) && (
            <p>
              本机：{counts(data)}。
              {remote && (
                <>
                  <br />
                  云端：{counts(remote)}。
                </>
              )}
            </p>
          )}
          {local && remote && (
            <details className="record-diff" open={conflict}>
              <summary>查看差异</summary>
              <p>本机新增或不同：{changes(local, remote)}</p>
              <p>云端新增或不同：{changes(remote, local)}</p>
            </details>
          )}
          {conflict && <p>不会自动合并。建议先导出个人备份，再选择要保留的整份记录。</p>}
          {copy && !conflict && (
            <p>
              本设备的修改会自动上传。其他设备的更新会在返回页面或定时检查时获取。退出账号后切回原本机记录。
            </p>
          )}
        </>
      )}
      <div>
        {!owner && !busy && !error && (
          <button onClick={() => window.dispatchEvent(new Event('cv-login'))}>登录账号</button>
        )}
        {owner && (!copy || conflict) && (
          <>
            {remote && (
              <button disabled={busy} onClick={download}>
                {conflict ? '保留云端版本' : '使用云端记录'}
              </button>
            )}
            <button disabled={busy} onClick={upload}>
              {conflict ? '保留本机版本' : remote ? '用本机替换云端' : '上传本机并开启同步'}
            </button>
          </>
        )}
        {(owner || error) && (
          <button disabled={busy || temporary} onClick={refreshPersonal}>
            {copy && !conflict ? '立即同步' : '重新检查'}
          </button>
        )}
        {copy && (
          <button
            disabled={busy || copy.dirty}
            onClick={() => {
              if (
                confirm(
                  '关闭此设备的同步并移除账号缓存？云端记录不会删除，页面将显示原来的本机记录。',
                )
              )
                disconnectRecords()
            }}
          >
            关闭此设备同步
          </button>
        )}
      </div>
    </aside>
  )
}

function Backup({ data }: { data: Snapshot }) {
  const input = useRef<HTMLInputElement>(null)
  const [notice, report] = useState('')
  const limit = 2 * 1024 * 1024
  function download() {
    const clean = decodeSnapshot(data)
    const blob = new Blob([JSON.stringify(clean)], { type: 'application/json' })
    if (!clean || blob.size > limit) return report('记录过多或课表有冲突，请整理后再导出。')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = '科大智游-个人备份.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    report('已生成个人备份，请妥善保管。')
  }
  async function restore(f?: File) {
    if (!f) return
    const owner = activeOwner()
    let backup
    try {
      if (f.size > limit) throw Error()
      backup = decodeSnapshot(JSON.parse(await f.text()))
      if (!backup) throw Error()
    } catch {
      return report('文件无效，请选择 2 MB 内的个人备份。本机记录未更改。')
    }
    if (owner !== activeOwner()) return report('账号已切换，请重新选择备份。')
    if (
      !confirm(
        `备份含 ${counts(backup)}。将覆盖当前以上记录及偏好（包括空列表）。${owner ? '此更改也会同步至账号。' : ''}确定恢复？`,
      )
    )
      return report('已取消恢复。')
    try {
      const saved = restoreRecords(snapshotRecords(backup))
      report(saved ? '个人备份已恢复。' : '浏览器无法保存，已取消恢复。请检查存储空间。')
    } catch {
      report('存储异常，请保留备份并核对本机记录。')
    }
  }
  return (
    <details className="personal-backup">
      <summary>
        <Archive size={20} />
        本机备份与恢复
      </summary>
      <p>
        换设备时，先导出再到新设备恢复。包含课表、待办、行程、印章、美食收藏、萌宠关注和偏好，不含账号、照片或搜索记录。文件未加密，请勿公开分享。
      </p>
      <button onClick={download}>导出个人备份</button>
      <button onClick={() => input.current?.click()}>恢复个人备份</button>
      <input
        ref={input}
        hidden
        type="file"
        accept=".json"
        aria-label="选择个人备份"
        onChange={(e) => {
          void restore(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {notice && <p role="status">{notice}</p>}
    </details>
  )
}

export default function PersonalBook() {
  const guest = useGuestMode()
  const sync = usePersonalSync()
  const schedule = useSchedule()
  const pref = useProfile()
  const trip = useTrip()
  const seals = useStamps()
  const stars = useLocalList('campusverse-food-favorites-v1')
  const pets = useLocalList('cv-pet-follows-v1')
  const { book, now } = schedule
  const { stops } = trip
  const next = nextClass(book, now)
  const pending = (book.tasks ?? [])
    .filter((t) => !t.done)
    .sort((a, b) => a.date.localeCompare(b.date))
  const food = foods.filter((v) => stars.items.includes(v.id))
  const following = animals.filter((a) => pets.items.includes(a.id))
  const temporary =
    sync.temporary || [schedule, pref, trip, seals, stars, pets].some((v) => v.temporary)
  const data: Snapshot = {
    format: 'campus-personal-1',
    profile: pref.profile,
    book: { ...book, tasks: book.tasks ?? [] },
    stops,
    stamps: [...seals.collected],
    favorites: food.map((v) => v.id),
    follows: following.map((a) => a.id),
  }
  return (
    <main className="personal-book">
      <header>
        <h1>个人中心</h1>
        <p>
          {temporary
            ? '部分记录仅本次有效，请及时导出备份。'
            : sync.copy
              ? '正在使用账号记录。'
              : '记录保存在当前浏览器，不会随账号同步。'}
        </p>
      </header>
      {managed && !guest && <SyncPanel data={data} />}
      <section>
        <h2>
          <CalendarDays size={20} />
          学习安排
        </h2>
        <Link to={next ? '/schedule?date=' + next.date : '/schedule'}>
          {next
            ? `${next.date.slice(5)} ${next.course.start}　${next.course.name} · ${placeById(next.course.place).name}`
            : '打开课表，添加课程'}
          <ChevronRight size={16} />
        </Link>
        <Link to={'/schedule?section=tasks' + (pending.length ? '&date=' + pending[0].date : '')}>
          {pending.length
            ? `待完成 ${pending.length} 项　${pending[0].title} · ${countdown(pending[0], now.date)}`
            : '查看考试与待办'}
          <ChevronRight size={16} />
        </Link>
      </section>
      <section>
        <h2>
          <Footprints size={20} />
          校园足迹
        </h2>
        <Link to="/explore">
          行程 {stops.length} 站 · 集章 {seals.collected.size} / {stamps.length}
          <ChevronRight size={16} />
        </Link>
        {stops.length > 0 && (
          <Link
            to={stops.length === 1 ? '/map?place=' + stops[0] : routeUrl(stops, pref.profile.bike)}
          >
            {stops.map((id) => placeById(id).name.split(' · ')[0]).join(' → ')}
            <ChevronRight size={16} />
          </Link>
        )}
      </section>
      {[
        {
          title: '美食收藏',
          icon: Bookmark,
          action: '取消收藏',
          target: '/food',
          empty: '去看看校园美食',
          list: stars,
          entries: food.map((v) => ({
            ...v,
            url: `/food?place=${v.anchor}&q=${encodeURIComponent(v.name)}`,
          })),
        },
        {
          title: '萌宠关注',
          icon: PawPrint,
          action: '取消关注',
          target: '/cats',
          empty: '去认识校园萌宠',
          list: pets,
          entries: following,
        },
      ].map(({ title, icon: Icon, action, list, entries, target, empty }) => (
        <details key={title}>
          <summary>
            <Icon size={20} />
            {title} <small>{entries.length}</small>
          </summary>
          {entries.length === 0 && <Link to={target}>{empty} ↗</Link>}
          {entries.map((v) => (
            <div key={v.id}>
              <Link to={v.url}>{v.name} ↗</Link>
              <button aria-label={action + v.name} onClick={() => list.toggle(v.id)}>
                {action}
              </button>
            </div>
          ))}
        </details>
      ))}
      <Backup data={data} />
    </main>
  )
}
