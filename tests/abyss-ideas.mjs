import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from '../vendor/three.module.js'
import { nodes } from '../data.js'
import { abyss } from '../abyss.js'
import { koru } from '../src/lower-roots.js'
import { deep } from '../src/abyss-region.js'
import { ideas, landmarks, noospheres } from '../noosphere.js'
import { placeRegion } from '../src/regions.js'

function geometryCount(scene) {
  let triangles = 0
  scene.traverse(({ geometry, isMesh }) => {
    if (!geometry) return
    const count = geometry.attributes.position.count
    for (const attr of Object.values(geometry.attributes)) {
      assert.equal(attr.count, count)
      assert(attr.array.every(Number.isFinite))
    }
    if (geometry.index) {
      assert(geometry.index.array.every((i) => i < count))
    }
    if (isMesh) triangles += (geometry.index?.count ?? count) / 3
    geometry.computeBoundingSphere()
    assert(Number.isFinite(geometry.boundingSphere.radius))
  })
  return triangles
}

function checkRegion(config, setup) {
  const scene = new T.Scene()
  const local = nodes.map((n) => ({ ...n }))
  for (const n of local) if (landmarks[n.id]) [n.x, n.y, n.z] = landmarks[n.id]
  placeRegion(config, local)
  const animate = setup(scene, local)
  const midpoint = config === deep ? 35 : 60
  const counts = [5, midpoint, 240, 5].map((sample) => {
    animate(1, { pixels: () => sample })
    return geometryCount(scene)
  })
  assert(counts[0] < counts[1] && counts[1] < counts[2])
  assert.equal(counts[3], counts[0])
  animate(1, { pixels: () => 240 })
  scene.updateMatrixWorld(true)
  for (const [id, shot] of Object.entries(config.shots)) {
    const n = local.find((item) => item.id === id)
    const anchor = new T.Vector3(n.x, n.y, n.z)
    const object = scene.getObjectByName(shot.node)
    assert(object, id)
    if (config === ideas) assert(anchor.distanceTo(object.position) < 1e-6, id)
    // The gate is an open knot. Its anchor is intentionally inside the opening.
    if (id === 'scp-5800') continue
    const eye = new T.Vector3(...shot.direction).normalize()
    const start = anchor.clone().addScaledVector(eye, 2 * shot.size[1])
    const ray = new T.Raycaster(start, eye.negate(), 0, 2 * shot.size[1] + 0.6)
    const first = ray.intersectObject(scene, true).find(({ object }) => object.isMesh)
    assert(first && object.getObjectById(first.object.id), id)
  }
  return { scene, animate }
}

test('Voru meshes change detail and keep the Unreality lens clear of the shell', () => {
  const { scene, animate } = checkRegion(deep, (scene, data) =>
    abyss(
      scene,
      Math.random,
      data.find((n) => n.id === 'king'),
    ),
  )
  // Follow the indexed mesh, since the tiers share a position buffer.
  for (const pixels of [5, 35, 240]) {
    animate(1, { pixels: () => pixels })
    const stream = scene.getObjectByName('Dwellers').geometry
    let top = new T.Vector3(0, -Infinity, 0)
    const v = new T.Vector3()
    for (const i of stream.index.array) {
      if (stream.attributes.flow.getX(i) > 1) continue
      v.fromBufferAttribute(stream.attributes.position, i)
      if (v.y > top.y) top.copy(v)
    }
    assert.ok(top.distanceTo(new T.Vector3(...koru)) < 1e-5)
  }
  const lens = scene.getObjectByName('Unreality')
  const shell = scene.getObjectByName('Remains of the First Hytoth')
  const { index, attributes } = shell.geometry
  const triangle = new T.Triangle(),
    origin = new T.Vector3(),
    closest = new T.Vector3()
  for (let i = 0; i < 12; i++) {
    animate(i * 1.4, { pixels: () => 130 })
    scene.updateMatrixWorld(true)
    const matrix = lens.matrixWorld.clone().invert().multiply(shell.matrixWorld)
    for (let j = 0; j < index.count; j += 3) {
      triangle.setFromAttributeAndIndices(
        attributes.position,
        index.getX(j),
        index.getX(j + 1),
        index.getX(j + 2),
      )
      triangle.a.applyMatrix4(matrix)
      triangle.b.applyMatrix4(matrix)
      triangle.c.applyMatrix4(matrix)
      // Leave room for the additional 0.055 vertical displacement in the shader.
      assert(triangle.closestPointToPoint(origin, closest).length() > 1 + 0.055 / lens.scale.y)
    }
  }
})

test('Noosphere anchors, breach and articulated star survive detail changes', () => {
  const { animate } = checkRegion(ideas, noospheres)
  animate(1)
})
