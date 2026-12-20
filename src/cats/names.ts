export const catTag = '校园猫咪'
export const nameLimit = 20
export const nameHint = '请填写猫咪名字，最多 20 个字'

// A title or an author's nickname is never a substitute for a cat's name.
export function catNameOf(value: unknown) {
  if (typeof value !== 'string') return ''
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  return name.length <= nameLimit && /[\p{L}\p{N}\p{So}]/u.test(name) && !/\p{Cc}/u.test(name) ? name : ''
}
