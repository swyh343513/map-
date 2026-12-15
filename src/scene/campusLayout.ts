import { mapPoint, places, type Point } from './campus'

const trace = (points: Point[]) => points.map(([x, y]) => mapPoint(x, y))

export const campusOutline = trace([
  [160,308],[575,308],[644,430],[795,430],[910,760],[1110,810],
  [1125,905],[1100,1020],[1100,1190],[1110,1330],[1085,1420],
  [1130,1580],[1040,1630],[902,1640],[570,1640],[570,1535],
  [646,1510],[670,1290],[610,1120],[600,1010],[559,913],
  [465,947],[150,947],[95,640],[46,600],[150,551],[160,480],
])

// Surrounding streets use the same schematic frame and sit below campus terrain.
export const contextOutline = trace([
  [105,190],[785,190],[905,405],[1000,705],[1325,715],
  [1345,1640],[1160,1700],[510,1700],[475,1060],[-25,1010],
  [-25,595],[95,490],
])
export const perimeterRoads = [
  trace([[95,275],[360,263],[690,240],[840,233]]),
  trace([[45,630],[100,880],[400,970],[570,975],[605,1220],[590,1470],[570,1650]]),
  trace([[690,240],[790,490],[907,750],[1030,783],[1160,800],[1190,1100],[1160,1400],[1200,1620]]),
  trace([[535,1660],[750,1650],[1010,1660],[1275,1630]]),
  trace([[475,1130],[570,1140],[605,1220]]),
  trace([[470,1310],[560,1310],[607,1300]]),
  trace([[480,1475],[565,1475],[635,1505]]),
  trace([[1200,925],[1300,935]]),
  trace([[1190,1140],[1315,1140]]),
  trace([[1175,1350],[1320,1350]]),
]

export const roads = [
  trace([[200,483],[350,483],[530,483],[640,483],[770,490]]),
  trace([[300,330],[330,475],[330,640],[330,805],[345,902]]),
  trace([[555,340],[555,480],[556,610],[555,760],[557,883],[650,960],[735,1060],[930,1120],[930,1400],[905,1600]]),
  trace([[180,650],[330,650],[425,635],[550,635],[675,650],[820,690]]),
  trace([[170,815],[330,815],[550,815],[660,780],[810,780],[950,800],[1110,830]]),
  trace([[185,900],[340,900],[550,900]]),
  trace([[680,480],[700,600],[760,730],[810,780]]),
  trace([[820,1035],[852,1052],[878,1063],[899,1072],[962,1097],[985,1120],[1080,1120]]),
  trace([[660,1150],[800,1150],[930,1120],[1080,1120]]),
  trace([[700,1290],[840,1310],[920,1335],[960,1348],[1085,1348]]),
  trace([[690,1510],[790,1510],[905,1510],[1085,1510]]),
  trace([[765,1320],[765,1505],[765,1590]]),
  trace([[1080,930],[1080,1120],[1080,1310],[1060,1510]]),
  trace([[145,855],[220,855],[265,900],[345,902]]),
  // West residential access road linking the C1–E0 dormitory blocks to the campus loop.
  trace([[180,650],[180,760],[220,815],[265,855]]),
  trace([[650,1490],[710,1490],[735,1510]]),
  trace([[685,1580],[735,1580],[795,1615],[905,1600]]),
]

const moonLakeCenter = places.find(place => place.id === 'lake')!.position
// The 2015 index map places Moon Lake across roughly F6–G8. Keep its curved
// shore within that footprint instead of letting it spread into neighbouring
// buildings and roads.
export const lake: Point[] = [
  [-19,-1],[-18,-4],[-13,-8],[-6,-10],[2,-9],[10,-7],[16,-4],[19,0],
  [18,3],[14,6],[9,8],[4,10],[0,9],[-3,7],[-2,4],[1,1],[-1,-1],
  [-7,-2],[-14,-1],
].map(([x,z]) => [moonLakeCenter[0] + x, moonLakeCenter[2] + z])

