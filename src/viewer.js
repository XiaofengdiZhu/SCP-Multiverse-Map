import * as T from '../vendor/three.module.js'
import { OrbitControls } from '../vendor/OrbitControls.js'
import { GLTFLoader } from '../vendor/GLTFLoader.js'
import { createI18n } from './core/i18n.js'
import { storage } from './core/storage.js'
import { createControls } from './ui/controls.js'
import { textLayout } from './ui/text.js'
import { palette } from './ui/theme.js'

// Inspect raw GLBs under the same neutral light, independent of atlas effects.
const models = new Map([
  ['king', 'scarlet-king'],
  ['alagadda', 'alagadda'],
  ['map-1497-1259', 'worm'],
  ['scp-5005', 'lamplight'],
])
const suffixes = ['-far', '-mid', '']
const directions = new Map([
  ['front', [0, 0, 1]],
  ['side', [1, 0, 0]],
  ['back', [0, 0, -1]],
  ['top', [0, 1, 0.0001]],
])
const params = new URLSearchParams(location.search)
const i18n = createI18n(params.get('lang') || storage(window).get('lang') || navigator.language)
const { t } = i18n
let id = models.has(params.get('model')) ? params.get('model') : 'king'
let tier = /^[012]$/.test(params.get('lod')) ? Number(params.get('lod')) : 2
let angle = directions.has(params.get('view')) ? params.get('view') : 'front'
let playing = params.get('play') !== '0',
  wire = false
const suspended = params.get('render') === '0'
const canvas = document.querySelector('#space'),
  hud = document.querySelector('#hud')
const g = hud.getContext('2d'),
  state = { zones: [] }
const { glass, text, action, box } = createControls({ g, state, ...palette, ...textLayout(g) })
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
const camera = new T.PerspectiveCamera(40, 1, 0.001, 1000)
const controls = new OrbitControls(camera, canvas)
const scene = new T.Scene()
const key = new T.DirectionalLight(0xffead8, 2.5)
key.position.set(-4, 6, 5)
const rim = new T.DirectionalLight(0xb9dcff, 3)
rim.position.set(4, 2, -4)
scene.add(key, rim, new T.HemisphereLight(0xffffff, 0xb1afc2, 1.55))
const loader = new GLTFLoader(),
  cache = new Map()
let current,
  error = false,
  clock = 0,
  request = 0

async function load(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error(response.statusText)
  const data = await response.arrayBuffer()
  const { scene: model, animations } = await loader.parseAsync(data, new URL('.', url).href)
  const bounds = new T.Box3().setFromObject(model, true)
  const materials = new Set()
  let triangles = 0
  model.traverse((o) => {
    if (!o.isMesh) return
    for (const mat of [o.material].flat()) materials.add(mat)
    triangles += (o.geometry.index || o.geometry.attributes.position).count / 3
  })
  const mixer = animations.length && new T.AnimationMixer(model)
  for (const clip of animations) mixer.clipAction(clip).play()
  return { model, mixer, materials, bounds, triangles, size: Math.round(data.byteLength / 1000) }
}

function applyWire() {
  if (!current) return
  for (const m of current.materials) m.wireframe = wire
}

async function select(nextId, nextTier) {
  if (current) scene.remove(current.model)
  if (nextId !== id) {
    angle = 'front'
    clock = 0
  }
  id = nextId
  tier = nextTier
  error = false
  current = null
  controls.enabled = false
  invalidate()
  const token = ++request
  const url = new URL('../assets/' + models.get(id) + suffixes[tier] + '.glb', import.meta.url)
  if (!cache.has(url.href))
    cache.set(
      url.href,
      load(url).catch((e) => {
        cache.delete(url.href)
        throw e
      }),
    )
  try {
    const asset = await cache.get(url.href)
    if (token !== request) return
    current = asset
    if (current.mixer) current.mixer.setTime(clock)
    applyWire()
    scene.add(current.model)
    controls.enabled = true
    if (angle) frame(angle)
  } catch (e) {
    if (token !== request) return
    console.error(e)
    error = true
  }
  invalidate()
}

let width, height, compact, bar
function frame(view) {
  angle = view
  if (!current) return
  const { bounds } = current
  const size = bounds.getSize(new T.Vector3())
  const halfHeight = Math.max(1, height / 2 - bar - 38)
  const halfWidth = Math.max(1, width / 2 - 18)
  const span = view === 'side' ? size.z : size.x
  const rise = view === 'top' ? size.z : size.y
  const depth = view === 'top' ? size.y : view === 'side' ? size.x : size.z
  const pixelsPerUnit = (height * camera.projectionMatrix.elements[5]) / 2
  const dist = depth / 2 + pixelsPerUnit * Math.max(span / halfWidth, rise / halfHeight) * 0.52
  bounds.getCenter(controls.target)
  camera.position
    .set(...directions.get(view))
    .multiplyScalar(dist)
    .add(controls.target)
  controls.minDistance = size.length() * 0.005
  controls.maxDistance = dist * 10
  camera.far = controls.maxDistance * 2
  camera.near = size.length() * 0.0004
  camera.updateProjectionMatrix()
  controls.update()
  invalidate()
}

