import { Box3, Raycaster, Vector2, Vector3 } from '../vendor/three.module.js'

// One world-space box per immersive region, independent of camera shots and LOD.
export function createFocusProbe(regions) {
  const shapes = regions.map(({ config, origin }) => {
    const world = (point) => new Vector3(...point).multiplyScalar(config.scale).add(origin)
    const { min, max } = config.bounds
    return { id: config.id, shape: new Box3(world(min), world(max)) }
  })

  const caster = new Raycaster()
  const center = new Vector2()
  const hit = new Vector3()
  let next = -Infinity
  let target = null
  function sample(camera, region, now) {
    if (now < next) return target
    next = now + 500
    camera.updateMatrixWorld()
    caster.setFromCamera(center, camera)
    const ray = caster.ray
    target = null
    let nearest = camera.far ** 2
    for (const { id, shape } of shapes) {
      if (region && id !== region) continue
      if (!ray.intersectBox(shape, hit)) continue
      const distance = ray.origin.distanceToSquared(hit)
      if (distance >= camera.near ** 2 && distance < nearest) {
        nearest = distance
        target = id
      }
    }
    return target
  }
  return { sample }
}
