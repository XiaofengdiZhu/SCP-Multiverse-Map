export function createDirectory({
  panelW,
  panelX,
  compact,
  results,
  search,
  sideKeys,
  directoryStyle,
  state,
  minimal,
  glass,
  zone,
  clip,
  msg,
  text,
  white,
  measure,
  ice,
  historyBar,
  action,
  toggleList,
  box,
  edge,
  glyph,
  muted,
  g,
  selection,
  invalidate,
  rule,
  clamp,
  name,
  description,
  pins,
  focus,
  inset,
}) {
  function directory() {
    const w = panelW(),
      x = panelX(),
      y = compact() ? 62 : 82
    const items = results(),
      keyH = search.keypad && !sideKeys() ? directoryStyle.keypad : 0
    const h = Math.min(
      state.H - y - (minimal() ? 10 : 88),
      directoryStyle.header +
        directoryStyle.padding +
        keyH +
        Math.max(1, items.length) * directoryStyle.row,
    )
    state.panelRect = { x, y, w, h }
    glass(x, y, w, h)
    zone(x, y, w, h, 'panel', () => {})
    const heading = clip(msg('index.title'), w - (state.wide ? 112 : 196), 18, 600)
    text(heading, x + 20, y + 27, 18, white, 'left', 600)
    text(
      String(items.length).padStart(3, '0'),
      x + 30 + measure(heading, 18, 600),
      y + 28,
      12,
      ice,
      'left',
      500,
      'Consolas',
    )
    if (!state.wide) historyBar(x + w - 130, y + 8, 'index-')
    action(x + w - 48, y + 7, 40, 40, 'closeIndex', 'close', '', toggleList)
    const hint = msg('index.hint')
    box(x + 14, y + 52, w - 28, 39, 10, '#040e1bac', search.active ? ice : edge)
    glyph('search', x + 34, y + 71, 18, muted)
    search.draw(g, x + 51, y + 52, w - 107, 39, hint)
    zone(x + 14, y + 52, w - 28, 39, 'search', () => {
      selection.clear()
      search.start(x + 14, y + 52, w - 28, 39)
    })
    if (search.value) action(x + w - 54, y + 52, 39, 39, 'clear', 'close', '', () => search.clear())
    else if (!state.mobile) text('/', x + w - 34, y + 72, 14, muted, 'center')
    if (search.tools) {
      const commands = ['all', 'cut', 'copy', 'paste']
      const labels = commands.map((id) => msg('edit.' + id))
      const step = (w - 28) / 4
      commands.forEach((id, i) =>
        action(x + 14 + i * step, y + 96, step, 39, 'key-' + id, '', labels[i], async () => {
          try {
            await search.command(id)
          } catch {
            state.toast = msg('copy.unavailable')
            state.expires = performance.now() + 1600
            invalidate()
          }
        }),
      )
    } else {
      const tw = (w - 28) / 3
      ;[msg('index.all'), msg('index.highlights'), msg('index.saved')].forEach((s, i) => {
        let a = x + 14 + i * tw
        text(
          clip(s, tw - 8, 13, 600),
          a + tw / 2,
          y + 116,
          13,
          state.tab === i || state.hover === 'tab' + i ? ice : muted,
          'center',
          600,
        )
        if (state.tab === i) box(a + tw * 0.23, y + 135, tw * 0.54, 2, 1, ice, 'transparent')
        zone(a, y + 95, tw, 43, 'tab' + i, () => {
          state.scroll = 0
          state.tab = i
        })
      })
    }
    rule(x + 14, y + 138, w - 28)
    const top = y + directoryStyle.header,
      body = Math.max(0, h - directoryStyle.header - directoryStyle.padding - keyH)
    state.panelRect.viewport = body
    state.maxScroll = Math.max(0, items.length * directoryStyle.row - body)
    state.scroll = clamp(state.scroll, 0, state.maxScroll)
    g.save()
    g.beginPath()
    g.rect(x, top, w, Math.max(0, body))
    g.clip()
    if (!items.length)
      text(
        clip(state.tab === 2 ? msg('index.saveHint') : msg('index.empty'), w - 24, 14),
        x + w / 2,
        top + 34,
        14,
        muted,
        'center',
      )
    for (
      let i = Math.floor(state.scroll / directoryStyle.row);
      i < Math.min(items.length, (state.scroll + body) / directoryStyle.row);
      i++
    ) {
      const n = items[i],
        b = top + i * directoryStyle.row - state.scroll,
        k = 'row' + n.id
      if (state.hover === k || n === state.selected)
        box(
          x + 9,
          b + 2,
          w - 21,
          directoryStyle.row - 4,
          10,
          n === state.selected ? '#224458' : '#192d41',
          'transparent',
        )
      if (n === state.selected) box(x + 10, b + 14, 3, 36, 2, ice, 'transparent')
      text(
        clip(name(n), w - 62, 14, 600),
        x + 22,
        b + 21,
        14,
        n === state.selected ? ice : white,
        'left',
        600,
      )
      text(clip(description(n) || msg('details.empty'), w - 55, 12), x + 22, b + 43, 12, muted)
      if (pins.has(n.id)) glyph('bookmark', x + w - 28, b + 20, 13, ice, true)
      else if (state.hover === k) glyph('right', x + w - 28, b + 21, 16, ice)
      rule(x + 22, b + directoryStyle.row - 1, w - 44)
      const begin = Math.max(top, b)
      zone(x + 8, begin, w - 22, Math.min(top + body, b + directoryStyle.row) - begin, k, () => focus(n))
    }
    g.restore()
    if (state.maxScroll && body > 0) {
      const thumb = Math.max(24, (body * body) / (items.length * directoryStyle.row)),
        b = top + (state.scroll / state.maxScroll) * (body - thumb)
      state.panelRect.thumb = thumb
      box(x + w - 7, b, 3, thumb, 2, state.hover === 'thumb' ? ice : '#627d94', 'transparent')
      zone(x + w - 15, b, 15, thumb, 'thumb', () => {})
    }
    if (search.keypad) {
      const kx = sideKeys() ? x + w + 8 : x,
        kw = sideKeys() ? state.W - kx - inset() : w
      const ky = sideKeys() ? y + 6 : top + body
      if (sideKeys()) {
        glass(kx, y, kw, 166)
        zone(kx, y, kw, 166, 'keypad', () => {})
      }
      const step = (kw - 16) / 10
      ;['1234567890', 'qwertyuiop', 'asdfghjkl⌫', 'zxcvbnm ✓'].forEach((r, i) => {
        Array.from(r).forEach((c, j) =>
          action(kx + 9 + j * step, ky + i * 39, step - 2, 38, 'key' + c, '', c, () => {
            if (c === '✓') search.close()
            else search.input(c)
          }),
        )
      })
    }
  }
  // UI timing is independent of the scene animation clock.
  return { directory }
}
