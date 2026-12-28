import * as T from '../../vendor/three.module.js'

export const foundations = {
  '982-1181': { accent: 0xff53d4, enamel: 0x771456 },
  '1569-391': { accent: 0xffc33b, enamel: 0x78410e },
  '1431-778': { accent: 0x61caff, enamel: 0x114272 },
}

// Three identical sectors around the centre of the containment ring.
// Proportions adapted from far2's SCP emblem. See docs/worlds.md for attribution.
function contour(radius, width, profile) {
  const points = []
  const step = (2 * Math.PI) / 3
  const edge = Math.asin(width / radius)
  for (let i = 0; i < 3; i++) {
    const a = i * step
    for (const [x, y] of profile) {
      points.push(new T.Vector2(x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)))
    }
    for (let j = 0; j <= 20; j++) {
      const t = a + edge + ((step - 2 * edge) * j) / 20
      points.push(new T.Vector2(radius * Math.sin(t), radius * Math.cos(t)))
    }
  }
  return new T.Shape(points)
}

export function badgeShapes() {
  const shell = () =>
    contour(54, 20, [
      [-17, 62],
      [17, 62],
    ])
  const rim = shell()
  rim.holes.push(
    contour(50, 17, [
      [-14, 58],
      [14, 58],
    ]),
  )
  const symbol = contour(36, 3, [
    [-3, 41],
    [3, 41],
  ])
  symbol.holes.push(
    contour(30, 3, [
      [-3, 17],
      [-8, 17],
      [0, 3],
      [8, 17],
      [3, 17],
    ]),
  )
  function relief(shape, depth, bevelSize) {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize,
      bevelThickness: bevelSize,
      bevelSegments: 2,
    })
    return geometry.translate(0, 0, -depth / 2).scale(1 / 140, 1 / 140, 1 / 140)
  }
  return {
    badge: relief(shell(), 10, 1.4),
    bezel: relief(rim, 15, 0.55),
    emblem: relief(symbol, 18, 0.65),
  }
}

export function foundationBadge(p, { accent, enamel }) {
  p('badge', enamel, 0, 0, 0, 1)
  p('bezel', accent, 0, 0, 0, 0.974, 0.974, 1)
  p('badge', 0x263044, 0, 0, 0, 1.035, 1.035, 0.45)
  p('emblem', 0xfaffff, 0, 0, 0, 1)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    const x = Math.sin(a),
      y = Math.cos(a)
    p('+box', accent, x * 0.365, y * 0.365, 0, 0.104, 0.015, 0.104, 0, 0, -a, 2)
    for (const s of [-1, 1]) {
      p(
        'sphere',
        0xabbacf,
        x * 0.365 + s * y * 0.079,
        y * 0.365 - s * x * 0.079,
        0,
        0.022,
        0.022,
        0.12,
        0,
        0,
        0,
        2,
      )
    }
  }
}
