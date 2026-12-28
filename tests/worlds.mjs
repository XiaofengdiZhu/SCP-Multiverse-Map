import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, PerspectiveCamera } from '../vendor/three.module.js'
import { baseline, createAreaLabels } from '../src/ui/area-labels.js'
import { areas } from '../src/areas.js'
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

test('Three Foundation entries share one instanced relief and retain separate names', () => {
  const { rows, scene, update } = build()
  const zh = createI18n('zh-CN')
  const names = ['map-982-1181', 'map-1569-391', 'map-1431-778'].map((id) => {
    const n = rows.find((item) => item.id === id)
    assert.equal(n.art, 'tableau')
    return zh.name(n)
  })
  assert.deepEqual(names, ['欢乐基金会', '多元宇宙基金会', '元基金会'])
  for (const pixels of [23, 220, 1]) {
    update(1, { visible: () => true, pixels: () => pixels })
    const mesh = scene.getObjectByName('Worlds emblem')
    assert.equal(mesh.count, pixels === 1 ? 0 : 3)
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  }
})

test('Area names stay upright as the baseline turns edge-on and reverses', () => {
  const a = { x: 0, y: 60 },
    b = { x: 110, y: 0 },
    m = { x: 55, y: 15 }
  const front = baseline(a, m, b)
  assert.deepEqual(baseline(b, m, a), front)
  assert.ok(front.angle < 0 && front.u > 0 && front.bend > 0)
  assert.equal(Math.abs(baseline(a, m, { x: 0, y: 0 }).angle), 0)
})

test('Five narrative titles share one shot with SCP-3812 between the upper partitions', () => {
  const { rows, scene } = build()
  const find = (id) => rows.find((n) => n.id === id)
  const planes = scene.getObjectByName('Narrative partitions').geometry.attributes.position
  const heights = [...new Set(Array.from({ length: planes.count }, (_, i) => planes.getY(i)))].sort(
    (a, b) => b - a,
  )
  assert.equal(heights.length, 4)
  const titles = ['map-150-106', 'map-161-207', 'map-184-274', 'map-165-300'].map(find)
  const us = find('map-114-98')
  const author = find('map-220-242')
  assert.equal(find('scp-3812').x, (find('scp-5500').x + author.x) / 2)
  assert.equal(author.y, find('scp-5500').y)
  assert.ok(author.x > find('scp-5500').x)
  const left = find('scp-423'),
    right = find('scp-3143')
  assert.ok(left.x < right.x && left.y === right.y && left.y < titles[3].y)
  for (const [top, bottom] of [
    [left, find('scp-4028')],
    [right, find('scp-2747')],
  ]) {
    assert.ok(top.x === bottom.x && top.y > bottom.y)
  }
  assert.ok(find('scp-5500').y < titles[1].y && find('scp-5500').y > heights[2])
  const target = (n) => new Vector3().copy(n).add(new Vector3(...n.shot.overview.offset))
  for (const n of [us, ...titles]) assert.ok(target(n).distanceTo(target(titles[0])) < 1e-6)
  const rowsY = [titles[0].y, find('scp-3812').y, ...titles.slice(1).map((n) => n.y)]
  heights.forEach((y, i) => assert.ok(rowsY[i] > y && y > rowsY[i + 1]))
})

test('Area lines match their catalogue language and overview shots preserve model sizes', () => {
  const { rows } = build()
  const zh = createI18n('zh-CN')
  const en = createI18n('en')
  for (const id of Object.keys(areas)) {
    const n = rows.find((item) => item.id === id)
    for (const lang of [en, zh]) assert.equal(lang.areaLines(n).join(' '), lang.name(n))
    if (areas[id].overview) assert.ok(n.shot.overview.size[0] > n.scale * n.shot.size[0])
    else assert.ok(n.shot || id === 'voru', id)
  }
  assert.deepEqual(zh.areaLines({ id: 'map-317-2642' }), ['乌有意'])
  assert.deepEqual(zh.areaLines({ id: 'map-1556-2678' }), ['Great', 'Wastes'])
})

test('Area names fade with partial cover and release their hit targets up close or behind bark', () => {
  const { rows } = build()
  const n = rows.find((r) => r.id === 'map-1556-2678')
  const cam = new PerspectiveCamera(46, 1.5, 0.035, 240)
  const state = { W: 1080, H: 720, rendering: true, density: 1, motion: false }
  let covered = 0,
    zones = 0
  const noop = () => {}
  const g = {
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    strokeText: noop,
    fillText: noop,
    measureText: () => ({ width: 18 }),
  }
  const { drawAreas } = createAreaLabels({
    state,
    cam,
    g,
    labelOrder: [n],
    i18n: createI18n('en'),
    zone: () => zones++,
    dock: () => 0,
    hiddenByTree: () => covered-- > 0,
  })
  function view(distance, count) {
    cam.position.copy(n)
    cam.position.z += distance
    cam.updateMatrixWorld()
    covered = count
    zones = 0
    drawAreas(() => false, [])
    return zones
  }
  assert.ok(view(25, 0) > 0)
  const clear = g.globalAlpha
  assert.ok(view(25, 3) > 0)
  assert.ok(g.globalAlpha < clear)
  assert.equal(view(25, 7), 0)
  assert.equal(view(2, 0), 0)
  assert.ok(view(25, 0) > 0)
})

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
