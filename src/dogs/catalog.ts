export const dogs = [
  { id: 'wang-jian-guo', name: '王建国' },
  { id: 'xiao-hei', name: '小黑' },
  { id: 'ba-jie', name: '八戒' },
  { id: 'ba-yi', name: '八一' },
  { id: 'xiao-xiong', name: '小熊' },
] as const

// One entry per photograph. For a group shot, list the dogs from left to right.
export const dogPhotos: { id: string; names: (typeof dogs)[number]['name'][]; title: string }[] = [
  { id: 'wang-jian-guo-01', names: ['王建国'], title: '收起一只小爪子' },
  { id: 'wang-jian-guo-02', names: ['王建国'], title: '回头看看' },
  { id: 'xiao-hei-01', names: ['小黑'], title: '穿着白袜子散步' },
  { id: 'ba-jie-ba-yi-01', names: ['八戒', '八一'], title: '并排坐好' },
  { id: 'xiao-xiong-01', names: ['小熊'], title: '站在台阶上' },
  { id: 'xiao-xiong-02', names: ['小熊'], title: '走到镜头跟前' },
]
