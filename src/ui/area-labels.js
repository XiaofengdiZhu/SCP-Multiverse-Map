import { MathUtils, Vector3, QuadraticBezierCurve3 } from '../../vendor/three.module.js'
import { areas } from '../areas.js'
import { characters } from './text.js'

const { clamp, smoothstep } = MathUtils
const styles = {
  folio: {
    font: '600 32px "Segoe UI", sans-serif',
    color: '#ffe8bb',
    glow: '#c69465',
    scale: 0.93,
    spacing: 0.09,
  },
  dream: { font: 'italic 500 32px Georgia, serif', color: '#e4d4ff', glow: '#a974ff', spacing: 0.24 },
  sea: {
    font: 'bold 32px Georgia, serif',
    color: '#dedaff',
    glow: '#9274fa',
    scale: 1.25,
    spacing: 0.34,
  },
  gold: { font: '600 32px Georgia, serif', color: '#ffe0a1', glow: '#fe9942', spacing: 0.17 },
  grove: { font: '500 32px Georgia, serif', color: '#c1f6dd', glow: '#50dcaa', spacing: 0.17 },
  mind: {
    font: '600 32px "Segoe UI", sans-serif',
    color: '#9eeff8',
    glow: '#41b3ff',
    scale: 0.87,
    spacing: 0.13,
  },
  mist: {
    font: '500 32px Georgia, "Songti SC", SimSun, serif',
    color: '#e9f4ff',
    glow: '#99d8ff',
    spacing: 0.18,
  },
  wastes: { font: 'bold 32px Georgia, serif', color: '#e0c7ac', glow: '#a57152', spacing: 0.22 },
  branch: { font: '600 32px "Segoe UI", sans-serif', color: '#cafaff', glow: '#36baff', spacing: 0.12 },
}

// Retain the projected curvature, but ease into horizontal text as the
// path turns edge-on. Screen order is always left-to-right, even from behind.
export function baseline(a, m, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const angle =
    clamp(Math.atan2(dy * Math.sign(dx), Math.abs(dx)), -0.78, 0.78) * smoothstep(Math.abs(dx), 6, 48)
  const u = Math.cos(angle),
    v = Math.sin(angle)
  const bend = clamp(((a.y + b.y) * 0.5 - m.y) * u - ((a.x + b.x) * 0.5 - m.x) * v, -45, 45)
  return { u, v, angle, bend }
}

