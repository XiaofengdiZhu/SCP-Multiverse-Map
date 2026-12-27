export function createToolbar({
  msg,
  focus,
  mode,
  state,
  pushEntry,
  search,
  layout,
  save,
  core,
  glass,
  action,
  historyBar,
  zoom,
  g,
  text,
  measure,
  muted,
  flight,
  zone,
}) {
  function toolbar(m) {
    const items = [
      ['home', msg('nav.home'), () => focus()],
      [
        'orbit',
        msg('nav.orbit'),
        () => {
          mode(false)
          state.tour = 0
        },
        !state.fly && !state.tour,
      ],
      [
        'fly',
        msg('nav.fly'),
        () => {
          if (state.selected) pushEntry()
          state.tour = 0
          state.tween = null
          state.selected = null
          state.list = false
          search.close()
          layout()
          mode(true)
          save()
        },
        state.fly,
      ],
      [
        state.tour ? 'stop' : 'play',
        state.tour ? msg('nav.stop') : msg('nav.tour'),
        () => {
          if (state.tour) {
            state.tour = 0
            return
          }
          pushEntry(core[0])
          state.tour = 2
          state.next = performance.now() + 6800
          focus(core[0], false, true)
        },
        !!state.tour,
      ],
    ]
    const w = Math.min(102, (state.W - 34) / 4),
      b = state.H - 63
    glass(state.W / 2 - w * 2 - 5, b - 5, w * 4 + 10, 52, 21)
    items.forEach(([id, s, fn, on], i) =>
      action(
        state.W / 2 - 2 * w + i * w,
        b,
        w,
        42,
        id,
        id,
        state.W < 380 ? '' : s,
        fn,
        on,
        state.W < 380 ? s : '',
      ),
    )
    if (state.W > 740) {
      glass(m, b, 84, 42, 17)
      historyBar(m + 4, b + 2, 'dock-')
      glass(state.W - m - 88, b, 88, 42, 17)
      action(
        state.W - m - 85,
        b + 2,
        40,
        38,
        'minus',
        'minus',
        '',
        () => zoom(1.17),
        false,
        msg('nav.out'),
      )
      action(
        state.W - m - 43,
        b + 2,
        40,
        38,
        'plus',
        'plus',
        '',
        () => zoom(0.855),
        false,
        msg('nav.in'),
      )
    }
    if (state.fly && !state.list && !state.settings) {
      if (state.wide) {
        const hint = msg('nav.flightHint')
        g.font = '500 12px "Segoe UI","Microsoft YaHei",sans-serif'
        text(
          measure(hint, 12) < state.W / 2 - 2 * w - m - 118 ? hint : 'WASD · Q/E',
          m + 100,
          b + 21,
          12,
          muted,
        )
      }
      flight.draw(g, state.W, state.H, zone)
    }
  }

  return { toolbar }
}
