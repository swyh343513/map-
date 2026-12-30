import { places } from '../scene/campus.ts'
import { tags } from '../food/menu.ts'
export const identities = ['在校生', '新生', '游客', '毕业生']
export const interests = ['摄影', '运动', '自习', '萌宠', '美食']
export type Profile = {
  identity: string
  interests: string[]
  dish: string
  origin: string
  bike: boolean
  meal: number
}
export function readProfile(value: unknown): Profile {
  const p = value as Partial<Profile> | null
  return {
    identity: identities.find((x) => x === p?.identity) ?? '',
    interests: interests.filter((x) => Array.isArray(p?.interests) && p.interests.includes(x)),
    origin: places.find((x) => x.id === p?.origin)?.id ?? '',
    dish: tags.find((x) => x === p?.dish) ?? '不限',
    bike: p?.bike === true,
    meal: [15, 20, 25, 30, 40, 45, 60].find((x) => x === p?.meal) ?? 25,
  }
}
