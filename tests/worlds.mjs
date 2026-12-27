import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from '../vendor/three.module.js'
import { nodes } from '../data.js'
import { placeAtlas, mapped } from '../src/placements.js'
import { worlds } from '../src/worlds/index.js'
import { createI18n } from '../src/core/i18n.js'

function build() {
  const rows = structuredClone(nodes)
  const { miniatures } = placeAtlas(rows)
  const scene = new Scene()
  const update = worlds(scene, miniatures)
  return { rows, scene, update, miniatures }
}

test('Every mapped file has a dedicated shot or an established overview', () => {
  const { rows, scene, miniatures } = build()
  assert.deepEqual(
    rows
      .filter((n) => !mapped(n))
      .map((n) => n.id)
      .sort(),
    ['scp-239', 'scp-999'],
  )
  assert.deepEqual(
    rows
      .filter((n) => mapped(n) && !n.shot)
      .map((n) => n.id)
      .sort(),
    ['king', 'tree', 'voru'],
  )
  for (const n of miniatures) {
    assert.ok(scene.getObjectByName(n.shot.node).position.equals(new Vector3().copy(n)), n.id)
    if (n.id.startsWith('scp-')) assert.equal(n.art, 'tableau', n.id)
  }
  const red = rows.find((n) => n.id === 'scp-6996')
  assert.match(createI18n('zh-CN').wiki(red).url, /scp-wiki-cn\.wikidot\.com\/scp-6996$/)
  assert.match(createI18n('en').wiki(red).url, /scp-wiki\.wikidot\.com\/scp-6996$/)
  assert.deepEqual(build().rows, rows)
})

test('Batched miniatures remain finite and clear the previous view across all tiers', () => {
  const { scene, update, miniatures } = build()
  const totals = []
  for (const px of [1, 23, 220, -1, 1]) {
    update(1, { visible: () => px > 0, pixels: () => px })
    let triangles = 0,
      calls = 0
    scene.traverseVisible((o) => {
      if (!o.isInstancedMesh || !o.count) return
      calls++
      const m = o.instanceMatrix
      assert.ok(m.count >= o.count)
      assert.ok(m.array.every(Number.isFinite), o.name)
      assert.ok(o.instanceColor.array.every(Number.isFinite), o.name)
      triangles += (o.count * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
    })
    if (px === 1) {
      assert.equal(calls, 2)
      assert.equal(
        scene.getObjectByName('Worlds +gem').count + scene.getObjectByName('Timelines 0').count,
        miniatures.length,
      )
    }
    totals.push(triangles)
  }
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2])
  assert.equal(totals[3], 0)
  assert.equal(totals[4], totals[0])
})
