import { CatmullRomCurve3, Vector3, MathUtils } from '../vendor/three.module.js'

// Control points in map space [x, y, depth toward viewer, radius].
// The main stem continues through the outer arm of the eastern fork.
export const stem = [
  [0, -7.4, -0.35, 0.05],
  [0, -6.6, -0.28, 1.68],
  [-0.15, -5.5, -0.08, 1.72],
  [-0.11, -4, 0, 1.34],
  [0.12, -2, 0.02, 1.24],
  [0, 0.25, 0, 1.32],
  [-0.16, 2.2, 0, 1.43],
  [-0.07, 4.15, 0, 1.59],
  [0.22, 5.8, 0.08, 1.42],
  [1.28, 7.48, 0.66, 1.13],
  [2.82, 9.05, 1.62, 0.86],
  [4, 10.55, 2.36, 0.64],
  [4.91, 11.85, 2.65, 0.39],
  [5.78, 12.96, 2.32, 0.008],
]
export const boughs = {
  west: [
    [0, 3.8, 0, 1],
    [-0.97, 5.83, 0.1, 1.14],
    [-2.18, 7.67, 0.55, 1.02],
    [-3.22, 8.95, 1.02, 0.86],
    [-4.25, 10.43, 1.38, 0.62],
    [-4.94, 11.7, 1.13, 0.01],
  ],
  inner: [
    [0.83, 7, 0.42, 0.82],
    [1.29, 8.24, 0.05, 0.86],
    [1.65, 9.52, -0.84, 0.64],
    [1.83, 10.8, -1.68, 0.49],
    [2.23, 12, -2.36, 0.31],
    [2.59, 13.03, -2.88, 0.009],
  ],
  upright: [
    [-2.17, 7.72, 0.53, 0.51],
    [-2.37, 9.13, 1.79, 0.32],
    [-2.94, 10.48, 2.42, 0.16],
    [-2.81, 11.4, 2.66, 0.008],
  ],
  spur: [
    [-2.25, 7.71, 0.55, 0.53],
    [-3.48, 8.03, -0.39, 0.31],
    [-4.6, 8.73, -1.26, 0.19],
    [-5.62, 9.34, -1.81, 0.01],
  ],
  dreams: [
    [0, 4.95, -0.18, 0.69],
    [-0.58, 6.91, -1.85, 0.58],
    [-1.28, 8.69, -3.34, 0.38],
    [-1.58, 10.48, -4.03, 0.3],
    [-1.08, 11.4, -4.39, 0.245],
    [-0.26, 11.98, -4.56, 0.205],
    [0.34, 11.79, -4.57, 0.17],
    [0.44, 10.99, -4.43, 0.132],
    [0.08, 10.66, -4.13, 0.095],
    [-0.54, 10.73, -3.94, 0.064],
    [-0.43, 11.14, -3.82, 0.042],
    [-0.21, 11.07, -3.72, 0.027],
    [-0.29, 10.92, -3.65, 0.008],
  ],
  eastTip: [
    [3.46, 9.84, 2.04, 0.43],
    [4.36, 10.16, 2.79, 0.32],
    [4.89, 10.88, 3.31, 0.16],
    [5.12, 11.12, 3.52, 0.008],
  ],
  ledge: [
    [-1.1, 5.99, 0.16, 0.48],
    [-1.84, 6.65, 0.61, 0.33],
    [-2.42, 6.86, 0.85, 0.12],
    [-2.91, 6.83, 1.01, 0.014],
  ],
  innerTip: [
    [1.78, 10.59, -1.56, 0.34],
    [1.76, 11.58, -2.64, 0.21],
    [1.42, 12.27, -3.29, 0.11],
    [1.01, 12.62, -3.57, 0.008],
  ],
}

export function centerline(path, steps) {
  const curve = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x, y, z)))
  curve.arcLengthDivisions = steps * 2
  return curve
}

export function radiusAt(path, t) {
  const k = t * (path.length - 1),
    j = Math.min(Math.floor(k), path.length - 2)
  return MathUtils.lerp(path[j][3], path[j + 1][3], k - j)
}

// Sample once at startup. The silhouette includes the fluting of the bark
// and enough clearance for the miniature, including its plinth.
function samples(path) {
  const curve = centerline(path, path === stem ? 164 : 72)
  return Array.from({ length: (path.length - 1) * 24 + 1 }, (_, i) => {
    const t = i / ((path.length - 1) * 24)
    const p = curve.getPoint(t)
    return { x: p.x, y: p.y, z: p.z, r: radiusAt(path, t) }
  }).filter((p) => p.y > 3)
}

const branches = [stem, ...Object.values(boughs)].map(samples)
// Fine adjustments at crossing twigs and at the two small upper forks.
// Measured from the smoothed bark envelope, in world units.
const lift = {
  'map-238-796': 0.7,
  'map-292-817': 0.2,
  'scp-1483': 0.52,
  'scp-6600': 0.52,
  'map-1020-269': 0.18,
  'map-1060-409': 0.25,
  'map-1094-302': 0.29,
  'map-1164-482': 0.09,
  'map-1208-552': 0.1,
  'map-1234-535': 0.1,
  'map-1230-476': 0.15,
  'map-1292-504': 0.28,
  'map-1393-272': 0.46,
  'map-1569-391': 0.3,
}
const narratives = new Set([
  'map-150-106',
  'map-161-207',
  'map-165-300',
  'scp-3812',
  'scp-5500',
  'scp-423',
  'scp-3143',
  'scp-4028',
  'scp-2747',
])

export function crownDepth(n) {
  const { x, y, scale, id } = n
  // Separate diagrams in the top left, beyond the reach of the western limb.
  if (narratives.has(id)) return -2.65 + (y - 12) * 0.45
  if (id === 'map-389-365') return -2.1
  if (id === 'map-938-759') return -2.58
  let gap = Infinity,
    depth = 0,
    front = -Infinity
  for (const points of branches) {
    for (const p of points) {
      const d2 = (x - p.x) ** 2 + (y - p.y) ** 2
      const radius = p.r * 1.13 + scale * 0.56 + 0.045
      if (d2 < radius * radius) front = Math.max(front, p.z + Math.sqrt(radius * radius - d2))
      const edge = Math.sqrt(d2) - p.r
      if (edge < gap) {
        gap = edge
        depth = p.z + scale * 0.43 + 0.09
      }
    }
  }
  // The Palisade fans out from the trunk and curls behind its outer edge.
  // The loose worlds between the eastern arms span the fork in depth.
  const { smoothstep, lerp } = MathUtils
  const spread = Math.sin(x * 9.7 + y * 5.1) * 0.38 + Math.cos(y * 12.3 - x * 4.1) * 0.29
  const palisade = 1.25 + 2.65 * Math.sin((x - 1.32) * 1.1 + (y - 6) * 0.5) + 0.52 * (y - 6) + spread
  const between = lerp(-2.84, 2.76, smoothstep(x, 1.78, 4.64)) + spread
  const free = x > 0 ? lerp(palisade, between, smoothstep(y, 8, 11)) : -1.2 + spread
  return Math.max(front, lerp(depth, free, smoothstep(gap, 0.13, 1.12))) + (lift[id] ?? 0)
}
