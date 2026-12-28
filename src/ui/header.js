export function createHeader({
  state,
  ice,
  white,
  g,
  line,
  text,
  msg,
  box,
  zone,
  toggleList,
  glass,
  action,
  toggleAudio,
  i18n,
  toggleLanguage,
  search,
  layout,
  measure,
  logo,
}) {
  function indexTrigger(x, y, w) {
    const hot = state.hover === 'index',
      active = state.list || hot
    const color = active ? ice : white
    const cx = x + (state.mobile ? w / 2 : 17),
      cy = y + 22.5
    g.save()
    g.translate(cx, cy)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    // Three catalog entries with the diamond-shaped bullets.
    for (let i = -1; i <= 1; i++) {
      const b = i * 7
      g.fillStyle = i === 0 || active ? ice : '#96aabe'
      g.beginPath()
      g.moveTo(-9, b - 2.4)
      g.lineTo(-6.6, b)
      g.lineTo(-9, b + 2.4)
      g.lineTo(-11.4, b)
      g.fill()
      g.lineWidth = 1.8
      line(
        [
          [-3, b],
          [i === 1 ? 6 : 11, b],
        ],
        color,
      )
    }
    g.restore()
    if (!state.mobile) {
      text(msg('index.open'), x + 40, cy, 14, color, 'left', 600)
      line(
        [
          [x + w, y + 9],
          [x + w, y + 36],
        ],
        '#a5c7df55',
      )
    }
    if (active) {
      const a = state.mobile ? cx - 12 : x + 5,
        b = state.mobile ? cx + 12 : x + w - 17
      g.save()
      g.shadowBlur = state.list ? 8 : 0
      g.shadowColor = ice
      box(a, y + 41, b - a, 2, 1, state.list ? ice : '#91e5fc88', 'transparent')
      g.restore()
    }
    zone(x, y, w, 46, 'index', toggleList)
  }
  function header(m, y) {
    const iw = state.mobile ? 46 : 93
    indexTrigger(m, y, iw)
    const rx = state.W - m - (state.folded ? 46 : 138)
    glass(rx, y, state.folded ? 46 : 138, 45, 18)
    if (!state.folded) {
      action(
        rx + 3,
        y + 3,
        42,
        39,
        'audio',
        state.audio ? 'sound' : 'mute',
        '',
        toggleAudio,
        false,
        state.audio ? msg('audio.mute') : msg('audio.unmute'),
      )
      action(rx + 45, y + 3, 46, 39, 'lang', '', i18n.next().short, toggleLanguage)
    }
    action(
      state.W - m - 43,
      y + 3,
      40,
      39,
      'settings',
      'settings',
      '',
      () => {
        state.settings = state.settings ? false : 'preferences'
        state.tour = 0
        search.close()
        if (state.settings && !state.wide) {
          state.list = false
          layout()
        }
      },
      state.settings,
      msg('settings.title'),
    )
    const gap = state.mobile ? 12 : 22
    let left = m + iw + gap
    const emblem = rx - left - gap >= 229
    const title = msg('header.title')
    const subtitle = msg('header.subtitle')
    const space = rx - gap - left - (emblem ? 55 : 0)
    g.font = '700 18px "Segoe UI", "Microsoft YaHei", sans-serif'
    const scale = Math.min(
      1,
      space / measure(title, 18, 700),
      space / Math.max(164, measure(subtitle, 10)),
    )
    if (state.mobile)
      left += Math.max(
        0,
        (space - Math.max(measure(title, 18, 700), 164, measure(subtitle, 10)) * scale) / 2,
      )
    if (emblem) {
      logo(left + 21, y + 22)
      left += 55
    }
    const align = 'left',
      tx = left
    text(title, tx, y + 13, 18 * scale, white, align, 700)
    text(subtitle, tx, y + 33, 10 * scale, ice, align)
  }
  return { header }
}
