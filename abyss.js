import { koru } from './src/lower-roots.js'
import { grid, meshLevels, levels } from './src/lod.js'
import * as T from './vendor/three.module.js'
import { tarMaterial, relics } from './src/abyss-shaders.js'

const TAU = 2 * Math.PI
const seaLevel = -12.35
const remainsLevel = -10.64

function seaFloor() {
  const divisions = 156
  const sea = new T.PlaneGeometry(2, 2, divisions, divisions).rotateX(-Math.PI / 2)
  const pos = sea.attributes.position
  // Concentrate the wave mesh at the foot of the tree, fade before the last ring.
  const spread = (v) => v * (12 + 65 * v ** 4)
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, spread(pos.getX(i)), seaLevel, spread(pos.getZ(i)))
  sea.setAttribute('flow', new T.BufferAttribute(new Float32Array(pos.count * 2).fill(-1), 2))
  return meshLevels(sea, (out, step) => grid(out, 0, divisions, divisions, step, { reverse: true }))
}

// Each profile goes from a spreading meniscus through a narrow neck to
// the root. Keep the ends fixed while the interior stretches and pulses.
function extrusions(paths, rand, pale = false) {
  const xyz = [],
    flow = [],
    strips = []
  const drops = []
  const bead = new T.SphereGeometry(1, 8, 6)
  function finger([x, z, tx, ty, tz, width], minor) {
    const start = xyz.length / 3
    const rows = minor ? 12 : 48
    const sides = minor ? 12 : 24
    const bottom = pale ? remainsLevel - 0.39 : seaLevel - 0.21
    const phase = rand() * TAU
    strips.push([start, rows, sides])
    for (let j = 0; j <= rows; j++) {
      const u = j / rows
      const bow = Math.sin(u * Math.PI)
      const dx = Math.sin(4.6 * u + phase) * bow * 0.14
      const dz = Math.cos(5.2 * u + phase) * bow * 0.13
      const y = bottom + u * (ty - bottom)
      const neck = 0.105 + 0.031 * Math.cos(7 * u) + 0.018 * Math.sin(15 * u + phase)
      const r = width * (neck + 0.93 * (1 - u) ** 5 + 0.2 * (1 - u) ** 2)
      for (let i = 0; i < sides; i++) {
        const a = (i * TAU) / sides
        const lobe = 1 + 0.135 * Math.cos(3 * a + 5 * u + phase) + 0.084 * Math.sin(5 * a - 4 * u)
        const base = pale ? 0.71 * Math.sqrt(Math.min(1, u * 11)) : 1
        const radial = base * r * lobe * Math.sqrt(Math.min(1, (1 - u) * 9))
        xyz.push(
          x + (tx - x) * u + dx + radial * Math.cos(a),
          y,
          z + (tz - z) * u + dz + radial * Math.sin(a),
        )
        flow.push(u, phase)
      }
    }
    // Detached ascending beads only appear at close range.
    for (let k = 0; k < (minor ? 2 : 18); k++) {
      const u = 0.32 + rand() * 0.67
      const a = rand() * TAU,
        radius = width * (0.12 + rand() * 0.35)
      const p = [
        x + (tx - x) * u + radius * Math.cos(a),
        bottom + u * (ty - bottom),
        z + (tz - z) * u + radius * Math.sin(a),
      ]
      const scale = width * (0.013 + rand() ** 3 * 0.06)
      const offset = xyz.length / 3,
        seed = rand() * TAU
      for (const id of bead.index.array) drops.push(id + offset)
      const pos = bead.attributes.position
      for (let i = 0; i < pos.count; i++) {
        xyz.push(
          p[0] + pos.getX(i) * scale,
          p[1] + pos.getY(i) * scale * 1.52,
          p[2] + pos.getZ(i) * scale,
        )
        flow.push(2, seed)
      }
    }
  }
  for (const path of paths) finger(path, false)
  if (!pale) {
    // Keep the foreground under the palace, Sanna and Seven Brides unobstructed.
    for (let k = 0; k < 34; k++) {
      const a = k * 2.4
      if (Math.cos(a) > 0.53) continue
      const d = 4.7 + rand() * 3.7
      const x = Math.sin(a) * d,
        z = Math.cos(a) * d
      finger([x, z, x * 0.91, seaLevel + 0.48 + rand() ** 2 * 2.83, z * 0.89, 0.3 + rand() * 0.82], true)
    }
  }
  function index(out, step) {
    for (const [start, rows, sides] of strips)
      grid(out, start, rows, sides, step, { wrap: true, reverse: true })
  }
  index(drops, 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('flow', new T.Float32BufferAttribute(flow, 2))
  geometry.setIndex(drops)
  geometry.computeVertexNormals()
  return meshLevels(geometry, index)
}

// Two broken concentric geodesic shells. The bevels carry light through
// split edges, while the darker undersides remain visible from below.
function shells(rand) {
  const xyz = [],
    faces = [],
    light = []
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? 67 : 49
    for (let i = 0; i < count; i++) {
      const start = (i * TAU) / count
      if (Math.sin(start) > 0.26 && Math.cos(start) > 0.52) continue
      if (rand() < 0.14 && Math.cos(start) < 0.4) continue
      const span = ((0.71 + rand() * 0.29) * TAU) / count
      const radius = 4.56 + layer * 1.26 + 0.28 * Math.cos(5 * start)
      const height = 0.17 * Math.sin(3 * start) + rand() * 0.21 - 0.09 - 0.12 * layer
      const depth = 0.085 + rand() ** 2 * 0.29
      const phase = rand() * TAU
      const lift = rand() ** 4 * 0.53
      const width = 0.49 + rand() * 0.25
      const offset = xyz.length / 3
      for (const [s, v] of [
        [0, -1],
        [0.7, -1],
        [1, -0.45],
        [1, 0.81],
        [0.68, 1],
        [0.16, 1],
        [0, 0.48],
      ]) {
        const a = start + span * (s + 0.21 * (rand() - 0.5))
        const r = radius + width * (v + 0.29 * (rand() - 0.5))
        const x = r * Math.sin(a),
          z = r * Math.cos(a)
        const gap = 1 - T.MathUtils.smoothstep(Math.hypot(x + 0.9, z - 4.9), 1.25, 3.1)
        const y = height + lift * (s - 0.5) + 0.135 * (rand() - 0.5) - gap * 0.89
        const mx = radius * Math.sin(start + span * 0.5),
          mz = radius * Math.cos(start + span * 0.5)
        for (const [scale, h, value] of [
          [0.87, 0, 0.68],
          [1, -0.04, 1.2],
          [0.89, -depth, 0.14],
        ]) {
          xyz.push(mx + scale * (x - mx), y + h, mz + scale * (z - mz))
          light.push(value, phase)
        }
      }
      for (let k = 0; k < 7; k++) {
        const a = offset + k * 3,
          b = offset + ((k + 1) % 7) * 3
        faces.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, b + 2, a + 1, b + 2, a + 2)
        if (k > 0 && k < 6) faces.push(offset, b, a, offset + 2, a + 2, b + 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('lightSeed', new T.Float32BufferAttribute(light, 2))
  geo.setIndex(faces)
  return geo
}

export function abyss(scene, _rand, king) {
  // A local sequence keeps the coast fixed when unrelated landmarks change.
  let seed = 94213
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const time = { value: 0 }
  const uniforms = { time, source: { value: new T.Vector3(king.x, king.y, king.z) } }
  const tar = tarMaterial(uniforms)
  const white = tarMaterial(uniforms, true)
  const meshes = []
  function layers(name, tiers, material, order) {
    const mesh = new T.Mesh(tiers[0], material)
    mesh.name = name
    mesh.renderOrder = order
    scene.add(mesh)
    meshes.push({ mesh, tiers })
  }
  layers('Voru', seaFloor(), tar, -8)
  layers(
    'Voruteut',
    extrusions(
      [
        [2.05, 4.1, 1.82, -9.12, 3.57, 0.85],
        [2.82, 3.6, 2.48, -8.33, 3.19, 1.09],
        [3.71, 4.46, 3.36, -7.67, 3.73, 1.49],
        [4.34, 4.57, 4.05, -8.18, 4.58, 1.38],
      ],
      rand,
    ),
    tar,
    -7,
  )
  layers(
    'Screamers',
    extrusions(
      [
        [-5.18, 4.17, -5.33, -7.59, 3.97, 0.54],
        [-4.73, 4.21, -4.84, -8.24, 3.85, 0.44],
      ],
      rand,
      true,
    ),
    white,
    -6,
  )
  // The longest pale stream runs all the way to the amber figure.
  const [x, y, z] = koru
  layers('Dwellers', extrusions([[-3.65, 4.56, x, y, z, 0.73]], rand, true), white, -6)

  const { glass, inversion, dust } = relics(uniforms, rand)
  const shell = new T.Mesh(shells(rand), glass)
  shell.name = 'Remains of the First Hytoth'
  shell.position.y = remainsLevel
  shell.add(dust)
  scene.add(shell)
  const lens = new T.Mesh(new T.SphereGeometry(1, 48, 28), inversion)
  lens.name = 'Unreality'
  lens.position.set(-3.21, -11.6, 6.74)
  lens.scale.set(0.75, 0.36, 0.43)
  lens.rotation.z = 0.13
  scene.add(lens)

  const detail = levels(26, 51)
  return (t, view) => {
    time.value = t
    shell.position.y = remainsLevel + 0.051 * Math.sin(t * 0.37)
    const tier = detail(view.pixels(shell.position))
    for (const { mesh, tiers } of meshes) mesh.geometry = tiers[tier]
  }
}
