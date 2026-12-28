import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3 } from '../vendor/three.module.js'
import { placeAtlas } from '../src/placements.js'
import { lowerMarks } from '../src/lower-roots.js'
import { arrange } from '../src/worlds/index.js'
import { nodes } from '../data.js'
import { tree } from '../tree.js'
import { afterlife, afterlifeRegion } from '../src/afterlife.js'
import { placeRegion } from '../src/regions.js'

function verify(geometry) {
  for (const attribute of Object.values(geometry.attributes)) {
    assert.ok(attribute.array.every(Number.isFinite))
  }
  assert.ok(geometry.index.array.every((i) => i < geometry.attributes.position.count))
}

test('Crown wraps the fork, keeps Dreams behind it and clears the bark', () => {
  const rows = structuredClone(nodes)
  const { miniatures, courtOrigin } = placeAtlas(rows)
  arrange(miniatures)
  const find = (id) => rows.find((n) => n.id === id)
  const scene = new Scene()
  tree(scene, find('king'), courtOrigin).grow(1, { pixels: () => 200 })
  const vertices = scene.getObjectByName('Tree of Knowledge').geometry.attributes.position.array
  const gaps = new Map()
  for (const n of miniatures.filter((n) => n.region === 'crown')) {
    let squared = Infinity
    for (let i = 0; i < vertices.length; i += 3) {
      const dx = vertices[i] - n.x
      if (dx * dx >= squared) continue
      const dy = vertices[i + 1] - n.y,
        dz = vertices[i + 2] - n.z
      squared = Math.min(squared, dx * dx + dy * dy + dz * dz)
    }
    const gap = Math.sqrt(squared)
    assert.ok(Number.isFinite(n.z) && gap > n.scale * 0.48, n.id)
    gaps.set(n.id, gap)
  }
  for (const id of ['scp-2545', 'scp-3333', 'scp-2456']) assert.ok(find(id).z < -3, id)
  assert.ok(find('scp-3799').z - find('scp-1483').z > 5)
  for (const id of ['scp-354', 'scp-2853', 'scp-2456', 'scp-6800']) assert.ok(gaps.get(id) < 0.55, id)
  for (const id of ['scp-3812', 'scp-4785', 'map-938-759']) assert.ok(gaps.get(id) > 1, id)
})

test('The pale arch, hanging station and eastern root keep their map contacts', () => {
  const rows = structuredClone(nodes)
  const { miniatures, courtOrigin } = placeAtlas(rows)
  arrange(miniatures)
  const find = (id) => rows.find((n) => n.id === id)
  const scene = new Scene()
  const { grow, hiddenByTree } = tree(scene, find('king'), courtOrigin)
  grow(1, { pixels: () => 200 })
  const cam = { position: new Vector3(0, 0, 37), near: 0.035 }
  for (const id of Object.keys(lowerMarks)) assert.equal(hiddenByTree(cam, find(id)), false, id)
  const { position, pale } = scene.getObjectByName('Tree of Knowledge').geometry.attributes
  function distance(id, offset, white = false) {
    const n = find(id)
    const p = new Vector3().copy(n)
    p.y += n.scale * offset
    const v = new Vector3()
    let min = Infinity
    for (let i = 0; i < position.count; i++) {
      if (white && !pale.getX(i)) continue
      min = Math.min(min, v.fromBufferAttribute(position, i).distanceToSquared(p))
    }
    return Math.sqrt(min)
  }
  assert.ok(distance('map-317-2642', -0.38, true) < 0.12)
  assert.ok(distance('map-537-2948', 0.61) < 0.09)
  assert.ok(distance('map-1138-2579', 0) < 0.2)
  for (const id of ['scp-3004', 'scp-3890', 'scp-4525', 'map-1145-2690'])
    assert.ok(distance(id, -0.38) < 0.12, id)
})

test('Bark hides anchors behind the tree across camera moves and LOD changes', () => {
  const rows = structuredClone(nodes)
  const { miniatures, courtOrigin } = placeAtlas(rows)
  arrange(miniatures)
  const find = (id) => rows.find((n) => n.id === id)
  const { grow, hiddenByTree } = tree(new Scene(), find('king'), courtOrigin)
  const camera = { position: new Vector3(), near: 0.035 }
  for (const pixels of [12, 35, 65]) {
    grow(1, { pixels: () => pixels })
    camera.position.set(0, 9, 16)
    assert.equal(hiddenByTree(camera, find('scp-354')), false)
    camera.position.set(0, 9, -16)
    assert.equal(hiddenByTree(camera, find('scp-354')), true)
    assert.equal(hiddenByTree(camera, find('tree')), false)
    camera.position.set(16, 9, 0)
    assert.equal(hiddenByTree(camera, find('serpent')), true)
    assert.equal(hiddenByTree(camera, find('mainline')), false)
  }
})

