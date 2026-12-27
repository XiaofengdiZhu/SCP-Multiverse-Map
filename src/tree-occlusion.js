import { Box3, Ray, Vector3 } from '../vendor/three.module.js'

// The tree is stationary in world space. Reuse the full bark mesh at all
// detail levels so switching the render LOD cannot toggle a label.
export function createTreeOcclusion(geometry, strips) {
  const positions = geometry.getAttribute('position')
  const indices = geometry.index.array
  const ray = new Ray()
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    hit = new Vector3()

  // Consecutive triangles follow the rings of a limb. Splitting each limb
  // along that order keeps the bounds local without sorting or copying vertices.
  function split(start, count) {
    const bounds = new Box3()
    const end = start + count
    if (count <= 96) {
      for (let i = start; i < end; i++)
        bounds.expandByPoint(a.fromBufferAttribute(positions, indices[i]))
      return { bounds, start, end }
    }
    const half = Math.floor(count / 6) * 3
    const left = split(start, half)
    const right = split(start + half, count - half)
    bounds.copy(left.bounds).union(right.bounds)
    return { bounds, left, right }
  }
  const branches = []
  let start = 0
  for (const [, rows, sides] of strips) {
    const count = rows * sides * 6
    // Five- and eight-sided shoots carry foliage, not structural wood.
    if (sides >= 12) branches.push(split(start, count))
    start += count
  }

  function intersects(part, nearSq, farSq) {
    if (
      !part.bounds.containsPoint(ray.origin) &&
      (!ray.intersectBox(part.bounds, hit) || hit.distanceToSquared(ray.origin) >= farSq)
    )
      return false
    if (part.left) return intersects(part.left, nearSq, farSq) || intersects(part.right, nearSq, farSq)
    for (let i = part.start; i < part.end; i += 3) {
      a.fromBufferAttribute(positions, indices[i])
      b.fromBufferAttribute(positions, indices[i + 1])
      c.fromBufferAttribute(positions, indices[i + 2])
      if (!ray.intersectTriangle(a, b, c, false, hit)) continue
      const d = ray.origin.distanceToSquared(hit)
      if (d > nearSq && d < farSq) return true
    }
    return false
  }

  // The anchors are static too. Turning in place or redrawing the HUD
  // does not change the segment between the eye and an anchor.
  const cache = new Map()
  return function hidden(camera, node) {
    if (node.id === 'tree') return false
    if (!ray.origin.equals(camera.position)) {
      ray.origin.copy(camera.position)
      cache.clear()
    }
    if (cache.has(node)) return cache.get(node)
    ray.direction.subVectors(node, ray.origin)
    const distance = ray.direction.length()
    ray.direction.normalize()
    const nearSq = camera.near ** 2
    const farSq = Math.max(0, distance - 0.005) ** 2
    const blocked = branches.some((part) => intersects(part, nearSq, farSq))
    cache.set(node, blocked)
    return blocked
  }
}
