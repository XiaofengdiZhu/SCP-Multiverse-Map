export function createLayout({ state, breakpoints, search, clamp }) {
  const compact = () => state.H < breakpoints.compact
  const sideCard = () => !state.mobile || state.W > state.H
  const minimal = () =>
    compact() &&
    (state.settings ||
      (state.list && !state.wide) ||
      (state.H < 400 && state.selected && !state.detailHidden))
  const sideKeys = () => search.keypad && state.H < breakpoints.compact && state.W >= 500
  const inset = () => (state.mobile ? 12 : 24)
  const leftIndex = () => state.wide || state.W > state.H
  const panelW = () =>
    sideKeys()
      ? Math.min(300, Math.round(state.W * 0.49))
      : leftIndex()
        ? clamp(Math.round(0.258 * state.W), 300, 386)
        : Math.min(state.W - 24, 390)
  const panelX = () => (leftIndex() ? inset() : (state.W - panelW()) / 2)
  const dock = () => (state.list && leftIndex() ? panelW() + inset() + 16 : 0)
  return { compact, sideCard, minimal, sideKeys, inset, leftIndex, panelW, panelX, dock }
}
