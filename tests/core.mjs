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
  const missingName = { id: 'map-150-106' }
  for (const preferred of ['zh', 'zh-HK', 'zh-CN']) {
    const lang = createI18n(preferred)
    assert.equal(lang.name(n), '世界树')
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
