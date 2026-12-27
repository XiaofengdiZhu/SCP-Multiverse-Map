export function createPointer({
  state,
  cam,
  controls,
  canvas,
  sound,
  flight,
  selection,
  search,
  directoryStyle,
  revealBar,
  clamp,
  msg,
  invalidate,
}) {
  const inside = (e, b) =>
    b && e.clientX >= b.x && e.clientX < b.x + b.w && e.clientY >= b.y && e.clientY < b.y + b.h
  const at = (e) => state.zones.findLast((b) => inside(e, b))
  const sceneHit = (b) => !b || b.key.startsWith('object:')
  function zoom(k) {
    state.tween = null
    state.tour = 0
    if (state.fly) cam.translateZ(k > 1 ? 0.6 : -0.6)
    else cam.position.sub(controls.target).multiplyScalar(k).add(controls.target)
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      sound(state.audio, state.selected?.id)
      flight.detect(e)
      state.keyboardKey = null
      let b = at(e)
      const flightPointer = state.fly && (sceneHit(b) || ['stick', 'up', 'down'].includes(b?.key))
      if (state.uiPointer !== null && !flightPointer) {
        e.stopImmediatePropagation()
        return
      }
      if (!sceneHit(b) && !flightPointer) state.uiPointer = e.pointerId
      if (!['info', 'copyText', 'selectAll', 'cancelSelection', 'infoThumb'].includes(b?.key))
        selection.clear()
      if (search.active && b?.key !== 'search' && b?.key !== 'clear' && !b?.key.startsWith('key'))
        search.close()
      if (b?.key === 'search' && e.button === 0) {
        e.stopImmediatePropagation()
        canvas.setPointerCapture(e.pointerId)
        search.begin(e)
        return
      }
      if (state.settings && !inside(e, state.settingsRect) && b?.key !== 'settings')
        state.settings = false
      if (flightPointer) {
        if (!state.list) flight.focus()
        flight.begin(e, b)
        return
      }
      state.down = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        b,
        scroll: state.scroll,
        drag:
          state.list &&
          inside(e, state.panelRect) &&
          e.clientY > state.panelRect.y + directoryStyle.header,
      }
      const selecting = b?.key === 'info' && e.button === 0 && selection.begin(e)
      if (!selecting && inside(e, state.infoRect?.body) && state.infoRect.max > 0) {
        const { max, body, thumb } = state.infoRect
        state.down.detail = {
          start: state.infoScroll,
          max,
          factor: b?.key === 'infoThumb' ? max / (body.h - thumb) : -1,
        }
      }
      if (!sceneHit(b) || state.fly) {
        e.stopImmediatePropagation()
        canvas.setPointerCapture(e.pointerId)
      }
      if (sceneHit(b)) {
        state.tween = null
        state.tour = 0
      }
    },
    true,
  )
  canvas.addEventListener('pointermove', (e) => {
    if (
      flight.drag(e) ||
      (state.uiPointer !== null && state.uiPointer !== e.pointerId) ||
      search.move(e) ||
      selection.move(e)
    )
      return
    state.hover = at(e)?.key
    canvas.style.cursor =
      state.hover === 'search' || (state.hover === 'info' && selection.hit(e.clientX, e.clientY))
        ? 'text'
        : state.hover
          ? 'pointer'
          : state.fly
            ? 'crosshair'
            : 'grab'
    if (state.down?.detail) {
      const { start, max, factor } = state.down.detail
      revealBar()
      state.infoScroll = clamp(start + (e.clientY - state.down.y) * factor, 0, max)
    } else if (state.down?.drag && state.panelRect) {
      const dy = e.clientY - state.down.y
      const factor =
        state.down.b?.key === 'thumb'
          ? state.maxScroll / Math.max(1, state.panelRect.viewport - state.panelRect.thumb)
          : -1
      state.scroll = clamp(state.down.scroll + dy * factor, 0, state.maxScroll)
      if (Math.abs(dy) > 5) state.down.moved = true
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (flight.release(e, true) || (state.uiPointer !== null && state.uiPointer !== e.pointerId)) return
    state.uiPointer = null
    search.release()
    selection.release()
    if (state.down?.detail) revealBar()
    if (
      state.down?.id === e.pointerId &&
      state.down.b &&
      !state.down.moved &&
      Math.hypot(e.clientX - state.down.x, e.clientY - state.down.y) < 10
    )
      state.down.b.action()
    state.down = null
  })
  function cancelPointer(e) {
    if (flight.release(e) || (state.uiPointer !== e.pointerId && state.down?.id !== e.pointerId)) return
    state.uiPointer = null
    search.release()
    selection.release()
    state.down = null
  }
  canvas.addEventListener('pointercancel', cancelPointer)
  canvas.addEventListener('lostpointercapture', cancelPointer)
  canvas.addEventListener('pointerleave', () => {
    state.hover = null
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      const stop = () => {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      if (state.settings && inside(e, state.settingsRect)) {
        stop()
        return
      }
      if (state.list && inside(e, state.panelRect)) {
        stop()
        if (at(e)?.key === 'search' && search.wheel(e)) return
        state.scroll = clamp(
          state.scroll +
            e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? state.panelRect.viewport : 1),
          0,
          state.maxScroll,
        )
        return
      }
      if (inside(e, state.infoRect)) {
        stop()
        revealBar()
        const unit = e.deltaMode === 1 ? 23 : e.deltaMode === 2 ? state.infoRect.body.h : 1
        state.infoScroll = clamp(state.infoScroll + e.deltaY * unit, 0, state.infoRect.max)
        return
      }
      state.tween = null
      state.tour = 0
      if (state.fly) {
        stop()
        zoom(e.deltaY > 0 ? 1.15 : 0.85)
      }
    },
    { capture: true, passive: false },
  )
  function copyNotice(ok) {
    state.toast = ok ? msg('copy.text') : msg('copy.blocked')
    state.expires = performance.now() + 1600
    invalidate()
  }
  async function copyText() {
    try {
      await navigator.clipboard.writeText(selection.selected())
      copyNotice(true)
    } catch {
      copyNotice(false)
    }
  }
  canvas.addEventListener('contextmenu', (e) => {
    if (inside(e, state.infoRect) || at(e)?.key === 'search') e.preventDefault()
  })
  document.addEventListener('copy', (e) => {
    if (selection.active && !search.active && state.infoRect && e.clipboardData) {
      e.preventDefault()
      e.clipboardData.setData('text/plain', selection.selected())
      copyNotice(true)
    }
  })
  return { zoom, copyText }
}
