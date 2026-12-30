import { type FoodPick, type Recommendation } from './food.ts'

const dishPatterns = {
  米饭: /饭/,
  粉面: /粉|面(?!包)/,
  小点: /包子|酱香饼|面包|鸡腿$|鸡翅|薯条|薄饼|冰淇淋|糖水|西米露/,
  饮品: /奶|茶|拿铁|咖啡|柠檬水|乌龙|桂花弄/,
}
export const tags = ['不限', ...Object.keys(dishPatterns)]
export function filterDishes(list: Recommendation[], tag: string) {
  const pattern = dishPatterns[tag as keyof typeof dishPatterns]
  if (!pattern) return list
  return list
    .map((spot) => ({ ...spot, dishes: spot.dishes.filter((d) => pattern.test(d)) }))
    .filter((s) => s.dishes.length)
}

// Draw one different dish per day, using the closest matching areas first.
export function makeMenu(choices: FoodPick[], random = Math.random, days = 3) {
  let pool = choices
  const menu: FoodPick[] = []
  while (pool.length && menu.length < days) {
    const pick = pool[Math.floor(random() * pool.length)]
    menu.push(pick)
    pool = pool.filter((p) => p.dish !== pick.dish)
  }
  return menu
}
