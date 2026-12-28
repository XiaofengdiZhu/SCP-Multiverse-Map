import { debug } from '../core/debug.js'

const repository = 'https://github.com/XiaofengdiZhu/SCP-Multiverse-Map'
const original =
  'https://www.reddit.com/r/SCP/comments/xnjuqq/a_better_drawn_possible_map_of_the_scp_multiverse/'

export function createSettings({
  state,
  g,
  logo,
  wrap,
  rule,
  glyph,
  inset,
  compact,
  glass,
  zone,
  text,
  msg,
  white,
  action,
  toggleRender,
  box,
  toggleAudio,
  i18n,
  toggleLanguage,
  muted,
  edge,
  prefs,
  applyQuality,
  canvas,
  particlePercent,
  ice,
}) {
  function preferences() {
    const w = Math.min(348, state.W - 24),
      x = state.mobile ? (state.W - w) / 2 : state.W - w - inset(),
      y = compact() ? 61 : 78
    const extra = state.folded ? 51 : 0,
      h = (compact() ? 244 : 356) + extra
    state.settingsRect = { x, y, w, h }
    glass(x, y, w, h)
    zone(x, y, w, h, 'prefs', () => {})
    text(msg('settings.title'), x + 20, y + 27, 18, white, 'left', 600)
    if (debug.renderControls || debug.paused)
      action(
        x + w - 164,
        y + 7,
        108,
        39,
        'render',
        '',
        state.rendering ? msg('debug.hide') : msg('debug.show'),
        toggleRender,
        !state.rendering,
      )
    action(x + w - 49, y + 7, 40, 40, 'dismiss', 'close', '', () => (state.settings = false))
    if (state.folded) {
      const half = (w - 36) / 2
      box(x + 16, y + 50, half, 40, 12, '#12293c')
      box(x + 20 + half, y + 50, half, 40, 12, '#12293c')
      action(
        x + 16,
        y + 50,
        half,
        40,
        'audio',
        state.audio ? 'sound' : 'mute',
        state.audio ? msg('audio.on') : msg('audio.off'),
        toggleAudio,
      )
      action(
        x + 20 + half,
        y + 50,
        half,
        40,
        'lang',
        '',
        msg('settings.language', { language: i18n.next().name }),
        toggleLanguage,
      )
    }
    function segment(b, key, choices, current, set) {
      b += extra
      text(msg(key), x + 20, b, 13, muted)
      const width = (w - 40) / choices.length
      box(x + 18, b + 16, w - 36, 40, 14, '#030d19', edge)
      choices.forEach((s, i) =>
        action(x + 20 + width * i, b + 17, width, 38, key + i, '', s, () => set(i), i === current),
      )
    }
    segment(
      y + 62,
      'settings.quality',
      ['quality.eco', 'quality.standard', 'quality.high'].map((k) => msg(k)),
      state.quality,
      (i) => {
        prefs.set('quality', (state.quality = i))
        applyQuality()
      },
    )
    if (!compact())
      text(
        !state.rendering
          ? msg('debug.paused')
          : canvas.width +
              ' × ' +
              canvas.height +
              '    /    ' +
              msg('settings.particles', { count: particlePercent[state.quality] }) +
              (state.quality === 0 ? '    /    30 FPS' : ''),
        x + 20,
        y + 138 + extra,
        12,
        muted,
      )
    segment(
      y + (compact() ? 138 : 175),
      'settings.labels',
      ['density.off', 'density.normal', 'density.dense'].map((k) => msg(k)),
      state.density,
      (i) => prefs.set('density', (state.density = i)),
    )
    const b = y + h - (compact() ? 43 : 108)
    const right = x + w - (compact() ? 100 : 0)
    text(msg('settings.motion'), x + 20, b + 21, 14)
    box(right - 64, b + 10, 42, 23, 12, state.motion ? ice : '#435268', 'transparent')
    box(
      right - (state.motion ? 43 : 61),
      b + 13,
      17,
      17,
      9,
      state.motion ? '#081828' : white,
      'transparent',
    )
    zone(x + 8, b, right - x - 16, 42, 'motion', () => {
      state.motion = !state.motion
      prefs.set('motion', state.motion ? 'on' : 'off')
    })
    const open = () => {
      state.settings = 'about'
      state.keyboardKey = state.keyboardKey ? 'about.close' : null
    }
    if (compact()) {
      action(x + w - 104, b, 92, 42, 'about', 'about', msg('settings.about'), open)
    } else {
      rule(x + 20, b + 48, w - 40)
      const color = state.hover === 'about' ? ice : white
      glyph('about', x + 30, b + 76, 19, color)
      text(msg('settings.about'), x + 50, b + 76, 14, color)
      glyph('right', x + w - 30, b + 76, 18, color)
      zone(x + 8, b + 54, w - 16, 44, 'about', open)
    }
  }

  function about() {
    const close = () => {
      state.settings = 'preferences'
      state.keyboardKey = state.keyboardKey ? 'about' : null
    }
    const external = (url) => () => window.open(url, '_blank', 'noopener,noreferrer')
    const w = Math.min(428, state.W - 24)
    const pad = w < 340 ? 16 : 24
    const inner = w - 2 * pad
    const small = state.H < 380
    const intro = wrap(msg('about.intro'), inner, 14)
    const license = wrap(msg('about.license'), inner, 13)
    const leading = small ? 18 : 21
    const row = small ? 40 : 46
    const gap = small ? 10 : 18
    const head = small ? 58 : 76
    const h = head + (intro.length + license.length) * leading + 2 * row + 3 * gap + 48
    const x = Math.round((state.W - w) / 2)
    const y = Math.round((state.H - h) / 2)
    const left = x + pad
    state.settingsRect = { x: 0, y: 0, w: state.W, h: state.H }
    g.fillStyle = '#010713ad'
    g.fillRect(0, 0, state.W, state.H)
    zone(0, 0, state.W, state.H, 'scrim', close)
    glass(x, y, w, h, 22)
    zone(x, y, w, h, 'prefs', () => {})
    logo(left + 21, y + head / 2)
    text(msg('about.title'), left + 55, y + head / 2, w < 340 ? 16 : 19, white, 'left', 600)
    action(x + w - 50, y + head / 2 - 21, 42, 42, 'about.close', 'close', '', close)

    let cursor = y + head
    function paragraph(lines, size, color) {
      for (const s of lines) {
        text(s, left, cursor + leading / 2, size, color)
        cursor += leading
      }
      cursor += gap
    }
    function link(key, label, author, url) {
      const hot = state.hover === key
      const mid = cursor + row / 2
      if (hot) box(left - 8, cursor + 2, inner + 16, row - 4, 10, '#91dafa19', 'transparent')
      text(label, left, mid, 13, muted)
      text(author, left + inner - 25, mid, 14, hot ? white : ice, 'right', 600)
      glyph('link', left + inner - 8, mid, 16, ice)
      zone(left - 8, cursor, inner + 16, row, key, external(url))
      cursor += row
    }
    paragraph(intro, 14, white)
    box(left - 8, cursor, inner + 16, row * 2, 12, '#06111f99', edge)
    link('about.github', 'GitHub', 'XiaofengdiZhu', repository)
    rule(left, cursor, inner)
    link('about.source', msg('about.source'), 'u/diogene_s', original)
    cursor += gap
    paragraph(license, 13, muted)
    action(
      x + 12,
      y + h - 48,
      w - 24,
      40,
      'about.credits',
      'link',
      msg('about.credits'),
      external('./CREDITS.txt'),
    )
  }
  return { preferences, about }
}