test('Tree LOD preserves the trunk seam, twig distribution and deterministic motion clock', () => {
  const scene = new Scene()
  const { grow: draw } = tree(
    scene,
    nodes.find((n) => n.id === 'king'),
    nodes.find((n) => n.id === 'alagadda'),
  )
  const trunk = scene.getObjectByName('Tree of Knowledge')
  const leaves = scene.getObjectByName('Tree canopy')
  const drift = scene.getObjectByName('Falling leaves')
  const counts = []
  for (const pixels of [12, 35, 65, 12]) {
    draw(5, { pixels: () => pixels })
    verify(trunk.geometry)
    const { withered, position, pale, hell } = trunk.geometry.attributes
    let hellTip = 0
    let tip = Infinity
    for (const i of trunk.geometry.index.array) {
      if (hell.getX(i)) {
        const x = position.getX(i)
        assert.ok(x > 0 && x < 3.6 && Math.abs(position.getY(i)) < 1.1)
        assert.equal(withered.getX(i) + pale.getX(i), 0)
        hellTip = Math.max(hellTip, x)
      }
      if (!withered.getX(i)) continue
      assert.equal(pale.getX(i), 0)
      assert.ok(position.getX(i) < 0.5 && position.getY(i) < 2.1)
      tip = Math.min(tip, position.getY(i))
    }
    assert.ok(tip < 0.2)
    assert.ok(hellTip > 3.3)
    verify(leaves.geometry)
    verify(drift.geometry)
    const fixed = leaves.geometry.instanceCount
    const drops = drift.geometry.instanceCount
    assert.ok(drops > 0)
    for (const particleRatio of [0.28, 0.7, 1]) {
      draw(5, { pixels: () => pixels, particleRatio })
      assert.equal(drift.geometry.instanceCount, Math.round(drops * particleRatio))
      assert.equal(leaves.geometry.instanceCount, fixed)
    }
    assert.equal(leaves.material.uniforms.t.value, 5)
    counts.push([trunk.geometry.index.count, leaves.geometry.instanceCount])
  }
  assert.deepEqual(counts[0], counts[3])
  for (const key of [0, 1]) {
    assert.ok(counts[0][key] < counts[1][key] && counts[1][key] < counts[2][key])
  }
  assert.equal(counts[2][1], leaves.geometry.attributes.stem.count)
  const stems = leaves.geometry.attributes.stem
  const extent = new Box3().setFromBufferAttribute(stems).getSize(new Vector3())
  assert.ok(extent.x > 26 && extent.z > 17)
  for (const pixels of [12, 35, 65]) {
    draw(5, { pixels: () => pixels, visibleBox: () => false })
    assert.equal(leaves.visible, false)
    assert.equal(drift.visible, false)
    assert.ok(
      trunk.geometry.drawRange.count > 0 && trunk.geometry.drawRange.count < trunk.geometry.index.count,
    )
    draw(5, { pixels: () => pixels, visibleBox: () => true })
    assert.equal(leaves.visible, true)
    assert.equal(trunk.geometry.drawRange.count, Infinity)
  }
  for (const key of ['position', 'normal']) {
    const attribute = trunk.geometry.attributes[key]
    for (let i = 0; i <= 164; i++) {
      const left = new Vector3().fromBufferAttribute(attribute, i * 81)
      const right = new Vector3().fromBufferAttribute(attribute, i * 81 + 80)
      assert.ok(left.distanceTo(right) < 1e-5)
    }
  }
})

test('All nine afterlife pins match their meshes through LOD, selection, pause and culling', () => {
  const scene = new Scene()
  const rows = nodes.map((n) => ({ ...n }))
  placeRegion(afterlifeRegion, rows)
  const draw = afterlife(scene)
  assert.equal(scene.children.length, 9)
  for (const [id, shot] of Object.entries(afterlifeRegion.shots)) {
    const row = rows.find((n) => n.id === id)
    const mesh = scene.getObjectByName(shot.node)
    assert.ok(mesh.position.distanceTo(row) < 1e-6)
    verify(mesh.geometry)
    for (const [tier, pixels] of [
      [0, 15],
      [1, 90],
      [2, 198],
      [0, 15],
    ]) {
      draw(3, { visible: () => true, pixels: () => pixels })
      assert.equal(mesh.geometry.drawRange.count, mesh.userData.counts[tier])
    }
    draw(3, { visible: () => true, pixels: () => 10 }, id)
    assert.equal(mesh.geometry.drawRange.count, mesh.geometry.index.count)
    const orientation = mesh.rotation.y
    draw(3, { visible: () => true, pixels: () => 11 }, id)
    assert.equal(mesh.rotation.y, orientation)
  }
  draw(7, { visible: () => false })
  assert.ok(scene.children.every((n) => !n.visible))
})
