import * as T from '../../vendor/three.module.js'
import { levels } from '../lod.js'
import { badgeShapes } from './foundation.js'

// Build once in local coordinates. Only repack visible instances on a tier or
// frustum change. Identifiers and camera targets stay independent of draw order.
export function workshop(scene) {
  const shapes = {
    ...badgeShapes(),
    box: new T.BoxGeometry(),
    sphere: new T.SphereGeometry(0.5, 20, 12),
    dot: new T.IcosahedronGeometry(0.5, 1),
    rock: new T.DodecahedronGeometry(0.5),
    cone: new T.ConeGeometry(0.5, 1, 9),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    ring: new T.TorusGeometry(0.5, 0.019, 5, 36),
    gem: new T.OctahedronGeometry(0.5),
  }
  const enamel = new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.26 })
  const light = new T.MeshBasicMaterial()
  const batches = new Map(),
    items = []
  const axis = new T.Vector3(0, 1, 0)
  const root = new T.Group()
  root.name = 'Worlds'
  scene.add(root)
  function build(n, draw) {
    const center = new T.Vector3(n.x, n.y, n.z)
    const item = { center, scale: n.scale, parts: [], detail: levels(13, 53), tier: -1 }
    items.push(item)
    const obj = new T.Object3D()
    obj.position.copy(center)
    obj.scale.setScalar(n.scale)
    obj.name = n.id
    root.add(obj)
    obj.updateMatrix()
    obj.matrixAutoUpdate = false
    function put(kind, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0, tier = 1) {
      if (kind.endsWith('sphere') && Math.max(w, h, d) < 0.08) kind = kind.replace('sphere', 'dot')
      const lit = kind[0] === '+'
      if (!batches.has(kind))
        batches.set(kind, {
          shape: shapes[lit ? kind.slice(1) : kind],
          mat: lit ? light : enamel,
          count: 0,
        })
      const batch = batches.get(kind)
      batch.count++
      const local = new T.Object3D()
      local.position.set(x, y, z)
      local.scale.set(w, h, d)
      if (rx?.isQuaternion) local.quaternion.copy(rx)
      else local.rotation.set(rx, ry, rz)
      local.updateMatrix()
      item.parts.push({
        batch,
        tier,
        color: new T.Color(color),
        matrix: local.matrix.premultiply(obj.matrix),
      })
    }
    function rod(color, a, b, width, glow = false, tier = 1) {
      const start = new T.Vector3(...a),
        v = new T.Vector3(...b).sub(start)
      const len = v.length()
      const mid = start.addScaledVector(v, 0.5)
      put(
        glow ? '+tube' : 'tube',
        color,
        ...mid,
        width,
        len,
        width,
        new T.Quaternion().setFromUnitVectors(axis, v.normalize()),
        0,
        0,
        tier,
      )
    }
    draw(put, rod)
    return item
  }
  function finish() {
    for (const [key, b] of batches) {
      b.mesh = new T.InstancedMesh(b.shape, b.mat, b.count)
      b.mesh.name = 'Worlds ' + key
      b.mesh.frustumCulled = false
      b.mesh.count = 0
      root.add(b.mesh)
    }
    return (view) => {
      let changed = false
      for (const it of items) {
        const tier = !it.hidden && view.visible(it.center, it.scale * 0.85)
          ? it.detail(view.pixels(it.center, it.scale))
          : -1
        if (tier !== it.tier) changed = true
        it.tier = tier
      }
      if (!changed) return
      for (const b of batches.values()) b.mesh.count = 0
      for (const it of items)
        if (it.tier >= 0)
          for (const p of it.parts) {
            if (p.tier === 0 ? it.tier !== 0 : it.tier < p.tier) continue
            const m = p.batch.mesh,
              i = m.count++
            m.setMatrixAt(i, p.matrix)
            m.setColorAt(i, p.color)
          }
      for (const { mesh } of batches.values()) {
        mesh.visible = mesh.count > 0
        if (!mesh.visible) continue
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
  return { build, finish }
}
