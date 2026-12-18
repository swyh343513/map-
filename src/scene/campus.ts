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
    description: '月湖环绕立德楼东侧与南侧，向东经广场通往江南大道。',
    modelStatus: '地图相对布局 · 湖岸与桥位待测绘校准',
    references: materialPhoto('湖岸参考照片', '2021-03/1c41891fb5ba4543ad92290326a00b07.jpg'),
  },
  {
    id: 'pavilion', aliases: ['含虚阁'], name: '涵虚阁', category: '明湖景观', region: 'north', position: at(566, 659), footprint: [4.6, 2.4], labelHeight: 2.8,
    description: '明湖岛上的亭廊，北接折桥。岛岸和桥位参考公开地图，亭廊细部参考校方照片。',
    modelStatus: '官网照片参考 · 位置、朝向及尺寸待现场校准',
    references: materialPhoto('官网湖岸照片', '2021-03/1c41891fb5ba4543ad92290326a00b07.jpg'),
  },
  {
    id: 'lide', aliases: ['综合办公楼'], name: '立德楼', category: '照片参考建模', region: 'lake', position: at(886, 935), footprint: [15, 5.8], model: 'lide', labelHeight: 9.2, overview: true,
    description: '依据官网照片制作红砖窗格、蓝灰色坡屋顶、侧翼和多层连廊，结合地图校正到月湖内湾。',
    modelStatus: inferred,
    references: officialPhoto('立德楼实景 · 2018年目录照片', 'content/2018-06/af27f8b1d7054718be545c05077e1441.jpg'),
  },
  {
    id: 'ligong', aliases: ['工科楼'], name: '立功楼', category: '照片参考建模', region: 'lake', position: at(814, 910), footprint: [9, 7], model: 'ligong', labelHeight: 8.2,
    description: '红砖主楼配以浅色水平腰线、山墙形门厅、两侧装饰格栅和入口宽台阶。', modelStatus: inferred,
    references: officialPhoto('立功楼实景 · 2018年目录照片', 'content/2018-06/9346d3cf992c4600b4da6ff5500b6b06.jpg'),
  },
  {
    id: 'liyan', aliases: ['文科楼'], name: '立言楼', category: '照片参考建模', region: 'lake', position: at(814, 859), footprint: [9, 7], model: 'liyan', labelHeight: 8.4,
    description: '补充中央山墙玻璃窗、竖向装饰格栅、内凹门厅和宽台阶，与立功楼、立德楼形成湖畔建筑组群。', modelStatus: inferred,
    references: officialPhoto('立言楼实景 · 2018年目录照片', 'content/2018-06/79ea1743b2a74f11b4ca3c90c7fd4b26.jpg'),
  },
  {
    id: 'teaching8', aliases: ['8教', '八教'], name: '第八教学楼', category: '照片参考建模', region: 'north', position: at(616, 749), footprint: [12, 6], model: 'teaching8', labelHeight: 7.5,
    description: '依据官网正立面照片制作两翼凹廊、中央蓝色玻璃幕墙和透空屋顶构架，位置按平面图调整到知行楼南侧。', modelStatus: inferred,
    references: officialPhoto('第八教学楼正立面 · 2013年目录照片', 'content/2013-06/1a8e6e1997634610b69f2cf558c09614.jpg'),
  },
  {
    id: 'library', aliases: ['图书馆', '南图'], name: '南区图书馆', category: '历史照片参考', region: 'south', position: at(977, 1452), footprint: [10.8, 11.6], model: 'library', labelHeight: 6.2, overview: true,
    description: '依据官网“南区图书馆”历史条目制作独立模型，呈现中轴塔冠、两翼窗列、门廊和前庭，按地图放置在南部图书馆区域。',
    modelStatus: '历史照片参考 · 当前用途、精确位置及背面待核实',
    references: officialPhoto('官网“南区图书馆”条目 · 2013年目录照片', 'content/2013-06/a09149c5053043809e265d736ac05f93.jpg'),
  },
  {
    id: 'east', aliases: ['东大门'], name: '东门', category: '照片参考建模', region: 'lake', position: at(1237, 864), footprint: [4, 8], model: 'eastGate', bearing: Math.PI/2, labelHeight: 4, overview: true,
    description: '校内广场两侧道路向东接江南大道。门区范围按平面图表示，字母景观位置待核。',
    modelStatus: '字母景观照片参考 · 草坡尺度与入口设施待核实',
    references: materialPhoto('东门 HNUST 字母景观', '2021-06/a9abb94c13234f69880ed35ac506ac90.jpg'),
  },
  {
    id: 'garden', name: '湖畔花园', category: '景观示意', region: 'lake', position: at(956, 903), footprint: [10, 6], labelHeight: 1,
    description: '月湖内湾的花坛、休憩坐凳与步道，植物与小品依据整体视觉风格配置。', modelStatus: '地图景观区域参考 · 植物配置为设计示意',
  },
  {
    id: 'north-library', aliases: ['第二图书馆', '北图'], name: '北区图书馆', category: '照片参考建模', region: 'north', position: at(416, 634), footprint: [8, 6.8], model: 'northLibrary', labelHeight: 5.4, overview: true,
    description: '参考官网“北图”照片补充白色两翼、连续阅览窗、红石门厅与宽台阶。', modelStatus: inferred,
    references: materialPhoto('北图', '2019-03/329fdc25d0f44eadb82401cc6dc323ae.jpg'),
  },
  {
    id: 'teaching9', aliases: ['9教', '九教'], name: '第九教学楼', category: '照片参考建模', region: 'north', position: at(535, 770), footprint: [9, 3.6], model: 'teaching9', labelHeight: 5.6, overview: true,
    description: '参考官网照片补充白色柱框、横向连续窗、入口雨棚和屋顶透空构架，连接北区主路。', modelStatus: inferred,
    references: materialPhoto('第九教学楼', '2019-03/b737b01f46fc4ff4b8375f151a059ebf.jpg'),
  },
  {
    id: 'teaching10', aliases: ['10教', '十教'], name: '第十教学楼', category: '地图参考建模', region: 'north', position: at(500, 575), footprint: [13, 4], model: 'courtyard', labelHeight: 7,
    description: '依据平面图补充第十教学楼及周边教学街区，呈现院落、连廊与入口广场。', modelStatus: mapOnly,
  },
  {
    id: 'zhixing', name: '知行楼', category: '地图参考建模', region: 'north', position: at(700, 706), footprint: [13, 8], model: 'courtyard', labelHeight: 7, overview: true,
    description: '明湖以东，敏行楼北侧。鸟瞰图可见相邻建筑群，单体边界待核。', modelStatus: mapOnly,
  },
  {
    id: 'minxing', name: '敏行楼', category: '地图参考建模', region: 'north', position: at(702, 754), footprint: [9, 5], model: 'courtyard', labelHeight: 7,
    description: '知行楼以南，八教东侧。建筑群采用示意体量。', modelStatus: mapOnly,
  },
  {
    id: 'chemistry', name: '化学楼', category: '照片参考建模', region: 'north', position: at(558, 539), footprint: [6, 3], model: 'chemistry', labelHeight: 8,
    description: '参考官网照片补充浅色实验楼、中央弧面玻璃窗、立柱与红褐色入口雨棚。', modelStatus: inferred,
    references: materialPhoto('化学楼', '2019-03/f7d7959e99bd4c7088d29a7a66beceb4.jpg'),
  },
  {
    id: 'chemical', name: '化工楼', category: '照片参考建模', region: 'north', position: at(578, 575), footprint: [5, 3], model: 'chemical', labelHeight: 8,
    description: '参考官网照片补充弧形窗带、浅米色立面、竖向楼梯间与椭圆形入口雨棚。', modelStatus: inferred,
    references: materialPhoto('化工楼', '2019-03/06bc71aecace43089d5e5f5ffc0efe3d.jpg'),
  },
  {
    id: 'art-north', name: '迟越君美术楼', category: '照片参考建模', region: 'north', position: at(450, 541), footprint: [9, 4], model: 'art', labelHeight: 7,
    description: '参考官网照片补充暖米色楼翼、玻璃入口和屋顶的开放式横梁。', modelStatus: inferred,
    references: materialPhoto('迟越君美术楼', '2019-03/85e633ae0da94f9a8f434b170f848ca9.jpg'),
  },
  {
    id: 'minghu', name: '明湖', category: '地图参考景观', region: 'north', position: at(561, 663), footprint: [20, 21], labelHeight: 1, overview: true,
    description: '依据校园平面图补充北部明湖水域和沿岸步道，串联教学街区与生物园。', modelStatus: '地图水域轮廓参考 · 水岸尺度与植物待实景校准',
  },
  {
    id: 'biology', aliases: ['植物园'], name: '生物园', category: '地图参考景观', region: 'north', position: at(644, 479), footprint: [21, 13], labelHeight: 4,
    description: '依据地图补充北部林地和弯曲游园步道，保留与八区宿舍的空间关系。', modelStatus: '地图景观范围参考 · 地形与植物为设计示意',
  },
  {
    id: 'cherry', name: '樱花园', category: '照片参考景观', region: 'north', position: at(425, 744), footprint: [22, 15], labelHeight: 2,
    description: '参考官网樱花园照片补充粉白花树、林间步道和小水面，保留地图中的西部园林位置。',
    modelStatus: '花色与树冠参考实景 · 株数、树位与花期为示意',
    references: materialPhoto('樱花园', '2021-03/80a3716a90f947a598755fe05a7d78b0.jpg', true),
  },
  {
    id: 'north-field', name: '第一田径场', category: '照片参考运动场', region: 'north', position: at(512, 448), footprint: [14.6, 23.4], labelHeight: 1, overview: true,
    description: '依据地图与官网“北田”照片补充环形跑道、足球场、分道线、球门和西侧阶梯看台。', modelStatus: '照片与地图参考 · 跑道比例、看台细节待测绘校准',
    references: materialPhoto('北田', '2019-03/c3b8ca42ed8f46b1937d92bf480bef2a.jpg'),
  },
  {
    id: 'west-field', name: '第二田径场', category: '地图参考运动场', region: 'north', position: at(339, 723), footprint: [13.6, 22.8], labelHeight: 1,
    description: '依据校园索引图补充西部跑道、草坪球场和周边篮球场区。', modelStatus: '地图场地定位 · 跑道材质与设施为示意',
  },
  {
    id: 'north-gym', name: '第一体育馆', category: '照片参考建模', region: 'north', position: at(579, 461), footprint: [6, 7], model: 'gym', labelHeight: 7,
    description: '参考官网“北体”照片补充浅色大厅、双竖向入口构件、玻璃窗与宽台阶。', modelStatus: inferred,
    references: materialPhoto('北体', '2019-03/8126af87dd3d4cb79350c132df86e4dc.jpg'),
  },
  {
    id: 'north', aliases: ['北大门'], name: '北门', category: '照片参考建模', region: 'north', position: at(640, 907), footprint: [11, 4], model: 'northGate', labelHeight: 9, overview: true,
    description: '参考官网历史照片制作右高左低双塔、拱门和“湘潭师范学院”旧铭文，连接北部校园和南行主路。', modelStatus: '历史照片参考 · 现状、塔高和附属设施待核实',
    references: materialPhoto('北门', '2021-06/d82d971feee74681a0f4ea0089501dd7.jpg'),
  },
  {
    id: 'dorm7', name: '七区生活区', category: '宿舍组群', region: 'north', position: at(359, 397), footprint: [31, 25], labelHeight: 7,
    description: '按照地图补充成排宿舍与楼间步道，使用带窗格、楼层腰线和入口雨棚的重复建筑组件。', modelStatus: '地图组群布局 · 单栋编号、立面与层数待逐栋核实',
  },
  {
    id: 'dorm8', name: '八区生活区', category: '宿舍组群', region: 'north', position: at(821, 592), footprint: [41, 50], labelHeight: 7, overview: true,
    description: '补充沿校园东北侧展开的宿舍组群、生活道路与楼间绿地。', modelStatus: '地图组群布局 · 单栋立面参考同校宿舍，待逐栋核实',
    references: materialPhoto('同校六区宿舍立面参考', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm6', name: '六区生活区', category: '照片参考组群', region: 'north', position: at(350, 605), footprint: [18, 17], labelHeight: 7,
    description: '第二田径场以北，邻近六和堂。2015 年索引图分区编号与现用地图有差异。', modelStatus: '照片与地图组群参考 · 单栋编号和背面待核实',
    references: materialPhoto('六区宿舍', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm5', name: '五区生活区', category: '地图参考组群', region: 'north', position: at(248, 732), footprint: [13, 21], labelHeight: 6,
    description: '第二田径场西侧，邻近五味苑。2015 年索引图分区编号与现用地图有差异。', modelStatus: '地图组群布局 · 层数、立面与编号待核实',
  },
  {
    id: 'teaching5', aliases: ['5教', '五教'], name: '第五教学楼', category: '地图参考建模', region: 'south', position: at(1043, 1005), footprint: [9, 7], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充月湖南岸、第四生活区西侧的教学建筑与入口场地。', modelStatus: mapOnly,
  },
  {
    id: 'teaching4', aliases: ['4教', '四教'], name: '第四教学楼', category: '地图参考建模', region: 'south', position: at(960, 1210), footprint: [12.5, 7], model: 'courtyard', labelHeight: 7,
    description: '依据校园地图补充南部教学楼，连接体育馆、信息楼与音乐厅方向。', modelStatus: mapOnly,
  },
  {
    id: 'teaching3', aliases: ['3教', '三教'], name: '第三教学楼', category: '照片参考建模', region: 'south', position: at(1035, 1346), footprint: [8, 5.6], model: 'teaching3', labelHeight: 11, overview: true,
    description: '参考官网“三教”照片补充暖色高层塔楼、竖向蓝绿玻璃窗带、低层侧翼和入口柱廊。', modelStatus: inferred,
    references: materialPhoto('三教', '2019-03/e7c899966ede4ee297146dd46643c912.jpg'),
  },
  {
    id: 'teaching2', aliases: ['2教', '二教'], name: '第二教学楼', category: '地图参考建模', region: 'south', position: at(920, 1480), footprint: [8, 6.5], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充图书馆西侧教学楼与步行入口，形体采用开敞内院和侧向楼翼。', modelStatus: mapOnly,
  },
  {
    id: 'teaching1', aliases: ['1教', '一教'], name: '第一教学楼', category: '地图参考建模', region: 'south', position: at(1033, 1480), footprint: [8, 6.5], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充南部图书馆东侧教学建筑及通往一区的校园步道。', modelStatus: mapOnly,
  },
  {
    id: 'south-field', name: '第三田径场', category: '地图参考运动场', region: 'south', position: at(1115, 1080), footprint: [13, 20], labelHeight: 1, overview: true,
    description: '依据地图补充南部跑道、足球场、看台与球场区，连接第三体育馆与第五教学楼。', modelStatus: '地图定位 · 场地材质和设施细节为示意',
  },
  {
    id: 'gym3', name: '第三体育馆', category: '照片参考建模', region: 'south', position: at(1039, 1120), footprint: [6, 3.8], model: 'gym', labelHeight: 7,
    description: '第五教学楼以南、游泳池以北。馆号采用公开地图标注，待校方确认。', modelStatus: inferred,
    references: materialPhoto('第三体育馆', '2019-03/ad92414d9d3b4dba9611e0f74d417071.jpg'),
  },
  {
    id: 'gym2', name: '第二体育馆', category: '地图参考建模', region: 'south', position: at(836, 1258), footprint: [10, 2.6], model: 'hall', labelHeight: 7,
    description: '南部运动区西侧，篮球场、网球场以南。2015 年图中馆名与公开地图有差异。', modelStatus: mapOnly,
  },
  {
    id: 'music', name: '黎锦晖音乐厅', category: '全景参考建模', region: 'south', position: at(1027, 1601), footprint: [4, 4], model: 'music', labelHeight: 8,
    description: '参考官网全景补充悬挑浅色楼翼、红色窗带、深凹玻璃门厅、黑色雨棚与入口大台阶。', modelStatus: '全景外观参考 · 现有落点、侧背面与高度待校准',
  },
  {
    id: 'information', name: '信息楼', category: '地图参考建模', region: 'south', position: at(925, 1122), footprint: [10, 3], model: 'art', labelHeight: 7,
    description: '依据地图补充南部校园主路西侧的信息楼与入口院落。', modelStatus: mapOnly,
  },
  {
    id: 'dorm4', name: '四区生活区', category: '照片参考组群', region: 'south', position: at(1109, 968), footprint: [17, 18], labelHeight: 7,
    description: '参考官网四区宿舍照片补充浅色外墙、开放阳台、窗格和楼间生活步道。', modelStatus: '照片与地图组群参考 · 单栋编号和背面待核实',
    references: materialPhoto('四区宿舍', '2019-03/dbf47d5f290b4716bfe894085309134e.jpg'),
  },
  {
    id: 'dorm3', name: '三区生活区', category: '地图参考组群', region: 'south', position: at(1108, 1250), footprint: [16, 19], labelHeight: 7,
    description: '依据地图补充南部东侧生活建筑、楼间绿地和公共步道。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'dorm2', name: '二区生活区', category: '地图参考组群', region: 'south', position: at(1106, 1333), footprint: [13, 16], labelHeight: 7,
    description: '依据地图补充校园东南侧沿路展开的宿舍楼群与楼间步道。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'dorm1', name: '一区生活区', category: '地图参考组群', region: 'south', position: at(1080, 1533), footprint: [19, 21], labelHeight: 7,
    description: '依据地图补充校园东南侧宿舍、生活服务建筑和步行通道。', modelStatus: '地图组群布局 · 单栋立面、层数与编号待核实',
  },
  {
    id: 'south', aliases: ['南大门'], name: '南门', category: '照片参考建模', region: 'south', position: at(977, 1627), footprint: [15, 6], model: 'southGate', labelHeight: 4, overview: true,
    description: '参考官网南门广场照片补充校名景墙、入口广场及通向图书馆的南北向林荫轴线。', modelStatus: '照片与地图参考 · 景墙文字、设施与现状待校准',
    references: materialPhoto('南门广场', '2021-06/e831f41139f841d687edb40f1cc7288a.png'),
  },
  {
    id: 'faculty', name: '教工住宅区', category: '地图参考组群', region: 'north', position: at(502, 881), footprint: [49, 20], labelHeight: 6,
    description: '依据地图补充北门西侧的教工住宅、生活道路和楼间绿地。', modelStatus: '地图组群参考 · 单栋层数、编号与外立面待核实',
  },
  {
    id: 'foreign', name: '外语楼', category: '地图参考建模', region: 'north', position: at(416, 431), footprint: [10, 5], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充第一田径场西侧外语教学组群、内院与入口步道。', modelStatus: mapOnly,
  },
  {
    id: 'physics', name: '物理楼', category: '地图参考建模', region: 'north', position: at(552, 608), footprint: [8, 3], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充明湖北侧教学组群，保留与化学楼、化工楼的相对方位。', modelStatus: mapOnly,
  },
  {
    id: 'lizhi', aliases: ['理科楼'], name: '立志楼', category: '全景参考建模', region: 'lake', position: at(856, 817), footprint: [15, 5], model: 'lizhi', labelHeight: 8, overview: true,
    description: '参考官网两处立志楼全景，制作红砖教学楼、弧形入口雨棚、钢构支撑、内凹玻璃门厅和宽台阶。位置参照旧图理科楼与月湖北岸。',
    modelStatus: '全景正面参考 · 地图相对定位，进深与侧背面待校准',
  },
  {
    id: 'hainiu', name: '海牛楼', category: '全景参考建模', region: 'south', position: at(718, 1072), footprint: [6, 3], model: 'research', labelHeight: 6, overview: true,
    description: '参考机电工程学院海牛楼全景，补充灰砖研究厂房、高挑实验大厅、浅色卷帘大门、水平高窗和低层侧翼。',
    modelStatus: '全景外观参考 · H5区域相对定位，尺寸与周边设施待校准',
  },
  {
    id: 'mechanical', aliases: ['雕塑楼','机械楼'], name: '雕塑楼（旧图）', category: '地图参考建模', region: 'south', position: at(773, 1050), footprint: [4, 9], model: 'courtyard', labelHeight: 7,
    description: '2015 年索引图在太阳湖东北侧标注雕塑楼，当前使用单位待核。', modelStatus: mapOnly,
  },
  {
    id: 'civil', name: '土木楼', category: '地图参考建模', region: 'south', position: at(989, 1021), footprint: [8, 7], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图G8区域补充月湖南侧土木教学建筑，官网全景目录可继续查看土木学院校史馆等室内场景。', modelStatus: mapOnly,
  },
  {
    id: 'engineering', name: '工程训练中心', category: '地图参考建模', region: 'south', position: at(814, 1056), footprint: [9, 4], model: 'research', labelHeight: 6,
    description: '依据校园索引图H6区域补充工程实训场地、厂房式大厅和教学侧翼。', modelStatus: mapOnly,
  },
  {
    id: 'wind', name: '风工程实验中心', category: '地图参考建模', region: 'south', position: at(726, 1045), footprint: [7, 3], model: 'research', labelHeight: 6,
    description: '依据校园索引图H5区域补充实验厂房与服务道路。官网另提供风力发电创新研究院全景，具体建筑对应关系待核对。', modelStatus: mapOnly,
  },
  {
    id: 'collaborative', name: '协同创新中心', category: '地图参考建模', region: 'south', position: at(863, 1106), footprint: [7, 6], model: 'art', labelHeight: 7,
    description: '依据校园索引图H6区域补充科研教学建筑、入口连廊与院前绿地。', modelStatus: mapOnly,
  },
  {
    id: 'math', name: '数学楼', category: '地图参考建模', region: 'north', position: at(378, 516), footprint: [8, 3], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图B2区域补充数学教学组群。详情连接官网数学与计算科学学院全景。', modelStatus: mapOnly,
  },
  {
    id: 'biology-building', aliases: ['生命科学楼'], name: '生物楼', category: '地图参考建模', region: 'north', position: at(607, 694), footprint: [9, 2], model: 'courtyard', labelHeight: 7,
    description: '明湖东南岸，位于八教以北。', modelStatus: mapOnly,
  },
  {
    id: 'materials', name: '材料学院教学区', category: '全景地点参考', region: 'north', position: at(376, 545), footprint: [7, 3], model: 'courtyard', labelHeight: 7,
    description: '补充北部教学街区。官网全景提供学院西大门与室内场景，建筑落点和完整外形继续核对。', modelStatus: '全景确认学院场景 · 建筑形体与落点为示意，待校准',
  },
  {
    id: 'dining7', name: '七星阁 · 七区食堂', category: '生活服务', region: 'north', position: at(288, 386), footprint: [4, 8], model: 'dining', labelHeight: 5,
    description: '依据校园索引图A1区域补充七区餐厅、入口雨棚与步行广场，连接七区宿舍。', modelStatus: '地图食堂位置参考 · 立面与尺度待逐处核实',
  },
  {
    id: 'dining6', name: '六和堂 · 六区食堂', category: '生活服务', region: 'north', position: at(319, 600), footprint: [5, 3.6], model: 'dining', labelHeight: 5,
    description: '补充六区生活服务建筑。官网六和堂全景提供餐厅内部参考，外立面使用可替换的食堂组件。', modelStatus: '全景可查看室内 · 地图位置参考，外观为示意',
  },
  {
    id: 'dining5', name: '五味苑 · 五区食堂', category: '生活服务', region: 'north', position: at(210, 703), footprint: [6, 5], model: 'dining', labelHeight: 5,
    description: '依据校园索引图D0区域补充五区食堂与步行入口，连接西部生活区与运动场。', modelStatus: '地图相对定位 · 外立面与尺寸待校准',
  },
  {
    id: 'dining8', name: '八珍楼 · 八区食堂', category: '全景参考建模', region: 'north', position: at(721, 494), footprint: [6, 8], model: 'dining8', labelHeight: 5, overview: true,
    description: '参考官网八珍楼外景，制作弧形浅色立面、红褐色基座、竖向窗框、玻璃门厅及入口装饰屏。',
    modelStatus: '全景入口外观参考 · 地图B5定位，侧背面与尺寸待核实',
  },
  {
    id: 'dining2', name: '二至坊 · 二区食堂', category: '生活服务', region: 'south', position: at(1098, 1244), footprint: [7, 4], model: 'dining', labelHeight: 5,
    description: '依据校园索引图I9食堂区补充餐厅和入口，官网全景提供二至坊大门与内景。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining3', name: '三白馆 · 三区食堂', category: '生活服务', region: 'south', position: at(1107, 1210), footprint: [8, 4], model: 'dining', labelHeight: 5,
    description: '补充南部食堂服务区，连接教学街区与宿舍。详情可继续查看官网三白馆大门和餐厅内景。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining1', name: '一粟轩 · 一区食堂', category: '生活服务', region: 'south', position: at(1111, 1486), footprint: [4, 3], model: 'dining', labelHeight: 5,
    description: '依据校园索引图L9区域补充一区餐厅、门前步道及周边生活服务空间。', modelStatus: '地图相对定位 · 外立面、宿舍编号与尺寸待校准',
  },
  {
    id: 'pool', name: '游泳池', category: '全景参考运动场', region: 'south', position: at(1033, 1155), footprint: [3, 5.6], model: 'pool', labelHeight: 3,
    description: '参考官网游泳池全景，补充露天泳池、分泳道水线、池边铺地、阶梯座席及钢架遮阳棚。', modelStatus: '全景设施外观参考 · I8区域相对定位，池长与看台尺度待校准',
  },
  {
    id: 'sunlake', name: '太阳湖', category: '全景参考景观', region: 'south', position: at(766, 1120), footprint: [16, 18], labelHeight: 1, overview: true,
    description: '依据校园索引图南北连接处水面与官网太阳湖全景，补充实验区旁的湖水、岸线与树荫步道。', modelStatus: '地图轮廓与全景环境参考 · 水岸尺度及现状待校准',
  },
  {
    id: 'crown', name: '冠亭', category: '全景参考景观', region: 'lake', position: at(1004, 912), footprint: [4, 4], labelHeight: 4,
    description: '补充月湖东侧休憩亭与沿水木栈道，连接环湖步道。官网全景可查看亭旁步道与桥梁环境。', modelStatus: '全景环境与地图F8区域参考 · 亭体屋顶、栈道走向与尺度待校准',
  },
  {
    id: 'moon-bridge', name: '月湖桥', category: '湖畔步行', region: 'lake', position: at(957, 966), footprint: [8, 9], labelHeight: 3,
    description: '连接月湖南北岸的石拱步桥，补充拱洞、栏杆与桥面。详情可查看官网桥上、桥下全景。', modelStatus: '全景桥型参考 · 桥位、朝向与跨径待校准',
  },
  {
    id: 'plum', name: '梅花园', category: '全景参考园林', region: 'south', position: at(866, 1022), footprint: [5, 2], labelHeight: 2,
    description: '依据校园索引图G6—G7梅花园条目，在月湖南侧补充开花植物、林下步道和休憩座席，详情连接官网梅花园全景。', modelStatus: '地图区域与全景花木参考 · 密集区域落点调整，树位、品种与花期为示意',
  },
  {
    id: 'azalea', name: '杜鹃园', category: '地图参考园林', region: 'north', position: at(619, 542), footprint: [7, 4], labelHeight: 1,
    description: '明湖东北侧的园林区域，具体园界待核。', modelStatus: '地图园林区域参考 · 植物配置为设计示意',
  },
  {
    id: 'pomegranate', name: '石榴园', category: '全景参考园林', region: 'south', position: at(853, 1128), footprint: [6, 3], labelHeight: 2,
    description: '依据校园索引图H6区域与官网石榴园全景，补充教学建筑间的花木、林下步道与坐凳。', modelStatus: '地图区域与全景参考 · 树位、株数与范围待校准',
  },
  {
    id: 'faculty-south', name: '南苑教工住宅区', category: '地图参考组群', region: 'south', position: at(850, 1508), footprint: [20, 40], labelHeight: 6,
    description: '依据校园索引图K6—M7区域与官网全校鸟瞰图，补充南门西侧的教工住宅组群及生活步道。', modelStatus: '地图组群布局 · 单栋编号、立面、现状与层数待核实',
  },
  {
    id: 'hospital-north', name: '北医院', category: '校园医疗', region: 'north', position: at(268, 860), footprint: [3.5, 3], model: 'hospital', labelHeight: 6,
    description: '按索引图 E1 区域的北校区医院定位，入口和院落待核。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'hospital-south', name: '南医院', category: '校园医疗', region: 'south', position: at(874, 1364), footprint: [5, 4], model: 'hospital', labelHeight: 6,
    description: '按索引图 K8 条目补充南校区医院，院落范围待核。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'training', name: '培训楼', category: '教学服务', region: 'north', position: at(255, 805), footprint: [6, 3], model: 'service', labelHeight: 6,
    description: '按校园索引图E0区域补充西侧培训建筑、入口柱廊和楼前步道。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'guesthouse', name: '招待所', category: '校园接待', region: 'north', position: at(915, 1427), footprint: [7, 4], model: 'exchange', labelHeight: 6,
    description: '依据校园索引图F1区域补充校园接待建筑和入口连廊，衔接西侧教工住宅片区。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'campus-restaurant', aliases: ['教工餐厅'], name: '北校区教工餐厅', category: '生活服务', region: 'north', position: at(422, 846), footprint: [7, 4], model: 'dining', labelHeight: 5,
    description: '北部教工住宅区的餐饮设施，2015 年图示为教工餐厅。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'staff-activity', name: '教工活动中心', category: '校园活动', region: 'north', position: at(440, 760), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图F3区域补充教工活动建筑、玻璃入口与休憩廊架，连接住宅和教学街区。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-north', name: '北幼儿园', category: '校园配套', region: 'north', position: at(508, 929), footprint: [4, 3], model: 'kindergarten', labelHeight: 4,
    description: '依据校园索引图F3条目补充住宅配套幼儿园、低层院落和入口雨棚，两处园所名称与建筑对应关系继续核对。', modelStatus: '地图条目确认 · 当前落点与外观为示意，待校准', references: campusMapReference,
  },
  {
    id: 'dance', name: '舞蹈馆', category: '文体场馆', region: 'north', position: at(579, 395), footprint: [5, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图A4区域补充第一体育馆北侧的文体建筑及入口广场。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'exchange', name: '学术交流中心', category: '学术交流', region: 'south', position: at(476, 774), footprint: [6, 4], model: 'exchange', labelHeight: 7,
    description: '依据校园索引图K6区域补充图书馆西北侧的学术交流建筑、双翼客房与柱廊门厅。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'club', name: '俱乐部', category: '校园活动', region: 'south', position: at(921, 1360), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图K7区域补充俱乐部建筑和小型院前广场。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'student-activity', name: '学生活动中心', category: '校园活动', region: 'south', position: at(1088, 1580), footprint: [7, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图M8区域补充南部学生活动建筑及通往南门的步行联系。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-south', name: '南幼儿园', category: '校园配套', region: 'south', position: at(807, 1560), footprint: [6, 3], model: 'kindergarten', labelHeight: 4,
    description: '依据校园索引图M6条目补充南部住宅配套园所，包含低层双翼、入口雨棚和围合小院。', modelStatus: '地图条目确认 · 园所对应位置与现状待校准', references: campusMapReference,
  },
  {
    id: 'sports-culture', name: '体育文化休闲广场', aliases: ['篮球场','网球场'], category: '文体活动', region: 'south', position: at(857, 1184), footprint: [10, 1.8], labelHeight: 2,
    description: '太阳湖东侧室外运动区，场地分布参照鸟瞰图。', modelStatus: '地图广场位置参考 · 铺地、设施与植物为设计示意', references: campusMapReference,
  },
  {
    id: 'innovation', name: '创新创业中心', category: '创新创业', region: 'south', position: at(944, 1307), footprint: [4, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图J7区域补充校园创新创业服务建筑，连接南部教学街区。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'keda-restaurant', name: '科大食府', category: '生活服务', region: 'south', position: at(915, 1319), footprint: [5, 4], model: 'dining', labelHeight: 5,
    description: '依据校园索引图J7条目补充餐饮服务建筑与步行入口。密集区域的相对落点作间距调整。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'law', name: '法学楼', category: '地图参考建模', region: 'south', position: at(864, 1080), footprint: [6, 3], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图H7条目补充南部教学建筑，衔接工程训练区和信息楼。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'surveying', name: '测绘楼', category: '地图参考建模', region: 'south', position: at(989, 1067), footprint: [8, 4], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图H8区域补充第三田径场西侧的测绘教学建筑。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'faculty-west', name: '西侧教工住宅区', category: '地图参考组群', region: 'north', position: at(301, 875), footprint: [20, 21], labelHeight: 6,
    description: '第二田径场南侧教工住宅组群。', modelStatus: '地图组群参考 · 苑区边界、楼号与外观待核实', references: campusMapReference,
  },
  {
    id: 'faculty-southwest', name: '西南教工住宅组群', category: '地图参考组群', region: 'south', position: at(750, 1509), footprint: [13, 22], labelHeight: 6,
    description: '依据校园索引图与官网鸟瞰图补充西南边缘的住宅组群，连接南苑与校园外围道路。', modelStatus: '地图住宅范围参考 · 单栋位置、层数与编号待核实', references: campusMapReference,
  },
  {
    id: 'faculty-south-edge', name: '南侧教工住宅', category: '地图参考组群', region: 'south', position: at(675, 1652), footprint: [13, 11], labelHeight: 6,
    description: '依据校园索引图M区住宅条目补充南门西侧沿外围道路展开的住宅楼。', modelStatus: '地图组群参考 · 单栋尺度、现状与立面待核实', references: campusMapReference,
  },
  {
    id:'lake-crossing', name:'月湖北侧步桥', category:'湖畔步行', region:'lake', position:at(972,855), footprint:[7,6], labelHeight:2,
    description:'从月湖内湾跨向东北岸。名称为位置描述，鸟瞰图可见桥面。', modelStatus:'桥面宽度与正式桥名待核',
  },
  {
    id:'office2', name:'第二办公楼', category:'行政办公', region:'north', position:at(475,807), footprint:[7,3], model:'service',
    description:'学术交流中心南侧，位于樱花园东南的办公区。', modelStatus:mapOnly, references:campusMapReference,
  },
  {
    id:'office1', name:'第一办公楼', category:'行政办公', region:'south', position:at(917,1239), footprint:[5,2],
    description:'第四教学楼西南侧。图上仅标建筑中心，现状待核。', modelStatus:mapOnly, references:campusMapReference,
  },
  {
    id:'west', name:'西门', category:'出入口', region:'south', position:at(893,1288), footprint:[5,4],
    description:'赤马路东西向支路接入南校区的位置，开放情况待确认。', modelStatus:'公开地图与索引图路口比对 · 不模拟门楼',
  },
  {
    id:'small-north', name:'小北门', category:'出入口', region:'north', position:at(447,354), footprint:[4,4],
    description:'七区东侧道路北端。仅标示公开地图约位，通行情况待确认。', modelStatus:'公开地图辅助定位 · 不模拟门楼',
  },
]
