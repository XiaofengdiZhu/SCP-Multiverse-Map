export function createControls({
  dark,
  edge,
  g,
  white,
  state,
  icon,
  ice,
  clip,
  measure,
  pins,
  navigate,
  msg,
  nav,
}) {
  function box(x, y, w, h, r = 9, fill = dark, stroke = edge) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = fill
    g.fill()
    g.strokeStyle = stroke
    g.stroke()
  }
  function text(s, x, y, size = 13, color = white, align = 'left', weight = 500, font = '"Segoe UI"') {
    g.font = weight + ' ' + size + 'px ' + font + ', "Microsoft YaHei", sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = align
    g.fillStyle = color
    g.fillText(s, x, y)
  }
  /** @param {string} key Stable hit target identifier, independent of locale.
   * @param {() => void} action */
  function zone(x, y, w, h, key, action) {
    state.zones.push({ x, y, w, h, key, action })
  }
  function line(points, color) {
    g.beginPath()
    for (let p of points) g.lineTo(...p)
    g.strokeStyle = color
    g.stroke()
  }
  function logo(x, y) {
    g.save()
    g.translate(x, y)
    g.strokeStyle = white
    g.lineWidth = 1.6
    for (let r of [15, 19]) {
      g.beginPath()
      g.arc(0, 0, r, 0, 7)
      g.stroke()
    }
    for (let i = 0; i < 3; i++) {
      line(
        [
          [0, -19],
          [0, -5],
          [-4, -9],
          [0, -5],
          [4, -9],
        ],
        white,
      )
      line(
        [
          [-6, -18],
          [-6, -21],
          [6, -21],
          [6, -18],
        ],
        white,
      )
      g.rotate((Math.PI * 2) / 3)
    }
    g.restore()
  }

  const glyph = (id, x, y, size = 19, color = white, fill = false) =>
    icon(g, id, x, y, size, color, fill)
  const rule = (x, y, w) =>
    line(
      [
        [x, y],
        [x + w, y],
      ],
      edge,
    )
  function glass(x, y, w, h, r = 18) {
    g.save()
    const paint = g.createLinearGradient(x, y, x + w * 0.4, y + h)
    paint.addColorStop(0, '#142639fa')
    paint.addColorStop(0.55, '#0b1727fa')
    paint.addColorStop(1, '#091321fa')
    g.shadowColor = '#000a'
    g.shadowBlur = 24
    g.shadowOffsetY = 7
    box(x, y, w, h, r, paint, '#b8dcff40')
    g.restore()
  }
  function action(x, y, w, h, key, id, s, fn, on = false, hint = '', disabled = false) {
    const lit = state.hover === key && !disabled
    const color = disabled ? '#52677a' : on ? '#051b2a' : lit ? ice : white
    if (on || lit)
      box(x + 2, y + 2, w - 4, h - 4, Math.min(14, h / 2 - 2), on ? ice : '#91dafa19', 'transparent')
    g.font = '600 13px "Segoe UI","Microsoft YaHei",sans-serif'
    if (s) s = clip(s, w - (id ? 32 : 6), 13, 600)
    const tw = s ? measure(s, 13, 600) : 0
    if (id)
      glyph(
        id,
        x + w / 2 - (s ? (tw + 8) / 2 : 0),
        y + h / 2,
        19,
        color,
        key === 'pin' && pins.has(state.selected?.id),
      )
    if (s) text(s, x + w / 2 + (id ? 13 : 0), y + h / 2, 13, color, 'center', 600)
    if (lit && hint && !state.down) state.tip = { x: x + w / 2, y: y + h / 2, hint }
    zone(x, y, w, h, key, disabled ? () => {} : fn)
    state.zones.at(-1).disabled = disabled
  }
  function historyBar(x, y, prefix = '') {
    action(
      x,
      y,
      38,
      38,
      prefix + 'back',
      'back',
      '',
      () => navigate(-1),
      false,
      msg('nav.back'),
      !nav.cursor,
    )
    action(
      x + 38,
      y,
      38,
      38,
      prefix + 'forward',
      'forward',
      '',
      () => navigate(1),
      false,
      msg('nav.forward'),
      nav.cursor >= nav.end,
    )
  }
  return { box, text, zone, line, logo, glyph, rule, glass, action, historyBar }
}
