import * as T from '../vendor/three.module.js'
import { levels } from './lod.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
const brass = 0xe5a94d,
  ivory = 0xffefc0,
  wood = 0x662729,
  midnight = 0x112339,
  aqua = 0x07acb8

// Assemble the two facades separately so each can be culled and simplified.
// The central aisle and the side bookcases have depth from both directions.
function buildHall(hall, vacant) {
  const groups = new Map()
  const obj = new T.Object3D()
  const shapes = {
    block: new T.BoxGeometry(),
    orb: new T.SphereGeometry(1, 16, 8),
    rod: new T.CylinderGeometry(1, 1, 1, 12),
  }
  const paint = [
    new T.MeshStandardMaterial({ roughness: 0.46, metalness: 0.18 }),
    new T.MeshBasicMaterial(),
  ]
  const gold = vacant ? 0x746368 : brass,
    stone = vacant ? 0x48424d : 0x0c505d
  const detail = []
  function add(shape, color, x, y, z, w, h, d, tier = 0, lit = false, angle = 0) {
    const key = [shape, tier, +lit].join('.')
    if (!groups.has(key)) groups.set(key, { shape, tier, lit, items: [] })
    obj.position.set(x, y, z)
    obj.rotation.z = angle
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    groups.get(key).items.push([obj.matrix.clone(), new T.Color(color)])
  }
  const block = (...args) => add('block', ...args)
  const orb = (...args) => add('orb', ...args)
  const rod = (...args) => add('rod', ...args)
  // A plinth reaches past the trunk surface, underneath the stepping stones.
  block(midnight, 0, -0.337, -0.21, 0.87, 0.104, 0.99)
  block(stone, 0, -0.266, -0.09, 0.951, 0.056, 0.78)
  block(gold, 0, -0.289, -0.09, 0.96, 0.013, 0.796)
  for (let i = 0; i < 5; i++)
    block(
      i % 2 ? stone : gold,
      0,
      -0.253 - i * 0.02,
      0.301 + i * 0.032,
      0.345 + i * 0.029,
      0.023,
      0.068,
      1,
    )
  block(vacant ? 0x010109 : 0x06485b, 0, 0.021, -0.143, 0.74, 0.58, 0.075, 0, true)
  orb(vacant ? 0x080813 : 0x0b4957, 0, 0.18, -0.16, 0.17, 0.17, 0.018, 1, true)
  for (const s of [-1, 1]) {
    const x = s * 0.314
    block(midnight, x, -0.015, 0.027, 0.257, 0.457, 0.202)
    block(stone, x, 0.229, 0.05, 0.281, 0.056, 0.249)
    block(gold, x, 0.199, 0.05, 0.286, 0.018, 0.257)
    for (const e of [-1, 1]) {
      const p = x + e * 0.124
      rod(stone, p, -0.014, 0.167, 0.019, 0.44, 0.019)
      rod(gold, p, -0.016, 0.167, 0.012, 0.463, 0.012, 1, true)
      for (const sign of [-1, 1]) {
        rod(gold, p, -0.016 + 0.196 * sign, 0.167, 0.027, 0.033, 0.027, 1)
      }
    }
    // The false Library mimics the shelves, but has no books.
    for (let i = 0; i <= 5; i++) {
      const y = -0.218 + i * 0.078
      block(vacant ? 0x3c3033 : wood, x, y, 0.15, 0.241, 0.014, 0.042)
      block(gold, x, y, 0.173, 0.239, 0.004, 0.002, 1, true)
      if (!vacant && i < 5) {
        for (let j = 0; j < 13; j++) {
          const h = 0.04 + 0.019 * (0.5 + 0.5 * Math.cos(i * 11 + j * 1.7))
          const bx = x - 0.097 + j * 0.016
          const tint = [0xe05735, 0x428a8a, 0x36ad94, 0xcc9047, 0xb13744, 0x475dab, 0x492323][
            (i * 3 + j * 5) % 7
          ]
          block(tint, bx, y + h / 2 + 0.007, 0.15, 0.014, h, 0.031, 1)
          block(ivory, bx, y + 0.018, 0.166, 0.01, 0.003, 0.002, 2, true)
        }
      }
    }
    if (!vacant) {
      orb(aqua, x, 0.252, 0.05, 0.132, 0.118, 0.132, 1)
      rod(brass, x, 0.37, 0.05, 0.006, 0.1, 0.006, 1)
      orb(ivory, x, 0.414, 0.05, 0.016, 0.016, 0.016, 1, true)
    } else {
      block(stone, x, 0.294, 0.04, 0.174, 0.078, 0.156)
    }
  }
  // Concentric archivolts and keystones outline the Way.
  for (let i = 0; i < 21; i++) {
    const a = ((i + 0.5) * Math.PI) / 21
    const x = Math.cos(a),
      y = Math.sin(a)
    block(
      i % 2 ? stone : midnight,
      x * 0.217,
      0.18 + y * 0.217,
      0.013,
      0.034,
      0.089,
      0.332,
      0,
      false,
      a - Math.PI / 2,
    )
    block(gold, x * 0.193, 0.18 + y * 0.193, 0.184, 0.029, 0.012, 0.015, 1, true, a - Math.PI / 2)
    block(gold, x * 0.25, 0.18 + y * 0.25, 0.184, 0.033, 0.01, 0.016, 1, false, a - Math.PI / 2)
  }
  block(gold, 0, 0.399, 0.19, 0.073, 0.073, 0.023, 0, false, Math.PI / 4)
  block(vacant ? 0xb42339 : 0x0affde, 0, 0.399, 0.206, 0.043, 0.043, 0.012, 0, true, Math.PI / 4)
  for (const [key, { shape, tier, lit, items }] of groups) {
    const mesh = new T.InstancedMesh(shapes[shape], paint[+lit], items.length)
    mesh.name = key
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    hall.add(mesh)
    detail.push([mesh, tier])
  }
  const book = new T.Group()
  book.name = 'Codex'
  const paper = new T.MeshStandardMaterial({
    color: vacant ? 0xafafab : ivory,
    emissive: vacant ? 0x242431 : 0x8b652e,
  })
  const lettering = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: wood }),
    22,
  )
  let line = 0
  const cover = new T.MeshStandardMaterial({ color: vacant ? 0x482526 : wood })
  for (const s of [-1, 1]) {
    const leaf = new T.Mesh(new T.BoxGeometry(0.117, 0.159, 0.023), paper)
    leaf.position.set(0.057 * s, 0.01, 0)
    leaf.rotation.y = s * 0.28
    book.add(leaf)
    leaf.updateMatrix()
    if (!vacant)
      for (let i = 0; i < 11; i++) {
        const length = i === 10 ? 0.041 : i % 3 ? 0.091 : 0.072
        obj.position.set(length * 0.5 - 0.045, 0.056 - 0.011 * i, 0.012)
        obj.rotation.set(0, 0, 0)
        obj.scale.set(length, i === 0 ? 0.005 : 0.002, 0.001)
        obj.updateMatrix()
        lettering.setMatrixAt(line++, leaf.matrix.clone().multiply(obj.matrix))
      }
    const hide = new T.Mesh(new T.BoxGeometry(0.13, 0.169, 0.008), cover)
    hide.position.set(0.061 * s, 0.01, -0.019)
    hide.rotation.y = s * 0.28
    book.add(hide)
  }
  if (!vacant) book.add(lettering)
  book.position.z = 0.139
  hall.add(book)
  const halo = new T.Mesh(
    new T.TorusGeometry(0.143, 0.004, 6, 48),
    new T.MeshBasicMaterial({ color: vacant ? 0xcf263f : brass }),
  )
  halo.position.set(0, 0.027, 0.036)
  hall.add(halo)
  const motes = []
  for (let i = 0; i < 88; i++) {
    const a = i * 2.4,
      r = 0.132 + (0.34 * (i % 23)) / 23
    motes.push(Math.sin(a) * r, Math.cos(a) * r * 0.91, 0.22 + 0.081 * Math.sin(a * 4))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(motes, 3))
  const glow = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.005,
      color: vacant ? 0xee4d28 : ivory,
      transparent: true,
      opacity: 0.74,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  hall.add(glow)
  const lod = levels(69, 230)
  return (t, view) => {
    const tier = lod(view.visible(hall.position, 0.75) ? view.pixels(hall.position, hall.scale.x) : 0)
    for (const [mesh, level] of detail) mesh.visible = tier >= level
    book.position.y = 0.021 + 0.027 * Math.sin(1.75 * t)
    book.rotation.set(-0.35 + 0.13 * Math.sin(t), 0.36 * Math.cos(t), 0.08)
    glow.visible = halo.visible = book.visible = tier > 0
    glow.rotation.z = 0.17 * t
  }
}

