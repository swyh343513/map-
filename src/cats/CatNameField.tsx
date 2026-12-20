import { useId } from 'react'
import { catalog } from './catalog'
import { nameLimit } from './names'

export default function CatNameField({ selected = '', names = [] }: { selected?: string; names?: string[] }) {
  const list = useId()
  const options = new Set([...catalog.map(cat => cat.name), ...names])
  return <label className="cv-cat-name">
    猫咪名字（必填，同一批照片归入同一本相册）
    <input name="catName" aria-label="猫咪名字" required maxLength={nameLimit} list={list}
      defaultValue={selected} placeholder="选择已有名字或输入新名字" autoComplete="off"/>
    <datalist id={list}>
      {Array.from(options, name => <option key={name} value={name}/>)}
    </datalist>
  </label>
}
