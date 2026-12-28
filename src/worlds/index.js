import { narrativeMarks, narrativePlanes } from './narratives.js'
import { areas } from '../areas.js'
import { lowerMarks } from '../lower-roots.js'
import { crownDepth } from '../crown.js'
import { workshop } from './atelier.js'
import { spheres } from './spheres.js'
import { icons } from './icons.js'
import { tableau } from './tableaux.js'
import { foundationBadge, foundations } from './foundation.js'
import { frontiers, landmark } from './frontiers.js'

// Coordinates tied to the actual branch surfaces or to larger illustrations.
// Crown depths are resolved against the tree after spacing the projected marks.
const placements = {
  ...lowerMarks,
  'map-606-2354': [-1.74, -2.17, 1.1, 0.49],
  'scp-3008': [3.05, -2.04, 0.74, 1.94],
  'scp-4661': [2.99, 0.98, 1.25, 0.91],
  'scp-1762': [-2.59, 0.99, 1.47, 0.82],
  'scp-5005': [-4.82, -0.11, 1.7, 1.31],
  'scp-6996': [2.12, -7.29, 3.82, 0.68],
  'scp-4970-a': [-1.37, -2.97, 0.58, 0.48],
  'scp-1461': [-1.52, -3.75, 0.49, 0.67],
  'map-414-2455': [-3.35, -3.04, 1.83, 0.47],
  'map-460-2490': [-3.02, -3.52, 1.56, 0.41],
  'scp-3412': [-0.77, 8.35, null, 0.412],
  'map-238-796': [-4.78, 8.82, null, 0.253],
  'map-292-817': [-4.33, 8.49, null, 0.253],
  'map-1217-1407': [2.75, 4.53, null, 0.91],
  'map-1497-1259': [5.03, 5.32, null, 1.39],
  'map-1569-391': [6.02, 11.62, null, 0.88],
  'map-1122-1433': [1.92, 4.39, null, 0.5],
  ...narrativeMarks,
}
const suspended = new Set([
  '606-2354',
  '537-2948',
  '423-2931',
  '1138-2579',
  '750-2525',
  '6747-a1',
  '3004',
  '1217-1407',
  '3812',
  '5005',
  '1497-1259',
  '6996',
  '1363-688',
  '1762',
])
const tones = [0x4cc4e1, 0x7adead, 0xffb864, 0x89a0ff, 0xe099fa, 0x9ae3fb, 0xff886e, 0x7494ee]
const pigment = {
  354: 0xf31c39,
  '093': 0xf63247,
  3812: 0xe999ff,
  5005: 0xc764fa,
  6996: 0xff152b,
  '1342-857': 0x57baff,
  '845-887': 0x152687,
  '1477-977': 0xff7352,
  '1497-1259': 0xb84cef,
  '1217-1407': 0x754aa3,
  1762: 0x86f6ff,
  3008: 0x3071ff,
  6001: 0x44c089,
  4661: 0xff4127,
  2935: 0xd9e4ff,
  173: 0xd5b28d,
  3001: 0xfe2840,
  '423-2931': 0xff871c,
  '317-2642': 0xffefde,
  '1138-2579': 0xe38745,
  3004: 0xfad665,
}