export function createAreaLabels({ state, cam, labelOrder, g, i18n, zone, focus, dock, hiddenByTree }) {
  const horizontal = { u: 1, v: 0, angle: 0, bend: 0 }
  const anchor = new Vector3()
  const byId = new Map(labelOrder.map((n) => [n.id, n]))
  const paired = new Map()
  for (const [id, config] of Object.entries(areas)) {
    const first = config.below ?? config.beside
    if (first && byId.has(id)) paired.set(first, byId.get(id))
  }
  const regions = Object.keys(areas)
    .filter((id) => !areas[id].below && !areas[id].beside)
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((n) => {
      const { curve, style, detail, overview } = areas[n.id]
      const span =
        areas[n.id].fadeSpan ?? overview?.size[0] ?? (n.shot ? Math.max(...n.shot.size) * n.scale : 7)
      const points = curve.map((offset) => new Vector3().copy(n).add(new Vector3(...offset)))
      const samples = new QuadraticBezierCurve3(...points).getPoints(6)
      return {
        n,
        second: paired.get(n.id),
        style,
        span,
        detail,
        samples,
        projected: samples.map(() => new Vector3()),
        alpha: null,
      }
    })
  let fading = false
  const metrics = new Map()
  function layout(text, style) {
    const key = style.font + text
    if (!metrics.has(key)) {
      g.font = style.font
      const letters = characters(text.toUpperCase()).map((ch) => ({
        ch,
        width: g.measureText(ch).width / 32,
      }))
      metrics.set(key, letters)
    }
    return metrics.get(key)
  }
  function drawAreas(blocked, anchors) {
    fading = false
    const bounds = []
    const overlaps = (x, y, w, h) =>
      bounds.some((r) => x + w > r.x && x < r.x + r.w && y + h > r.y && y < r.y + r.h)
    const result = { crossesArea: overlaps, count: 0 }
    if (!state.density || state.region) return result
    const now = performance.now()
    const compact = state.mobile || state.H < 520
    const left = dock() + 6
    const focal = state.H * cam.projectionMatrix.elements[5] * 0.5
    for (const entry of regions) {
      const { n, style: theme, samples, projected } = entry
      if (state.selected === n && !state.detailHidden && !areas[n.id].keepSelected) continue
      const style = styles[theme]
      const distance = cam.position.distanceTo(n)
      const px = focal / distance
      const near = smoothstep(distance / entry.span, 0.7, 1.5)
      const detail = entry.detail
        ? 1 - smoothstep(distance, state.density === 2 ? 25 : 17, state.density === 2 ? 35 : 26)
        : 1
      if (!near || !detail) {
        entry.alpha = 0
        entry.time = now
        continue
      }
      if (theme === 'mind' && Math.abs(anchor.copy(n).project(cam).x) > 1) continue
      const center = projected[3].copy(samples[3]).project(cam)
      if (Math.abs(center.z) > 1 || Math.abs(center.x) > 1.1 || Math.abs(center.y) > 1.1) continue
      let visible = 0
      for (let j = 0; j < samples.length; j++) {
        const p = projected[j].copy(samples[j]).project(cam)
        p.x = ((1 + p.x) * state.W) / 2
        p.y = ((1 - p.y) * state.H) / 2
        if (Math.abs(p.z) < 1 && (!state.rendering || !hiddenByTree(cam, samples[j]))) visible++
      }
      const m = projected[3]
      if (Math.abs(m.z) > 1 || m.x < left - 12 || m.x > state.W + 12) continue
      // Require one extra visible sample to reappear after full occlusion.
      entry.exposed = visible >= (entry.exposed ? 2 : 3) && (!state.rendering || !hiddenByTree(cam, n))
      const target = entry.exposed
        ? detail * near * smoothstep(visible / samples.length, 0.18, 0.85) * smoothstep(px, 4, 10)
        : 0
      if (!state.motion || entry.alpha === null) entry.alpha = target
      else {
        const step = clamp((now - entry.time) / 230, 0, 1)
        entry.alpha += clamp(target - entry.alpha, -step, step)
        if (Math.abs(entry.alpha - target) > 0.001) fading = true
      }
      entry.time = now
      if (entry.alpha < 0.02) continue
      const { u, v, angle, bend } = areas[n.id].horizontal
        ? horizontal
        : baseline(projected[0], m, projected[6])
      // Place both names as one block but keep separate hover and focus targets.
      const second = entry.second
      const pair =
        second &&
        (state.selected !== second || state.detailHidden || areas[second.id].keepSelected) &&
        (!state.rendering || !hiddenByTree(cam, second))
      const beside = pair && areas[second.id].beside
      const rows = (owner) => i18n.areaLines(owner).map((text) => ({ text, owner }))
      const lines = rows(n)
      if (pair) lines.push(...rows(second))
      const scale = entry.detail ? 0.8 : (style.scale ?? 1)
      const size = clamp(
        (10 + px * 0.23) * scale,
        compact || theme === 'folio' ? 11 : 13,
        compact ? 18 : 28,
      )
      const glyphs = []
      g.save()
      let firstWidth,
        secondWidth = 0
      for (const [j, { text, owner }] of lines.entries()) {
        const key = 'object:' + owner.id
        const hot = state.hover === key || state.selected === owner
        const onClick = () => focus(owner)
        const letters = layout(text, style)
        const smaller = theme === 'branch' && j > 0
        const longCity = theme === 'gold' && letters.length >= 8
        const baseEm =
          size *
          (areas[owner.id].emphasis ?? 1) *
          (smaller ? 0.74 : 1) *
          (theme === 'branch' || longCity ? 0.91 : letters.length > 10 ? 0.84 : 1)
        const tracking = style.spacing + (theme !== 'folio' && letters.length <= 4 ? 0.26 : 0)
        const width = letters.reduce((sum, l) => sum + l.width + tracking, 0) - tracking
        const spanLimit = beside ? (j ? 3.75 : 1.9) : lines.length > 1 ? 3.65 : 5.3
        const em = theme === 'folio' ? Math.min(baseEm, Math.max(9, (px * spanLimit) / width)) : baseEm
        const w = width * em
        if (!j) firstWidth = w
        if (beside && j) secondWidth = Math.max(secondWidth, w)
        const span = pair && !beside ? firstWidth : w
        const bow = clamp(bend, -span * 0.125, span * 0.125)
        const row = beside ? (j ? j - lines.length / 2 : 0) : j - (lines.length - 1) / 2
        const offset = row * size * (pair && !beside ? 1.32 : 1.06)
        let cursor = -w / 2
        for (const { ch, width: advance } of letters) {
          const t = cursor + advance * em * 0.5
          const h = offset + bow * ((2 * t) / span) ** 2
          glyphs.push({
            ch,
            key,
            hot,
            onClick,
            em,
            x: u * t - v * h,
            y: v * t + u * h,
            angle: angle + Math.atan((8 * bow * t) / (span * span)),
          })
          cursor += (advance + tracking) * em
        }
      }
      if (beside) {
        // Keep the gap proportional to the type, even as the camera approaches.
        const gap = size * 0.62
        for (const p of glyphs) {
          p.x += p.key === 'object:' + n.id ? -(secondWidth + gap) / 2 : (firstWidth + gap) / 2
        }
      }
      g.restore()
      const pad = size * 0.65 + 3
      const x0 = Math.min(...glyphs.map((p) => p.x)) - pad,
        y0 = Math.min(...glyphs.map((p) => p.y)) - pad
      const w = Math.max(...glyphs.map((p) => p.x)) + pad - x0,
        h = Math.max(...glyphs.map((p) => p.y)) + pad - y0
      if (w > state.W - left - 7 || h > state.H - 141) continue
      // Slide along the projected normal before giving up the area.
      // Keep the empty corners of angled and curved names free for other labels.
      // A title crossing a partition would name the wrong layer.
      const shifts = theme === 'folio' ? [0] : [0, -1, 1, -2, 2, -3, 3, -4, 4]
      let placed = false,
        ox,
        oy
      for (const shift of shifts) {
        ox = clamp(m.x - v * shift * size, left - x0, state.W - 7 - w - x0)
        // When the left edge pushes the name over the city, place it above the towers.
        const above = areas[n.id].compactAbove && ox - m.x > size
        oy = clamp(m.y + u * shift * size, 64 - y0, state.H - 77 - h - y0)
        if (theme === 'folio' && Math.abs(oy - m.y) > size * 0.4) continue
        if (above && shift > -3) continue
        if (
          Math.abs(oy - m.y) > size * 3.2 ||
          Math.abs(ox - m.x) > size * (areas[n.id].horizontal ? 5 : 4)
        )
          continue
        placed = !glyphs.some((p) => {
          const r = p.em * 0.6 + 2,
            cx = p.x + ox,
            cy = p.y + oy
          return (
            blocked(cx - r, cy - r, 2 * r, 2 * r) ||
            overlaps(cx - r, cy - r, 2 * r, 2 * r) ||
            anchors.some(([ax, ay]) => Math.abs(ax - cx) < r + 6 && Math.abs(ay - cy) < r + 6)
          )
        })
        if (placed) break
      }
      if (!placed) continue
      result.count++
      g.save()
      g.font = style.font
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineJoin = 'round'
      g.lineWidth = theme === 'branch' ? 6 : 5
      g.strokeStyle = '#030a18d9'
      for (const p of glyphs) {
        const { hot, key, onClick } = p
        g.fillStyle = hot ? '#fff' : style.color
        g.globalAlpha = entry.alpha * (hot ? 1 : 0.89)
        const cx = ox + p.x,
          cy = oy + p.y
        const pad = theme === 'folio' ? p.em * 0.52 + 1 : p.em * 0.62 + 3
        bounds.push({ x: cx - pad, y: cy - pad, w: 2 * pad, h: 2 * pad })
        g.save()
        g.translate(cx, cy)
        g.rotate(p.angle)
        g.scale(p.em / 32, p.em / 32)
        g.strokeText(p.ch, 0, 0)
        g.shadowColor = style.glow
        g.shadowBlur = hot ? 12 : 4
        g.fillText(p.ch, 0, 0)
        g.restore()
        if (entry.alpha > 0.35 && entry.exposed) {
          const r = pair ? p.em * 0.65 : Math.max(state.mobile ? 12 : 9, p.em * 0.63)
          zone(cx - r, cy - r, r * 2, r * 2, key, onClick)
        }
      }
      g.restore()
    }
    return result
  }
  return { drawAreas, areasFading: () => fading }
}
