import { createFocusProbe } from '../src/focus.js'
import { grid, levels, lodView, streamLevels } from '../src/lod.js'
import { PerspectiveCamera, Vector3 } from '../vendor/three.module.js'
import { nodes } from '../data.js'
import { orderCatalog } from '../catalog.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { locales } from '../locales/index.js'
import { createI18n, searchable } from '../src/core/i18n.js'
import { storage } from '../src/core/storage.js'
import { characters, textLayout } from '../src/ui/text.js'

test('UI language keys and placeholders match the fallback', () => {
  const [base, ...others] = locales
  const slots = (s) => s.match(/\{\w+\}/g)?.sort() || []
  for (const { messages } of others) {
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(base.messages).sort())
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), key)
      assert.deepEqual(slots(value), slots(base.messages[key]), key)
    }
  }
})
test('locale matching, independent article fields and links', () => {
  const n = { id: 'tree' }
  const en = createI18n('en')
  const missingName = { id: 'map-1556-2678' }
  for (const preferred of ['zh', 'zh-HK', 'zh-CN']) {
    const lang = createI18n(preferred)
    assert.equal(lang.name(n), '世界树')
    assert.deepEqual(lang.areaLines({ id: 'map-150-106' }), ['读者与作者'])
    assert.equal(lang.name({ id: 'map-114-98' }), '我们')
    assert.equal(lang.name(missingName), en.name(missingName))
    assert.notEqual(lang.description(missingName), en.description(missingName))
    assert.equal(lang.wiki(n).url, 'https://scp-wiki-cn.wikidot.com/dust-and-blood')
    assert.equal(lang.wiki({ id: 'map-203-1104' }).label, '英文资料')
    assert.equal(lang.t('settings.particles', { count: 70 }), '70% 粒子')
  }
  const lang = createI18n('unknown')
  assert.equal(lang.locale, 'en')
  assert.equal(lang.wiki(n).url, 'https://scp-wiki.wikidot.com/canon-hub')
  assert.equal(lang.wiki({ id: 'unknown' }), undefined)
  assert.ok(searchable(n, 'name').includes('世界树'))
  assert.ok(searchable({ id: 'scp-173' }, 'aliases').includes('peanut'))
  lang.cycle()
  assert.equal(lang.locale, 'zh-CN')
})
test('localized entries use stable node IDs and do not mutate map data', () => {
  const ids = new Set(nodes.map((n) => n.id))
  assert.equal(ids.size, nodes.length)
  for (const n of nodes) {
    assert.ok(locales[0].entries[n.id]?.name, n.id)
    assert.deepEqual(Object.keys(n).sort(), ['id', 'x', 'y', 'z'])
  }
  for (const locale of locales) {
    for (const id of Object.keys(locale.entries)) assert.ok(ids.has(id), id)
  }
  const { ordered, labelOrder } = orderCatalog([], nodes)
  for (const order of [ordered, labelOrder]) assert.deepEqual(new Set(order.map((n) => n.id)), ids)
})
test('every selectable object has a readable card and a wiki destination in every locale', () => {
  const hosts = new Set([
    'scp-wiki.wikidot.com',
    'scp-wiki-cn.wikidot.com',
    'wanderers-library.wikidot.com',
  ])
  for (const { id } of locales) {
    const lang = createI18n(id)
    for (const n of nodes) {
      assert.ok(lang.description(n).trim(), n.id)
      const link = lang.wiki(n)
      assert.ok(link?.label && !link.label.startsWith('wiki.'), n.id)
      const url = new URL(link.url)
      assert.equal(url.protocol, 'https:')
      assert.ok(hosts.has(url.hostname) && url.pathname.length > 1, n.id)
    }
  }
})
test('corrected names remain searchable and card links distinguish background reading', () => {
  const zh = createI18n('zh-CN')
  const en = createI18n('en')
  const hopper = { id: 'map-414-2455' }
  assert.ok(en.wiki(hopper).url.startsWith('https://wanderers-library.wikidot.com/'))
  assert.ok(zh.wiki(hopper).url.startsWith('https://scp-wiki-cn.wikidot.com/wanderers:'))
  assert.ok(searchable({ id: 'map-423-2931' }, 'aliases').includes('Moon Tasha'))
  assert.equal(zh.wiki({ id: 'map-238-796' }).label, '相关资料（中文）')
  assert.equal(zh.wiki({ id: 'scp-3458' }).label, '英文资料')
})
test('scarlet domain links use verified branches and preserve the English-only city', () => {
  const zh = createI18n('zh-CN')
  const en = createI18n('en')
  for (const [id, slug] of [
    ['map-680-3261', 'lord-jeser'],
    ['map-759-3362', 'dust-and-blood'],
    ['map-778-3345', 'dust-and-blood'],
    ['scp-2317', 'scp-2317'],
  ]) {
    assert.equal(zh.wiki({ id }).url, 'https://scp-wiki-cn.wikidot.com/' + slug)
    if (slug === 'dust-and-blood') {
      assert.equal(en.wiki({ id }).url, zh.wiki({ id }).url)
      assert.equal(en.wiki({ id }).label, 'Wiki (中文)')
    } else assert.equal(en.wiki({ id }).url, 'https://scp-wiki.wikidot.com/' + slug)
  }
  const city = { id: 'scp-6462' }
  assert.equal(zh.name(city), en.name(city))
  assert.equal(zh.wiki(city).url, 'https://scp-wiki.wikidot.com/scp-6462')
})
test('legacy preferences migrate and invalid data is isolated', () => {
  const map = new Map([
    ['pins', '["king",7]'],
    ['quality', '9'],
    ['density', '0'],
  ])
  const host = { localStorage: { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) } }
  const s = storage(host)
  assert.deepEqual([...s.bookmarks()], ['king'])
  assert.equal(s.level('quality'), 1)
  assert.equal(s.level('density'), 0)
  s.set('pins', 'bad')
  assert.equal(storage(host).bookmarks().size, 0)
  assert.equal(map.get('pins'), '["king",7]')
})
test('denied browser storage falls back to memory', () => {
  const s = storage({
    get localStorage() {
      throw new Error('denied')
    },
  })
  assert.equal(s.level('quality'), 1)
  s.set('quality', 2)
  assert.equal(s.level('quality'), 2)
})
test('long tokens wrap, graphemes stay intact and layouts are cached', () => {
  let calls = 0
  const layout = textLayout({
    measureText(s) {
      calls++
      return { width: characters(s).length }
    },
  })
  const text = 'a👩‍💻b0123456789中文'
  const lines = layout.wrap(text, 3, 12)
  assert.equal(lines.join(''), text)
  assert.ok(lines.every((s) => characters(s).length <= 3))
  assert.equal(layout.clip(text, 3, 12), 'a👩‍💻…')
  const count = calls
  assert.equal(lines, layout.wrap(text, 3, 12))
  assert.equal(calls, count)
})

