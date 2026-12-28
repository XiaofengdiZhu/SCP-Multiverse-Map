export function createHud({
  state,
  g,
  inset,
  compact,
  header,
  minimal,
  toolbar,
  directory,
  info,
  selection,
  detailBar,
  preferences,
  about,
  labels,
  drawKeyboardFocus,
  text,
  msg,
  muted,
  measure,
  clip,
  clamp,
  box,
  white,
}) {
  function draw() {
    state.zones = []
    state.tip = null
    state.panelRect = state.infoRect = state.settingsRect = null
    g.clearRect(0, 0, state.W, state.H)
    const grad = g.createLinearGradient(0, 0, 0, 110)
    grad.addColorStop(0, '#030917ec')
    grad.addColorStop(1, '#03091700')
    g.fillStyle = grad
    g.fillRect(0, 0, state.W, 110)
    const m = inset(),
      y = compact() ? 9 : 19
    header(m, y)
    if (!minimal()) toolbar(m)
    if (state.list) directory()
    if (state.selected && !state.detailHidden && (!state.list || state.wide) && !state.settings)
      info(state.selected)
    if (!state.infoRect) selection.clear()
    if (!state.infoRect?.max) detailBar.node = null
    if (state.settings === 'preferences') preferences()
    if (!state.list || state.wide) labels()
    if (state.settings === 'about') {
      // Only the modal owns input, even over a docked index.
      state.panelRect = null
      state.zones = []
      state.tip = null
      about()
      drawKeyboardFocus()
      return
    }
    drawKeyboardFocus()
    if (!state.rendering && !state.settings && !compact() && !(state.list && !state.wide)) {
      text(msg('debug.status'), state.W / 2, state.H - 81, 11, muted, 'center', 600)
    }
    if (state.expires > performance.now())
      state.tip = { x: state.W / 2, y: state.H - 65, hint: state.toast }
    if (state.tip && (!state.mobile || state.expires > performance.now())) {
      const hint = clip(state.tip.hint, state.W - 34, 12)
      const width = measure(hint, 12) + 20,
        x = clamp(state.tip.x, width / 2 + 6, state.W - width / 2 - 6),
        y = state.tip.y < 80 ? state.tip.y + 44 : state.tip.y - 44
      box(x - width / 2, y - 15, width, 30, 10)
      text(hint, x, y, 12, white, 'center')
    }
  }
  return { draw }
}