function resize() {
  width = innerWidth
  height = innerHeight
  compact = width < 850
  bar = compact ? 88 : 48
  const dpr = Math.min(devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  hud.width = width * dpr
  hud.height = height * dpr
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (angle) frame(angle)
  invalidate()
}

function drawHud() {
  document.documentElement.lang = i18n.locale
  document.title = t('viewer.title') + ' · ' + i18n.name({ id })
  state.zones.length = 0
  g.clearRect(0, 0, width, height)
  const w = Math.min(920, width - 20)
  const x = (width - w) / 2
  const y = height - bar - 10
  glass(x, 10, w, bar)
  glass(x, y, w, bar)
  function row(left, top, span, items) {
    const step = span / items.length
    items.forEach(([key, label, fn, active, disabled], i) =>
      action(left + step * i, top, step, 40, key, null, label, fn, active, '', disabled),
    )
  }
  const span = w - 8
  const header = compact ? span : span * 0.72
  const views = compact ? span : span * 0.58
  const ids = [...models.keys()]
  if (header < 580) {
    const cycle = (step) => select(ids[(ids.indexOf(id) + step + ids.length) % ids.length], tier)
    row(x + 4, 14, 40, [['previous', '‹', () => cycle(-1)]])
    row(x + 44, 14, header - 138, [[id, i18n.name({ id }), () => cycle(1), true]])
    row(x + header - 94, 14, 40, [['next', '›', () => cycle(1)]])
  } else {
    row(
      x + 4,
      14,
      header - 58,
      ids.map((k) => [k, i18n.name({ id: k }), () => select(k, tier), id === k]),
    )
  }
  row(x + 4 + header - 58, 14, 58, [['lang', i18n.next().short, () => i18n.cycle()]])
  row(
    x + 4 + (compact ? 0 : header),
    compact ? 54 : 14,
    compact ? span : span - header,
    suffixes.map((_, i) => ['lod' + i, 'LOD ' + i, () => select(id, i), tier === i]),
  )
  row(
    x + 4,
    y + 4,
    views,
    [...directions.keys()].map((k) => [k, t('viewer.' + k), () => frame(k), k === angle]),
  )
  row(x + 4 + (compact ? 0 : views), y + (compact ? 44 : 4), compact ? span : span - views, [
    [
      'wire',
      t('viewer.wire'),
      () => {
        wire = !wire
        applyWire()
      },
      wire,
      !current,
    ],
    [
      'motion',
      t(!current?.mixer ? 'viewer.static' : playing ? 'viewer.pause' : 'viewer.play'),
      () => {
        playing = !playing
      },
      false,
      !current?.mixer || suspended,
    ],
  ])
  const metric = t('viewer.stats', {
    triangles: current?.triangles.toLocaleString(i18n.locale),
    calls: suspended ? '–' : renderer.info.render.calls,
    size: current?.size,
  })
  const status = error
    ? t('viewer.error')
    : !current
      ? t('viewer.loading')
      : suspended
        ? t('debug.paused')
        : metric
  const sw = Math.min(w, Math.max(192, g.measureText(status).width + 42))
  const sx = (width - sw) / 2
  box(sx, bar + 17, sw, 30, 14, palette.dark, palette.edge)
  if (error) action(sx, bar + 17, sw, 30, 'retry', null, status, () => select(id, tier))
  else text(status, width / 2, bar + 32, 12, palette.muted, 'center', 500)
}

function hit(e) {
  return state.zones.find(
    ({ x, y, w, h }) => e.clientX >= x && e.clientX < x + w && e.clientY >= y && e.clientY < y + h,
  )
}
const pressed = new Map()
canvas.addEventListener(
  'pointerdown',
  (e) => {
    const zone = hit(e)
    if (!zone) return
    e.stopImmediatePropagation()
    pressed.set(e.pointerId, zone.key)
    canvas.setPointerCapture(e.pointerId)
  },
  true,
)
canvas.addEventListener(
  'pointerup',
  (e) => {
    if (!pressed.has(e.pointerId)) return
    e.stopImmediatePropagation()
    const zone = hit(e)
    if (zone && zone.key === pressed.get(e.pointerId)) {
      zone.action()
      invalidate()
    }
    pressed.delete(e.pointerId)
  },
  true,
)
canvas.addEventListener('lostpointercapture', (e) => pressed.delete(e.pointerId))
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return
  const zone = hit(e)
  const hover = zone?.disabled ? null : zone?.key
  if (hover !== state.hover) {
    state.hover = hover
    canvas.style.cursor = hover ? 'pointer' : 'grab'
    drawHud()
  }
})
canvas.addEventListener(
  'wheel',
  (e) => {
    if (hit(e)) e.stopImmediatePropagation()
  },
  { capture: true, passive: true },
)

let queued = false,
  last = 0,
  calls = -1
function invalidate() {
  calls = -1
  if (!queued) requestAnimationFrame(render)
  queued = true
}
function render(now) {
  queued = false
  const animate = playing && current?.mixer && !suspended
  if (animate) {
    clock += last ? Math.min(0.05, (now - last) / 1000) : 0
    current.mixer.setTime(clock)
    requestAnimationFrame(render)
    queued = true
  }
  last = animate ? now : 0
  if (!suspended) renderer.render(scene, camera)
  if (calls !== renderer.info.render.calls) {
    calls = renderer.info.render.calls
    drawHud()
  }
}

controls.addEventListener('start', () => {
  angle = null
  invalidate()
})
controls.addEventListener('change', invalidate)
canvas.addEventListener('webglcontextrestored', invalidate)
window.addEventListener('resize', resize)
resize()
select(id, tier)