export function archives(root, nodes, spine) {
  function hall(id, angle, size, vacant) {
    const site = new T.Group()
    site.name = id
    site.position.copy(nodes.find((n) => n.id === id))
    site.scale.setScalar(size)
    site.rotation.y = angle
    root.add(site)
    return { update: buildHall(site, vacant), position: site.position }
  }
  const library = hall('map-655-1946', -0.62, 1, false)
  const decoy = hall('scp-5024', 0.17, 0.47, true)
  const contact = spine.reduce((a, b) =>
    a.center.distanceToSquared(decoy.position) < b.center.distanceToSquared(decoy.position) ? a : b,
  )
  const curve = new T.CatmullRomCurve3([
    contact.center,
    V(2.22, 1.05, 0.73),
    V(2.52, 1.19, 0.83),
    V(2.77, 1.45, 0.91),
    decoy.position.clone().add(V(0, -0.164, -0.047)),
  ])
  const geometry = new T.TubeGeometry(curve, 48, 0.063, 16)
  const colors = []
  for (let i = 0; i <= 48; i++) {
    const c = new T.Color(i % 4 === 0 ? 0x175c84 : i % 4 === 1 ? 0x7cffff : 0x198abf)
    for (let j = 0; j <= 16; j++) colors.push(c.r, c.g, c.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const path = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x063046 }),
  )
  root.add(path)
  return (t, view) => {
    library.update(t, view)
    decoy.update(t, view)
  }
}
