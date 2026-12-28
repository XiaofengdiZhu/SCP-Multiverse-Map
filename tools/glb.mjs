// Atlas exports are self-contained Blender meshes. Reject unsupported layouts
// instead of silently dropping data when new types of assets arrive.
import assert from 'node:assert/strict'
import encoder from '../vendor/meshopt/encoder.cjs'
import { MeshoptDecoder as decoder } from '../vendor/meshopt/decoder.js'

await Promise.all([encoder.ready, decoder.ready])
const extension = 'EXT_meshopt_compression'
const pad = (n) => (4 - (n % 4)) % 4

export function readModel(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const end = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8', 20, end))
  assert.equal(json.buffers.length, 1)
  assert(!json.buffers[0].uri && !json.images && !json.extensionsRequired)
  assert.equal(bytes.toString('ascii', end + 4, end + 8), 'BIN\0')
  return { json, bin: bytes.subarray(end + 8) }
}

// Each region stays a separate glTF scene in local coordinates. The runtime
// applies its existing placement, animation and material overrides.
export function combine(models) {
  const out = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [],
    nodes: [],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    extensionsUsed: [],
    buffers: [],
  }
  const parts = [],
    names = new Set()
  let offset = 0
  for (const [name, { json: j, bin }] of models) {
    assert.equal(j.scenes.length, 1)
    assert(!j.animations && !j.skins && !j.cameras && !j.extensions && !j.textures)
    for (const ext of j.extensionsUsed ?? []) {
      assert.equal(ext, 'KHR_materials_emissive_strength')
      if (!out.extensionsUsed.includes(ext)) out.extensionsUsed.push(ext)
    }
    const node = out.nodes.length,
      mesh = out.meshes.length,
      accessor = out.accessors.length,
      view = out.bufferViews.length
    const materials = j.materials.map((m) => {
      const existing = out.materials.findIndex((other) => JSON.stringify(m) === JSON.stringify(other))
      return existing < 0 ? out.materials.push(m) - 1 : existing
    })
    out.scenes.push({ name, nodes: j.scenes[0].nodes.map((i) => i + node) })
    for (const n of j.nodes) {
      assert(!n.extensions && !names.has(n.name), 'Ambiguous node ' + n.name)
      names.add(n.name)
      out.nodes.push({
        ...n,
        children: n.children?.map((i) => i + node),
        mesh: n.mesh === undefined ? undefined : n.mesh + mesh,
      })
    }
    for (const m of j.meshes)
      out.meshes.push({
        ...m,
        primitives: m.primitives.map((p) => {
          assert(!p.targets && !p.extensions && Number.isInteger(p.indices))
          const attributes = Object.fromEntries(
            Object.entries(p.attributes).map(([k, v]) => [k, v + accessor]),
          )
          return { ...p, attributes, indices: p.indices + accessor, material: materials[p.material] }
        }),
      })
    for (const a of j.accessors) out.accessors.push({ ...a, bufferView: a.bufferView + view })
    for (const v of j.bufferViews)
      out.bufferViews.push({ ...v, byteOffset: (v.byteOffset ?? 0) + offset })
    parts.push(bin)
    offset += bin.length
  }
  out.buffers.push({ byteLength: offset })
  return { json: out, bin: Buffer.concat(parts) }
}

export function compress({ json, bin }) {
  const j = structuredClone(json)
  const indices = new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.indices)))
  const views = new Set(),
    chunks = []
  let size = 0
  for (const [i, a] of j.accessors.entries()) {
    const v = j.bufferViews[a.bufferView]
    assert(!views.has(v) && !v.extensions && !a.sparse && !a.byteOffset && !v.byteStride)
    views.add(v)
    const stride = v.byteLength / a.count
    const mode = indices.has(i) ? 'INDICES' : 'ATTRIBUTES'
    assert(Number.isInteger(stride) && (mode === 'INDICES' ? [2, 4].includes(stride) : stride % 4 === 0))
    const start = v.byteOffset ?? 0
    const raw = bin.subarray(start, start + v.byteLength)
    const encoded = encoder.encodeGltfBuffer(raw, a.count, stride, mode)
    const copy = new Uint8Array(raw.length)
    decoder.decodeGltfBuffer(copy, a.count, stride, encoded, mode)
    assert(raw.equals(copy), 'Meshopt round trip failed')
    v.buffer = 1
    v.extensions = {
      [extension]: {
        buffer: 0,
        byteOffset: size,
        byteLength: encoded.length,
        byteStride: stride,
        count: a.count,
        mode,
      },
    }
    chunks.push(encoded, Buffer.alloc(pad(encoded.length)))
    size += encoded.length + pad(encoded.length)
  }
  assert.equal(views.size, j.bufferViews.length)
  j.buffers = [
    { byteLength: size },
    { byteLength: j.buffers[0].byteLength, extensions: { [extension]: { fallback: true } } },
  ]
  j.extensionsUsed = [...(j.extensionsUsed ?? []), extension]
  j.extensionsRequired = [extension]
  const text = Buffer.from(JSON.stringify(j))
  const length = text.length + pad(text.length)
  const header = Buffer.alloc(20)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + length + size, 8)
  header.writeUInt32LE(length, 12)
  header.write('JSON', 16)
  const body = Buffer.alloc(8)
  body.writeUInt32LE(size)
  body.write('BIN', 4)
  return Buffer.concat([header, text, Buffer.alloc(pad(text.length), 32), body, ...chunks])
}
