export type Region = 'all' | 'north' | 'lake' | 'south'
export type Point = [number, number]
export type BuildingKind =
  | 'lide' | 'ligong' | 'liyan' | 'teaching8' | 'library'
  | 'northLibrary' | 'teaching9' | 'teaching3' | 'courtyard'
  | 'chemistry' | 'chemical' | 'art' | 'hall' | 'gym'
  | 'lizhi' | 'research' | 'dining' | 'dining8' | 'music' | 'pool'
  | 'satellite' | 'hospital' | 'service' | 'kindergarten' | 'exchange'
  | 'northGate' | 'southGate' | 'eastGate'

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
  references?: { title: string; url: string }[]
}

// Coordinates are manually read from the supplied 1408×1760 (normalised, 2015-12) campus index map.
// This schematic transformation expresses relative layout, not surveyed metres.
export function mapPoint(x: number, y: number): Point {
  return [(x - 720) / 5, (y - 930) / 5]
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
  { id: 'all', name: '全校', target: [-10, 0, 20], distance: 400 },
  { id: 'north', name: '北部校园', target: [-41, 0, -58], distance: 218 },
  { id: 'lake', name: '月湖周边', target: [42, 0, -1], distance: 100 },
  { id: 'south', name: '南部校园', target: [43, 0, 83], distance: 180 },
]

