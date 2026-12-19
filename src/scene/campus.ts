export type Region = 'all' | 'north' | 'lake' | 'south'
export type Point = [number, number]
export type BuildingKind =
  | 'lide' | 'ligong' | 'liyan' | 'teaching8' | 'library'
  | 'northLibrary' | 'teaching9' | 'teaching3' | 'courtyard'
  | 'chemistry' | 'chemical' | 'art' | 'hall' | 'gym'
  | 'lizhi' | 'research' | 'dining' | 'dining8' | 'music' | 'pool'
  | 'satellite' | 'hospital' | 'service' | 'kindergarten' | 'exchange'
  | 'northGate' | 'southGate' | 'eastGate'

// Unscaled GLB plots; the scene scales these to the traced footprint.
export const modelPlots = {
  teaching8:{width:14,depth:7}, library:{width:10,depth:12},
  northLibrary:{width:9,depth:8}, teaching9:{width:10,depth:4},
}

export type CampusPlace = {
  id: string
  name: string
  category: string
  region: Exclude<Region, 'all'>
  position: [number, number, number]
  footprint: Point
  description: string
  modelStatus: string
  model?: BuildingKind
  labelHeight?: number
  overview?: boolean
  aliases?: string[]
  bearing?: number
  references?: { title: string; url: string }[]
}

// Coordinates are manually read from the supplied 1408×1760 (normalised, 2015-12) campus index map.
// This schematic transformation expresses relative layout, not surveyed metres.
export const plan = {width:1408, height:1760, origin:[720,930] as Point, unitsPerScene:5}
export function planPoint(x:number,z:number):Point{
  return [x*plan.unitsPerScene+plan.origin[0],z*plan.unitsPerScene+plan.origin[1]]
}
export function mapPoint(x: number, y: number): Point {
  return [(x-plan.origin[0])/plan.unitsPerScene,(y-plan.origin[1])/plan.unitsPerScene]
}
function at(x: number, y: number): [number, number, number] {
  const [sceneX, sceneZ] = mapPoint(x, y)
  return [sceneX, 0, sceneZ]
}
const gallery = 'https://www.hnust.edu.cn/zjkd/xyfg/lq/index.htm'
const materialGallery = 'https://nic.hnust.edu.cn/ztlj/wzqfw/wzsc/xyjz/index.htm'
const landscapeGallery = 'https://nic.hnust.edu.cn/ztlj/wzqfw/wzsc/xyfg/index.htm'
const officialPhoto = (title: string, path: string) => [
  { title: '学校官网楼群图册', url: gallery },
  { title, url: `https://www.hnust.edu.cn/images/${path}` },
]
const materialPhoto = (title: string, path: string, landscape = false) => [
  { title: landscape ? '学校官网校园风光素材' : '学校官网建筑素材', url: landscape ? landscapeGallery : materialGallery },
  { title: `${title} · 官网原图`, url: `https://nic.hnust.edu.cn/ztlj/wzqfw/images/${path}` },
]
const inferred = '正面照片参考 · 尺寸、侧背面及现状待校准'
const mapOnly = '校园索引图定位 · 建筑形制为示意，待补充实景'
const campusMapReference = [{ title: '官网校园地图与鸟瞰图', url: 'https://www.hnust.edu.cn/zjkd/xydt/index.htm' }]

export const regions: { id: Region; name: string; target: [number, number, number]; distance: number }[] = [
  { id: 'all', name: '全校', target: at(680,990), distance: 400 },
  { id: 'north', name: '北部校园', target: at(530,645), distance: 218 },
  { id: 'lake', name: '月湖周边', target: at(927,919), distance: 100 },
  { id: 'south', name: '南部校园', target: at(950,1320), distance: 180 },
]

