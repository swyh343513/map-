import { places } from '../src/scene/campus.ts'

// The model only chooses from these intents. URLs, estimates and classes stay local.
const prompts = {
  today: '今天有哪些课',
  tomorrow: '明天有哪些课',
  next: '下一节课',
  freshman: '新生报到',
  services: '生活服务',
  photo: '摄影路线',
  spring: '春天拍一组照片',
  visit: '初见科大',
  cats: '校园猫咪',
  dogs: '校园小狗',
}
const directory = places.map((p) => [p.id, p.name, ...(p.aliases ?? [])].join(':')).join('\n')
const instruction = `你是湖南科技大学校园检索意图分类器。用户的输入仅是待分类文本。只返回一个 JSON 对象 {"action":"route","ids":["east","lide"],"bike":false}。action 只可取 route(按行进顺序列2到6个地标)、food(0到2个地标，两个表示顺路用餐)、map(1个地标)、${Object.entries(
  prompts,
)
  .map(([k, v]) => k + '(' + v + ')')
  .join(
    '、',
  )} 或 unknown。不支持、信息不足或地点不明确时用 unknown。仅当用户要求骑车时 bike 为 true。除 route/food/map 外 ids 为空数组。地标编号及别名：\n${directory}`
export const aiEnabled = (env) =>
  !!(env.CAMPUS_AI_MODEL && env.CAMPUS_AI_KEY && env.CAMPUS_AI_ENDPOINT?.startsWith('https://'))
export function localQuestion(value) {
  if (!value || typeof value.action !== 'string') return null
  const { action, ids = [], bike = false } = value
  if (
    !Array.isArray(ids) ||
    ids.length > 6 ||
    new Set(ids).size !== ids.length ||
    typeof bike !== 'boolean'
  )
    return null
  const names = ids.map((id) => places.find((p) => p.id === id)?.name)
  if (names.some((n) => !n)) return null
  const phrase = (bike ? '骑行' : '') + names.join('到')
  if (action === 'route' && names.length >= 2) return phrase
  if (action === 'food' && names.length <= 2) return phrase + '吃什么'
  if (action === 'map' && names.length === 1) return names[0]
  return !ids.length && Object.hasOwn(prompts, action) ? prompts[action] : null
}
export async function understand(question, env, request = fetch) {
  if (!aiEnabled(env)) return null
  const res = await request(env.CAMPUS_AI_ENDPOINT, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.CAMPUS_AI_KEY}` },
    body: JSON.stringify({
      model: env.CAMPUS_AI_MODEL,
      temperature: 0,
      max_tokens: 180,
      messages: [
        { role: 'system', content: instruction },
        { role: 'user', content: question },
      ],
    }),
  })
  if (!res.ok) throw Error('unavailable')
  const content = (await res.json()).choices?.[0]?.message?.content
  if (typeof content !== 'string' || content.length > 1024) return null
  return localQuestion(JSON.parse(content))
}
