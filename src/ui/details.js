export function createDetails({
  pos,
  cam,
  state,
  sideCard,
  clamp,
  dock,
  compact,
  inset,
  i18n,
  name,
  wrap,
  description,
  msg,
  minimal,
  line,
  g,
  ice,
  glass,
  zone,
  selection,
  action,
  copyText,
  historyBar,
  pin,
  nav,
  hideDetail,
  text,
  white,
  detailBar,
  barOpacity,
  invalidate,
  box,
  rule,
  measure,
}) {
  function info(n) {
    const p = pos(n).project(cam),
      px = ((1 + p.x) * state.W) / 2,
      py = ((1 - p.y) * state.H) / 2
    const w = sideCard() ? clamp((state.W - dock()) * 0.47, 274, 352) : Math.min(430, state.W - 24)
    const x = !sideCard()
      ? (state.W - w) / 2
      : compact() || n.region
        ? state.W - w - inset()
        : clamp(
            px +
              (n.id === 'king'
                ? Math.max(180, (state.H * 2.96) / cam.position.distanceTo(pos(n)))
                : Math.min(180, (state.W - dock()) * 0.19)),
            dock() + 12,
            state.W - w - inset(),
          )
    const link = i18n.wiki(n)
    const size = compact() ? 15 : name(n).length > 28 ? 16 : 20
    const title = wrap(name(n), w - 40, size, 600)
    const body = wrap(description(n) || msg('details.empty'), w - 44, 14)
    const top = 82 + title.length * 24
    const maxH = sideCard()
      ? state.H - (compact() ? 62 : 75) - (minimal() ? 8 : 78)
      : Math.max(230, Math.min(state.H - 155, state.H * 0.48))
    const footer = link ? 59 : 10
    const contentHeight = body.length * 23
    const visible = Math.min(contentHeight, Math.max(23, Math.floor(maxH - top - footer)))
    const h = top + visible + footer
    const y = !sideCard()
      ? state.H - h - 79
      : clamp(py - h * 0.47, compact() ? 62 : 75, state.H - h - (minimal() ? 8 : 78))
    const viewport = { x, y: y + top - 11, w, h: visible }
    const max = contentHeight - visible
    state.infoScroll = clamp(state.infoScroll, 0, max)
    state.infoRect = { x, y, w, h, body: viewport, max }
    if (
      !n.region &&
      n.id !== 'king' &&
      sideCard() &&
      Math.abs(p.z) < 1 &&
      px < x - 12 &&
      px > dock() &&
      py > 60 &&
      py < state.H - 65
    ) {
      const k = clamp(py, y + 38, y + h - 38)
      line(
        [
          [px + 10, py],
          [x - 17, k],
          [x, k],
        ],
        '#9ceaff88',
      )
      g.beginPath()
      g.arc(px, py, 7, 0, 7)
      g.strokeStyle = ice
      g.stroke()
    }
    glass(x, y, w, h)
    zone(x, y, w, h, 'info', () => {})
    selection.layout(title, body, state.infoRect, size, state.infoScroll)
    if (selection.active) {
      action(x + 10, y + 7, 78, 40, 'copyText', '', msg('edit.copy'), copyText, true)
      action(x + 90, y + 7, 88, 40, 'selectAll', '', msg('edit.selectAll'), selection.all)
      action(x + w - 49, y + 8, 38, 38, 'cancelSelection', 'close', '', selection.clear)
    } else {
      historyBar(x + 9, y + 8)
      action(x + w - 128, y + 8, 38, 38, 'pin', 'bookmark', '', () => pin(n), false, msg('details.save'))
      action(
        x + w - 89,
        y + 8,
        38,
        38,
        'share',
        'share',
        '',
        async () => {
          try {
            await navigator.clipboard.writeText(nav.address(n))
            state.toast = msg('copy.linkDone')
          } catch {
            state.toast = msg('copy.manual')
          }
          state.expires = performance.now() + 1800
          invalidate()
        },
        false,
        msg('copy.link'),
      )
      action(
        x + w - 49,
        y + 8,
        38,
        38,
        'closeDetail',
        'close',
        '',
        hideDetail,
        false,
        msg('details.hide'),
      )
    }
    selection.highlight()
    title.forEach((s, i) => text(s, x + 21, y + 65 + i * 24, size, white, 'left', 600))
    g.save()
    g.beginPath()
    g.rect(x, viewport.y, w, visible)
    g.clip()
    body.forEach((s, i) => text(s, x + 21, y + top + i * 23 - state.infoScroll, 14, '#c9d8e4'))
    g.restore()
    selection.knobs()
    if (max > 0) {
      const thumb = Math.max(22, (visible * visible) / contentHeight)
      const thumbY = viewport.y + (state.infoScroll / max) * (visible - thumb)
      state.infoRect.thumb = thumb
      const now = performance.now()
      if (detailBar.node !== n) {
        detailBar.node = n
        detailBar.from = 1
        detailBar.shown = now
      }
      if (state.down?.detail && state.down.b?.key === 'infoThumb') {
        detailBar.from = 1
        detailBar.shown = now
      }
      const opacity = barOpacity(now)
      g.save()
      g.globalAlpha = opacity
      box(x + w - 10, viewport.y, 3, visible, 2, '#ffffff12', 'transparent')
      box(
        x + w - 10,
        thumbY,
        3,
        thumb,
        2,
        state.hover === 'infoThumb' || state.down?.b?.key === 'infoThumb' ? ice : '#7996ad',
        'transparent',
      )
      g.restore()
      if (opacity > 0.05) zone(x + w - 20, thumbY, 20, thumb, 'infoThumb', () => {})
    }
    const b = y + h - 51
    if (link) rule(x + 20, b - 7, w - 40)
    if (link)
      action(
        x + 9,
        b,
        Math.min(w - 18, measure(link.label, 13, 600) + 57),
        40,
        'wiki',
        'link',
        link.label,
        () => window.open(link.url, '_blank', 'noopener,noreferrer'),
      )
  }
  return { info }
}
