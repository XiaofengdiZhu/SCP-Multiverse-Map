import { characters } from './src/ui/text.js'
// Offsets refer to the source string, never to the visual line breaks.
export function detailSelection(g) {
  let source = '',
    rows = [],
    start = 0,
    end = 0,
    press = null,
    timer,
    view,
    handles = [],
    touch = false

  const words = Intl.Segmenter && new Intl.Segmenter(undefined, { granularity: 'word' })
  const selected = () => source.slice(Math.min(start, end), Math.max(start, end))
  function release() {
    clearTimeout(timer)
    press = null
  }
  function clear() {
    release()
    start = end = 0
    handles = []
  }
  let previous
  function layout(title, body, card, size, scroll) {
    handles = []
    if (
      previous &&
      title === previous.title &&
      body === previous.body &&
      size === previous.size &&
      scroll === previous.scroll &&
      card.x === previous.x &&
      card.y === previous.y &&
      card.body.h === view.h
    )
      return
    previous = { title, body, size, scroll, x: card.x, y: card.y }
    const raw = title.join('') + '\n' + body.join('')
    if (raw !== source) {
      clear()
      source = raw
    }
    view = card.body
    let index = 0
    rows = []
    function add(s, y, heading) {
      rows.push({
        s,
        y,
        x: card.x + 21,
        index,
        last: index + s.length,
        heading,
        font: heading
          ? '600 ' + size + 'px "Segoe UI", "Microsoft YaHei", sans-serif'
          : '500 14px "Segoe UI", "Microsoft YaHei", sans-serif',
      })
      index += s.length
    }
    title.forEach((s, i) => add(s, card.y + 65 + 24 * i, true))
    index++
    body.forEach((s, i) => add(s, view.y + 11 + 23 * i - scroll, false))
    handles = []
  }
  function width(r, n) {
    g.font = r.font
    return g.measureText(r.s.slice(0, n - r.index)).width
  }
  function locate(x, y, strict = false) {
    if (!view || !rows.length) return
    const heading = y < view.y
    const candidates = rows.filter((r) => r.heading === heading)
    const row = candidates.reduce((a, b) => (Math.abs(a.y - y) < Math.abs(b.y - y) ? a : b))
    const dx = x - row.x
    if (
      strict &&
      (Math.abs(y - row.y) > 13 || y > view.y + view.h || dx < -5 || dx > width(row, row.last) + 5)
    )
      return
    let offset = row.index
    if (dx > 0) {
      let last = 0
      for (const segment of characters(row.s)) {
        const next = width(row, offset + segment.length)
        if (dx < (last + next) / 2) break
        offset += segment.length
        last = next
      }
    }
    const char = offset > row.index && width(row, offset) > dx ? offset - 1 : offset
    return { offset, row, char }
  }
  function word(hit) {
    const i = Math.max(hit.row.index, Math.min(hit.char, hit.row.last - 1))
    const part = words?.segment(source).containing(i)
    start = part?.index ?? i
    end = start + (part?.segment.length ?? 1)
  }
  function begin(e) {
    const x = e.clientX,
      y = e.clientY
    const h = handles.find((p) => Math.hypot(p.x - x, p.y - y) < 17)
    const hit = locate(x, y, true)
    if (!hit && !h) {
      clear()
      return false
    }
    release()
    touch = e.pointerType === 'touch'
    press = { id: e.pointerId, x, y, originY: y, active: !touch || !!h }
    if (h) {
      start = h.anchor
      end = h.pos
      press.adjust = h.adjust
    } else {
      start = end = hit.offset
      if (touch) {
        timer = setTimeout(() => {
          press.active = true
          word(hit)
        }, 440)
      }
    }
    return press.active
  }
  function update() {
    if (!press?.active) return
    const hit = locate(press.x, press.y + (press.adjust || 0))
    if (hit) end = hit.offset
  }
  function move(e) {
    if (!press || press.id !== e.pointerId) return false
    if (!press.active) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) release()
      return false
    }
    press.x = e.clientX
    press.y = e.clientY
    press.moved = true
    update()
    return true
  }
  function autoScroll(dt) {
    if (!press?.active || !press.moved || !view) return 0
    const y = press.y + (press.adjust || 0)
    if (y < view.y - 12 || (press.originY < view.y && y < view.y + 14)) return 0
    const speed = Math.max(0, y - view.y - view.h + 14) - Math.max(0, view.y + 14 - y)
    if (speed) update()
    return Math.max(-320, Math.min(320, speed * 12)) * dt
  }
  function highlight() {
    if (start === end) return
    const a = Math.min(start, end),
      b = Math.max(start, end)
    g.save()
    g.fillStyle = '#3093c58c'
    for (const r of rows) {
      if (a >= r.last || b <= r.index) continue
      const top = Math.max(r.y - 11, r.heading ? -Infinity : view.y)
      const bottom = Math.min(r.y + 11, r.heading ? Infinity : view.y + view.h)
      if (bottom <= top) continue
      const left = r.x + width(r, Math.max(a, r.index)),
        right = r.x + width(r, Math.min(b, r.last))
      g.fillRect(left, top, right - left, bottom - top)
      if (!touch) continue
      if (a >= r.index) handles.push({ x: left, y: top - 5, adjust: 16, pos: a, anchor: b })
      if (b <= r.last) handles.push({ x: right, y: bottom + 5, adjust: -16, pos: b, anchor: a })
    }
    g.restore()
  }
  function knobs() {
    g.save()
    for (const h of handles) {
      g.fillStyle = '#91e5fc'
      g.fillRect(h.x - 1, h.y, 2, h.adjust > 0 ? 27 : -27)
      g.beginPath()
      g.arc(h.x, h.y, 6, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }
  return {
    layout,
    highlight,
    knobs,
    begin,
    move,
    release,
    clear,
    autoScroll,
    selected,
    get active() {
      return start !== end
    },
    all() {
      start = 0
      end = source.length
    },
    hit: (x, y) => !!locate(x, y, true),
  }
}
