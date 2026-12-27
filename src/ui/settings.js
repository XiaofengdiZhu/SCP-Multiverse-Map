import { debug } from '../core/debug.js'
export function createSettings({
  state,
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
      h = (compact() ? 244 : 310) + extra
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
    const b = y + h - (compact() ? 43 : 62)
    text(msg('settings.motion'), x + 20, b + 21, 14)
    box(x + w - 64, b + 10, 42, 23, 12, state.motion ? ice : '#435268', 'transparent')
    box(
      x + w - (state.motion ? 43 : 61),
      b + 13,
      17,
      17,
      9,
      state.motion ? '#081828' : white,
      'transparent',
    )
    zone(x + 8, b, w - 16, 42, 'motion', () => {
      state.motion = !state.motion
      prefs.set('motion', state.motion ? 'on' : 'off')
    })
  }
  return { preferences }
}