export const places: CampusPlace[] = [
  {
    id: 'lake', name: '月湖', category: '湖畔风景', region: 'lake', position: at(928, 925), footprint: [57, 40], labelHeight: 1, overview: true,
    description: '从南岸望向立德楼与月湖桥。拖动旋转视角，切换右上角的晴日与暖霞，看看湖面的倒影。',
    modelStatus: '地图相对布局 · 湖岸与桥位待测绘校准',
    references: materialPhoto('涵虚阁与湖岸', '2021-03/1c41891fb5ba4543ad92290326a00b07.jpg'),
  },
  {
    id: 'pavilion', name: '涵虚阁', category: '月湖长亭', region: 'lake', position: at(925, 886), footprint: [13, 4], labelHeight: 5,
    description: '月湖畔的青瓦长廊，两端为临水亭阁。可以从湖面一侧观察廊柱、檐口和二层楼阁。',
    modelStatus: '官网照片参考 · 位置、朝向及尺寸待现场校准',
    references: materialPhoto('涵虚阁与湖岸', '2021-03/1c41891fb5ba4543ad92290326a00b07.jpg'),
  },
  {
    id: 'lide', name: '立德楼', category: '照片参考建模', region: 'lake', position: at(886, 922), footprint: [16, 6], model: 'lide', labelHeight: 9.2, overview: true,
    description: '依据官网照片制作红砖窗格、蓝灰色坡屋顶、侧翼和多层连廊，结合地图校正到月湖内湾。',
    modelStatus: inferred,
    references: officialPhoto('立德楼实景 · 2018年目录照片', 'content/2018-06/af27f8b1d7054718be545c05077e1441.jpg'),
  },
  {
    id: 'ligong', name: '立功楼', category: '照片参考建模', region: 'lake', position: at(815, 908), footprint: [10, 8], model: 'ligong', labelHeight: 8.2,
    description: '红砖主楼配以浅色水平腰线、山墙形门厅、两侧装饰格栅和入口宽台阶。', modelStatus: inferred,
    references: officialPhoto('立功楼实景 · 2018年目录照片', 'content/2018-06/9346d3cf992c4600b4da6ff5500b6b06.jpg'),
  },
  {
    id: 'liyan', name: '立言楼', category: '照片参考建模', region: 'lake', position: at(815, 861), footprint: [9, 7], model: 'liyan', labelHeight: 8.4,
    description: '补充中央山墙玻璃窗、竖向装饰格栅、内凹门厅和宽台阶，与立功楼、立德楼形成湖畔建筑组群。', modelStatus: inferred,
    references: officialPhoto('立言楼实景 · 2018年目录照片', 'content/2018-06/79ea1743b2a74f11b4ca3c90c7fd4b26.jpg'),
  },
  {
    id: 'teaching8', name: '第八教学楼', category: '照片参考建模', region: 'north', position: at(611, 743), footprint: [14, 7], model: 'teaching8', labelHeight: 7.5,
    description: '依据官网正立面照片制作两翼凹廊、中央蓝色玻璃幕墙和透空屋顶构架，位置按平面图调整到知行楼南侧。', modelStatus: inferred,
    references: officialPhoto('第八教学楼正立面 · 2013年目录照片', 'content/2013-06/1a8e6e1997634610b69f2cf558c09614.jpg'),
  },
  {
    id: 'library', name: '南区图书馆', category: '历史照片参考', region: 'south', position: at(977, 1450), footprint: [10, 12], model: 'library', labelHeight: 6.2, overview: true,
    description: '依据官网“南区图书馆”历史条目制作独立模型，呈现中轴塔冠、两翼窗列、门廊和前庭，按地图放置在南部图书馆区域。',
    modelStatus: '历史照片参考 · 当前用途、精确位置及背面待核实',
    references: officialPhoto('官网“南区图书馆”条目 · 2013年目录照片', 'content/2013-06/a09149c5053043809e265d736ac05f93.jpg'),
  },
  {
    id: 'east', name: '东门', category: '照片参考建模', region: 'lake', position: at(1188, 865), footprint: [11, 6], model: 'eastGate', labelHeight: 4, overview: true,
    description: '依据官网东门照片补充草坡上的立体 HNUST 字母景观和中央台阶，并连接环湖东侧入口道路。',
    modelStatus: '字母景观照片参考 · 草坡尺度与入口设施待核实',
    references: materialPhoto('东门 HNUST 字母景观', '2021-06/a9abb94c13234f69880ed35ac506ac90.jpg'),
  },
  {
    id: 'garden', name: '湖畔花园', category: '景观示意', region: 'lake', position: at(950, 903), footprint: [10, 6], labelHeight: 1,
    description: '月湖内湾的花坛、休憩坐凳与步道，植物与小品依据整体视觉风格配置。', modelStatus: '地图景观区域参考 · 植物配置为设计示意',
  },
  {
    id: 'north-library', name: '北区图书馆', category: '照片参考建模', region: 'north', position: at(411, 632), footprint: [9, 8], model: 'northLibrary', labelHeight: 5.4, overview: true,
    description: '参考官网“北图”照片补充白色两翼、连续阅览窗、红石门厅与宽台阶。', modelStatus: inferred,
    references: materialPhoto('北图', '2019-03/329fdc25d0f44eadb82401cc6dc323ae.jpg'),
  },
  {
    id: 'teaching9', name: '第九教学楼', category: '照片参考建模', region: 'north', position: at(540, 786), footprint: [10, 4], model: 'teaching9', labelHeight: 5.6, overview: true,
    description: '参考官网照片补充白色柱框、横向连续窗、入口雨棚和屋顶透空构架，连接北区主路。', modelStatus: inferred,
    references: materialPhoto('第九教学楼', '2019-03/b737b01f46fc4ff4b8375f151a059ebf.jpg'),
  },
  {
    id: 'teaching6', name: '第六教学楼', category: '地图参考建模', region: 'north', position: at(670, 821), footprint: [7, 3], model: 'courtyard', labelHeight: 7,
    description: '依据校园平面索引图补充第六教学楼、入口连廊及相邻教学步道。', modelStatus: mapOnly,
  },
  {
    id: 'teaching7', name: '第七教学楼', category: '地图参考建模', region: 'north', position: at(709, 839), footprint: [8, 3], model: 'courtyard', labelHeight: 7,
    description: '依据校园平面索引图补充第七教学楼与周边教学组群。', modelStatus: mapOnly,
  },
  {
    id: 'teaching10', name: '第十教学楼', category: '地图参考建模', region: 'north', position: at(500, 575), footprint: [13, 4], model: 'courtyard', labelHeight: 7,
    description: '依据平面图补充第十教学楼及周边教学街区，呈现院落、连廊与入口广场。', modelStatus: mapOnly,
  },
  {
    id: 'zhixing', name: '知行楼', category: '地图参考建模', region: 'north', position: at(612, 681), footprint: [8, 4], model: 'courtyard', labelHeight: 7, overview: true,
    description: '依据校园索引图放置院落式教学组群，补充入口、内院和通往八教方向的连接道路。', modelStatus: mapOnly,
  },
  {
    id: 'minxing', name: '敏行楼', category: '地图参考建模', region: 'north', position: at(719, 861), footprint: [10, 3], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充北门东侧的教学组群，以错落楼翼和架空连廊连接月湖片区。', modelStatus: mapOnly,
  },
  {
    id: 'chemistry', name: '化学楼', category: '照片参考建模', region: 'north', position: at(548, 537), footprint: [5, 4], model: 'chemistry', labelHeight: 8,
    description: '参考官网照片补充浅色实验楼、中央弧面玻璃窗、立柱与红褐色入口雨棚。', modelStatus: inferred,
    references: materialPhoto('化学楼', '2019-03/f7d7959e99bd4c7088d29a7a66beceb4.jpg'),
  },
  {
    id: 'chemical', name: '化工楼', category: '照片参考建模', region: 'north', position: at(578, 575), footprint: [5, 3], model: 'chemical', labelHeight: 8,
    description: '参考官网照片补充弧形窗带、浅米色立面、竖向楼梯间与椭圆形入口雨棚。', modelStatus: inferred,
    references: materialPhoto('化工楼', '2019-03/06bc71aecace43089d5e5f5ffc0efe3d.jpg'),
  },
  {
    id: 'art-north', name: '迟越君美术楼', category: '照片参考建模', region: 'north', position: at(456, 538), footprint: [10, 5], model: 'art', labelHeight: 7,
    description: '参考官网照片补充暖米色楼翼、玻璃入口和屋顶的开放式横梁。', modelStatus: inferred,
    references: materialPhoto('迟越君美术楼', '2019-03/85e633ae0da94f9a8f434b170f848ca9.jpg'),
  },
  {
    id: 'minghu', name: '明湖', category: '地图参考景观', region: 'north', position: at(559, 666), footprint: [22, 18], labelHeight: 1, overview: true,
    description: '依据校园平面图补充北部明湖水域和沿岸步道，串联教学街区与生物园。', modelStatus: '地图水域轮廓参考 · 水岸尺度与植物待实景校准',
  },
  {
    id: 'biology', name: '生物园', category: '地图参考景观', region: 'north', position: at(644, 479), footprint: [21, 13], labelHeight: 4,
    description: '依据地图补充北部林地和弯曲游园步道，保留与八区宿舍的空间关系。', modelStatus: '地图景观范围参考 · 地形与植物为设计示意',
  },
  {
    id: 'cherry', name: '樱花园', category: '照片参考景观', region: 'north', position: at(438, 728), footprint: [20, 13], labelHeight: 2,
    description: '参考官网樱花园照片补充粉白花树、林间步道和小水面，保留地图中的西部园林位置。',
    modelStatus: '花色与树冠参考实景 · 株数、树位与花期为示意',
    references: materialPhoto('樱花园', '2021-03/80a3716a90f947a598755fe05a7d78b0.jpg', true),
  },
  {
    id: 'north-field', name: '第一田径场', category: '照片参考运动场', region: 'north', position: at(502, 434), footprint: [18, 30], labelHeight: 1, overview: true,
    description: '依据地图与官网“北田”照片补充环形跑道、足球场、分道线、球门和西侧阶梯看台。', modelStatus: '照片与地图参考 · 跑道比例、看台细节待测绘校准',
    references: materialPhoto('北田', '2019-03/c3b8ca42ed8f46b1937d92bf480bef2a.jpg'),
  },
  {
    id: 'west-field', name: '第二田径场', category: '地图参考运动场', region: 'north', position: at(327, 742), footprint: [16, 27], labelHeight: 1,
    description: '依据校园索引图补充西部跑道、草坪球场和周边篮球场区。', modelStatus: '地图场地定位 · 跑道材质与设施为示意',
  },
  {
    id: 'north-gym', name: '第一体育馆', category: '照片参考建模', region: 'north', position: at(582, 454), footprint: [7, 10], model: 'gym', labelHeight: 7,
    description: '参考官网“北体”照片补充浅色大厅、双竖向入口构件、玻璃窗与宽台阶。', modelStatus: inferred,
    references: materialPhoto('北体', '2019-03/8126af87dd3d4cb79350c132df86e4dc.jpg'),
  },
  {
    id: 'north', name: '北门', category: '照片参考建模', region: 'north', position: at(640, 911), footprint: [14, 6], model: 'northGate', labelHeight: 9, overview: true,
    description: '参考官网历史照片制作右高左低双塔、拱门和“湘潭师范学院”旧铭文，连接北部校园和南行主路。', modelStatus: '历史照片参考 · 现状、塔高和附属设施待核实',
    references: materialPhoto('北门', '2021-06/d82d971feee74681a0f4ea0089501dd7.jpg'),
  },
  {
    id: 'dorm7', name: '七区生活区', category: '宿舍组群', region: 'north', position: at(359, 397), footprint: [31, 25], labelHeight: 7,
    description: '按照地图补充成排宿舍与楼间步道，使用带窗格、楼层腰线和入口雨棚的重复建筑组件。', modelStatus: '地图组群布局 · 单栋编号、立面与层数待逐栋核实',
  },
  {
    id: 'dorm8', name: '八区生活区', category: '宿舍组群', region: 'north', position: at(829, 562), footprint: [41, 50], labelHeight: 7, overview: true,
    description: '补充沿校园东北侧展开的宿舍组群、生活道路与楼间绿地。', modelStatus: '地图组群布局 · 单栋立面参考同校宿舍，待逐栋核实',
    references: materialPhoto('同校六区宿舍立面参考', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm6', name: '六区生活区', category: '照片参考组群', region: 'north', position: at(322, 613), footprint: [18, 17], labelHeight: 7,
    description: '参考官网六区宿舍、食堂照片，补充浅色宿舍楼、开放楼梯间与生活步道。', modelStatus: '照片与地图组群参考 · 单栋编号和背面待核实',
    references: materialPhoto('六区宿舍', '2019-03/8fa9c54ca48b403e89edf045b38008bf.jpg'),
  },
  {
    id: 'dorm5', name: '五区生活区', category: '地图参考组群', region: 'north', position: at(287, 881), footprint: [24, 19], labelHeight: 6,
    description: '依据地图补充西部宿舍、公共步道与临路生活建筑。', modelStatus: '地图组群布局 · 层数、立面与编号待核实',
  },
  {
    id: 'teaching5', name: '第五教学楼', category: '地图参考建模', region: 'south', position: at(1043, 1004), footprint: [9, 8], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充月湖南岸、第四生活区西侧的教学建筑与入口场地。', modelStatus: mapOnly,
  },
  {
    id: 'teaching4', name: '第四教学楼', category: '地图参考建模', region: 'south', position: at(962, 1214), footprint: [13, 9], model: 'courtyard', labelHeight: 7,
    description: '依据校园地图补充南部教学楼，连接体育馆、信息楼与音乐厅方向。', modelStatus: mapOnly,
  },
  {
    id: 'teaching3', name: '第三教学楼', category: '照片参考建模', region: 'south', position: at(1027, 1339), footprint: [10, 8], model: 'teaching3', labelHeight: 11, overview: true,
    description: '参考官网“三教”照片补充暖色高层塔楼、竖向蓝绿玻璃窗带、低层侧翼和入口柱廊。', modelStatus: inferred,
    references: materialPhoto('三教', '2019-03/e7c899966ede4ee297146dd46643c912.jpg'),
  },
  {
    id: 'teaching2', name: '第二教学楼', category: '地图参考建模', region: 'south', position: at(920, 1480), footprint: [8, 7], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充图书馆西侧教学楼与步行入口，形体采用开敞内院和侧向楼翼。', modelStatus: mapOnly,
  },
  {
    id: 'teaching1', name: '第一教学楼', category: '地图参考建模', region: 'south', position: at(1041, 1485), footprint: [8, 7], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充南部图书馆东侧教学建筑及通往一区的校园步道。', modelStatus: mapOnly,
  },
  {
    id: 'south-field', name: '第三田径场', category: '地图参考运动场', region: 'south', position: at(1118, 1081), footprint: [16, 27], labelHeight: 1, overview: true,
    description: '依据地图补充南部跑道、足球场、看台与球场区，连接第三体育馆与第五教学楼。', modelStatus: '地图定位 · 场地材质和设施细节为示意',
  },
  {
    id: 'gym3', name: '第三体育馆', category: '照片参考建模', region: 'south', position: at(1107, 1174), footprint: [10, 6], model: 'gym', labelHeight: 7,
    description: '参考官网“第三体育馆”照片补充浅灰色体量、柱框、玻璃面和入口大厅。', modelStatus: inferred,
    references: materialPhoto('第三体育馆', '2019-03/ad92414d9d3b4dba9611e0f74d417071.jpg'),
  },
  {
    id: 'gym2', name: '第二体育馆', category: '地图参考建模', region: 'south', position: at(1042, 1119), footprint: [8, 5], model: 'hall', labelHeight: 7,
    description: '依据地图补充南部体育馆、相邻篮球场群与步行广场，屋顶采用连续拱形结构。', modelStatus: mapOnly,
  },
  {
    id: 'music', name: '黎锦晖音乐厅', category: '全景参考建模', region: 'south', position: at(1045, 1549), footprint: [9, 6], model: 'music', labelHeight: 8,
    description: '参考官网全景补充悬挑浅色楼翼、红色窗带、深凹玻璃门厅、黑色雨棚与入口大台阶。', modelStatus: '全景外观参考 · 现有落点、侧背面与高度待校准',
  },
  {
    id: 'information', name: '信息楼', category: '地图参考建模', region: 'south', position: at(928, 1119), footprint: [11, 5], model: 'art', labelHeight: 7,
    description: '依据地图补充南部校园主路西侧的信息楼与入口院落。', modelStatus: mapOnly,
  },
  {
    id: 'dorm4', name: '四区生活区', category: '照片参考组群', region: 'south', position: at(1104, 956), footprint: [17, 18], labelHeight: 7,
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
    id: 'south', name: '南门', category: '照片参考建模', region: 'south', position: at(978, 1623), footprint: [21, 8], model: 'southGate', labelHeight: 4, overview: true,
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
    id: 'physics', name: '物理楼', category: '地图参考建模', region: 'north', position: at(552, 613), footprint: [9, 3], model: 'courtyard', labelHeight: 7,
    description: '依据地图补充明湖北侧教学组群，保留与化学楼、化工楼的相对方位。', modelStatus: mapOnly,
  },
  {
    id: 'art-south', name: '南部美术教学区', category: '地图参考建模', region: 'south', position: at(984, 1163), footprint: [6, 4], model: 'art', labelHeight: 7,
    description: '依据地图补充第五教学楼以南的美术教学建筑与公共院落。', modelStatus: mapOnly,
  },
  {
    id: 'lizhi', name: '立志楼', category: '全景参考建模', region: 'lake', position: at(858, 816), footprint: [13, 5], model: 'lizhi', labelHeight: 8, overview: true,
    description: '参考官网两处立志楼全景，制作红砖教学楼、弧形入口雨棚、钢构支撑、内凹玻璃门厅和宽台阶。位置参照校园索引图E6区域。',
    modelStatus: '全景正面参考 · 地图相对定位，进深与侧背面待校准',
  },
  {
    id: 'hainiu', name: '海牛楼', category: '全景参考建模', region: 'south', position: at(924, 1057), footprint: [11, 7], model: 'research', labelHeight: 6, overview: true,
    description: '参考机电工程学院海牛楼全景，补充灰砖研究厂房、高挑实验大厅、浅色卷帘大门、水平高窗和低层侧翼。',
    modelStatus: '全景外观参考 · H5区域相对定位，尺寸与周边设施待校准',
  },
  {
    id: 'mechanical', name: '机械楼', category: '地图参考建模', region: 'south', position: at(724, 1046), footprint: [8, 4], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图H5区域补充机电教学组群，连接海牛楼、实验区与南北主路。', modelStatus: mapOnly,
  },
  {
    id: 'civil', name: '土木楼', category: '地图参考建模', region: 'south', position: at(989, 1028), footprint: [8, 8], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图G8区域补充月湖南侧土木教学建筑，官网全景目录可继续查看土木学院校史馆等室内场景。', modelStatus: mapOnly,
  },
  {
    id: 'engineering', name: '工程训练中心', category: '地图参考建模', region: 'south', position: at(814, 1050), footprint: [12, 4], model: 'research', labelHeight: 6,
    description: '依据校园索引图H6区域补充工程实训场地、厂房式大厅和教学侧翼。', modelStatus: mapOnly,
  },
  {
    id: 'wind', name: '风工程实验中心', category: '地图参考建模', region: 'south', position: at(822, 1107), footprint: [6, 4], model: 'research', labelHeight: 6,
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
    id: 'biology-building', name: '生物楼', category: '地图参考建模', region: 'north', position: at(608, 710), footprint: [5, 2], model: 'courtyard', labelHeight: 7,
    description: '依据校园索引图C3区域补充明湖北侧的生物教学建筑，连接化学楼与生物园。', modelStatus: mapOnly,
  },
  {
    id: 'materials', name: '材料学院教学区', category: '全景地点参考', region: 'north', position: at(376, 545), footprint: [7, 3], model: 'courtyard', labelHeight: 7,
    description: '补充北部教学街区。官网全景提供学院西大门与室内场景，建筑落点和完整外形继续核对。', modelStatus: '全景确认学院场景 · 建筑形体与落点为示意，待校准',
  },
  {
    id: 'dining7', name: '七星阁 · 七区食堂', category: '生活服务', region: 'north', position: at(288, 392), footprint: [5, 9], model: 'dining', labelHeight: 5,
    description: '依据校园索引图A1区域补充七区餐厅、入口雨棚与步行广场，连接七区宿舍。', modelStatus: '地图食堂位置参考 · 立面与尺度待逐处核实',
  },
  {
    id: 'dining6', name: '六和堂 · 六区食堂', category: '生活服务', region: 'north', position: at(313, 593), footprint: [6, 5], model: 'dining', labelHeight: 5,
    description: '补充六区生活服务建筑。官网六和堂全景提供餐厅内部参考，外立面使用可替换的食堂组件。', modelStatus: '全景可查看室内 · 地图位置参考，外观为示意',
  },
  {
    id: 'dining5', name: '五味苑 · 五区食堂', category: '生活服务', region: 'north', position: at(183, 677), footprint: [6, 4], model: 'dining', labelHeight: 5,
    description: '依据校园索引图D0区域补充五区食堂与步行入口，连接西部生活区与运动场。', modelStatus: '地图相对定位 · 外立面与尺寸待校准',
  },
  {
    id: 'dining8', name: '八珍楼 · 八区食堂', category: '全景参考建模', region: 'north', position: at(716, 492), footprint: [8, 8], model: 'dining8', labelHeight: 5, overview: true,
    description: '参考官网八珍楼外景，制作弧形浅色立面、红褐色基座、竖向窗框、玻璃门厅及入口装饰屏。',
    modelStatus: '全景入口外观参考 · 地图B5定位，侧背面与尺寸待核实',
  },
  {
    id: 'dining2', name: '二至坊 · 二区食堂', category: '生活服务', region: 'south', position: at(1043, 1157), footprint: [7, 5], model: 'dining', labelHeight: 5,
    description: '依据校园索引图I9食堂区补充餐厅和入口，官网全景提供二至坊大门与内景。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining3', name: '三白馆 · 三区食堂', category: '生活服务', region: 'south', position: at(1104, 1236), footprint: [8, 4], model: 'dining', labelHeight: 5,
    description: '补充南部食堂服务区，连接教学街区与宿舍。详情可继续查看官网三白馆大门和餐厅内景。', modelStatus: '地图区域定位 · 两处食堂间距、外立面与尺度待校准',
  },
  {
    id: 'dining1', name: '一粟轩 · 一区食堂', category: '生活服务', region: 'south', position: at(1112, 1483), footprint: [7, 5], model: 'dining', labelHeight: 5,
    description: '依据校园索引图L9区域补充一区餐厅、门前步道及周边生活服务空间。', modelStatus: '地图相对定位 · 外立面、宿舍编号与尺寸待校准',
  },
  {
    id: 'pool', name: '游泳池', category: '全景参考运动场', region: 'south', position: at(862, 1325), footprint: [10, 6], model: 'pool', labelHeight: 3,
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
    id: 'moon-bridge', name: '月湖桥', category: '湖畔步行', region: 'lake', position: at(956, 966), footprint: [9, 11], labelHeight: 3,
    description: '连接月湖南北岸的石拱步桥，补充拱洞、栏杆与桥面。详情可查看官网桥上、桥下全景。', modelStatus: '全景桥型参考 · 桥位、朝向与跨径待校准',
  },
  {
    id: 'plum', name: '梅花园', category: '全景参考园林', region: 'south', position: at(764, 977), footprint: [5, 4], labelHeight: 2,
    description: '依据校园索引图G6—G7梅花园条目，在月湖南侧补充开花植物、林下步道和休憩座席，详情连接官网梅花园全景。', modelStatus: '地图区域与全景花木参考 · 密集区域落点调整，树位、品种与花期为示意',
  },
  {
    id: 'azalea', name: '杜鹃园', category: '地图参考园林', region: 'north', position: at(396, 687), footprint: [5, 4], labelHeight: 1,
    description: '依据校园索引图C4区域补充北部教学街区的低矮花灌木与林间小径。', modelStatus: '地图园林区域参考 · 植物配置为设计示意',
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
    id: 'satellite', name: '遥感卫星地面站', category: '卫星地标 · 照片参考', region: 'south', position: at(766, 1048), footprint: [6, 6], model: 'satellite', labelHeight: 10, overview: true,
    description: '参考学校新闻中的13米口径白色天线，补充凹面反射碟、分瓣接缝、背部桁架、馈源撑杆和圆柱基座。结合梅花园旁的公开文字线索，在月湖南侧园林附近相对放置。',
    modelStatus: '官方照片外观参考 · 梅花园附近示意落点，精确坐标、方位与场地尺寸待校准',
    references: [
      { title: '学校新闻 · 校园“太空联络站”', url: 'https://news.hnust.edu.cn/mtkd/2f76efbb10734c1c8fe2af9d24bd4a16.htm' },
      { title: '13米天线官方实景照片', url: 'https://news.hnust.edu.cn/images/2025-11/ef57635064da45f28baa2462c7651719.png' },
    ],
  },
  {
    id: 'hospital-north', name: '北医院', category: '校园医疗', region: 'north', position: at(254, 806), footprint: [5, 4], model: 'hospital', labelHeight: 6,
    description: '按索引图 E1 区域的北校区医院定位，入口和院落待核。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'hospital-south', name: '南医院', category: '校园医疗', region: 'south', position: at(874, 1364), footprint: [5, 4], model: 'hospital', labelHeight: 6,
    description: '按索引图 K8 条目补充南校区医院，院落范围待核。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'training', name: '培训楼', category: '教学服务', region: 'north', position: at(236, 690), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '按校园索引图E0区域补充西侧培训建筑、入口柱廊和楼前步道。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'guesthouse', name: '招待所', category: '校园接待', region: 'north', position: at(915, 1427), footprint: [7, 4], model: 'exchange', labelHeight: 6,
    description: '依据校园索引图F1区域补充校园接待建筑和入口连廊，衔接西侧教工住宅片区。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'campus-restaurant', name: '校园餐厅', category: '生活服务', region: 'north', position: at(516, 848), footprint: [6, 4], model: 'dining', labelHeight: 5,
    description: '依据校园索引图F2食堂条目补充北门西侧生活服务建筑，密集区域落点作间距调整。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'staff-activity', name: '教工活动中心', category: '校园活动', region: 'north', position: at(440, 760), footprint: [6, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图F3区域补充教工活动建筑、玻璃入口与休憩廊架，连接住宅和教学街区。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-north', name: '北幼儿园', category: '校园配套', region: 'north', position: at(441, 870), footprint: [3, 3], model: 'kindergarten', labelHeight: 4,
    description: '依据校园索引图F3条目补充住宅配套幼儿园、低层院落和入口雨棚，两处园所名称与建筑对应关系继续核对。', modelStatus: '地图条目确认 · 当前落点与外观为示意，待校准', references: campusMapReference,
  },
  {
    id: 'dance', name: '舞蹈馆', category: '文体场馆', region: 'north', position: at(579, 395), footprint: [5, 4], model: 'service', labelHeight: 6,
    description: '依据校园索引图A4区域补充第一体育馆北侧的文体建筑及入口广场。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'exchange', name: '学术交流中心', category: '学术交流', region: 'south', position: at(475, 770), footprint: [6, 5], model: 'exchange', labelHeight: 7,
    description: '依据校园索引图K6区域补充图书馆西北侧的学术交流建筑、双翼客房与柱廊门厅。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'club', name: '俱乐部', category: '校园活动', region: 'south', position: at(921, 1358), footprint: [7, 5], model: 'service', labelHeight: 6,
    description: '依据校园索引图K7区域补充俱乐部建筑和小型院前广场。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'student-activity', name: '学生活动中心', category: '校园活动', region: 'south', position: at(1073, 1580), footprint: [7, 5], model: 'service', labelHeight: 6,
    description: '依据校园索引图M8区域补充南部学生活动建筑及通往南门的步行联系。', modelStatus: mapOnly, references: campusMapReference,
  },
  {
    id: 'kindergarten-south', name: '南幼儿园', category: '校园配套', region: 'south', position: at(807, 1560), footprint: [6, 3], model: 'kindergarten', labelHeight: 4,
    description: '依据校园索引图M6条目补充南部住宅配套园所，包含低层双翼、入口雨棚和围合小院。', modelStatus: '地图条目确认 · 园所对应位置与现状待校准', references: campusMapReference,
  },
  {
    id: 'sports-culture', name: '体育文化休闲广场', category: '文体活动', region: 'south', position: at(855, 1270), footprint: [7, 6], labelHeight: 2,
    description: '依据校园索引图I6区域补充开放式休闲铺地、遮荫廊架、坐凳与花池，连接南部文体场馆和步行道路。', modelStatus: '地图广场位置参考 · 铺地、设施与植物为设计示意', references: campusMapReference,
  },
  {
    id: 'innovation', name: '创新创业中心', category: '创新创业', region: 'south', position: at(945, 1306), footprint: [5, 5], model: 'service', labelHeight: 6,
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
    id: 'faculty-west', name: '西苑教工住宅区', category: '地图参考组群', region: 'north', position: at(216, 739), footprint: [14, 19], labelHeight: 6,
    description: '依据校园索引图西侧教工住宅范围补齐临路住宅、阳台窗格与楼间步道。', modelStatus: '地图组群参考 · 苑区边界、楼号与外观待核实', references: campusMapReference,
  },
  {
    id: 'faculty-southwest', name: '西南教工住宅组群', category: '地图参考组群', region: 'south', position: at(750, 1509), footprint: [13, 22], labelHeight: 6,
    description: '依据校园索引图与官网鸟瞰图补充西南边缘的住宅组群，连接南苑与校园外围道路。', modelStatus: '地图住宅范围参考 · 单栋位置、层数与编号待核实', references: campusMapReference,
  },
  {
    id: 'faculty-south-edge', name: '南侧教工住宅', category: '地图参考组群', region: 'south', position: at(680, 1650), footprint: [13, 11], labelHeight: 6,
    description: '依据校园索引图M区住宅条目补充南门西侧沿外围道路展开的住宅楼。', modelStatus: '地图组群参考 · 单栋尺度、现状与立面待核实', references: campusMapReference,
  },
  {
    id: 'perimeter-west', name: '西侧周边街区', category: '周边建筑示意', region: 'south', position: at(596, 1188), footprint: [13, 41], labelHeight: 6,
    description: '参照官网鸟瞰图中校园西侧的道路和建筑轮廓，补充周边街区的低层与住宅体量、楼层窗格和路网联系。', modelStatus: '官网鸟瞰图周边轮廓参考 · 街区位置与建筑身份待校准', references: campusMapReference,
  },
  {
    id: 'perimeter-east', name: '东侧周边街区', category: '周边建筑示意', region: 'lake', position: at(1191, 1220), footprint: [16, 67], labelHeight: 6,
    description: '参照官网鸟瞰图的校园东侧道路与外围建筑轮廓，补充沿路建筑背景及生活街区。', modelStatus: '官网鸟瞰图外围轮廓参考 · 实际楼栋、用途与尺度待校准', references: campusMapReference,
  },
  {
    id: 'perimeter-north', name: '北侧周边街区', category: '周边建筑示意', region: 'north', position: at(486, 237), footprint: [46, 8], labelHeight: 6,
    description: '补充校园北侧外围道路与沿路建筑环境，保持校园主体与周边街区的空间联系。', modelStatus: '外围环境示意 · 单栋位置、形态与现状待校准', references: campusMapReference,
  },
]
