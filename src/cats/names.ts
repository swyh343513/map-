export const pets = {
  cat: { label: '猫咪', tag: '校园猫咪', field: 'catName', route: 'cats' },
  dog: { label: '小狗', tag: '校园小狗', field: 'dogName', route: 'dogs' },
} as const
export type Species = keyof typeof pets
export const species = Object.keys(pets) as Species[]
export const nameLimit = 20
export const nameHint = (kind: Species) => `请填写${pets[kind].label}名字，最多 20 个字`

// A title or an author's nickname is never a substitute for a pet's name.
export function petNameOf(value: unknown) {
  if (typeof value !== 'string') return ''
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  return name.length <= nameLimit && /[\p{L}\p{N}\p{So}]/u.test(name) && !/\p{Cc}/u.test(name) ? name : ''
}
