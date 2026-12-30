import {
  BookOpen,
  DoorOpen,
  Dumbbell,
  Hospital,
  House,
  Landmark,
  Trees,
  Utensils,
} from 'lucide-react'
import { services, mapLayers } from '../guide/directory.ts'
import { places, regions, type CampusPlace } from './campus.ts'

const kinds = {
  校门: DoorOpen,
  宿舍: House,
  餐饮: Utensils,
  图书馆: BookOpen,
  教学科研: Landmark,
  运动: Dumbbell,
  医疗: Hospital,
  风景: Trees,
  校园服务: Landmark,
  住宅: House,
}
function category(p: CampusPlace): keyof typeof kinds {
  const service = services.find((g) => g.ids.includes(p.id))?.name
  if (service === '就餐') return '餐饮'
  if (service === '拍照' || /景观|园林|步行/.test(p.category)) return '风景'
  if (service === '校门' || service === '宿舍' || service === '运动' || service === '医疗')
    return service
  if (p.name.endsWith('图书馆')) return '图书馆'
  if (service === '办事' || p.id === 'music') return '校园服务'
  if (p.id.startsWith('faculty')) return '住宅'
  if (
    mapLayers.find((g) => g.name === '教学自习')?.ids.includes(p.id) ||
    /中心|教学区|科研|雕塑楼/.test(p.name + p.category)
  )
    return '教学科研'
  return '校园服务'
}

const primary = new Set([
  'north',
  'east',
  'south',
  'lake',
  'library',
  'north-library',
  'north-field',
  'west-field',
  'south-field',
  'minghu',
  'dorm8',
  'sunlake',
])
export const signs = Object.fromEntries(
  places.map((p) => {
    const kind = category(p)
    const area = regions.find((r) => r.id === p.region)!.name
    const priority = primary.has(p.id) ? 0 : p.overview || /餐饮|医疗|校门/.test(kind) ? 1 : 2
    return [
      p.id,
      {
        kind,
        Icon: kinds[kind],
        priority,
        subtitle: `${area} · ${kind}`,
        title: p.name.split(' · ')[0],
      },
    ]
  }),
)
