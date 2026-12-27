// Verify the actual web geometry and optionally emit a static pose for Blender.
// No dependency on a browser, a GPU or an existing Blender session.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import * as T from '../vendor/three.module.js'
import { nodes } from '../data.js'
import { serpent } from '../src/serpent.js'

const scene = new T.Scene()
const animate = serpent(scene, nodes)
const body = scene.getObjectByName('Archive scales')
const head = scene.getObjectByName('Serpent head')
const halls = ['map-655-1946', 'scp-5024']
for (const id of halls) {
  const node = nodes.find((n) => n.id === id)
  assert.ok(scene.getObjectByName(id).position.equals(new T.Vector3().copy(node)))
}

function checkSweep(g) {
  const pos = g.attributes.position
  const indices = g.index.array
  const stride = 37
  const at = (i) => new T.Vector3().fromBufferAttribute(pos, i)
  for (let i = 0; i < pos.count; i += stride) assert.ok(at(i).distanceTo(at(i + stride - 1)) < 1e-5)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    const normal = new T.Triangle(at(a), at(b), at(c)).getNormal(new T.Vector3())
    const opposite = a - (a % stride) + (((a % stride) + 18) % 36)
    assert.ok(
      normal.dot(at(a).sub(at(opposite))) > 0,
      `Inverted sweep triangle at ring ${Math.floor(a / stride)}`,
    )
  }
}

let previous = 0
for (const px of [15, 70, 450]) {
  animate(0, { visible: () => true, pixels: (_, scale = 1) => px * scale })
  checkSweep(body.geometry)
  assert.ok(body.geometry.index.count > previous)
  previous = body.geometry.index.count
  let triangles = 0,
    calls = 0
  scene.traverseVisible((m) => {
    if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    if (!m.isMesh) return
    triangles += (m.geometry.index.count / 3) * (m.count ?? 1)
    calls++
  })
  console.log(`${px} CSS px/unit: ${calls} mesh draws, ${triangles} triangles`)
}
const near = { visible: () => true, pixels: () => Infinity }
const base = head.position.y
for (const t of [1.9, 5.5, 0]) {
  animate(t, near)
  assert.ok(Math.abs(head.position.y - base - body.material.uniforms.rise.value) < 1e-6)
}

// OBJ is used solely for shape inspection. Runtime shading remains in GLSL.
function exportPose() {
  const folder = 'temp/serpent4'
  mkdirSync(folder, { recursive: true })
  const obj = ['mtllib serpent.mtl']
  const palette = new Map()
  const matrix = new T.Matrix4()
  const tint = new T.Color()
  const point = new T.Vector3()
  let first = 1
  scene.updateMatrixWorld(true)
  scene.traverseVisible((m) => {
    if (!m.isMesh) return
    const {
      index,
      attributes: { position },
    } = m.geometry
    obj.push('o ' + (m.name || m.parent.name || 'detail').replaceAll(' ', '_'))
    for (let i = 0; i < (m.count ?? 1); i++) {
      if (m.isInstancedMesh) {
        m.getMatrixAt(i, matrix)
        matrix.premultiply(m.matrixWorld)
        if (m.instanceColor) m.getColorAt(i, tint)
        else tint.copy(m.material.color)
      } else {
        matrix.copy(m.matrixWorld)
        tint.copy(m.material.color ?? new T.Color(m === body ? 0x10c5d2 : 0x62dd86))
      }
      const key = 'm' + tint.getHexString()
      palette.set(key, 'newmtl ' + key + '\nKd ' + tint.toArray().join(' '))
      obj.push('usemtl ' + key)
      for (let j = 0; j < position.count; j++) {
        point.fromBufferAttribute(position, j).applyMatrix4(matrix)
        obj.push('v ' + point.toArray().join(' '))
      }
      for (let j = 0; j < index.count; j += 3) {
        obj.push(`f ${first + index.getX(j)} ${first + index.getX(j + 1)} ${first + index.getX(j + 2)}`)
      }
      first += position.count
    }
  })
  writeFileSync(folder + '/serpent.obj', obj.join('\n') + '\n')
  writeFileSync(folder + '/serpent.mtl', Array.from(palette.values()).join('\n') + '\n')
}

if (process.argv.includes('--obj')) exportPose()
