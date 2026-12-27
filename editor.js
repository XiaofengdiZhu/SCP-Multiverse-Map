import { boundaries as breaks } from './src/ui/text.js'
// Single-line editor. Canvas offsets are CSS pixels, EditContext offsets are UTF-16.
export function singleLine(field, onChange, onVisualChange = () => {}) {
  const ime = window.EditContext ? new EditContext() : null
  const words = Intl.Segmenter && new Intl.Segmenter(undefined, { granularity: 'word' })
  const undo = [],
    redo = []
  let value = '',
    anchor = 0,
    caret = 0,
    active = false,
    overwrite = false,
    composition = null
  let drawnCaret = false,
    drawnTools = false
  let tools = false,
    box,
    drag,
    timer,
    lastTap,
    blink = 0,
    scroll = 0,
    metrics,
    follow = true,
    group = '',
    lastEdit = 0
  const low = () => Math.min(anchor, caret),
    high = () => Math.max(anchor, caret)
  const snapshot = () => ({ value, anchor, caret })
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
  const clean = (s) => s.replace(/[\r\n\t]+/g, ' ')
  const font = '500 13px "Segoe UI", "Microsoft YaHei", sans-serif'
  field.tabIndex = -1
  field.style.outline = 'none'
  function sync() {
    follow = true
    blink = performance.now()
    onVisualChange()
    if (!ime || composition) return
    if (ime.text !== value) ime.updateText(0, ime.text.length, value)
    ime.updateSelection(low(), high())
  }
  function select(a, c = a) {
    anchor = clamp(a, 0, value.length)
    caret = clamp(c, 0, value.length)
    group = ''
    sync()
  }
  function apply(state) {
    const changed = value !== state.value
    value = state.value
    select(state.anchor, state.caret)
    if (changed) onChange(value)
  }
  function remember(kind, before = snapshot()) {
    const now = performance.now()
    if (!kind || kind !== group || now - lastEdit > 700 || before.caret !== before.anchor) {
      undo.push(before)
      if (undo.length > 100) undo.shift()
    }
    redo.length = 0
    lastEdit = now
  }
  function replace(s, a = low(), b = high(), kind = '') {
    s = clean(s)
    if (overwrite && kind === 'type' && a === b && a < value.length) b = next(a, 1)
    if (!s && a === b) return
    remember(kind)
    apply({ value: value.slice(0, a) + s + value.slice(b), anchor: a + s.length, caret: a + s.length })
    group = kind
  }
  function history(from, to) {
    if (!from.length) return
    to.push(snapshot())
    apply(from.pop())
  }
  function next(i, d, word = false) {
    if (word) {
      const parts = words
        ? Array.from(words.segment(value))
        : Array.from(value.matchAll(/\S+/gu), (m) => ({ index: m.index, segment: m[0] }))
      const runs = parts.filter((p) => p.segment.trim())
      return d < 0
        ? (runs.findLast((p) => p.index < i)?.index ?? 0)
        : (runs.find((p) => p.index > i)?.index ?? value.length)
    }
    const boundaries = breaks(value)
    return d < 0
      ? (boundaries.findLast((n) => n < i) ?? 0)
      : (boundaries.find((n) => n > i) ?? value.length)
  }
  function erase(d, word = false) {
    if (anchor !== caret) return replace('')
    const to = next(caret, d, word)
    replace('', Math.min(caret, to), Math.max(caret, to), word ? '' : d < 0 ? 'back' : 'delete')
  }
  // Some engines send composition events directly to a focused canvas.
  if (!ime)
    field.addEventListener('compositionend', (e) => {
      if (active && e.data) replace(e.data)
    })
  if (ime) {
    ime.addEventListener('compositionstart', () => {
      composition = snapshot()
    })
    ime.addEventListener('compositionend', () => {
      if (composition && value !== composition.value) remember('', composition)
      composition = null
      group = ''
      sync()
    })
    ime.ontextupdate = (e) => {
      if (!active) return
      if (!composition && e.text && e.updateRangeStart === low() && e.updateRangeEnd === high()) {
        replace(e.text, low(), high(), 'type')
        return
      }
      if (!composition) remember('')
      apply({ value: clean(ime.text), anchor: e.selectionStart, caret: e.selectionEnd })
    }
  }
  for (const type of ['copy', 'cut', 'paste'])
    field.addEventListener(type, (e) => {
      if (!active || composition || !e.clipboardData) return
      e.preventDefault()
      if (type === 'paste') replace(e.clipboardData.getData('text/plain'))
      else if (anchor !== caret) {
        e.clipboardData.setData('text/plain', value.slice(low(), high()))
        if (type === 'cut') replace('')
      }
    })
  function key(e) {
    if (!active) return false
    if (composition || e.isComposing || e.keyCode === 229) return true
    const mod = e.ctrlKey || e.metaKey,
      shift = e.shiftKey,
      k = e.key
    const shortcut = mod ? k.toLowerCase() : ''
    if (['c', 'x', 'v'].includes(shortcut) || (k === 'Insert' && shift)) return true
    if (shortcut === 'a') select(0, value.length)
    else if (shortcut === 'z' && !shift) history(undo, redo)
    else if (shortcut === 'y' || (shortcut === 'z' && shift)) history(redo, undo)
    else if (k === 'Backspace' || k === 'Delete') erase(k === 'Backspace' ? -1 : 1, mod || e.altKey)
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const d = k === 'ArrowLeft' ? -1 : 1
      let to = next(caret, d, e.ctrlKey || e.altKey)
      if (e.metaKey) to = d < 0 ? 0 : value.length
      else if (!shift && !e.ctrlKey && !e.altKey && anchor !== caret) to = d < 0 ? low() : high()
      select(shift ? anchor : to, to)
    } else if (['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(k)) {
      const to = k === 'Home' || k === 'ArrowUp' ? 0 : value.length
      select(shift ? anchor : to, to)
    } else if (k === 'Insert' && !mod) {
      overwrite = !overwrite
      sync()
    } else if (['Escape', 'Enter', 'Tab'].includes(k)) close()
    else if (!ime && !mod && !e.altKey && Array.from(k).length === 1) replace(k, low(), high(), 'type')
    else return true
    e.preventDefault()
    return true
  }
  function start(x, y, w, h) {
    field.inputMode = 'text'
    if (ime && field.editContext !== ime) field.editContext = ime
    active = true
    field.focus({ preventScroll: true })
    ime?.updateControlBounds(new DOMRect(x, y, w, h))
    sync()
  }
  function release() {
    clearTimeout(timer)
    drag = null
  }
  function close() {
    tools = false
    release()
    if (!active) return
    active = false
    field.blur()
    if (ime) field.editContext = null
    composition = null
    lastTap = null
  }
  // Measure only the boundaries needed for the caret, highlight and hit tests.
  function pos(i) {
    if (!metrics.widths.has(i)) {
      metrics.g.font = font
      metrics.widths.set(i, metrics.g.measureText(metrics.value.slice(0, i)).width)
    }
    return metrics.widths.get(i)
  }
  function hit(x) {
    const dx = x - box.x + scroll
    const a = metrics.indices
    let l = 0,
      r = a.length - 1
    while (l < r) {
      const m = (l + r) >> 1
      if (dx < (pos(a[m]) + pos(a[m + 1])) / 2) r = m
      else l = m + 1
    }
    return a[l]
  }
  function wordAt(i) {
    const part = words?.segment(value).containing(Math.max(0, Math.min(i, value.length - 1)))
    if (part) select(part.index, part.index + part.segment.length)
    else select(0, value.length)
  }
  function begin(e) {
    if (!box || !metrics) return
    tools = false
    const x = e.clientX,
      now = performance.now(),
      wasActive = active
    start(box.x, box.y, box.w, box.h)
    if (composition) return
    const i = hit(x)
    const count =
      lastTap && now - lastTap.time < 350 && Math.abs(x - lastTap.x) < 6 ? (lastTap.count % 3) + 1 : 1
    lastTap = { time: now, x, count }
    release()
    if (count === 3) select(0, value.length)
    else if (count === 2) wordAt(i)
    else select(e.shiftKey && wasActive ? anchor : i, i)
    drag = { id: e.pointerId, origin: x, x, low: low(), high: high() }
    if (e.pointerType === 'touch' && count === 1)
      timer = setTimeout(() => {
        tools = true
        wordAt(i)
        drag.low = low()
        drag.high = high()
      }, 450)
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return false
    if (Math.abs(e.clientX - drag.origin) > 3) {
      clearTimeout(timer)
      drag.moved = true
    }
    drag.x = e.clientX
    if (drag.moved) {
      extend()
      if (e.pointerType === 'touch') tools = true
    }
    return true
  }
  function extend() {
    const i = hit(drag.x)
    if (drag.low !== drag.high) select(i < drag.low ? drag.high : drag.low, i)
    else select(anchor, i)
  }
  function wheel(e) {
    if (!box || !metrics || metrics.width <= box.w) return false
    const delta = e.deltaX || e.deltaY
    scroll = clamp(scroll + Math.sign(delta) * 40, 0, metrics.width - box.w + 2)
    follow = false
    return true
  }
  function showCaret() {
    return active && anchor === caret && (performance.now() - blink) % 1040 < 600
  }
  function needsRedraw() {
    return active && (drawnTools !== tools || drawnCaret !== showCaret() || !!drag?.moved)
  }
  function draw(g, x, y, w, h, hint) {
    drawnTools = tools
    drawnCaret = showCaret()
    if (box?.w !== w) follow = true
    box = { x, y, w, h }
    g.save()
    g.font = font
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    if (metrics?.value !== value) {
      const indices = breaks(value)
      const width = g.measureText(value).width
      metrics = {
        value,
        indices,
        g,
        width,
        widths: new Map([
          [0, 0],
          [value.length, width],
        ]),
      }
    }
    const limit = Math.max(0, metrics.width - w + 2)
    if (drag?.moved && (drag.x < x || drag.x > x + w)) {
      scroll = clamp(scroll + (drag.x < x ? -6 : 6), 0, limit)
      extend()
    }
    const cursor = pos(caret)
    if (follow) {
      scroll = clamp(scroll, cursor - w + 3, cursor)
      follow = false
    }
    scroll = clamp(scroll, 0, limit)
    const origin = x - scroll,
      cy = y + h / 2
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    if (active && anchor !== caret) {
      g.fillStyle = '#285b78'
      g.fillRect(origin + pos(low()), cy - 10, pos(high()) - pos(low()), 20)
    }
    g.fillStyle = value ? '#f2f7fc' : '#a2b6c9'
    g.fillText(value || hint, origin, cy)
    if (active) {
      if (composition) {
        const a = Math.min(composition.anchor, composition.caret)
        g.fillStyle = '#91e5fc'
        g.fillRect(origin + pos(a), cy + 9, cursor - pos(a), 1)
      }
      if (drawnCaret) {
        g.fillStyle = '#91e5fc'
        if (overwrite) g.fillRect(origin + cursor, cy + 8, Math.max(7, pos(next(caret, 1)) - cursor), 2)
        else g.fillRect(origin + cursor, cy - 9, 1.5, 18)
      }
      ime?.updateSelectionBounds(new DOMRect(clamp(origin + cursor, x, x + w), cy - 10, 1, 20))
    }
    g.restore()
  }
  async function command(id) {
    if (id === 'all') {
      select(0, value.length)
      return
    }
    const before = snapshot()
    const unchanged = () =>
      active && before.value === value && before.caret === caret && before.anchor === anchor
    if (id === 'paste') {
      const s = await navigator.clipboard.readText()
      if (unchanged() && s) replace(s)
    } else if (anchor !== caret) {
      await navigator.clipboard.writeText(value.slice(low(), high()))
      if (id === 'cut' && unchanged()) replace('')
    }
    tools = false
  }
  return {
    command,
    needsRedraw,
    get tools() {
      return tools && active
    },
    get active() {
      return active
    },
    get value() {
      return value
    },
    get composing() {
      return !!composition
    },
    get keypad() {
      return active && !ime && navigator.maxTouchPoints > 0
    },
    start,
    close,
    key,
    draw,
    begin,
    move,
    release,
    wheel,
    set(s) {
      undo.length = redo.length = 0
      apply({ value: s, anchor: s.length, caret: s.length })
    },
    clear() {
      tools = false
      replace('', 0, value.length)
    },
    input(c) {
      if (c === '⌫') erase(-1)
      else replace(c)
    },
  }
}
