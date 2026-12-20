import { shopFocus } from '../scene/jinxi'
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { places } from '../scene/campus'
import type { MapLayout } from '../scene/EditableGroup'
import { api, image } from './api'
import './gallery.css'

type Stat = { place: string; total: number; cover: string }
type Pin = Stat & {
  pos: [number, number, number]
  x: number
  y: number
  close: boolean
  group: Stat[]
}
export default function PhotoLayer({
  layout,
  scale = 1,
  open,
}: {
  layout: MapLayout
  scale?: number
  open: (id: string, cover?: string) => void
}) {
  const invalidate = useThree((state) => state.invalidate)
  const [stats, set] = useState<Stat[]>([]),
    [pins, show] = useState<Pin[]>([]),
    [expanded, toggle] = useState('')
  const point = useMemo(() => new Vector3(), [])
  const previous = useRef(''),
    last = useRef(-1)
  useEffect(() => {
    let live = true
    const load = () =>
      api('stats')
        .then((s) => {
          if (live) {
            last.current = -1
            set(s)
            invalidate()
          }
        })
        .catch(() => {
          if (live) set([])
        })
    load()
    const timer = setInterval(load, 30000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [invalidate])
  useFrame(({ camera, size, clock }) => {
    if (clock.elapsedTime - last.current < 0.07) return
    last.current = clock.elapsedTime
    const list: Pin[] = []
    for (const stat of stats) {
      const p = places.find((t) => t.id === stat.place)
      if (!p) continue
      const t = p.id === 'chem-shops' ? shopFocus(layout) : layout[p.id]
      const pos: Pin['pos'] = [
        t?.x ?? p.position[0],
        (p.labelHeight ?? 5.8) + 1.2,
        t?.z ?? p.position[2],
      ]
      point.set(...pos).multiplyScalar(scale)
      const close = camera.position.distanceTo(point) < 75
      point.project(camera)
      if (
        Math.abs(point.x) > 0.91 ||
        Math.abs(point.y) > 0.88 ||
        Math.abs(point.z) > 1
      )
        continue
      const x = (point.x * size.width) / 2,
        y = (point.y * size.height) / 2
      const near = list.find(
        (pin) =>
          Math.abs(pin.x - x) < 90 && Math.abs(pin.y - y) < (close ? 108 : 62),
      )
      if (near) near.group.push(stat)
      else list.push({ ...stat, x, y, pos, close, group: [stat] })
    }
    const signature = JSON.stringify(list.map((p) => [p.pos, p.close, p.group]))
    if (signature !== previous.current) {
      previous.current = signature
      show(list)
      invalidate()
    }
  })
  return (
    <>
      {pins.map((p) => (
        <Html position={p.pos} center key={p.place} zIndexRange={[25, 21]}>
          <div
            style={{
              transform: 'translateY(-85%)',
              display: 'grid',
              maxHeight: 155,
              overflow: 'auto',
            }}
          >
            {p.close && (
              <button className="cv-pin" onClick={() => open(p.place, p.cover)}>
                <img src={image(p.cover)} alt="打开热门照片" />
              </button>
            )}
            <button
              className="cv-pin"
              onClick={() =>
                p.group.length === 1
                  ? open(p.place)
                  : toggle(expanded === p.place ? '' : p.place)
              }
            >
              📷 {p.group.reduce((sum, a) => sum + a.total, 0)}
              {p.group.length > 1 ? ' ▾' : ''}
            </button>
            {expanded === p.place &&
              p.group.map((s) => (
                <button
                  className="cv-pin"
                  key={s.place}
                  onClick={() => open(s.place)}
                >
                  {places.find((t) => t.id === s.place)?.name} · {s.total}
                </button>
              ))}
          </div>
        </Html>
      ))}
    </>
  )
}
