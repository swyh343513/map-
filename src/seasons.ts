export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof seasons)[number]
export type SeasonMode = Season | 'auto'

export function validMode(value: unknown): SeasonMode {
  return seasons.find((s) => s === value) ?? 'auto'
}

// Use the campus calendar, even for visitors in another time zone.
export function campusSeason(now = Date.now()): Season {
  const month = new Date(now + 8 * 3600000).getUTCMonth() + 1
  if (month < 3 || month === 12) return 'winter'
  if (month < 6) return 'spring'
  return month < 9 ? 'summer' : 'autumn'
}

export const scenery = {
  spring: {
    name: '春',
    title: '春日花信',
    line: '沿着桃花园的小路，去赴一场春日花约。',
    place: 'peach-garden',
    stop: '桃花园',
    leaves: ['#679e64', '#a7c45d', '#599877', '#c1cf77'],
    flowers: ['#f89eb4', '#f8c6cd', '#ed92ab', '#ffdfdf'],
    grass: '#b3d584',
    outside: '#d7e5c7',
    mist: '#f8e8e3',
    sky: '#93cbe5',
    water: '#53b7b2',
    sun: '#fff1dc',
    ink: '#964055',
    paper: '#fff5ec',
    drift: '#ffaaba',
  },
  summer: {
    name: '夏',
    title: '夏夜流萤',
    line: '穿过松林，去月湖边吹一吹晚风。',
    place: 'lake',
    stop: '月湖',
    leaves: ['#357458', '#6aab54', '#408a68', '#87ba5b'],
    flowers: ['#55a667', '#79b945', '#389366', '#9cc65f'],
    grass: '#8dbe70',
    outside: '#acdac9',
    mist: '#c1eafa',
    sky: '#61b8e8',
    water: '#239fb5',
    sun: '#fff6d4',
    ink: '#156055',
    paper: '#eff9ea',
    drift: '#fff793',
  },
  autumn: {
    name: '秋',
    title: '秋林拾叶',
    line: '去明湖畔的林荫道，听脚下落叶沙沙。',
    place: 'minghu',
    stop: '明湖',
    leaves: ['#bf5938', '#edad35', '#899354', '#dc762d'],
    flowers: ['#e77438', '#ffbf4e', '#c95433', '#ffda76'],
    grass: '#cdb46b',
    outside: '#e3d1af',
    mist: '#ffe2be',
    sky: '#98c7d6',
    water: '#66a698',
    sun: '#ffdaaa',
    ink: '#963f1f',
    paper: '#fff3d9',
    drift: '#e37a25',
  },
  winter: {
    name: '冬',
    title: '冬雪映湖',
    line: '站在涵虚阁前，看细雪落向湖面。',
    place: 'pavilion',
    stop: '涵虚阁',
    leaves: ['#608483', '#b2cccb', '#789997', '#d1e2ed'],
    flowers: ['#d2e1e9', '#ecf4ff', '#b7ccdb', '#f3f8fb'],
    grass: '#d3e2ea',
    outside: '#bbcddc',
    mist: '#dce7f3',
    sky: '#9fb9da',
    water: '#7dabc9',
    sun: '#e5f1ff',
    ink: '#28516d',
    paper: '#f1f6fa',
    drift: '#ffffff',
  },
}