export const waters: Point[][] = [
  lake,
  // Minghu, between the north entrance and the northern athletics area. The
  // older trace was too small to read as a lake at whole-campus scale.
  trace([[400,635],[413,615],[447,605],[481,608],[512,625],[536,647],[523,671],[498,689],[464,698],[434,689],[412,670]]),
  trace([[668,1059],[699,1065],[722,1090],[719,1113],[687,1124],[660,1103],[656,1078]]),
  trace([[665,1315],[714,1320],[737,1360],[722,1400],[676,1396],[657,1355]]),
  trace([[610,1535],[659,1527],[680,1564],[660,1607],[608,1600]]),
]

export const walkingPaths = [
  [[-4,2],[-8,10],[2,22],[23,23],[46,13],[59,-2],[56,-18],[45,-26],[31,-27]] as Point[],
  trace([[800,909],[800,930],[810,946]]),
  [[31,0],[33.5,0.4],[35,1.7]] as Point[],
  [[44,12],[46,15],[48,17]] as Point[],
  trace([[735,808],[735,828],[740,842]]),
  trace([[338,610],[338,635],[330,650]]),
  trace([[903,1394],[903,1450],[905,1510],[905,1600]]),
  trace([[374,699],[390,682],[401,657],[425,635]]),
  trace([[590,530],[620,550],[660,580],[633,619],[620,653]]),
  trace([[646,1045],[634,1068],[640,1107],[673,1140],[718,1137],[742,1104]]),
  trace([[758,744],[780,760],[810,780]]),
  trace([[1010,1310],[1010,1348]]),
  trace([[745,1037],[760,1037],[767,1040]]),
  trace([[798,1120],[830,1135],[850,1158]]),
  trace([[215,327],[198,353],[205,390]]),
  trace([[660,469],[678,482],[700,500]]),
  trace([[193,613],[204,638],[225,650]]),
  trace([[170,754],[183,780],[195,815]]),
  trace([[1045,1565],[1060,1588],[1010,1597]]),
  trace([[849,1516],[875,1532],[902,1545]]),
  trace([[785,1045],[807,1045],[820,1035]]),
  trace([[490,780],[515,780],[530,780]]),
  trace([[843,1337],[867,1325],[905,1335]]),
  trace([[954,1265],[960,1295],[960,1348]]),
  trace([[958,1558],[942,1578],[905,1600]]),
]

export type HousingBlock = {
  placeId: string
  position: Point
  width: number
  depth: number
  floors: number
  color: string
  surrounding?: boolean
}

function housingGrid(id: string, columns: number, rows: number, gapX: number, gapZ: number, width: number, depth: number, drift = 0): HousingBlock[] {
  const place = places.find(item => item.id === id)!
  return Array.from({ length: columns * rows }, (_, index) => {
    const row = Math.floor(index / columns)
    return {
      placeId: id,
      position: [
        place.position[0] + (index % columns - (columns - 1) / 2) * gapX + (row - (rows - 1) / 2) * drift,
        place.position[2] + (row - (rows - 1) / 2) * gapZ,
      ],
      width, depth,
      floors: id.startsWith('faculty') ? 4 : 6,
      color: id.startsWith('faculty') ? '#d9c6ab' : ['#e4dfca', '#ddd8c5', '#e8dfcf'][index % 3],
    }
  })
}

const housingCandidates: HousingBlock[] = [
  ...housingGrid('dorm7',2,5,12,5.4,9,3.4,2),
  ...housingGrid('dorm8',2,8,12,5.8,9,3.6,1.7),
  ...housingGrid('dorm6',2,3,11,6.5,8.2,3.6,-2),
  ...housingGrid('dorm5',2,3,10,5.5,7.8,3.4),
  ...housingGrid('dorm4',2,3,11,5,8.5,3.2),
  ...housingGrid('dorm3',2,2,9,4,6.8,3.4),
  ...housingGrid('dorm2',1,8,0,5,8,3.2),
  ...housingGrid('dorm1',2,5,10,5,7.8,3.2),
  ...housingGrid('faculty',5,3,11,5.5,8.5,3.4),
  ...housingGrid('faculty-south',2,5,9.5,4.6,7.2,3.2),
  ...housingGrid('faculty-west',2,3,9,4.5,7,2.8),
  ...housingGrid('faculty-southwest',1,4,0,4.5,8,3),
  ...housingGrid('faculty-south-edge',2,2,7,4,5.5,2.8),
  ...housingGrid('perimeter-west',3,7,10,6.2,6.8,3.6).map((block, index) => ({
    ...block, surrounding: true, floors: 3 + index % 3, color: '#c9cbbd',
  })),
  ...housingGrid('perimeter-east',2,12,12,7.4,8.2,4.1).map((block, index) => ({
    ...block, surrounding: true, floors: 3 + index % 4, color: '#ced1c5',
  })),
  ...housingGrid('perimeter-north',9,2,7,4.6,5.4,2.9).map((block, index) => ({
    ...block, surrounding: true, floors: 3 + index % 2, color: '#c9cfc2',
  })),
]

