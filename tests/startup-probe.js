// Appended only to benchmark builds. Keep the normal loop paused.
const kingRoot = scene.getObjectByName('Scarlet King')
function sample() {
  view.update(cam, state.H, state.quality)
  const region = updateRegion(
    1,
    view,
    focusProbe.sample(cam, state.region, performance.now()),
    Infinity,
    framingOutside(cityAnchor, court.focusedDistance),
  )
  if (region.amount < 1) {
    pulse(1, view)
    grow(1, view)
    animate(1, view, state.selected?.id)
  }
  return region
}
window.measureStart = async () => {
  const start = performance.now()
  const gl = renderer.getContext()
  let submit = 0,
    bytes = 0
  const original = gl.bufferData
  gl.bufferData = function (...args) {
    const then = performance.now()
    original.apply(this, args)
    submit += performance.now() - then
    bytes += args[1]?.byteLength ?? 0
  }
  let region = sample()
  const target = state.selected ? [region.root] : [region.root, kingRoot]

  while (!target.every((o) => o.visible && o.userData.lod === (state.selected ? 2 : 0))) {
    if (performance.now() - start > 10000)
      throw Error('Model timeout ' + target.map((o) => o.userData.lod))
    await new Promise((r) => setTimeout(r, 16))
    region = sample()
  }
  const ready = performance.now()
  region.render(renderer, cam)
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  gl.bufferData = original
  const end = performance.now()
  const resources = performance
    .getEntriesByType('resource')
    .filter((r) => !r.name.endsWith('favicon.ico'))
  const nav = performance.getEntriesByType('navigation')[0]
  return {
    hud: window.hudReady,
    ready,
    end,
    submit,
    bytes,
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    geo: renderer.info.memory.geometries,
    requests: resources.length + 1,
    transfer: [nav, ...resources].reduce((n, r) => n + r.transferSize, 0),
    models: resources.filter((r) => r.name.endsWith('.glb')).map((r) => r.name.split('/').pop()),
    decode: performance
      .getEntriesByType('measure')
      .filter((m) => m.name.startsWith('atlas:decode:'))
      .reduce((n, m) => n + m.duration, 0),
    lang: document.documentElement.lang,
    detail: state.infoRect && state.selected?.id,
  }
}
requestAnimationFrame(() => {
  window.hudReady = performance.now()
  window.result = window.measureStart()
})

window.cycleAssets = async () => {
  const models = new Set(),
    buffers = new Set()
  const count = (root) => {
    const model = root.children.find(
      (o) => o.isGroup && o.children.length && o.children.some((c) => c.name),
    )
    if (!model) throw Error('No model ' + root.name)
    models.add(model)
    model.traverse((o) => {
      if (!o.isMesh) return
      for (const a of [...Object.values(o.geometry.attributes), o.geometry.index])
        if (a) buffers.add(a.array.buffer)
    })
  }
  for (const tier of [0, 1, 2, 0]) {
    const start = performance.now()
    while (true) {
      const v = {
        ...view,
        visible: () => true,
        pixels: (p, size) =>
          size === 7 ? [95, 380, 580][tier] : size === 2.4 ? [90, 210, 440][tier] : [82, 158, 295][tier],
      }
      const region = updateRegion(1, v, null, Infinity)
      animate(1, v)
      const roots = [
        region.root,
        kingRoot,
        scene.getObjectByName('lamplight'),
        scene.getObjectByName('worm'),
      ]
      if (roots.every((o) => o.visible && o.userData.lod === tier)) {
        roots.forEach(count)
        break
      }
      if (performance.now() - start > 6000)
        throw Error('cycle ' + tier + ' ' + roots.map((o) => o.userData.lod))
      await new Promise((r) => setTimeout(r, 40))
    }
  }
  return {
    models: models.size,
    bytes: [...buffers].reduce((n, b) => n + b.byteLength, 0),
    files: performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.glb')).length,
  }
}
