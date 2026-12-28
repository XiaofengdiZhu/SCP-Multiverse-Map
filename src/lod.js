import { Frustum, Matrix4, Sphere, Vector3, BufferGeometry } from '../vendor/three.module.js'

// Effective CSS pixels per world unit. Bound the panorama budget on tall displays.
export function lodView() {
  const matrix = new Matrix4(),
    frustum = new Frustum(),
    sphere = new Sphere()
  const depth = new Vector3()
  let camera, focal
  return {
    update(cam, height, quality) {
      camera = cam
      cam.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
      focal = Math.min(height, 1080) * cam.projectionMatrix.elements[5] * 0.5 * [0.76, 1, 1.15][quality]
    },
    distance(center) {
      return camera.position.distanceTo(center)
    },
    visible(center, radius) {
      return frustum.intersectsSphere(sphere.set(center, radius))
    },
    visibleBox(bounds) {
      return frustum.intersectsBox(bounds)
    },
    pixels(center, size = 1) {
      const z = -depth.copy(center).applyMatrix4(camera.matrixWorldInverse).z
      return (focal * size) / Math.max(camera.near, z)
    },
  }
}

// A separate latch per landmark. Teleports can skip a level in either direction.
export function levels(mid, near) {
  let current = -1
  return (pixels) => {
    const threshold = (level, limit) => limit * (current < 0 ? 1 : current >= level ? 0.88 : 1.08)
    current = pixels >= threshold(2, near) ? 2 : pixels >= threshold(1, mid) ? 1 : 0
    return current
  }
}

// Reuse original positions, normals and UVs. Include both ends of every strip,
// including seams and tips when the step doesn't divide the number of rings.
export function grid(out, start, rows, sides, step, { wrap = false, reverse = false } = {}) {
  const stride = wrap ? sides : sides + 1
  const columns = Math.max(3, Math.ceil(sides / step))
  for (let i = 0; i < rows; i += step) {
    const top = start + i * stride,
      bottom = start + Math.min(i + step, rows) * stride
    for (let j = 0; j < columns; j++) {
      const x = Math.round((j * sides) / columns)
      const y = wrap && j + 1 === columns ? 0 : Math.round(((j + 1) * sides) / columns)
      const a = top + x,
        b = top + y,
        c = bottom + y,
        d = bottom + x
      if (reverse) out.push(a, d, b, b, d, c)
      else out.push(a, b, c, a, c, d)
    }
  }
}

export function meshLevels(source, build) {
  const geometries = [3, 2].map((step) => {
    const geo = new BufferGeometry()
    for (const [key, attr] of Object.entries(source.attributes)) geo.setAttribute(key, attr)
    const indices = []
    build(indices, step)
    geo.setIndex(indices)
    return geo
  })
  geometries.push(source)
  return geometries
}

// Assets remain cached for the session. A late completion cannot change the
// displayed tier. The current frame chooses the closest available substitute.
export function streamLevels(load, onUnavailable) {
  const loaded = new Map()
  const requested = new Set()
  const failed = new Set()
  let pending, since, active
  function request(tier) {
    if (failed.has(tier) && tier > 0) return request(tier - 1)
    if (requested.has(tier)) return
    requested.add(tier)
    load(tier).then(
      (asset) => loaded.set(tier, asset),
      (err) => {
        failed.add(tier)
        if (tier === 0) onUnavailable?.()
        console.warn('LOD unavailable', tier, err)
      },
    )
  }
  return (target, now = performance.now(), defer = false) => {
    if (pending !== target) {
      pending = target
      since = now
    }
    // Skip the intermediate download during a quick fly-through.
    if (!defer && (target !== 1 || !loaded.size || now - since > 180)) request(target)
    for (const tier of loaded.keys()) {
      if (active === undefined || Math.abs(target - tier) < Math.abs(target - active)) active = tier
    }
    return loaded.get(active)
  }
}
