import { areas } from '../areas.js'
import { createAreaLabels } from './area-labels.js'

const centerPoint = [[0, 0]]

export function createLabels({
  i18n,
  state,
  hiddenByTree,
  sideCard,
  compact,
  flight,
  core,
  pos,
  cam,
  dock,
  zone,
  focus,
  controls,
  labelOrder,
  major,
  ice,
  clip,
  name,
  g,
  measure,
  clamp,
  line,
  box,
  text,
  white,
}) {
  const { drawAreas, areasFading } = createAreaLabels({
    state,
    cam,
    labelOrder,
    g,
    i18n,
    zone,
    focus,
    dock,
    hiddenByTree,
  })
  function labels() {
    const occluded = (n) => state.rendering && !state.region && hiddenByTree(cam, n)
    const taken = [],
      anchors = [],
      captions = []
    const panels = [state.infoRect, state.settingsRect, state.panelRect].filter(Boolean)
    if (!state.rendering && !compact())
      panels.push({ x: state.W / 2 - 55, y: state.H - 92, w: 110, h: 22 })
    const blocked = (x, y, w, h) =>
      panels.some((r) => x + w > r.x - 6 && x < r.x + r.w + 6 && y + h > r.y - 6 && y < r.y + r.h + 6) ||
      (state.fly && !state.list && !state.settings && flight.overlaps(state.W, state.H, x, y, w, h))
    const limit = [0, state.wide ? 14 : 11, state.wide ? 34 : 17][state.density]
    const regionFocus = !!state.selected?.region && state.selected.id === state.selected.region
    const local =
      state.region &&
      labelOrder.filter(
        (n) =>
          n.region === state.region &&
          (state.detailHidden || state.selected?.id === state.region || n.id !== state.region),
      )
    const grouped = regionFocus ? labelOrder.filter((n) => n.region === state.selected.region) : null
    // Allow nearby models to be picked even when label density is zero or
    // collision avoidance suppressed their captions. UI and labelled pins
    // take precedence. Between overlapping projections the nearer one wins.
    if (!state.region && !state.fly) {
      const picks = []
      const focal = state.H * cam.projectionMatrix.elements[5] * 0.5
      for (const n of labelOrder) {
        if (!n.shot || (state.selected === n && !state.detailHidden)) continue
        const points = n.shot.pickPoints
        const extent = points ? n.shot.pickRadius : Math.min(...n.shot.size) * 0.25
        let checked = false
        for (const [dx, dy] of points ?? centerPoint) {
          const p = pos(n)
          p.x += dx * n.scale
          p.y += dy * n.scale
          p.applyMatrix4(cam.matrixWorldInverse)
          const depth = -p.z
          if (depth <= cam.near) continue
          const radius = (n.scale * extent * focal) / depth
          if (radius < (points ? 1 : 6)) continue
          p.applyMatrix4(cam.projectionMatrix)
          const x = ((1 + p.x) * state.W) / 2,
            y = ((1 - p.y) * state.H) / 2
          const r = points ? Math.max(radius, 7) : clamp(radius, 9, 28)
          if (
            Math.abs(p.z) > 1 ||
            x < dock() ||
            x > state.W ||
            y < 64 ||
            y > state.H - 72 ||
            blocked(x - r, y - r, r * 2, r * 2)
          )
            continue
          if (!checked && occluded(n)) break
          checked = true
          if (n.shot.narrative && !areas[n.id]) anchors.push([x, y])
          picks.push({ n, x, y, r, depth })
        }
      }
      picks.sort((a, b) => b.depth - a.depth)
      for (const { n, x, y, r } of picks)
        zone(x - r, y - r, 2 * r, 2 * r, 'object:' + n.id, () => focus(n))
    }
    for (const n of local ||
      (grouped ? [...core, ...grouped.filter((n) => n !== state.selected)] : core)) {
      const p = pos(n).project(cam),
        x = ((1 + p.x) * state.W) / 2,
        y = ((1 - p.y) * state.H) / 2
      if (
        Math.abs(p.z) > 1 ||
        x < dock() ||
        x > state.W ||
        y < 64 ||
        y > state.H - 72 ||
        blocked(x - 18, y - 18, 36, 36) ||
        occluded(n)
      )
        continue
      anchors.push([x, y])
      if (n !== state.selected || state.detailHidden)
        zone(x - 18, y - 18, 36, 36, 'object:' + n.id, () => focus(n))
    }
    const { crossesArea, count } = drawAreas(blocked, anchors)
    const close = cam.position.distanceTo(controls.target) < 22
    // Leave room for the four primary point labels even in a crowded overview.
    const pointBudget = Math.max(4, limit - count) + (close ? 6 : 0)
    const priorities = grouped
      ? [...grouped, ...labelOrder.filter((n) => n.region !== state.selected.region)]
      : labelOrder
    for (const n of local || priorities) {
      if (!state.density || taken.length >= pointBudget) break
      if (!local && areas[n.id]) continue
      const member = regionFocus && n.region === state.selected.region
      const inStack =
        n.shot?.narrative && state.selected?.shot?.narrative && state.selected.shot.overview
      const big = !!local || member || major.includes(n.id)
      if (
        state.selected &&
        !state.detailHidden &&
        !inStack &&
        (n === state.selected ||
          (!local && !member && pos(n).distanceTo(pos(state.selected)) < 3) ||
          (!big && state.density === 1))
      )
        continue
      const p = pos(n).project(cam),
        x = ((1 + p.x) * state.W) / 2,
        y = ((1 - p.y) * state.H) / 2
      if (
        Math.abs(p.z) > 1 ||
        x < dock() ||
        x > state.W ||
        y < 67 ||
        y > state.H - 48 ||
        blocked(x - 5, y - 5, 10, 10) ||
        occluded(n)
      )
        continue
      const color =
        local || member
          ? n.region === 'king'
            ? '#ff9f92'
            : '#ffe7b0'
          : {
              king: '#ff8986',
              alagadda: '#ffce81',
              mainline: '#ffe2a1',
              corbenic: '#91f2c5',
              voru: '#cebaff',
              'scp-3125': '#a5f7b8',
            }[n.id] || ice
      const size = state.mobile ? 11 : big ? 14 : 12,
        s = n.id.startsWith('scp-')
          ? n.id.toUpperCase()
          : clip(name(n), state.mobile ? 108 : 204, size, 600)
      g.font = '600 ' + size + 'px "Segoe UI", "Microsoft YaHei",sans-serif'
      const w = Math.ceil(measure(s, size, 600)) + 20,
        h = big ? 28 : 24
      const screenSide =
        x <
        (state.W + dock() - ((local || member) && sideCard() && state.infoRect ? state.infoRect.w : 0)) /
          2 +
          2
          ? -1
          : 1
      // The paired columns read outwards, level with their models.
      const preferred = inStack ? n.shot.captionSide : screenSide
      const dx = big ? (state.mobile ? 26 : Math.min((state.W - dock()) * 0.103, 138)) : 20
      let candidate
      for (const side of [preferred, -preferred]) {
        const a = clamp(x + side * dx - (side < 0 ? w : 0), dock() + 7, state.W - w - 7)
        const base = y - h / 2 + (inStack ? 0 : side * 16)
        for (const delta of big ? [0, -34, 34, -68, 68, -102, 102] : [0]) {
          const b = base + delta
          if (b < 70 || b + h > state.H - 70) continue
          const l = Math.min(x, a),
            t = Math.min(y, b)
          if (blocked(l, t, Math.max(x, a + w) - l, Math.max(y, b + h) - t)) continue
          const join = x + side * 14
          const mid = b + h / 2
          if (
            crossesArea(a, b, w, h) ||
            crossesArea(Math.min(join, a), mid, Math.max(join, a + w) - Math.min(join, a), 1) ||
            crossesArea(Math.min(x, join), Math.min(mid, y), 14, Math.abs(mid - y))
          )
            continue
          if (taken.some(([u, v, len]) => a < u + len + 6 && a + w > u - 6 && Math.abs(b - v) < 31))
            continue
          if (a < x + 18 && a + w > x - 18 && Math.abs(b + h / 2 - y) < 30) continue
          if (anchors.some(([u, v]) => a < u + 15 && a + w > u - 15 && Math.abs(b + h / 2 - v) < 23))
            continue
          candidate = { a, b, side }
          break
        }
        if (candidate) break
      }
      if (!candidate) continue
      const { a, b, side } = candidate,
        end = clamp(x, a + 8, a + w - 8),
        hot = state.hover === 'object:' + n.id
      taken.push([a, b, w])
      g.save()
      const join = Math.abs(end - x) < 20 ? end : x + side * 14
      line(
        [
          [x, y],
          [join, b + h / 2],
          [end, b + h / 2],
        ],
        color + (hot ? 'ee' : '83'),
      )
      g.shadowColor = color
      g.shadowBlur = hot ? 14 : 6
      g.beginPath()
      g.arc(x, y, hot ? 5 : 3, 0, 7)
      g.fillStyle = color
      g.fill()
      g.shadowBlur = 0
      g.beginPath()
      g.arc(x, y, hot ? 9 : 6, 0, 7)
      g.strokeStyle = color + '88'
      g.stroke()
      g.restore()
      captions.push({ a, b, w, h, hot, color, s, size, big, n })
      zone(x - 10, y - 10, 20, 20, 'object:' + n.id, () => focus(n))
    }
    // Keep all leaders under the text, including leaders placed later.
    for (const { a, b, w, h, hot, color, s, size, big, n } of captions) {
      box(a, b, w, h, h / 2, hot ? '#193b50' : '#05111ed6', hot ? color : '#bad9ff24')
      text(s, a + w / 2, b + h / 2, size, hot ? color : big ? white : '#c1d6e4', 'center', 600)
      zone(a - 2, b - 4, w + 4, h + 8, 'object:' + n.id, () => focus(n))
    }
  }
  return { labels, areasFading }
}
