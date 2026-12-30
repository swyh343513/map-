import assert from 'node:assert/strict'
import { places } from '../src/scene/campus.ts'
import { roads, walkingPaths } from '../src/scene/campusLayout.ts'
import { buildRoadMesh } from '../src/scene/roadMesh.ts'
import { perimeterRoads } from '../src/scene/campusLayout.ts'
import { signs } from '../src/scene/wayfinding.ts'

const roadMesh = buildRoadMesh()
const oldTriangles = 160 * (perimeterRoads.length * 2 + roads.length * 3 + walkingPaths.length)
assert.ok(roadMesh.index.count / 3 < oldTriangles / 2)
const { position, color, normal } = roadMesh.attributes
assert.equal(position.count, color.count)
assert.equal(position.count, normal.count)
assert.ok(position.array.every(Number.isFinite))
assert.ok(roadMesh.index.array.every((i) => i < position.count))
// Straight sections should run in the same direction at both edges, not twist.
const [start, end] = perimeterRoads[0]
for (const i of [0, 1]) {
  assert.ok(Math.abs(position.getX(i + 6) - position.getX(i) - (end[0] - start[0])) < 0.0001)
  assert.ok(Math.abs(position.getZ(i + 6) - position.getZ(i) - (end[1] - start[1])) < 0.0001)
}
roadMesh.dispose()
assert.equal(Object.keys(signs).length, places.length)
assert.equal(signs.dining8.kind, '餐饮')
assert.equal(signs.teaching8.kind, '教学科研')
assert.equal(signs.library.kind, '图书馆')
console.log(
  `PASS ${places.length} map signs, ${roadMesh.index.count / 3} road triangles (was ${oldTriangles})`,
)
