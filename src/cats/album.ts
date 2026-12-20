import { image } from '../gallery/api'
import type { LocalCat } from './local'

export type CatPhoto = {
  id: string
  title: string
  description: string
  src: string
  full?: string
  place?: string
  taken?: string
  label: string
  localId?: number
}

const frames = import.meta.glob<string>('./photos/*.webp', { eager: true, import: 'default' })
const captions = [
  ['nap', '今天，宜躺平', '小三花伸了个懒腰，刚好占满一整张横幅。'],
  ['paws', '碰个爪吧', '太阳晒得正暖，两只小猫把爪子搭在了一起。'],
  ['blanket', '专属软座', '一团白毛陷进了蓝绿色的软垫里。'],
  ['whiskers', '听到什么了？', '耳朵先转了过去，胡须也跟着往前探。'],
  ['tail', '尾巴围巾', '两只前爪放好，再用尾巴轻轻绕一圈。'],
  ['night', '树下的晚自习', '夜色里，橘白猫安安静静地守着树下的一小片光。'],
  ['friends', '等你一起走', '一只低头忙自己的事，另一只就坐在旁边等。'],
]
export const examples: CatPhoto[] = captions.map(([id, title, description]) => ({
  id, title, description, src: frames[`./photos/${id}.webp`], label: '示范照片',
}))

type Submission = Pick<CatPhoto, 'id' | 'title' | 'place' | 'description' | 'taken'> & {
  name: string
  status: 'approved' | 'pending' | 'rejected' | 'hidden'
}
const states = { approved: '已发布', pending: '待审核', rejected: '已退回', hidden: '已下架' }
export function submission(p: Submission): CatPhoto {
  return {
    id: p.id, title: p.title, description: p.description, place: p.place, taken: p.taken,
    src: image(p.id), full: image(p.id, true), label: `${p.name} · ${states[p.status]}`,
  }
}

export function localPhoto(p: LocalCat): CatPhoto {
  return {
    id: `local-${p.id}`, localId: p.id, title: p.title, description: p.description,
    place: p.place, taken: p.taken, src: URL.createObjectURL(p.blob), label: '仅本机可见',
  }
}
