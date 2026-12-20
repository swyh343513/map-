// Only these discrete styling choices cross the network, never pixels or landmarks.
export const features=[
  ['肤色','瓷白','暖杏','小麦','琥珀','深棕'],
  ['发色','墨黑','栗棕','红茶','浅金','银灰','雾蓝'],
  ['脸型','尖下巴','自然','圆润'],
  ['眼型','细长','杏眼','圆眼'],
  ['眼距','近','适中','宽'],
  ['唇形','小巧','自然','舒展'],
  ['眉形','平眉','自然','挑眉'],
  ['发型','侧分','碎刘海','长发','高马尾'],
] as const
export const skinTones=['#ffe1cd','#ffcbac','#e9aa80','#bf805b','#875438']
export const hairTones=['#292737','#734639','#9d4543','#e6b571','#b4b6d1','#415a97']
export const defaultAvatar='10111110'
export function validAvatar(code:unknown):code is string {
  return typeof code==='string'&&code.length===features.length&&
    features.every((row,i)=>code[i]>='0'&&code[i]<String(row.length-1))
}
