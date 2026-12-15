// Public scene catalogue from the university-linked tour, checked 2026-12-06.
// Scene IDs identify panoramas. Model positions remain in campus.ts.
export const officialTourUrl = 'https://x3r6hmbayv.720yun.com/vr/9c5jOptury9'
export const officialMapUrl = 'https://www.hnust.edu.cn/zjkd/xydt/index.htm'
export const officialSceneUrl = (id: number) => `${officialTourUrl}?s=${id}`

export type OfficialScene = { id: number; name: string; category: string; placeId?: string }
export const officialScenes: OfficialScene[] = [
  {
    "id": 6153593,
    "name": "南门广场",
    "category": "校园风光",
    "placeId": "south"
  },
  {
    "id": 6153762,
    "name": "南门",
    "category": "校园风光",
    "placeId": "south"
  },
  {
    "id": 6153763,
    "name": "文化墙",
    "category": "校园风光",
    "placeId": "south"
  },
  {
    "id": 6153594,
    "name": "学校高空航拍",
    "category": "校园风光"
  },
  {
    "id": 6153595,
    "name": "立德楼",
    "category": "校园风光",
    "placeId": "lide"
  },
  {
    "id": 6153876,
    "name": "立功楼",
    "category": "校园风光",
    "placeId": "ligong"
  },
  {
    "id": 6153875,
    "name": "立言楼",
    "category": "校园风光",
    "placeId": "liyan"
  },
  {
    "id": 6153874,
    "name": "立志楼1",
    "category": "校园风光",
    "placeId": "lizhi"
  },
  {
    "id": 6153873,
    "name": "立志楼2",
    "category": "校园风光",
    "placeId": "lizhi"
  },
  {
    "id": 6153599,
    "name": "月湖",
    "category": "校园风光",
    "placeId": "lake"
  },
  {
    "id": 6153871,
    "name": "月湖桥上",
    "category": "校园风光",
    "placeId": "moon-bridge"
  },
  {
    "id": 6153872,
    "name": "月湖桥下",
    "category": "校园风光",
    "placeId": "moon-bridge"
  },
  {
    "id": 6153603,
    "name": "冠亭",
    "category": "校园风光",
    "placeId": "crown"
  },
  {
    "id": 6153598,
    "name": "君桥",
    "category": "校园风光"
  },
  {
    "id": 6504233,
    "name": "梅花园",
    "category": "校园风光",
    "placeId": "plum"
  },
  {
    "id": 6179039,
    "name": "太阳湖",
    "category": "校园风光",
    "placeId": "sunlake"
  },
  {
    "id": 6153754,
    "name": "石榴园",
    "category": "校园风光",
    "placeId": "pomegranate"
  },
  {
    "id": 6153753,
    "name": "石榴园民族团结",
    "category": "校园风光",
    "placeId": "pomegranate"
  },
  {
    "id": 6153750,
    "name": "北大门",
    "category": "校园风光",
    "placeId": "north"
  },
  {
    "id": 6874009,
    "name": "知行楼",
    "category": "校园风光",
    "placeId": "zhixing"
  },
  {
    "id": 6874010,
    "name": "敏行楼",
    "category": "校园风光",
    "placeId": "minxing"
  },
  {
    "id": 6179551,
    "name": "明湖",
    "category": "校园风光",
    "placeId": "minghu"
  },
  {
    "id": 6153832,
    "name": "樱花园2",
    "category": "校园风光",
    "placeId": "cherry"
  },
  {
    "id": 15023693,
    "name": "梅花园3",
    "category": "校园风光",
    "placeId": "plum"
  },
  {
    "id": 6178819,
    "name": "东大门广场",
    "category": "校园风光",
    "placeId": "east"
  },
  {
    "id": 15023692,
    "name": "雕塑像",
    "category": "校园风光"
  },
  {
    "id": 6153597,
    "name": "北校区篮球场",
    "category": "运动场馆"
  },
  {
    "id": 6153596,
    "name": "南区篮球场",
    "category": "运动场馆"
  },
  {
    "id": 6179552,
    "name": "第一体育场",
    "category": "运动场馆",
    "placeId": "north-field"
  },
  {
    "id": 6179553,
    "name": "体育馆",
    "category": "运动场馆",
    "placeId": "north-gym"
  },
  {
    "id": 6153868,
    "name": "真冰馆",
    "category": "运动场馆"
  },
  {
    "id": 6874012,
    "name": "真冰馆内景",
    "category": "运动场馆"
  },
  {
    "id": 15023506,
    "name": "游泳池",
    "category": "运动场馆",
    "placeId": "pool"
  },
  {
    "id": 6153605,
    "name": "健身房",
    "category": "运动场馆"
  },
  {
    "id": 6153604,
    "name": "健身房",
    "category": "运动场馆"
  },
  {
    "id": 6153721,
    "name": "击剑馆",
    "category": "运动场馆"
  },
  {
    "id": 15023774,
    "name": "仟行健身中心",
    "category": "运动场馆"
  },
  {
    "id": 6179554,
    "name": "学生宿舍外景",
    "category": "餐厅宿舍"
  },
  {
    "id": 6153761,
    "name": "一粟轩",
    "category": "餐厅宿舍",
    "placeId": "dining1"
  },
  {
    "id": 6153771,
    "name": "二至坊大门",
    "category": "餐厅宿舍",
    "placeId": "dining2"
  },
  {
    "id": 6153772,
    "name": "二至坊内景",
    "category": "餐厅宿舍",
    "placeId": "dining2"
  },
  {
    "id": 6153863,
    "name": "三白馆大门",
    "category": "餐厅宿舍",
    "placeId": "dining3"
  },
  {
    "id": 6153864,
    "name": "三白馆 内景",
    "category": "餐厅宿舍",
    "placeId": "dining3"
  },
  {
    "id": 6153835,
    "name": "五味苑",
    "category": "餐厅宿舍",
    "placeId": "dining5"
  },
  {
    "id": 6153683,
    "name": "六和堂",
    "category": "餐厅宿舍",
    "placeId": "dining6"
  },
  {
    "id": 6153620,
    "name": "七星阁",
    "category": "餐厅宿舍",
    "placeId": "dining7"
  },
  {
    "id": 6153630,
    "name": "八珍楼食堂外景",
    "category": "餐厅宿舍",
    "placeId": "dining8"
  },
  {
    "id": 6153809,
    "name": "八珍楼内景",
    "category": "餐厅宿舍",
    "placeId": "dining8"
  },
  {
    "id": 6153759,
    "name": "南园食府",
    "category": "餐厅宿舍"
  },
  {
    "id": 6153684,
    "name": "肯德基餐厅",
    "category": "餐厅宿舍"
  },
  {
    "id": 6153836,
    "name": "五区快递点",
    "category": "餐厅宿舍",
    "placeId": "dorm5"
  },
  {
    "id": 15023773,
    "name": "名创优品",
    "category": "餐厅宿舍"
  },
  {
    "id": 6153764,
    "name": "图书馆",
    "category": "学习环境",
    "placeId": "library"
  },
  {
    "id": 6153767,
    "name": "图书馆大厅",
    "category": "学习环境",
    "placeId": "library"
  },
  {
    "id": 6153766,
    "name": "图书馆内2",
    "category": "学习环境",
    "placeId": "library"
  },
  {
    "id": 6874008,
    "name": "阅读吧",
    "category": "学习环境",
    "placeId": "library"
  },
  {
    "id": 6153765,
    "name": "阅读吧1",
    "category": "学习环境",
    "placeId": "library"
  },
  {
    "id": 6874013,
    "name": "智慧教室C205",
    "category": "学习环境"
  },
  {
    "id": 6153674,
    "name": "资源环境与安全工程学院1",
    "category": "学院教学一"
  },
  {
    "id": 6153673,
    "name": "资源环境与安全工程学院2",
    "category": "学院教学一"
  },
  {
    "id": 6153672,
    "name": "煤自燃基础实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153670,
    "name": "矿山生态修复实验室中心",
    "category": "学院教学一"
  },
  {
    "id": 6153755,
    "name": "机电工程学院－海牛楼",
    "category": "学院教学一",
    "placeId": "hainiu"
  },
  {
    "id": 7039777,
    "name": "机电工程学院院史陈列室",
    "category": "学院教学一"
  },
  {
    "id": 7039779,
    "name": "PLC综合实验室",
    "category": "学院教学一"
  },
  {
    "id": 7039780,
    "name": "流体力学实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153770,
    "name": "信息与电气工程学院 －工业机器人实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153618,
    "name": "计算机科学与工程学院",
    "category": "学院教学一"
  },
  {
    "id": 6153624,
    "name": "计算科学-全媒体实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153623,
    "name": "计算科学－沉浸式数字媒体实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153619,
    "name": "计算机科学与工程学院-微科基地展示柜",
    "category": "学院教学一"
  },
  {
    "id": 6153617,
    "name": "计算机科学与工程学院-微科基地走廊",
    "category": "学院教学一"
  },
  {
    "id": 6153616,
    "name": "化学化工学院",
    "category": "学院教学一",
    "placeId": "chemical"
  },
  {
    "id": 6153627,
    "name": "化学化工学院－无机化学实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153626,
    "name": "化学化工学院-煤制甲醇半实物仿真实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153631,
    "name": "数学与计算科学学院",
    "category": "学院教学一",
    "placeId": "math"
  },
  {
    "id": 6153664,
    "name": "数学与计算机科学院－院史陈列室1",
    "category": "学院教学一"
  },
  {
    "id": 6153665,
    "name": "数学与计算机科学院－院史陈列室2",
    "category": "学院教学一"
  },
  {
    "id": 6153667,
    "name": "数学与计算机科学院－数学建模与数学实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153666,
    "name": "数学与计算机科学院－科学计算与应用实验中心",
    "category": "学院教学一"
  },
  {
    "id": 6153610,
    "name": "物理与电子科学学院",
    "category": "学院教学一",
    "placeId": "physics"
  },
  {
    "id": 7039778,
    "name": "物理与电子科学学院实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153758,
    "name": "生命科学与健康学院标本馆1",
    "category": "学院教学一"
  },
  {
    "id": 6153757,
    "name": "生命科学与健康学院标本馆2",
    "category": "学院教学一"
  },
  {
    "id": 6153756,
    "name": "生命科学与健康学院植物标本馆3",
    "category": "学院教学一"
  },
  {
    "id": 6153677,
    "name": "人文学院院史馆1",
    "category": "学院教学一"
  },
  {
    "id": 6153676,
    "name": "人文学院院史馆2",
    "category": "学院教学一"
  },
  {
    "id": 6153675,
    "name": "人文学院院史馆3",
    "category": "学院教学一"
  },
  {
    "id": 6153602,
    "name": "马克思主义学院",
    "category": "学院教学一"
  },
  {
    "id": 6153625,
    "name": "教育学院－敏行楼",
    "category": "学院教学一",
    "placeId": "minxing"
  },
  {
    "id": 6153622,
    "name": "教育学院-现实教育应用训练中心",
    "category": "学院教学一"
  },
  {
    "id": 6153621,
    "name": "教育学院－教育人工智能实训室",
    "category": "学院教学一"
  },
  {
    "id": 6153780,
    "name": "商学院-名师工作室",
    "category": "学院教学一"
  },
  {
    "id": 7039775,
    "name": "第三教学楼外景",
    "category": "学院教学一",
    "placeId": "teaching3"
  },
  {
    "id": 6153680,
    "name": "齐白石广场",
    "category": "学院教学一"
  },
  {
    "id": 6153614,
    "name": "齐白石艺术馆2",
    "category": "学院教学一"
  },
  {
    "id": 6153678,
    "name": "法学与公共管理学院－模拟法庭",
    "category": "学院教学一"
  },
  {
    "id": 15024325,
    "name": "智慧法务与数字政务综合实验实训中心",
    "category": "学院教学一"
  },
  {
    "id": 15074299,
    "name": "材料科学与工程学院西大门",
    "category": "学院教学一",
    "placeId": "materials"
  },
  {
    "id": 6153609,
    "name": "材料科学与工程学院1",
    "category": "学院教学一",
    "placeId": "materials"
  },
  {
    "id": 6153608,
    "name": "材料科学与工程学院2",
    "category": "学院教学一",
    "placeId": "materials"
  },
  {
    "id": 6153607,
    "name": "材料科学与工程学院3",
    "category": "学院教学一",
    "placeId": "materials"
  },
  {
    "id": 6153606,
    "name": "材料科学与工程学院4",
    "category": "学院教学一",
    "placeId": "materials"
  },
  {
    "id": 6153769,
    "name": "大学生创业创新孵化基地内景",
    "category": "学院教学一"
  },
  {
    "id": 7039773,
    "name": "外国语学院外景",
    "category": "学院教学一",
    "placeId": "foreign"
  },
  {
    "id": 15023622,
    "name": "9外国语学院文化墙",
    "category": "学院教学一"
  },
  {
    "id": 15023623,
    "name": "10外国语学院外语楼",
    "category": "学院教学一",
    "placeId": "foreign"
  },
  {
    "id": 7039781,
    "name": "网络语言实训室",
    "category": "学院教学一"
  },
  {
    "id": 6153679,
    "name": "第八教学楼",
    "category": "学院教学一",
    "placeId": "teaching8"
  },
  {
    "id": 15025442,
    "name": "气体三定律仪实验室",
    "category": "学院教学一"
  },
  {
    "id": 15025443,
    "name": "声速测定仪实验室",
    "category": "学院教学一"
  },
  {
    "id": 15025444,
    "name": "波尔共振仪和多普勒测定仪实验室",
    "category": "学院教学一"
  },
  {
    "id": 6153688,
    "name": "第九教学楼",
    "category": "学院教学一",
    "placeId": "teaching9"
  },
  {
    "id": 7039774,
    "name": "黎锦晖音乐厅",
    "category": "学院教学一",
    "placeId": "music"
  },
  {
    "id": 7039776,
    "name": "黎锦晖音乐厅内景",
    "category": "学院教学一",
    "placeId": "music"
  },
  {
    "id": 15025481,
    "name": "黎锦晖音乐院",
    "category": "学院教学一"
  },
  {
    "id": 15025482,
    "name": "音乐学院-成乐楼",
    "category": "学院教学一"
  },
  {
    "id": 15025483,
    "name": "黎锦晖音乐院广场",
    "category": "学院教学一"
  },
  {
    "id": 15024089,
    "name": "土木工程学院校史馆",
    "category": "学院教学二"
  },
  {
    "id": 15024090,
    "name": "土木工程学院院史馆长廊",
    "category": "学院教学二"
  },
  {
    "id": 15024091,
    "name": "土木工程学院发展简史",
    "category": "学院教学二"
  },
  {
    "id": 15024092,
    "name": "土木工程学院发展科学研究",
    "category": "学院教学二"
  },
  {
    "id": 15024093,
    "name": "土木工程学院咖啡屋",
    "category": "学院教学二"
  },
  {
    "id": 15024138,
    "name": "风力发电创新研究院",
    "category": "学院教学二"
  },
  {
    "id": 6153669,
    "name": "土木工程学院－金属材料拉压实验室1",
    "category": "学院教学二"
  },
  {
    "id": 6153668,
    "name": "土木工程－大学生创新创业中心",
    "category": "学院教学二"
  },
  {
    "id": 15024221,
    "name": "生物园大门",
    "category": "学院教学二",
    "placeId": "biology"
  },
  {
    "id": 15024222,
    "name": "生态与生物多样性研究院",
    "category": "学院教学二",
    "placeId": "biology"
  },
  {
    "id": 15024223,
    "name": "生态与生物多样性研究实训基地",
    "category": "学院教学二",
    "placeId": "biology"
  },
  {
    "id": 6153663,
    "name": "建筑与艺术设计学院一院史馆",
    "category": "学院教学二"
  },
  {
    "id": 15024297,
    "name": "乡村建设双碳规划工程技术研究中心裝配中心",
    "category": "学院教学二"
  },
  {
    "id": 15024298,
    "name": "智能日照模拟系统",
    "category": "学院教学二"
  },
  {
    "id": 15025505,
    "name": "信息楼",
    "category": "学院教学二",
    "placeId": "information"
  },
  {
    "id": 15025506,
    "name": "罗克韦尔实验室",
    "category": "学院教学二"
  },
  {
    "id": 15025507,
    "name": "创新实验室一无人机",
    "category": "学院教学二"
  },
  {
    "id": 15025508,
    "name": "创新实验室一智能车调试室",
    "category": "学院教学二"
  },
  {
    "id": 15025509,
    "name": "计算机视觉技术室",
    "category": "学院教学二"
  },
  {
    "id": 15025510,
    "name": "高级过程控制I室",
    "category": "学院教学二"
  },
  {
    "id": 15025511,
    "name": "工业机器人l室",
    "category": "学院教学二"
  }
]
