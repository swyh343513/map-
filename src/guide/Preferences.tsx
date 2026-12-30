import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings2, X } from 'lucide-react'
import { places, regions } from '../scene/campus'
import { tags, filterDishes } from '../food/menu'
import { nearbyFood, pointOf } from '../food/food'
import { defaults } from '../scene/mapSettings'
import { identities, interests, readProfile, type Profile } from './profile'
import { useProfile } from './useProfile'
import { animals, placeById, todayNumber, trails } from './directory'
import { routeUrl } from './journey'
import { useRecord } from './useJournal'

function ProfileEditor({
  initial,
  close,
  apply,
}: {
  initial: Profile
  close: () => void
  apply: (p: Profile) => void
}) {
  const [p, set] = useState(initial)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} aria-label="我的校园偏好" onCancel={close} className="preference-sheet">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(p)
          close()
        }}
      >
        <div>
          <h2>我的校园偏好</h2>
          <button type="button" aria-label="关闭偏好" onClick={close}>
            <X size={19} />
          </button>
        </div>
        <small>可跳过，随时修改。仅本机使用，影响首页推荐、科小游、课表出行和选餐。</small>
        <fieldset>
          <legend>我来科大</legend>
          {identities.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={x === p.identity}
              onClick={() => set({ ...p, identity: x === p.identity ? '' : x })}
            >
              {x}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>我喜欢 · 可多选</legend>
          {interests.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={p.interests.includes(x)}
              onClick={() =>
                set({
                  ...p,
                  interests: p.interests.includes(x)
                    ? p.interests.filter((v) => v !== x)
                    : [...p.interests, x],
                })
              }
            >
              {x}
            </button>
          ))}
        </fieldset>
        <label>
          常用出发地
          <select
            aria-label="常用出发地"
            value={p.origin}
            onChange={(e) => set({ ...p, origin: e.target.value })}
          >
            <option value="">按每次选择</option>
            {regions
              .filter((g) => g.id !== 'all')
              .map((g) => (
                <optgroup key={g.id} label={g.name}>
                  {places
                    .filter((s) => s.region === g.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </optgroup>
              ))}
          </select>
        </label>
        <label>
          偏好菜品
          <select
            aria-label="偏好菜品"
            value={p.dish}
            onChange={(e) => set({ ...p, dish: e.target.value })}
          >
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          排队和用餐预留
          <select
            aria-label="用餐预留"
            value={p.meal}
            onChange={(e) => set({ ...p, meal: Number(e.target.value) })}
          >
            {[15, 20, 25, 30, 40, 45, 60].map((n) => (
              <option key={n} value={n}>
                {n} 分钟
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>出行方式</legend>
          {['步行', '骑行'].map((x, i) => (
            <button
              key={x}
              type="button"
              aria-pressed={Boolean(i) === p.bike}
              onClick={() => set({ ...p, bike: !!i })}
            >
              {x}
            </button>
          ))}
        </fieldset>
        <div>
          <button type="button" onClick={() => set(readProfile(null))}>
            恢复默认
          </button>
          <button className="keep-prefs">保存偏好</button>
        </div>
      </form>
    </dialog>
  )
}
export function Preferences() {
  const [open, show] = useState(false)
  const { profile, temporary, save } = useProfile()
  return (
    <>
      <button
        title="我的偏好"
        aria-label="我的偏好"
        className="prefs-button"
        onClick={() => show(true)}
      >
        <Settings2 size={16} />
        <span>我的偏好</span>
      </button>
      {open && <ProfileEditor initial={profile} apply={save} close={() => show(false)} />}
      {temporary && <small role="status">偏好仅本次有效</small>}
    </>
  )
}
export function PersonalRail() {
  const { profile: p } = useProfile()
  const follows = useRecord('cv-pet-follows-v1').value
  const stars = useRecord('campusverse-food-favorites-v1').value
  const pet = animals.find((a) => Array.isArray(follows) && follows.includes(a.id))
  const items: { title: string; url: string; reason: string }[] = []
  const add = (title: string, url: string, reason: string) => items.push({ title, url, reason })
  if (p.identity === '新生') add('报到准备清单', '/guide', '新生必看')
  if (p.identity === '在校生') add('看看今天的安排', '/schedule', '在校生活')
  if (p.identity === '游客') add('初见科大', routeUrl(trails[0].stops, p.bike), '访校园')
  if (p.identity === '毕业生') add('重温校园光影', '/photos', '毕业回忆')
  if (p.interests.includes('摄影')) add('湖畔取景路线', routeUrl(trails[1].stops, p.bike), '摄影')
  if (p.interests.includes('运动')) add('找球馆和田径场', '/services?group=运动', '运动')
  if (p.interests.includes('自习')) add('图书馆与教学楼', '/services?group=自习', '自习')
  if (p.interests.includes('萌宠') || pet) {
    const animal = pet ?? animals[todayNumber() % animals.length]
    add(animal.name + '的档案', animal.url, pet ? '我的关注' : '萌宠')
  }
  if (
    p.interests.includes('美食') ||
    p.origin ||
    p.dish !== '不限' ||
    (Array.isArray(stars) && stars.length)
  ) {
    const origin = p.origin || 'lake'
    const choices = filterDishes(nearbyFood(pointOf(placeById(origin), defaults), defaults), p.dish)
    const favorite = choices.find((v) => Array.isArray(stars) && stars.includes(v.id))
    const spot = favorite ?? choices[0]
    if (spot) {
      const dish = spot.dishes[todayNumber() % spot.dishes.length]
      add(
        spot.name + ' · ' + dish,
        `/food?place=${origin}&q=${encodeURIComponent(dish)}`,
        favorite ? '收藏店铺' : placeById(origin).name + '附近',
      )
    }
  }
  if (!items.length) return null
  return (
    <details className="personal-rail">
      <summary>为我推荐 · {items.length} 条</summary>
      <nav aria-label="为我推荐">
        {items.map((item) => (
          <Link to={item.url} key={item.title}>
            <small>{item.reason}</small>
            {item.title} ↗
          </Link>
        ))}
      </nav>
    </details>
  )
}
