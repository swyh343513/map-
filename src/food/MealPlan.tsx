import { Link } from 'react-router-dom'
import { todayNumber } from '../guide/directory'
import { useLocalList } from '../guide/useLocalList'
import { type FoodPick, type Recommendation } from './food'
import { makeMenu, tags } from './menu'

export function MealPlan({
  origin,
  choices,
  spots,
  tag,
  change,
}: {
  origin: string
  choices: FoodPick[]
  spots: Recommendation[]
  tag: string
  change: (tag: string) => void
}) {
  const { items, save, temporary } = useLocalList('cv-menu-v1')
  const today = todayNumber()
  const menu = items.flatMap((item) => {
    const [date, id, dish] = item.split('|')
    const day = Number(date) - today
    const spot = spots.find((s) => s.id === id && s.dishes.includes(dish))
    return spot && Number.isInteger(day) && day >= 0 && day < 7 ? [{ day, spot, dish }] : []
  })
  function plan(days = 3) {
    save(
      makeMenu(choices, Math.random, days).map((pick, i) => `${today + i}|${pick.id}|${pick.dish}`),
    )
  }
  return (
    <section className="meal-plan" aria-label="选餐计划">
      <div className="dish-tags">
        {tags.map((t) => (
          <button key={t} aria-pressed={tag === t} onClick={() => change(t)}>
            {t}
          </button>
        ))}
        <button disabled={!choices.length} onClick={() => plan()}>
          {menu.length ? '重新安排' : '生成三日餐单'}
        </button>
        <button disabled={!choices.length} onClick={() => plan(7)}>
          生成七日餐单
        </button>
      </div>
      {menu.length > 0 && (
        <div className="menu-paper">
          <div>
            <b>我的餐单</b> · {temporary ? '本页有效' : '保存在本机'}{' '}
            <button onClick={() => save([])}>清空</button>
          </div>
          {menu.map(({ day, spot, dish }) => (
            <div key={day}>
              <b>{['今天', '明天', '后天'][day] ?? '第' + (day + 1) + '天'}</b>
              <span>
                {dish} · {spot.name}
              </span>
              <Link
                to={
                  origin === spot.anchor
                    ? `/map?place=${origin}`
                    : `/route?from=${origin}&to=${spot.anchor}`
                }
              >
                {origin === spot.anchor ? '查看地标' : spot.approximate ? '去集合点' : '去这里'} ↗
              </Link>
            </div>
          ))}
          <small>按生成时的筛选从附近选取，每天一道不重复，候选不足时只列可选菜品。</small>
        </div>
      )}
    </section>
  )
}
