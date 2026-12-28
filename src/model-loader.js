// Replaced only by the offline release builder. Source modules are one level
// below index.html, whereas the generated application sits beside it.
const bundles = typeof ATLAS_PACKS === 'undefined' ? null : ATLAS_PACKS
const groups = new Map()
const direct = typeof location !== 'undefined' && !!location.hash
const suffixes = ['-far', '-mid', '']
let preferred

export function prioritizeModel(name) {
  preferred = name
}

function overview(pack) {
  if (!groups.has(pack))
    groups.set(
      pack,
      read(pack).then((result) => result.scenes),
    )
  return groups.get(pack)
}

// Start network I/O while the CPU builds the procedural world. The first
// visible LOD consumer handles errors and retries the individual file.
export function primePanorama() {
  if (!bundles || direct || history.state?.trail) return
  for (const pack of new Set(Object.values(bundles))) overview(pack).catch(() => {})
}

async function read(name, priority = 'auto') {
  const url = new URL((bundles ? './' : '../') + 'assets/' + name + '.glb', import.meta.url)
  const [{ GLTFLoader }, decoder, bytes] = await Promise.all([
    import('../vendor/GLTFLoader.js'),
    bundles && import('../vendor/meshopt/decoder.js'),
    fetch(url, { priority }).then((response) => {
      if (!response.ok) throw Error(name + ': HTTP ' + response.status)
      return response.arrayBuffer()
    }),
  ])
  const loader = new GLTFLoader()
  if (decoder) loader.setMeshoptDecoder(decoder.MeshoptDecoder)
  const start = performance.now()
  const result = await loader.parseAsync(bytes, new URL('.', url).href)
  performance.measure('atlas:decode:' + name, { start })
  return result
}

export async function loadModel(name, tier) {
  // The city updates before the other landmarks. Let the selected landmark
  // start first, even if a neighbouring region is also inside the frustum.
  const background = preferred && preferred !== name
  if (background) await Promise.resolve()
  const pack = tier === 0 && !direct && bundles?.[name]
  if (pack) {
    try {
      const scenes = await overview(pack)
      const scene = pack === name + '-far' ? scenes[0] : scenes.find((s) => s.name === name)
      if (!scene) throw Error('Missing scene ' + name)
      return { scene, animations: [] }
    } catch (error) {
      console.warn('Overview unavailable, loading ' + name, error)
    }
  }
  return read(name + suffixes[tier], background ? 'low' : preferred ? 'high' : 'auto')
}