export function arrange(rows) {
  const spots = []
  for (const n of rows) {
    const scp = n.id.startsWith('scp-')
    const dense = n.x > 1 && n.y > 5
    const size = dense ? (scp ? 0.268 : 0.169) : n.y > 4 ? (scp ? 0.412 : 0.253) : 0.49
    // null defers depth until the marks have settled against the projected branches.
    const defaultZ = n.y >= 4.9 ? null : 2.37 + (n.z - 1) * 0.36
    const [x, y, z, s] = placements[n.id] ?? [n.x, n.y, defaultZ, size]
    Object.assign(n, {
      x,
      y,
      z,
      scale: s,
      region: y > 4 ? 'crown' : y > 0 ? 'boughs' : 'roots',
      shot: {
        node: n.id,
        overview: areas[n.id]?.overview,
        narrative: !!narrativeMarks[n.id],
        captionSide: ['scp-423', 'scp-4028', 'scp-5500'].includes(n.id) ? -1 : 1,
        size: [1.51, 1.46],
        direction: narrativeMarks[n.id]
          ? n.id === 'map-220-242'
            ? [0.34, 0.34, 1]
            : [0, 0.06, 1]
          : n.id === 'scp-4525'
            ? [0.95, -0.14, 1]
            : [0.14, 0.22, 1],
      },
    })
    spots.push(n)
  }
  // Settle near-coincident marks once, in the drawing plane. Lock authored
  // points. Avoid using random depth as a substitute for screen separation.
  for (let pass = 0; pass < 14; pass++) {
    for (let i = 0; i < spots.length; i++) {
      const a = spots[i]
      for (let j = 0; j < i; j++) {
        const b = spots[j]
        const dy = a.y - b.y,
          dx = a.x - b.x || (dy === 0 ? 1e-6 : 0)
        const min = 0.5 * (a.scale + b.scale)
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue
        const d = Math.hypot(dx, dy)
        if (d >= min) continue
        const k = (min - d) / d
        const wa = placements[a.id] ? 0 : placements[b.id] ? 1 : 0.5
        const wb = placements[b.id] ? 0 : 1 - wa
        a.x += dx * k * wa
        a.y += dy * k * wa
        b.x -= dx * k * wb
        b.y -= dy * k * wb
      }
    }
  }
  for (const n of spots) n.z ??= crownDepth(n)
}

export function worlds(scene, rows, glowMap) {
  arrange(rows)
  narrativePlanes(scene)
  const kit = workshop(scene),
    planets = [],
    models = []
  for (const n of rows) {
    const id = n.id.slice(4)
    const hash = Array.from(id).reduce((h, k) => (31 * h + k.charCodeAt(0)) >>> 0, 5)
    const badge = foundations[id]
    if (badge) n.shot.direction = [0.47, 0.26, 1]
    const color = badge?.accent ?? pigment[id] ?? tones[hash % tones.length]
    const proxy = kit.build(n, (p, rod) => {
      if (badge || icons(id, p, rod) || tableau(id, p, rod, color)) {
        // Small faceted beacon only at distances where the diorama
        // would collapse to fewer than a dozen pixels.
        p('+gem', color, 0, 0, 0, 0.45, 0.58, 0.45, 0, 0, 0, 0)
        if (badge) foundationBadge(p, badge)
        else if (!areas[n.id] && !suspended.has(id)) {
          p('+ring', color, 0, -0.37, 0, 0.84, 0.84, 0.84, Math.PI / 2)
          p('tube', 0x132233, 0, -0.381, 0, 0.822, 0.023, 0.822)
          p('ring', color, 0, -0.366, 0, 0.67, 0.67, 0.67, Math.PI / 2, 0, 0, 2)
        }
        n.art = 'tableau'
      } else {
        planets.push({ n, color })
        const tilt = 0.61 + (hash % 87) * 0.012
        p('+ring', color, 0, 0, 0, 0.86, 0.86, 0.86, tilt, 0.4)
        p('ring', color, 0, 0, 0, 0.91, 0.91, 0.91, tilt, 0.4, 0, 2)
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            x = 0.44 * Math.cos(a),
            y = 0.44 * Math.sin(a)
          const z = y * Math.sin(tilt)
          if ((hash >> j) & 1)
            p(
              '+sphere',
              color,
              0.921 * x + 0.389 * z,
              y * Math.cos(tilt),
              0.921 * z - 0.389 * x,
              0.041,
              0.041,
              0.041,
              0,
              0,
              0,
              2,
            )
        }
        n.art = 'sphere'
      }
    })
    const config = frontiers[n.id]
    if (config) {
      n.asset = config.asset
      Object.assign(n.shot, { size: config.size, direction: config.direction })
      if (glowMap) models.push(landmark(scene, n, config, proxy, glowMap))
    }
  }
  const update = kit.finish(),
    orbit = spheres(scene, planets)
  return (t, view) => {
    for (const animate of models) animate(t, view)
    update(view)
    orbit(t, view)
  }
}
