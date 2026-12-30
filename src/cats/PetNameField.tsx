import { useId } from 'react'
import { catalog } from './catalog'
import { dogs } from '../dogs/catalog'
import { nameLimit, pets, type Species } from './names'

export default function PetNameField({ kind, selected = '', names = [] }: {
  kind: Species; selected?: string; names?: string[]
}) {
  const list = useId()
  const { label, field } = pets[kind]
  const profiles = kind === 'dog' ? dogs : catalog
  const options = new Set([...profiles.map(pet => pet.name), ...names])
  return <label className="cv-cat-name">
    {label}名字（必填，同一批照片归入同一本相册）
    <input key={field + selected} name={field} aria-label={`${label}名字`} required maxLength={nameLimit} list={list}
      defaultValue={selected} placeholder="选择已有名字或输入新名字" autoComplete="off"/>
    <datalist id={list}>
      {Array.from(options, name => <option key={name} value={name}/>)}
    </datalist>
  </label>
}
