// Flight owns movement and look pointers independently of the atlas UI.
export function flightInput(canvas, cam) {
  const keys = new Set(),
    held = new Map()
  const stick = { x: 0, y: 0 }
  let touched = false
  const code = (e) => (e.code && e.code !== 'Unidentified' ? e.code : 'Key' + e.key.toUpperCase())
  function keydown(e) {
    const k = code(e)
    if (!/^Key[WASDQE]$/.test(k)) return false
    e.preventDefault()
    keys.add(k)
    return true
  }
  function reset() {
    keys.clear()
    held.clear()
    stick.x = stick.y = 0
  }
  function focus() {
    canvas.inputMode = 'none'
    canvas.focus({ preventScroll: true })
  }
  function move(dt) {
    const pressed = (k) => Number(keys.has('Key' + k))
    const x = stick.x + pressed('D') - pressed('A')
    const z = stick.y + pressed('S') - pressed('W')
    const scale = (dt * 5) / Math.max(1, Math.hypot(x, z))
    cam.translateX(x * scale)
    cam.translateZ(z * scale)
    cam.position.y +=
      (pressed('E') - pressed('Q') + Number(active('up')) - Number(active('down'))) * 5 * dt
  }
  function active(kind) {
    for (const p of held.values()) if (p.kind === kind) return true
    return false
  }
  function updateStick(p, e) {
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    const d = Math.hypot(dx, dy)
    const strength = Math.min(1, Math.max(0, (d / p.radius - 0.1) / 0.9))
    stick.x = (dx * strength) / (d || 1)
    stick.y = (dy * strength) / (d || 1)
  }
  function begin(e, b) {
    const kind = b?.key === 'stick' || b?.key === 'up' || b?.key === 'down' ? b.key : 'look'
    const p = { kind, x: e.clientX, y: e.clientY, b }
    if (active(kind)) p.kind = 'ignored'
    if (p.kind === 'stick') {
      p.x = b.x + b.w / 2
      p.y = b.y + b.h / 2
      p.radius = b.w * 0.31
      updateStick(p, e)
    }
    held.set(e.pointerId, p)
    canvas.setPointerCapture(e.pointerId)
    e.stopImmediatePropagation()
  }
  function drag(e) {
    const p = held.get(e.pointerId)
    if (!p) return false
    if (p.kind === 'stick') updateStick(p, e)
    if (p.kind === 'look') {
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      p.travel = (p.travel || 0) + Math.hypot(dx, dy)
      p.x = e.clientX
      p.y = e.clientY
      cam.rotation.y -= dx * 0.004
      cam.rotation.x = Math.max(-1.55, Math.min(1.55, cam.rotation.x - dy * 0.004))
    }
    return true
  }
  function release(e, tap = false) {
    const p = held.get(e.pointerId)
    if (!p) return false
    held.delete(e.pointerId)
    if (p.kind === 'stick') stick.x = stick.y = 0
    if (tap && p.kind === 'look' && p.b && (p.travel || 0) < 9 && !held.size) p.b.action()
    return true
  }
  function layout(W, H) {
    const r = Math.min(60, Math.max(42, W * 0.135), Math.max(40, (H - 155) * 0.34))
    const pad = Math.min(42, Math.max(18, W * 0.04))
    const x = pad + r,
      y = H - 86 - r
    const radius = Math.min(28, Math.max(22, r * 0.46))
    return { x, y, r, radius, pad }
  }
  function overlaps(W, H, a, b, w, h) {
    if (!touched) return false
    const { x, y, r, radius, pad } = layout(W, H)
    return b + h > y - r - 12 && b < y + r + 12 && (a < x + r + 8 || a + w > W - pad - 2 * radius - 8)
  }
  function draw(g, W, H, zone) {
    if (!touched) return
    const { x, y, r, radius, pad } = layout(W, H)
    const ice = '#91e5fc'
    function disc(cx, cy, r, fill, stroke) {
      g.beginPath()
      g.arc(cx, cy, r, 0, Math.PI * 2)
      g.fillStyle = fill
      g.fill()
      g.strokeStyle = stroke
      g.stroke()
    }
    function chevron(cx, cy, a, size, color) {
      g.save()
      g.translate(cx, cy)
      g.rotate(a)
      g.strokeStyle = color
      g.beginPath()
      g.moveTo(-size, size * 0.25)
      g.lineTo(0, -size * 0.45)
      g.lineTo(size, size * 0.25)
      g.stroke()
      g.restore()
    }
    g.save()
    g.lineJoin = g.lineCap = 'round'
    g.lineWidth = 1.4
    disc(x, y, r, '#071627bc', active('stick') ? ice : '#abdbff6b')
    disc(x, y, r * 0.62, 'transparent', '#abdbff29')
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      chevron(x + Math.sin(a) * r * 0.81, y - Math.cos(a) * r * 0.81, a, 5, '#cdefffce')
    }
    disc(
      x + stick.x * r * 0.62,
      y + stick.y * r * 0.62,
      r * 0.34,
      active('stick') ? ice : '#95dafa88',
      '#d7f7ffcc',
    )
    zone(x - r, y - r, r * 2, r * 2, 'stick', () => {})
    g.lineWidth = 2.2
    for (const dir of [-1, 1]) {
      const cx = W - pad - radius,
        cy = y + dir * (radius + 5),
        id = dir < 0 ? 'up' : 'down'
      const on = active(id),
        color = on ? '#092134' : ice
      disc(cx, cy, radius, on ? ice : '#091a2edb', on ? ice : '#addfff77')
      for (const offset of [-4, 4]) chevron(cx, cy + offset, dir < 0 ? 0 : Math.PI, 8, color)
      zone(cx - radius, cy - radius, 2 * radius, 2 * radius, id, () => {})
    }
    g.restore()
  }
  return {
    get moving() {
      return held.size > 0 || keys.size > 0
    },
    focus,
    reset,
    move,
    begin,
    drag,
    release,
    draw,
    overlaps,
    keydown,
    keyup: (e) => keys.delete(code(e)),
    detect(e) {
      if (e.pointerType === 'touch') touched = true
    },
  }
}