test('LOD hysteresis tolerates boundary jitter and camera jumps', () => {
  const choose = levels(100, 200)
  assert.deepEqual([50, 101, 110, 98, 87, 230, 199, 175, 30].map(choose), [0, 0, 1, 1, 0, 2, 2, 1, 0])
})

test('LOD respects projection, quality and off-axis viewports', () => {
  const cam = new PerspectiveCamera(90, 1, 0.1, 100)
  const view = lodView()
  const target = new Vector3(0, 0, -10)
  view.update(cam, 800, 1)
  assert.ok(Math.abs(view.pixels(target, 2) - 80) < 1e-6)
  assert.ok(!view.visible(new Vector3(0, 0, 1), 0.1))
  cam.setViewOffset(800, 800, 600, 0, 800, 800)
  view.update(cam, 800, 0)
  assert.ok(view.pixels(target, 2) < 80)
  assert.ok(!view.visible(target, 1))
})

test('LOD strips retain the terminal ring and close wrapped seams', () => {
  const open = [],
    closed = []
  grid(open, 5, 7, 5, 3)
  grid(closed, 5, 7, 5, 3, { wrap: true })
  assert.equal(Math.max(...open), 52)
  assert.equal(Math.max(...closed), 43)
  assert.deepEqual(closed.slice(-6), [38, 35, 40, 38, 40, 43])
})

test('Late downloads follow the live view and fly-through skips mid', async () => {
  const finish = {}
  const resolve = streamLevels(
    (tier) =>
      new Promise((done) => {
        finish[tier] = done
      }),
  )
  assert.equal(resolve(0, 0), undefined)
  finish[0]('far')
  await Promise.resolve()
  assert.equal(resolve(2, 5, true), 'far')
  assert.equal(finish[2], undefined)
  assert.equal(resolve(1, 10), 'far')
  assert.equal(resolve(2, 100), 'far')
  assert.equal(finish[1], undefined)
  assert.equal(resolve(0, 200), 'far')
  finish[2]('near')
  await Promise.resolve()
  assert.equal(resolve(0, 300), 'far')
  assert.equal(resolve(2, 400), 'near')
})

test('screen center uses the nearest surface, respects view offset and samples every 500 ms', () => {
  const region = (id, x, z, depth) => ({
    config: { id, scale: 0.5, bounds: { min: [-1, -1, -depth], max: [1, 1, depth] } },
    origin: new Vector3(x, 0, z),
  })
  const probe = createFocusProbe([
    region('other', 0, -4, 0.5),
    region('city', 0, -6, 5),
    region('side', 2, -4, 1),
  ])
  const cam = new PerspectiveCamera(90, 1, 0.01, 100)
  assert.equal(probe.sample(cam, null, 0), 'city')
  cam.setViewOffset(100, 100, 25, 0, 100, 100)
  assert.equal(probe.sample(cam, null, 499), 'city')
  assert.equal(probe.sample(cam, null, 500), 'side')
  assert.equal(probe.sample(cam, 'city', 1000), null)
  cam.clearViewOffset()
  assert.equal(probe.sample(cam, 'city', 1500), 'city')
  assert.equal(probe.sample(cam, 'other', 2000), 'other')
  cam.lookAt(0, 0, 1)
  assert.equal(probe.sample(cam, null, 2500), null)
})
