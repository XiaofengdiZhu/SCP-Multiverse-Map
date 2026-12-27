import * as T from '../vendor/three.module.js'

// Only transition frames need a second scene pass. Both passes use the live
// camera, so orbiting and reversing direction never blend against a stale still.
export function sceneFade(duration) {
  let progress = 0
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: target.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  )
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  return {
    advance(inside, dt) {
      progress = T.MathUtils.clamp(progress + (inside ? dt : -dt) / duration, 0, 1)
      return T.MathUtils.smoothstep(progress, 0, 1)
    },
    render(renderer, amount, draw) {
      if (amount === 0 || amount === 1) {
        draw(amount === 1)
        return
      }
      renderer.getDrawingBufferSize(size)
      // Bound temporary storage on high-DPI screens.
      const scale = Math.min(1, 2048 / Math.max(size.x, size.y))
      target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
      const clear = renderer.autoClear
      const output = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(target)
        draw(true)
        renderer.setRenderTarget(output)
        draw(false)
        renderer.autoClear = false
        quad.material.opacity = amount
        renderer.render(quad, camera)
      } finally {
        renderer.setRenderTarget(output)
        renderer.autoClear = clear
      }
    },
  }
}