export const places: CampusPlace[] = [
  {
    id: 'lake', name: '月湖', category: '湖畔风景', region: 'lake', position: at(1029, 927), footprint: [57, 40], labelHeight: 1, overview: true,
    description: '从立德楼走到水边，顺着弯曲的湖岸，能一路看见红砖楼、树梢和桥拱在月湖里换着位置。春天，岸边的桃花先给倒影添一点粉色。冬日放晴，低低的阳光又会把湖面照得闪闪发亮。散步时不妨绕到月湖桥上，朝冠亭和东门的方向看看，再回头找一找刚才走过的那段岸线。',
    modelStatus: '地图相对布局 · 湖岸与桥位待测绘校准',
  },
  {
    id: 'pavilion', aliases: ['含虚阁'], name: '涵虚阁', category: '明湖景观', region: 'north', position: at(566, 659), footprint: [4.6, 2.4], labelHeight: 2.8,
    description: '隔着明湖望过去，先看见的是几角青绿的屋檐。沿折桥走上湖心的小洲，才发现高低错落的亭阁之间还连着一段长廊。浅色立柱把对岸的树影分成一幅幅小画，往前走几步，画里的景致就变了。校新闻网的《春日游园》还记下了阁下开满白色小花的情景。下次经过涵虚阁，也别忘了低头看看。',
    modelStatus: '官网照片参考 · 位置、朝向及尺寸待现场校准',
    references: materialPhoto('官网湖岸照片', '2021-03/1c41891fb5ba4543ad92290326a00b07.jpg'),
  },
  {
    id: 'lide', aliases: ['综合办公楼'], name: '立德楼', category: '照片参考建模', region: 'lake', position: at(886, 935), footprint: [15, 5.8], model: 'lide', labelHeight: 9.2, overview: true,
    description: '月湖内湾的立德楼很好认。红砖墙上排着一列列深色窗户，两翼向前展开，围出正门前的台阶。来这里的同学，有的要找学校职能部门办事，有的则是来听一场报告。学校曾在楼内举办“芳菲之歌”优秀女生报告会。第一次来，记得看清通知上写的是主楼还是A附楼报告厅，进门前也可以回头望一眼月湖。',
    modelStatus: inferred,
    references: officialPhoto('立德楼实景 · 2018年目录照片', 'content/2018-06/af27f8b1d7054718be545c05077e1441.jpg'),
  },
  {
    id: 'ligong', aliases: ['工科楼'], name: '立功楼', category: '照片参考建模', region: 'lake', position: at(814, 910), footprint: [9, 7], model: 'ligong', labelHeight: 8.2,
    description: '立功楼是机电工程学院公布的联系地址。沿着红砖墙上浅色的横线看过去，就能找到山墙下的入口。学院曾在这里开过一堂从工程制图讲起的示范课。图纸上的线条到了车间里，便有了实实在在的厚度。', modelStatus: inferred,
    references: officialPhoto('立功楼实景 · 2018年目录照片', 'content/2018-06/9346d3cf992c4600b4da6ff5500b6b06.jpg'),
  },
  {
    id: 'liyan', aliases: ['文科楼'], name: '立言楼', category: '照片参考建模', region: 'lake', position: at(814, 859), footprint: [9, 7], model: 'liyan', labelHeight: 8.4,
    description: '人文学院和法学与公共管理学院都把联系地址写在了立言楼。楼前的宽台阶通向内收的门厅，抬头能看见玻璃窗和屋顶勾出的三角形。来听讲座、找老师，先记下具体的楼座和房间号，免得在几栋相似的红砖楼间兜圈子。', modelStatus: inferred,
    references: officialPhoto('立言楼实景 · 2018年目录照片', 'content/2018-06/79ea1743b2a74f11b4ca3c90c7fd4b26.jpg'),
  },
  {
    id: 'teaching8', aliases: ['8教', '八教'], name: '第八教学楼', category: '照片参考建模', region: 'north', position: at(616, 749), footprint: [12, 6], model: 'teaching8', labelHeight: 7.5,
    description: '八教在明湖南边，正中的蓝色玻璃把两侧浅色楼翼分开，屋顶上还能看见透空的横梁。学校的期末巡考记录里也有八教的名字。平时赶课只顾找教室，考前来认一次路，倒有时间把这栋楼从头到尾看个仔细。', modelStatus: inferred,
    references: officialPhoto('第八教学楼正立面 · 2013年目录照片', 'content/2013-06/1a8e6e1997634610b69f2cf558c09614.jpg'),
  },
  {
    id: 'library', aliases: ['图书馆', '南图'], name: '南区图书馆', category: '历史照片参考', region: 'south', position: at(977, 1452), footprint: [10.8, 11.6], model: 'library', labelHeight: 6.2, overview: true,
    description: '从南门沿着校园中轴向里走，南图高出两翼的塔冠渐渐露出来。一教、二教分列两旁，约人一起去读书，门廊就是好找的碰头处。南图旁的玉兰也被写进了科大的校园故事。想换个地方读书，可以留意学校由第一图书馆西附楼改造的“至诚”书吧，名字取自校训“唯实惟新，至诚致志”。校图书馆还设过“瀑布流”数字借阅区，书目在屏幕上滚动，遇上喜欢的书，扫码就能借阅。',
    modelStatus: '历史照片参考 · 当前用途、精确位置及背面待核实',
    references: officialPhoto('官网“南区图书馆”条目 · 2013年目录照片', 'content/2013-06/a09149c5053043809e265d736ac05f93.jpg'),
  },
  {
    id: 'east', aliases: ['东大门'], name: '东门', category: '照片参考建模', region: 'lake', position: at(1237, 864), footprint: [4, 8], model: 'eastGate', bearing: Math.PI/2, labelHeight: 4, overview: true,
    description: '从东门进校，草地和月湖先把视野打开。校新闻网的《凝霜》写到，站在月湖桥上，一抬头就能望见东门那片草地。第一次来科大，不妨把这段路反着走一遍，看看冠亭是从哪一处树影后面露出来的。',
    modelStatus: '字母景观照片参考 · 草坡尺度与入口设施待核实',
    references: materialPhoto('东门 HNUST 字母景观', '2021-06/a9abb94c13234f69880ed35ac506ac90.jpg'),
  },
  {
    id: 'garden', name: '月湖松树林', aliases:['湖畔花园'], category: '湖畔风景', region: 'lake', position: at(956, 903), footprint: [10, 6], labelHeight: 4.6,
    description:'立德楼旁，绕过月湖的内湾，脚下的草地渐渐铺上一层棕黄的松针。树干直直地向上伸，枝叶在高处才舒展开来。天气晴好的时候，林间一道道长影子缓缓挪过斜坡，沿着步道，还能望见水边的廊桥。', modelStatus:'按实景及圈选范围建模 · 树位和坡度为估算',
  },
  {
    id: 'north-library', aliases: ['第二图书馆', '北图'], name: '北区图书馆', category: '照片参考建模', region: 'north', position: at(416, 634), footprint: [8, 6.8], model: 'northLibrary', labelHeight: 5.4, overview: true,
    description: '北图的门厅颜色偏红，两侧是整齐的长窗。从樱花园往北走，花开的时节，走到图书馆门前，身后的热闹就渐渐远了。学校关于第二图书馆的报道里，还能见到“一站式”学生社区的身影。借书、自习之外，想找人聊聊学习和生活中的难题，也可以先了解学校的学生社区服务。', modelStatus: inferred,
    references: materialPhoto('北图', '2019-03/329fdc25d0f44eadb82401cc6dc323ae.jpg'),
  },
  {
    id: 'teaching9', aliases: ['9教', '九教'], name: '第九教学楼', category: '照片参考建模', region: 'north', position: at(535, 770), footprint: [9, 3.6], model: 'teaching9', labelHeight: 5.6, overview: true,
    description: '从八教往西，走到樱花园和明湖之间，就能看见九教。白色柱框把长长的窗带分成一格一格，入口有一方伸出来的雨棚。期末考试也会用到这里。和同学约好考后碰面，说一声“九教雨棚下”，就比只说楼下好找得多。', modelStatus: inferred,
    references: materialPhoto('第九教学楼', '2019-03/b737b01f46fc4ff4b8375f151a059ebf.jpg'),
  },
  {
    id: 'teaching10', aliases: ['10教', '十教'], name: '第十教学楼', category: '地图参考建模', region: 'north', position: at(500, 575), footprint: [13, 4], model: 'courtyard', labelHeight: 7,
    description: '十教靠近北校区的理科教学楼群，往南可以走到明湖。学校曾在这里举行学生社会实践活动的启动仪式。那些写在教室黑板上、记在笔记本里的问题，出了这扇门，或许就成了暑假里要带到校外去做的一次调查。', modelStatus: mapOnly,
  },
  {
    id: 'zhixing', name: '知行楼', category: '地图参考建模', region: 'north', position: at(700, 706), footprint: [13, 8], model: 'courtyard', labelHeight: 7, overview: true,
    description: '知行楼在明湖以东，物理与电子科学学院的联系地址就在这里。“科技与人文大讲堂”曾在楼内讲过超声波焊接。走进一场面向不同专业的讲座，平时在物理课上听过的“振动”，就和材料怎样接合在了一起。', modelStatus: mapOnly,
  },
  {
    id: 'minxing', name: '敏行楼', category: '地图参考建模', region: 'north', position: at(702, 754), footprint: [9, 5], model: 'courtyard', labelHeight: 7,
    description: '沿着知行楼向南走便是敏行楼。教育学院的地址写着敏行楼A座，另一边的B座曾迎来“微光计划”暑期成长夏令营的开营仪式。暑假里，大学的教室也会因为一群新来报到的营员热闹起来。', modelStatus: mapOnly,
  },
  {
    id: 'chemistry', name: '化学楼', category: '照片参考建模', region: 'north', position: at(558, 539), footprint: [6, 3], model: 'chemistry', labelHeight: 8,
    description: '明湖北面的化学楼，弧形玻璃窗下有立柱，入口处的红褐色雨棚很醒目。它和附近的化工楼只差一个字，赶实验课尤其容易看错。出发前先把课表上的楼名读全，再对一遍门牌。', modelStatus: inferred,
    references: materialPhoto('化学楼', '2019-03/f7d7959e99bd4c7088d29a7a66beceb4.jpg'),
  },
  {
    id: 'chemical', name: '化工楼', category: '照片参考建模', region: 'north', position: at(578, 575), footprint: [5, 3], model: 'chemical', labelHeight: 8,
    description: '化工楼的浅色墙面顺着窗带转出一道弧，门前的雨棚也带着圆润的弧度。学校的安全检查报道专门提到了楼里的实验室。来这里做实验，进门前先收好随身物品，按老师的要求做好防护。', modelStatus: inferred,
    references: materialPhoto('化工楼', '2019-03/06bc71aecace43089d5e5f5ffc0efe3d.jpg'),
  },
  {
    id: 'art-north', name: '迟越君美术楼', category: '照片参考建模', region: 'north', position: at(450, 541), footprint: [9, 4], model: 'art', labelHeight: 7,
    description: '迟越君美术楼的浅暖色墙面上，最特别的是楼顶露在天空下的一排横梁。若是带着速写本来，可以试着先画横梁间那几块形状各异的天空，再把门前的树和玻璃入口添进去。', modelStatus: inferred,
    references: materialPhoto('迟越君美术楼', '2019-03/85e633ae0da94f9a8f434b170f848ca9.jpg'),
  },
  {
    id: 'minghu', name: '明湖', category: '地图参考景观', region: 'north', position: at(561, 663), footprint: [20, 21], labelHeight: 1, overview: true,
    description: '八教以北，沿树荫走到水边，便是明湖。科大的校园随笔里写过湖畔晨读。要是来得早，不妨也带本书，在垂柳旁坐一会儿。顺着湖岸慢慢走，小桥把视线引到水中央，涵虚阁就坐落在那片小洲上。黄昏时，屋檐的倒影被风揉散。入夜后，切到地图的夜景模式，再看看深蓝湖水衬着的那一点暖光。', modelStatus: '地图水域轮廓参考 · 水岸尺度与植物待实景校准',
  },
  {
    id: 'biology', aliases: ['植物园'], name: '生物园', category: '地图参考景观', region: 'north', position: at(644, 479), footprint: [21, 13], labelHeight: 4,
    description: '从明湖向东北走，生物园一带的树木渐渐密起来。来科大参观的中学生，曾把生物园和海牛楼、南门历史文化墙排进同一次行程。走到这里，试着从叶缘、树皮和枝条分叉的样子认一认树，换个季节再来看看。', modelStatus: '地图景观范围参考 · 地形与植物为设计示意',
  },
  {
    id: 'cherry', name: '樱花园', category: '照片参考景观', region: 'north', position: at(425, 744), footprint: [22, 15], labelHeight: 2,
    description: '科大的樱花园在北校区，离北图和九教都不远。春天来，走在花下的人常常会忽然停住脚步，给同行的朋友拍张照。校新闻网有篇《樱花园里》，写的却是开学时穿过园子的风。等花期过去再来一趟，看看叶子怎样把小路遮成一条绿荫长廊，也许会认出自己每天上课经过的那棵树。',
    modelStatus: '花色与树冠参考实景 · 株数、树位与花期为示意',
    references: materialPhoto('樱花园', '2021-03/80a3716a90f947a598755fe05a7d78b0.jpg', true),
  },
  {
    id: 'north-field', name: '第一田径场', category: '照片参考运动场', region: 'north', position: at(512, 448), footprint: [14.6, 23.4], labelHeight: 1, overview: true,
    description: '北田是第一田径场的老称呼。校园秋季运动会曾在这里闭幕。跑道上比的是冲线那一瞬，站在看台上，更容易记住的也许是同班同学举着手，一路喊你名字的样子。', modelStatus: '照片与地图参考 · 跑道比例、看台细节待测绘校准',
    references: materialPhoto('北田', '2019-03/c3b8ca42ed8f46b1937d92bf480bef2a.jpg'),
  },
  {
    id: 'west-field', name: '第二田径场', category: '地图参考运动场', region: 'north', position: at(339, 723), footprint: [13.6, 22.8], labelHeight: 1,
    description: '第二田径场挨着西侧生活区。校运会的三级跳远比赛曾在这里举行。站在沙坑旁看一回，才知道从助跑、踏板到最后落进沙里，短短几秒钟里，脚下的节奏要换好几次。', modelStatus: '地图场地定位 · 跑道材质与设施为示意',
  },
  {
    id: 'north-gym', name: '第一体育馆', category: '照片参考建模', region: 'north', position: at(579, 461), footprint: [6, 7], model: 'gym', labelHeight: 7,
    description: '从北田往东，能找到同学们说的“北体”。第一体育馆曾举办教职工羽毛球联赛。平时站在讲台上的老师，换上球鞋，隔着球网打起双打，场边的加油声也就跟着换了称呼。', modelStatus: inferred,
    references: materialPhoto('北体', '2019-03/8126af87dd3d4cb79350c132df86e4dc.jpg'),
  },
  {
    id: 'north', aliases: ['北大门'], name: '北门', category: '照片参考建模', region: 'north', position: at(640, 907), footprint: [11, 4], model: 'northGate', labelHeight: 9, overview: true,
    description: '北门的老照片里，两座高低不同的门塔之间架着拱门，还能读到“湘潭师范学院”的字样。2003年，湘潭师范学院与湘潭工学院合并组建湖南科技大学。今天在地图上看到的这座门，保留了老照片里的模样，适合从这里开始认识北校区的过去。', modelStatus: '历史照片参考 · 现状、塔高和附属设施待核实',
    references: materialPhoto('北门', '2021-06/d82d971feee74681a0f4ea0089501dd7.jpg'),
  },
  {
    id: 'dorm7', name: '七区生活区', category: '宿舍组群', region: 'north', position: at(359, 397), footprint: [31, 25], labelHeight: 7,
    description: '七区在校园西北，宿舍楼一排排展开，七星阁就在这片生活区里。约室友去吃饭，常常是人已经走到楼下，才在群里问一句，今天想吃什么？', modelStatus: '地图组群布局 · 单栋编号、立面与层数待逐栋核实',
  },
  {
    id: 'dorm8', name: '八区生活区', category: '宿舍组群', region: 'north', position: at(821, 592), footprint: [41, 50], labelHeight: 7, overview: true,
    description: '八区的楼栋顺着校园东北侧排开。沿生活区向西走，能把八珍楼和生物园当作两个参照点。刚搬来的时候，找准回宿舍该在哪一排楼转弯，比背下整张地图管用。', modelStatus: '地图组群布局 · 单栋立面参考同校宿舍，待逐栋核实',
    references: materialPhoto('同校六区宿舍立面参考', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm6', name: '六区生活区', category: '照片参考组群', region: 'north', position: at(350, 605), footprint: [18, 17], labelHeight: 7,
    description: '六区靠近第二田径场北边，六和堂和北图也在这一带。校方图册里把六区宿舍和食堂放在了相邻的条目里。把这几个点连起来，就是一条从寝室去吃饭、再去看书的短路线。', modelStatus: '照片与地图组群参考 · 单栋编号和背面待核实',
    references: materialPhoto('六区宿舍', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm5', name: '五区生活区', category: '地图参考组群', region: 'north', position: at(248, 732), footprint: [13, 21], labelHeight: 6,
    description: '五区挨着第二田径场西侧。去五味苑吃饭和去操场跑步，可以在宿舍楼下约好再各走一边。等到跑完最后一圈，回去的路上，说不定又能碰见刚吃完饭的室友。', modelStatus: '地图组群布局 · 层数、立面与编号待核实',
  },
  {
    id: 'teaching5', aliases: ['5教', '五教'], name: '第五教学楼', category: '地图参考建模', region: 'south', position: at(1043, 1005), footprint: [9, 7], model: 'courtyard', labelHeight: 7,
    description: '五教在月湖南岸，往东就是四区生活区。毕业前要怎样规划自己的去向？学校的大学生职业规划大赛校级决赛就曾在五教举行。站上讲台，把对未来几年的打算讲给别人听，也是在重新梳理自己的选择。', modelStatus: mapOnly,
  },
  {
    id: 'teaching4', aliases: ['4教', '四教'], name: '第四教学楼', category: '地图参考建模', region: 'south', position: at(960, 1210), footprint: [12.5, 7], model: 'courtyard', labelHeight: 7,
    description: '从信息楼往南走，四教就在前面。信息与电气工程学院曾带新生分批参观这里的创新实验室，认识设备，了解平时的教学和科创活动。对刚拿到课表的新同学来说，先看看能动手做什么，专业名称也就具体起来了。', modelStatus: mapOnly,
  },
  {
    id: 'teaching3', aliases: ['3教', '三教'], name: '第三教学楼', category: '照片参考建模', region: 'south', position: at(1035, 1346), footprint: [8, 5.6], model: 'teaching3', labelHeight: 11, overview: true,
    description: '抬头找竖直的蓝绿色窗带，就能从南校区的楼群里认出三教。楼里的101报告厅曾办过“香樟书院”学术讲堂，也迎来过讨论消费与投资的讲座。下课后多留一会儿，说不定能听到一场自己专业以外的报告。', modelStatus: inferred,
    references: materialPhoto('三教', '2019-03/e7c899966ede4ee297146dd46643c912.jpg'),
  },
  {
    id: 'teaching2', aliases: ['2教', '二教'], name: '第二教学楼', category: '地图参考建模', region: 'south', position: at(920, 1480), footprint: [8, 6.5], model: 'courtyard', labelHeight: 7,
    description: '面对南图，左手边是一教还是二教？从南门向北走，西边这栋才是二教。第一次在南校区上课，可以先记住图书馆和两栋教学楼的位置，以后换教室时，就有了一个熟悉的方向。', modelStatus: mapOnly,
  },
  {
    id: 'teaching1', aliases: ['1教', '一教'], name: '第一教学楼', category: '地图参考建模', region: 'south', position: at(1033, 1480), footprint: [8, 6.5], model: 'courtyard', labelHeight: 7,
    description: '一教在南图东侧，离一区生活区不远。教室里除了日常课程和期末考试，也曾有一群特别的听众。学校在一教104室办过食堂经营管理与食品安全培训，讲的是师生每天都关心的一日三餐。', modelStatus: mapOnly,
  },
  {
    id: 'south-field', name: '第三田径场', category: '地图参考运动场', region: 'south', position: at(1115, 1080), footprint: [13, 20], labelHeight: 1, overview: true,
    description: '第三田径场在南校区，西边是成片的球场。校运会时，跳远沙坑边也有自己的观众。选手跑过助跑道、起跳、落地，等沙面上留下两道脚印，大家的目光便一起转向了量成绩的地方。', modelStatus: '地图定位 · 场地材质和设施细节为示意',
  },
  {
    id: 'gym3', name: '第三体育馆', category: '照片参考建模', region: 'south', position: at(1039, 1120), footprint: [6, 3.8], model: 'gym', labelHeight: 7,
    description: '在南校区找第三体育馆，可以从第三田径场往西看，再认一认南边的游泳池。校方的建筑图册收录了这座场馆。约球时，把场馆的全称发给同伴，免得有人跑去太阳湖那边。', modelStatus: inferred,
    references: materialPhoto('第三体育馆', '2019-03/ad92414d9d3b4dba9611e0f74d417071.jpg'),
  },
  {
    id: 'gym2', name: '第二体育馆', category: '地图参考建模', region: 'south', position: at(836, 1258), footprint: [10, 2.6], model: 'hall', labelHeight: 7,
    description: '太阳湖东面的室外球场再往南，就是地图上的第二体育馆。毕业季，体育馆里也会摆起招聘展位。学校曾在二体举办毕业生供需见面会，带着简历来的人，和来打球时一样盼着一次好配合。', modelStatus: mapOnly,
  },
  {
    id: 'music', name: '黎锦晖音乐厅', category: '全景参考建模', region: 'south', position: at(1027, 1601), footprint: [4, 4], model: 'music', labelHeight: 8,
    description: '走近黎锦晖音乐厅，先看到伸向前方的楼翼，再往里才是玻璃门厅。演出前的几分钟，台阶上有人等同伴，厅里有人等第一声乐音。这个地方也有另一种声音，学校的学生代表和研究生代表曾在这里开会，听取并审议学生会、研究生会的工作报告。', modelStatus: '全景外观参考 · 现有落点、侧背面与高度待校准',
  },
  {
    id: 'information', name: '信息楼', category: '地图参考建模', region: 'south', position: at(925, 1122), footprint: [10, 3], model: 'art', labelHeight: 7,
    description: '信息楼靠近南校区的教学主路，往南接着四教。学校报道曾记下一段特别的日常，志愿者轮流守在楼的各个出入口，提醒来上课的同学做好防护。重新走过那几道门，当年的同学或许还能想起值班的早晨。', modelStatus: mapOnly,
  },
  {
    id: 'dorm4', name: '四区生活区', category: '照片参考组群', region: 'south', position: at(1109, 968), footprint: [17, 18], labelHeight: 7,
    description: '四区在月湖东南一带，离五教很近。商学院的老师曾在新生入学时到四区宿舍，和大家面对面聊大学生活。刚住进来的那几天，最想问的往往是明早怎么去教室。', modelStatus: '照片与地图组群参考 · 单栋编号和背面待核实',
    references: materialPhoto('四区宿舍', '2019-03/dbf47d5f290b4716bfe894085309134e.jpg'),
  },
  {
    id: 'dorm3', name: '三区生活区', category: '地图参考组群', region: 'south', position: at(1108, 1250), footprint: [16, 19], labelHeight: 7,
    description: '三区挨着三白馆，往北就是游泳池一带。第一次和新室友约晚饭，认准三白馆前坪，比在几排相似的宿舍楼之间互相描述窗外的景物容易得多。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'dorm2', name: '二区生活区', category: '地图参考组群', region: 'south', position: at(1106, 1333), footprint: [13, 16], labelHeight: 7,
    description: '二区在南校区东侧，和三区沿着同一带生活道路展开。从宿舍往北，可以把二至坊当作认路的标记。早上赶课，前一天走熟的那条近路就派上用场了。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'dorm1', name: '一区生活区', category: '地图参考组群', region: 'south', position: at(1080, 1533), footprint: [19, 21], labelHeight: 7,
    description: '住在一区，从南门进来，往东侧的生活区走就近了。不妨先认一认附近的一教和一粟轩。拖着行李箱第一次走过的路，往后会变成从寝室到教室、再去吃饭的日常。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'south', aliases: ['南大门'], name: '南门', category: '照片参考建模', region: 'south', position: at(977, 1627), footprint: [15, 6], model: 'southGate', labelHeight: 4, overview: true,
    description: '在南门别急着沿中轴一直往前走。门边的文化墙也值得停下来看看，来科大研学的中学生曾把它和海牛楼、生物园排在同一条参观路线上。学校的历史可以追溯到1949年成立的湘北建设学院。读过这段校史，再从广场望向南图，不妨猜猜，和你同路的校友记忆里，进校第一眼看到的又是什么？', modelStatus: '照片与地图参考 · 景墙文字、设施与现状待校准',
    references: materialPhoto('南门广场', '2021-06/e831f41139f841d687edb40f1cc7288a.png'),
  },
  {
    id: 'faculty', name: '教工住宅区', category: '地图参考组群', region: 'north', position: at(502, 881), footprint: [49, 20], labelHeight: 6,
    description: '北门以西，教学楼和操场之间逐渐多了住宅。沿着这一带的路散步，会发现大学里也有接孩子回家、提着菜绕过街角的生活节奏。经过住宅楼下，记得把交谈声放轻。', modelStatus: '地图组群参考 · 单栋层数、编号与外立面待核实',
  },
  {
    id: 'foreign', name: '外语楼', category: '地图参考建模', region: 'north', position: at(416, 431), footprint: [10, 5], model: 'courtyard', labelHeight: 7,
    description: '外语楼在第一田径场西边。在外语楼102室举办的一场“创新创业大讲堂”上，郭晶从自己当代课教师的日子讲起，和同学们聊起了教育创业路上的几次转弯。走到楼外，一边是操场的开阔视野，一边是课堂里还没讨论完的话题。', modelStatus: mapOnly,
  },
  {
    id: 'physics', name: '物理楼', category: '地图参考建模', region: 'north', position: at(552, 608), footprint: [8, 3], model: 'courtyard', labelHeight: 7,
    description: '从明湖往北，地图上标着物理楼。学校网络改造的报道里也能找到这个老楼名。若是专程来找物理与电子科学学院，记得再看一眼学院公布的地址，上面写的是知行楼。', modelStatus: mapOnly,
  },
  {
    id: 'lizhi', aliases: ['理科楼'], name: '立志楼', category: '全景参考建模', region: 'lake', position: at(856, 817), footprint: [15, 5], model: 'lizhi', labelHeight: 8, overview: true,
    description: '月湖北面的立志楼，红砖墙下伸出一道弧形雨棚。数学与统计学院公布的地址在A栋，学院也曾在这里召开毕业生座谈会。刚来时记下的是楼座和教室，到了毕业前，坐下来聊的已是这几年学得怎样、往后想去哪里。',
    modelStatus: '全景正面参考 · 地图相对定位，进深与侧背面待校准',
  },
  {
    id: 'hainiu', name: '海牛楼', category: '全景参考建模', region: 'south', position: at(718, 1072), footprint: [6, 3], model: 'research', labelHeight: 6, overview: true,
    description: '在海牛楼外停一停。眼前高窗、大门和朴素的厂房，与几千米深的海底有什么关系？“海牛Ⅱ号”海底大孔深保压取芯钻机系统就诞生在这里。2021年4月，它潜入南海开展钻探。隔着校园里这道门，从一张张设计图到真正带着岩芯返回海面，工程师要解决的还有深海的压力。',
    modelStatus: '全景外观参考 · H5区域相对定位，尺寸与周边设施待校准',
  },
  {
    id: 'mechanical', aliases: ['雕塑楼','机械楼'], name: '雕塑楼（旧图）', category: '地图参考建模', region: 'south', position: at(773, 1050), footprint: [4, 9], model: 'courtyard', labelHeight: 7,
    description: '在旧版校园索引图上，太阳湖东北侧有一处标作“雕塑楼”。沿着水边走到这一带，可以拿老图和眼前的道路对照，看看过去的校园如何把艺术空间和工科楼群安排在同一片街区。', modelStatus: mapOnly,
  },
  {
    id: 'civil', name: '土木楼', category: '地图参考建模', region: 'south', position: at(989, 1021), footprint: [8, 7], model: 'courtyard', labelHeight: 7,
    description: '土木楼在月湖以南。土木工程学院曾在202教室用三铰拱讲结构力学，也曾在201会议室讨论智能建造。听完一节课再去月湖桥边，或许会忍不住多看几眼桥拱，想一想脚下的重量是怎样传到两岸的。', modelStatus: mapOnly,
  },
  {
    id: 'engineering', name: '工程训练中心', category: '地图参考建模', region: 'south', position: at(814, 1056), footprint: [9, 4], model: 'research', labelHeight: 6,
    description: '太阳湖和南部教学区之间，可以找到工程训练中心。和坐在教室里读图相比，工程训练多了一道把尺寸、材料和操作步骤一一对上的功夫。第一次参加实训，先听清安全要求，再跟着老师动手。', modelStatus: mapOnly,
  },
  {
    id: 'wind', name: '风工程实验中心', category: '地图参考建模', region: 'south', position: at(726, 1045), footprint: [7, 3], model: 'research', labelHeight: 6,
    description: '在海牛楼附近，旧图标出了研究风工程的实验场所。大风吹过一座桥、一幢高楼时，结构会怎样响应？从这个问题出发，就能理解为什么建造之前还要研究看不见的风。', modelStatus: mapOnly,
  },
  {
    id: 'collaborative', name: '协同创新中心', category: '地图参考建模', region: 'south', position: at(863, 1106), footprint: [7, 6], model: 'art', labelHeight: 7,
    description: '地图把协同创新中心标在石榴园附近，东边是信息楼一带。沿路走过几栋工科楼，可以把它看作不同研究方向相遇的一站。要参加团队活动，最好先向联系人确认楼名和房间。', modelStatus: mapOnly,
  },
  {
    id: 'math', name: '数学楼', category: '地图参考建模', region: 'north', position: at(378, 516), footprint: [8, 3], model: 'courtyard', labelHeight: 7,
    description: '在北校区的老图上，数学楼和美术楼相距不远。今天查数学与统计学院的地址，会看到月湖北面的立志楼A栋。循着两处楼名走一趟，也就明白为什么老校友和新生口中的“去学院”会是不同的路线。', modelStatus: mapOnly,
  },
  {
    id: 'biology-building', aliases: ['生命科学楼'], name: '生物楼', category: '地图参考建模', region: 'north', position: at(607, 694), footprint: [9, 2], model: 'courtyard', labelHeight: 7,
    description: '明湖东南侧、八教以北，有一栋和生物园容易混淆的楼。生命科学与健康学院在官网地址里写的是北校区生物楼。来找老师往楼里走，想看树木花草，则可以沿湖再往北走一段。', modelStatus: mapOnly,
  },
  {
    id: 'materials', name: '材料学院教学区', category: '全景地点参考', region: 'north', position: at(376, 545), footprint: [7, 3], model: 'courtyard', labelHeight: 7,
    description: '从北校区教学街区走到这一带，地图上标出了材料学院教学区。学院全名是材料科学与工程学院。想从校外先认认地方，可以打开校方全景，从学院西大门开始，看看门厅和楼内的学习空间。', modelStatus: '全景确认学院场景 · 建筑形体与落点为示意，待校准',
  },
  {
    id: 'dining7', name: '七星阁 · 七区食堂', category: '生活服务', region: 'north', position: at(288, 386), footprint: [4, 8], model: 'dining', labelHeight: 5,
    description: '七星阁在七区，名字听起来像一座观景楼，到了饭点就知道它是食堂了。校园随笔《绮食》里，作者说自己爱跨区来这里，端着餐盘在一排排窗口前慢慢挑。', modelStatus: '地图食堂位置参考 · 立面与尺度待逐处核实',
  },
  {
    id: 'dining6', name: '六和堂 · 六区食堂', category: '生活服务', region: 'north', position: at(319, 600), footprint: [5, 3.6], model: 'dining', labelHeight: 5,
    description: '从北图出来往六区走，到了六和堂，正好把上午没聊完的话接着聊。校方的照片里有六区食堂，官网全景还能走进餐厅看看。开学前先认一认，约饭时就少绕一段路。', modelStatus: '全景可查看室内 · 地图位置参考，外观为示意',
  },
  {
    id: 'dining5', name: '五味苑 · 五区食堂', category: '生活服务', region: 'north', position: at(210, 703), footprint: [6, 5], model: 'dining', labelHeight: 5,
    description: '第二田径场西边，五区同学回宿舍的路上有个熟悉的名字，五味苑。要是刚跑完步，还没拿定主意晚饭吃什么，和室友在门口碰头，再一起进去转一圈吧。', modelStatus: '地图相对定位 · 外立面与尺寸待校准',
  },
  {
    id: 'dining8', name: '八珍楼 · 八区食堂', category: '全景参考建模', region: 'north', position: at(721, 494), footprint: [6, 8], model: 'dining8', labelHeight: 5, overview: true,
    description: '隔着一段路，八珍楼弧形的楼面就很显眼。《绮食》的作者惦记着当年下课后到负一楼吃的一碗木耳肉丝河粉。隔了这么久，还能让人记住那一勺热汤，大概就是食堂的本事。',
    modelStatus: '全景入口外观参考 · 地图B5定位，侧背面与尺寸待核实',
  },
  {
    id: 'dining2', name: '二至坊 · 二区食堂', category: '生活服务', region: 'south', position: at(1098, 1244), footprint: [7, 4], model: 'dining', labelHeight: 5,
    description: '二至坊是二区食堂。门口除了等朋友吃饭的人，也曾有法律协会的同学摆起普法宣传点。一顿饭的工夫，路过的人还可以停下来问问身边的法律问题。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining3', name: '三白馆 · 三区食堂', category: '生活服务', region: 'south', position: at(1107, 1210), footprint: [8, 4], model: 'dining', labelHeight: 5,
    description: '三白馆前坪是个方便会合的地方。科大学生在《绮食》里写过当年等烧鹅出炉的情景，帘子还没掀开，香味已经飘出来了。读到这一段，很难不想起自己排过的那支队伍。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining1', name: '一粟轩 · 一区食堂', category: '生活服务', region: 'south', position: at(1111, 1486), footprint: [4, 3], model: 'dining', labelHeight: 5,
    description: '靠近一区和南门的一粟轩，是地图上南端的学生食堂。刚报到的那天，认清宿舍门牌之后，不妨再和新室友一起找找食堂，顺便把明天去一教的路也走一遍。', modelStatus: '地图相对定位 · 外立面、宿舍编号与尺寸待校准',
  },
  {
    id: 'pool', name: '游泳池', category: '全景参考运动场', region: 'south', position: at(1033, 1155), footprint: [3, 5.6], model: 'pool', labelHeight: 3,
    description: '第三体育馆往南，能看见室外游泳池。站在池边，分隔泳道的线一直延伸到对岸，水面只要有一点波动，直线就跟着起伏。想下水前，记得先看学校当期的开放通知。', modelStatus: '全景设施外观参考 · I8区域相对定位，池长与看台尺度待校准',
  },
  {
    id: 'sunlake', name: '太阳湖', category: '全景参考景观', region: 'south', position: at(766, 1120), footprint: [16, 18], labelHeight: 1, overview: true,
    description: '太阳湖在校园南部的教学区和运动区之间，海牛楼在它的西北方向，东边是室外球场。傍晚从教学楼出来，沿水边走一段，听见篮球落地的声音越来越清楚，也就快到广场了。', modelStatus: '地图轮廓与全景环境参考 · 水岸尺度及现状待校准',
  },
  {
    id: 'crown', name: '冠亭', category: '全景参考景观', region: 'lake', position: at(1004, 912), footprint: [4, 4], labelHeight: 4,
    description: '要找冠亭，可以先走上月湖桥。校新闻网的《凝霜》写过从桥上望出去的景色，近处是水和亭，再抬头，便是东门那片草地。等你到了亭边，也不妨转过身来，看看桥上的行人。', modelStatus: '全景环境与地图F8区域参考 · 亭体屋顶、栈道走向与尺度待校准',
  },
  {
    id: 'moon-bridge', name: '月湖桥', category: '湖畔步行', region: 'lake', position: at(957, 966), footprint: [8, 9], labelHeight: 3,
    description: '月湖桥把两岸的步道接在一起。过桥时容易只顾着看水，走到岸上再回望，才看得清桥拱和倒影合在一起的样子。官网全景留了桥上和桥下两个视角，试着切换一下，看看冠亭在画面里挪到了哪里。', modelStatus: '全景桥型参考 · 桥位、朝向与跨径待校准',
  },
  {
    id: 'plum', name: '梅花园', category: '全景参考园林', region: 'south', position: at(866, 1022), footprint: [5, 2], labelHeight: 2,
    description: '月湖南侧有一处梅花园。学校报道提到，这座园子有校友捐赠的心意在里面。花开时可以近看枝头，花期过了，沿路的长椅依旧是散步歇脚的好地方。离开时，记得把随身带来的东西也一起带走。', modelStatus: '地图区域与全景花木参考 · 密集区域落点调整，树位、品种与花期为示意',
  },
  {
    id: 'azalea', name: '杜鹃园', category: '地图参考园林', region: 'north', position: at(619, 542), footprint: [7, 4], labelHeight: 1,
    description: '春天从明湖往东北走，可以把杜鹃园排进赏花的路线里。学校在一篇植树节报道里提到，杜鹃园和梅花园一样，都有校友捐赠的故事。从前在这里读书的人，给后来散步的人留下了一园春色。', modelStatus: '地图园林区域参考 · 植物配置为设计示意',
  },
  {
    id: 'pomegranate', name: '石榴园', category: '全景参考园林', region: 'south', position: at(853, 1128), footprint: [6, 3], labelHeight: 2,
    description: '一颗石榴剥开来，许多籽紧紧挨在一起。学校在介绍民族团结教育时，把石榴园和南门的民族文化墙一同写进了校园文化景观。到园里来，可以先从枝叶间找找这种果子，再想想这幅画面为什么让人记得住。', modelStatus: '地图区域与全景参考 · 树位、株数与范围待校准',
  },
  {
    id: 'faculty-south', name: '南苑教工住宅区', category: '地图参考组群', region: 'south', position: at(850, 1508), footprint: [20, 40], labelHeight: 6,
    description: '从南门向西，校园里还有一片叫南苑的教工住宅区。教学区的路多半指向教室和实验室，到了这边，道路分向一栋栋住宅。散步到这里，沿着公共道路走就好。', modelStatus: '地图组群布局 · 单栋编号、立面、现状与层数待核实',
  },
  {
    id: 'hospital-north', name: '北医院', category: '校园医疗', region: 'north', position: at(268, 860), footprint: [3.5, 3], model: 'hospital', labelHeight: 6,
    description: '老索引图在北校区西侧标出了校医院，地图沿用“北医院”来方便辨认。校内医疗服务的地点可能调整，如需就诊，请先核对校医院最新公布的接诊地址。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'hospital-south', name: '南医院', category: '校园医疗', region: 'south', position: at(874, 1364), footprint: [5, 4], model: 'hospital', labelHeight: 6,
    description: '南医院是旧校园图上南部医疗服务点的简称，在俱乐部附近。它和北校区的医院标记相隔较远。出发前请向校医院确认本次就诊的地点和安排。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'training', name: '培训楼', category: '教学服务', region: 'north', position: at(255, 805), footprint: [6, 3], model: 'service', labelHeight: 6,
    description: '培训楼在西侧教学、生活区相接的地方。若是来参加短期培训，先分清通知里写的是哪座楼，再从附近的大路转进来。地图保留了这处旧楼名，方便对照早年的校园图。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'guesthouse', name: '招待所', category: '校园接待', region: 'north', position: at(915, 1427), footprint: [7, 4], model: 'exchange', labelHeight: 6,
    description: '早年的校园里，招待所是外地访客熟悉的落脚处。学校后来的报道里出现了“原招待所”的说法。今天再看到这个名字，可以把它当作认路的旧地标，住宿请另查学校的接待信息。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'campus-restaurant', aliases: ['教工餐厅'], name: '北校区教工餐厅', category: '生活服务', region: 'north', position: at(422, 846), footprint: [7, 4], model: 'dining', labelHeight: 5,
    description: '北校区教工住宅附近，旧图上还留着一处教工餐厅。它和按生活区编号的学生食堂分属不同的点位。校友若想循着从前的午餐路线回来走走，可以从住宅区这头找起。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'staff-activity', name: '教工活动中心', category: '校园活动', region: 'north', position: at(440, 760), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '北校区教学楼和住宅区之间，旧图上标着教工活动中心。下课铃响过，老师们也有离开讲台、和同事相聚的时候。这里沿用旧图的名字，和南门附近的学生活动中心分开标注。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-north', name: '北幼儿园', category: '校园配套', region: 'north', position: at(508, 929), footprint: [4, 3], model: 'kindergarten', labelHeight: 4,
    description: '北门以西的生活区里，旧图标有一处幼儿园。大学校园里也有小朋友上学的路。路过园门，请给接送孩子的家庭留出通道，在公共道路上远远看一眼就好。', modelStatus: '地图条目确认 · 当前落点与外观为示意，待校准', references: campusMapReference,
  },
  {
    id: 'dance', name: '舞蹈馆', category: '文体场馆', region: 'north', position: at(579, 395), footprint: [5, 4], model: 'service', labelHeight: 6,
    description: '第一体育馆北边，校园索引图上标有舞蹈馆。把脚步跟上音乐，再让一排人的转身落在同一拍上，这也是练习体能和协调的一种方式。具体排练地点以当次课程或活动通知为准。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'exchange', name: '学术交流中心', category: '学术交流', region: 'south', position: at(476, 774), footprint: [6, 4], model: 'exchange', labelHeight: 7,
    description: '学术交流中心有个容易被忽略的细节，校方的办事指南把客房和餐饮分开列了出来。一次学术来访，除了会场里的报告，还有抵达后的安顿、散会后的交谈。外地来宾可提前向接待单位确认行程。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'club', name: '俱乐部', category: '校园活动', region: 'south', position: at(921, 1360), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '在南图西北方向，地图保留了“俱乐部”这个简短的旧名。它离图书馆和南部生活区都不远。老同学约着回校，要是说起当年的俱乐部，不妨先在图上把这处位置指给彼此看。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'student-activity', name: '学生活动中心', category: '校园活动', region: 'south', position: at(1088, 1580), footprint: [7, 4], model: 'service', labelHeight: 6,
    description: '南门一带的学生活动中心，是旧图上特意留给学生课余生活的一站。学校有齐白石大学生文化艺术节，也有“芳菲之歌”等校园活动。想去看哪一场，记得再看海报上的场地，演出和排练未必在同一处。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-south', name: '南幼儿园', category: '校园配套', region: 'south', position: at(807, 1560), footprint: [6, 3], model: 'kindergarten', labelHeight: 4,
    description: '南苑一带的幼儿园，在校园图上靠近南侧住宅。和远处教学楼的上下课时间相比，这里的日常还要跟着孩子们的作息走。散步时请沿外围道路通行，把园内空间留给孩子。', modelStatus: '地图条目确认 · 园所对应位置与现状待校准', references: campusMapReference,
  },
  {
    id: 'sports-culture', name: '体育文化休闲广场', aliases: ['篮球场','网球场'], category: '文体活动', region: 'south', position: at(857, 1184), footprint: [10, 1.8], labelHeight: 2,
    description: '太阳湖东侧，成排的球场到了傍晚格外好认。有人练投篮，有人在场边等下一局。广场西侧还办过志愿植树活动，小学生和大学里的老师一起给树苗培土、浇水。运动之外，这里也留下过一个春天的纪念。', modelStatus: '地图广场位置参考 · 铺地、设施与植物为设计示意', references: campusMapReference,
  },
  {
    id: 'innovation', name: '创新创业中心', category: '创新创业', region: 'south', position: at(944, 1307), footprint: [4, 4], model: 'service', labelHeight: 6,
    description: '地图把创新创业中心标在南校区教学和生活街区之间。一份课堂作业若想继续做成项目，往往还得找伙伴、试方案、听反馈。带着点子来之前，可以先查学校当期的项目通知和咨询地点。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'keda-restaurant', name: '科大食府', category: '生活服务', region: 'south', position: at(915, 1319), footprint: [5, 4], model: 'dining', labelHeight: 5,
    description: '在老校园图上，科大食府和创新创业中心离得很近。它有自己的名字，和一粟轩、二至坊这些按生活区找的学生食堂不同。若想照着老同学的推荐来聚餐，先确认店名是否沿用至今。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'law', name: '法学楼', category: '地图参考建模', region: 'south', position: at(864, 1080), footprint: [6, 3], model: 'courtyard', labelHeight: 7,
    description: '太阳湖附近的“法学楼”是老图上的楼名。如今法学与公共管理学院公布的联系地址在立言楼。走访校园时，这两处可以连起来看。若是约了老师见面，记得把楼座也问清楚。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'surveying', name: '测绘楼', category: '地图参考建模', region: 'south', position: at(989, 1067), footprint: [8, 4], model: 'courtyard', labelHeight: 7,
    description: '第三田径场往西，旧图上能找到测绘楼。试着把眼前的路口、跑道和楼角一一对应到地图上，你就在做一次简单的实地辨认。至于距离和方向怎样才能量得更准，那正是测绘要回答的问题。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'faculty-west', name: '西侧教工住宅区', category: '地图参考组群', region: 'north', position: at(301, 875), footprint: [20, 21], labelHeight: 6,
    description: '第二田径场以南，运动区和住宅区在这里相接。沿着公共道路回望，跑道是最容易认出的参照物。走进生活区一侧，记得把球场上的欢呼声留在身后。', modelStatus: '地图组群参考 · 苑区边界、楼号与外观待核实', references: campusMapReference,
  },
  {
    id: 'faculty-southwest', name: '西南教工住宅组群', category: '地图参考组群', region: 'south', position: at(750, 1509), footprint: [13, 22], labelHeight: 6,
    description: '沿着校园西南侧走，南苑外围还有几组住宅。这里的楼间路多是为了方便居民出入。想继续逛校园，可以顺着外侧道路往东，慢慢走回南门方向。', modelStatus: '地图住宅范围参考 · 单栋位置、层数与编号待核实', references: campusMapReference,
  },
  {
    id: 'faculty-south-edge', name: '南侧教工住宅', category: '地图参考组群', region: 'south', position: at(675, 1652), footprint: [13, 11], labelHeight: 6,
    description: '校园图的南缘，有一排靠近外围道路的住宅。把视角拉远，就能看出它与南苑和南门广场的相对位置。这里适合用来辨认校园的南边界，请勿穿行居民院落。', modelStatus: '地图组群参考 · 单栋尺度、现状与立面待核实', references: campusMapReference,
  },
  {
    id:'lake-crossing', name:'月湖北侧步桥', category:'湖畔步行', region:'lake', aliases:['月湖北侧步行桥','廊桥'], position:at(972,850.5), footprint:[8.2,8.8], labelHeight:2,
    description:'沿月湖北岸走进廊桥，抬头能看见青绿色彩梁和一层层斜向屋脊的椽子。脚下的红色边线一直通向对岸。走累了，可以在两侧的长凳上坐一会儿，隔着廊柱看湖水在阳光下变换颜色。', modelStatus:'实拍廊内参考 · 外檐、桥底与尺度为估算',
  },
  {
    id:'office2', name:'第二办公楼', category:'行政办公', region:'north', position:at(475,807), footprint:[7,3], model:'service',
    description:'第二办公楼的标记在樱花园东南方向，和学术交流中心相距不远。看老校图时，可以把这两处连起来认。今天到学校办事，还要以具体部门公布的地址为准。', modelStatus:mapOnly, references:campusMapReference,
  },
  {
    id:'office1', name:'第一办公楼', category:'行政办公', region:'south', position:at(917,1239), footprint:[5,2],
    description:'第四教学楼西南侧有一处旧办公楼标记。它的位置和月湖边的立德楼不同。收到办事通知时，除了记下房间号，也别漏看前面的楼名，免得多走一段路。', modelStatus:mapOnly, references:campusMapReference,
  },
  {
    id:'west', name:'西门', category:'出入口', region:'south', position:at(893,1288), footprint:[5,4],
    description:'从南校区向西走，地图在靠近赤马路的一侧标出了西门。学校的出入管理报道中也提到过这处校门。如果约朋友在校门口碰面，先说清是西门还是南门，再确认当天的通行安排。', modelStatus:'公开地图与索引图路口比对 · 不模拟门楼',
  },
  {
    id:'small-north', name:'小北门', category:'出入口', region:'north', position:at(447,354), footprint:[4,4],
    description:'七区东侧的道路往北延伸，地图在尽头标了“小北门”。它和有老门塔的北门是两个位置。按这个名字约人时，最好再附一个附近的地标，出行前也要确认能否通行。', modelStatus:'公开地图辅助定位 · 不模拟门楼',
  },
  {
    id:'satellite', name:'遥感卫星地面站', aliases:['卫星雷达','雷达站','天线'], category:'科研设施', region:'lake',
    position:at(740,820), footprint:[5,5], labelHeight:6.6,
    description:'从桃花园的小路往里走，树梢上方露出一面朝天空倾斜的白色天线。换个方向看，圆盘渐渐收成一弯浅弧，背后撑起反射面的金属骨架也就看清了。',
    modelStatus:'实拍外观 · 天线朝向和尺寸为估算',
  },
  {
    id:'chem-shops', name:'锦熙楼', aliases:['化学楼旁商铺'], category:'商业服务', region:'north',
    position:at(650,543), footprint:[10,5], labelHeight:3.7,
    description:'化学楼东边，道路在水边拐了个弯。锦熙楼的白墙上嵌着一排排深色长窗，走近些，才看见木色招牌下的玻璃门、楼侧的室外台阶，还有沿街的小店。',
    modelStatus:'两处实拍立面 · 楼间距、背面和进深为估算',
  },
  {
    id:'peach-garden', name:'桃花园', category:'校园花木', region:'lake', overview:true,
    position:at(734,834), footprint:[14,16], labelHeight:2,
    description:'春天到桃花园，沿着花树之间留出的空隙走几步，就能看见一面白色天线从枝头探出来。近处是浅浅深深的粉色花簇，远处是遥感卫星地面站弯成弧线的轮廓。要找园子，先认出这面天线就容易了。',
    modelStatus:'园名依据现场补充 · 春季花色和种植范围为示意',
  },
]
