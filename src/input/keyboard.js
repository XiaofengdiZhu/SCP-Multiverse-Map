export function createKeyboard({
  state,
  search,
  canvas,
  results,
  directoryStyle,
  clamp,
  revealBar,
  g,
  box,
  selection,
  copyText,
  focus,
  toggleList,
  hideDetail,
  flight,
  sound,
  panelX,
  compact,
  panelW,
  step,
  navigate,
}) {
  const inert = new Set([
    'panel',
    'prefs',
    'info',
    'infoThumb',
    'thumb',
    'keypad',
    'up',
    'down',
    'stick',
  ])
  function focusable() {
    const start = state.settings ? state.zones.findIndex((b) => b.key === 'prefs') + 1 : 0
    return state.zones
      .slice(start)
      .filter((b) => !b.disabled && !inert.has(b.key) && !b.key.startsWith('object:') && b.h >= 12)
  }
  function keyboardNavigation(e) {
    if (e.isComposing || search.composing || e.ctrlKey || e.altKey || e.metaKey) return false
    if (e.key === 'Tab') {
      const items = focusable()
      if (!items.length) return false
      e.preventDefault()
      const current = items.findIndex((b) => b.key === (search.active ? 'search' : state.keyboardKey))
      search.close()
      const next =
        current < 0
          ? e.shiftKey
            ? items.length - 1
            : 0
          : (current + (e.shiftKey ? -1 : 1) + items.length) % items.length
      state.keyboardKey = items[next].key
      canvas.focus({ preventScroll: true })
      return true
    }
    if (search.active) return false
    if (e.key === 'Escape') {
      state.keyboardKey = null
      return false
    }
    const current = focusable().find((b) => b.key === state.keyboardKey)
    if (current && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      if (!e.repeat) current.action()
      return true
    }
    if (state.settings) {
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' '].includes(e.key)
      )
        e.preventDefault()
      return true
    }
    if (
      state.list &&
      state.panelRect &&
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)
    ) {
      e.preventDefault()
      const rows = results()
      if (!rows.length) return true
      const d = e.key.endsWith('Up') ? -1 : 1
      const step = e.key.startsWith('Page')
        ? Math.max(1, Math.floor(state.panelRect.viewport / directoryStyle.row))
        : 1
      const at = rows.findIndex((n) => 'row' + n.id === state.keyboardKey)
      const i = clamp(
        at < 0 ? Math.floor(state.scroll / directoryStyle.row) : at + d * step,
        0,
        rows.length - 1,
      )
      state.scroll = clamp(
        state.scroll,
        (i + 1) * directoryStyle.row - state.panelRect.viewport,
        i * directoryStyle.row,
      )
      state.scroll = clamp(state.scroll, 0, state.maxScroll)
      state.keyboardKey = 'row' + rows[i].id
      return true
    }
    if (state.infoRect?.max && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) {
      e.preventDefault()
      const delta = e.key.startsWith('Page') ? state.infoRect.body.h : 23
      state.infoScroll = clamp(
        state.infoScroll + (e.key.endsWith('Up') ? -delta : delta),
        0,
        state.infoRect.max,
      )
      revealBar()
      return true
    }
    return false
  }
  function drawKeyboardFocus() {
    if (!state.keyboardKey || search.active) return
    const b = focusable().find((item) => item.key === state.keyboardKey)
    if (!b) {
      state.keyboardKey = null
      return
    }
    g.save()
    g.lineWidth = 2
    box(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 9, 'transparent', '#fff1b5')
    g.restore()
  }
  window.addEventListener('keydown', (e) => {
    if (keyboardNavigation(e)) return
    if (state.infoRect && !state.settings && !search.active) {
      if (e.key === 'Escape' && selection.active) {
        selection.clear()
        return
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyA') {
          e.preventDefault()
          selection.all()
          return
        }
        if (e.code === 'KeyC' && selection.active) {
          e.preventDefault()
          copyText()
          return
        }
      }
    }
    if (state.list && !state.settings && search.active) {
      if (
        e.key === 'Enter' &&
        !e.isComposing &&
        !search.composing &&
        e.keyCode !== 229 &&
        results().length
      ) {
        focus(results()[0])
        return
      }
      if (search.key(e)) return
    }
    if (e.key === 'Escape') {
      if (state.settings === 'about') {
        state.settings = 'preferences'
        state.keyboardKey = 'about'
      } else if (state.settings) {
        state.settings = false
        state.keyboardKey = 'settings'
      } else if (state.list && !state.wide) toggleList()
      else if (state.selected && !state.detailHidden) hideDetail()
      else if (state.list) toggleList()
      else focus()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (state.fly && !state.list && !state.settings && flight.keydown(e)) {
      if (!e.repeat) sound(state.audio, state.selected?.id)
      return
    }
    if (e.key === '/' || e.code === 'KeyI' || e.key.toLowerCase() === 'i') {
      if (e.repeat) return
      e.preventDefault()
      if (e.key === '/') {
        if (!state.list) toggleList()
        selection.clear()
        search.start(panelX() + 14, compact() ? 114 : 134, panelW() - 28, 39)
      } else toggleList()
      return
    }
    if (e.key === 'Home') focus()
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const d = e.key === 'ArrowRight' ? 1 : -1
      if (state.selected) step(d)
      else navigate(d)
    }
    sound(state.audio, state.selected?.id)
  })
  window.addEventListener('keyup', flight.keyup)
  window.addEventListener('blur', () => {
    state.uiPointer = null
    search.release()
    selection.release()
    flight.reset()
    state.down = null
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flight.reset()
  })
  return { drawKeyboardFocus }
}
