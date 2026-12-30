import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three'
import type { Point } from './campus.ts'
import { perimeterRoads, roads, walkingPaths } from './campusLayout.ts'

// All strips follow the same centre line. Only the rendered surface is sampled;
// the routing graph continues to use the original campus coordinates.
export function buildRoadMesh() {
  const positions: number[] = [],
    colors: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  function add(routes: Point[][], layers: [width: number, height: number, color: string][]) {
    const strips = layers.map(([width, y, hex]) => ({ half: width / 2, y, color: new Color(hex) }))
    for (const points of routes) {
      const path = points.map(([x, z]) => new Vector3(x, 0, z))
      const curve = path.length > 2 ? new CatmullRomCurve3(path, false, 'catmullrom', 0.14) : null
      // One quad suffices for a straight segment; sample curved routes at every knot.
      const count = points.length === 2 ? 1 : (points.length - 1) * 10
      const point = new Vector3(),
        tangent = new Vector3()
      const stride = strips.length * 2
      for (let i = 0; i <= count; i++) {
        if (curve) {
          curve.getPoint(i / count, point)
          curve.getTangent(i / count, tangent)
        } else {
          point.copy(path[i])
          tangent.subVectors(path[1], path[0]).normalize()
        }
        for (const { half, y, color } of strips) {
          const v = positions.length / 3
          const dx = -tangent.z * half,
            dz = tangent.x * half
          positions.push(point.x + dx, y, point.z + dz, point.x - dx, y, point.z - dz)
          colors.push(color.r, color.g, color.b, color.r, color.g, color.b)
          normals.push(0, 1, 0, 0, 1, 0)
          if (i) indices.push(v - stride, v, v - stride + 1, v - stride + 1, v, v + 1)
        }
      }
    }
  }
  add(perimeterRoads, [
    [4.6, 0.012, '#ddd8c9'],
    [3.5, 0.019, '#919d9e'],
    [0.085, 0.023, '#f0cf87'],
  ])
  add(roads, [
    [3.1, 0.025, '#ddcfb6'],
    [2.46, 0.035, '#fff5d9'],
    [2.25, 0.045, '#818f94'],
  ])
  add(walkingPaths, [[1.15, 0.058, '#efc88e']])
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geometry
}
