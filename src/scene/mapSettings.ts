import { places } from './campus'
import type { MapLayout } from './EditableGroup'

declare const __PUBLISHED_CAMPUS_LAYOUT__: unknown
// Resolve the published transforms before the first frame, including offline builds.
const published=typeof __PUBLISHED_CAMPUS_LAYOUT__==='undefined'
  ? (window as Window & {campusLayout?:unknown}).campusLayout
  : __PUBLISHED_CAMPUS_LAYOUT__
export const defaults:MapLayout=validLayout(published)?published:{}
const revision=Array.from(JSON.stringify(defaults)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
export const layoutKey='campusverse-map-layout-plan-v5-'+revision.toString(16)
export function validLayout(input:unknown):input is MapLayout{
  if(!input || typeof input!=='object' || Array.isArray(input))return false
  return Object.entries(input).every(([id,v])=>{
    if(!/^[a-z0-9-]+$/.test(id)||!v||typeof v!=='object')return false
    const kind=v.kind
    if(id.startsWith('added-') !== (typeof kind==='string' && kind.length>0))return false
    return [v.x,v.z,v.scaleX,v.scaleZ,v.rotation].every(Number.isFinite)
      && Math.max(Math.abs(v.x),Math.abs(v.z))<=1000 && v.scaleX>0 && v.scaleX<=10 && v.scaleZ>0 && v.scaleZ<=10
      && (!kind||['tree','pavilion','crown-pavilion','lamp','bridge'].includes(kind)||places.some(p=>p.model&&kind==='building:'+p.model))
  })
}

export function readLayout():MapLayout {
  try {
    const saved=JSON.parse(localStorage.getItem(layoutKey)??'null')
    if(validLayout(saved))return saved
  } catch { /* Storage may be disabled. */ }
  return defaults
}