function segmentIntersectsBox(a: Point, b: Point, cx: number, cz: number, halfWidth: number, halfDepth: number) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  let enter = 0
  let leave = 1
  for (const [origin, delta, min, max] of [
    [a[0], dx, cx - halfWidth, cx + halfWidth],
    [a[1], dz, cz - halfDepth, cz + halfDepth],
  ]) {
    if (Math.abs(delta) < 1e-8) {
      if (origin < min || origin > max) return false
      continue
    }
    let first = (min - origin) / delta
    let last = (max - origin) / delta
    if (first > last) [first, last] = [last, first]
    enter = Math.max(enter, first)
    leave = Math.min(leave, last)
    if (enter > leave) return false
  }
  return true
}

function boxOverlapsPolygon(block: HousingBlock, polygon: Point[]) {
  const [x, z] = block.position
  const left = x - block.width / 2
  const right = x + block.width / 2
  const top = z - block.depth / 2
  const bottom = z + block.depth / 2
  const corners: Point[] = [[left,top],[right,top],[right,bottom],[left,bottom]]
  if (corners.some(([px,pz]) => insidePolygon(px,pz,polygon))) return true
  if (polygon.some(([px,pz]) => px >= left && px <= right && pz >= top && pz <= bottom)) return true
  return polygon.some((point,index) => segmentIntersectsBox(point,polygon[(index+1)%polygon.length],x,z,block.width/2,block.depth/2))
}

function crossesRoutes(block: HousingBlock, routes: Point[][], clearance: number) {
  const [x,z] = block.position
  return routes.some(route => route.slice(1).some((point,index) => segmentIntersectsBox(
    route[index], point, x, z, block.width/2 + clearance, block.depth/2 + clearance,
  )))
}

// The old grid generator placed housing through road centre-lines and over
// both athletics ovals. Keep each mapped housing cluster, but remove only the
// individual building footprints that collide with streets, paths, water,
// sports grounds or mapped landmark buildings.
export const housingBlocks: HousingBlock[] = housingCandidates.filter(block => {
  if (!block.surrounding && !insidePolygon(block.position[0], block.position[1], campusOutline)) return false

  if (places.some(place => place.model
    && Math.abs(block.position[0] - place.position[0]) < (block.width + place.footprint[0]) / 2 + 1
    && Math.abs(block.position[1] - place.position[2]) < (block.depth + place.footprint[1]) / 2 + 1)) return false

  if (places.some(place => place.id.endsWith('-field')
    && Math.abs(block.position[0] - place.position[0]) < (block.width + place.footprint[0]) / 2 + 2
    && Math.abs(block.position[1] - place.position[2]) < (block.depth + place.footprint[1]) / 2 + 2)) return false

  if (waters.some(water => boxOverlapsPolygon(block,water))) return false
  if (crossesRoutes(block,roads,4.2) || crossesRoutes(block,walkingPaths,2.4)) return false
  return true
})

export const sportPlaces = places.filter(place => place.id.endsWith('-field'))
export const courts = [
  ...trace([[430,350],[460,350],[490,350],[530,550],[550,550],[578,743],[600,743],[680,1190],[680,1225],[680,1260]]),
]

export function insidePolygon(x: number, z: number, polygon: Point[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]
    const [xj, zj] = polygon[j]
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

