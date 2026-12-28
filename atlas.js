import { createFocusProbe } from './src/focus.js'
import { createRegion, court } from './src/regions.js'
import { placeAtlas, mapped } from './src/placements.js'
import { lodView } from './src/lod.js'
import { primePanorama, prioritizeModel } from './src/model-loader.js'
import { createCameraController } from './src/camera.js'
import { createLayout } from './src/ui/layout.js'
import { createControls } from './src/ui/controls.js'
import { createPointer } from './src/input/pointer.js'
import { createKeyboard } from './src/input/keyboard.js'
import { createLabels } from './src/ui/labels.js'
import { createDirectory } from './src/ui/directory.js'
import { createDetails } from './src/ui/details.js'
import { createHeader } from './src/ui/header.js'
import { createSettings } from './src/ui/settings.js'
import { createToolbar } from './src/ui/toolbar.js'
import { createHud } from './src/ui/hud.js'
import { createState } from './src/core/state.js'
import { textLayout } from './src/ui/text.js'
import { palette, breakpoints, directoryStyle, particlePercent } from './src/ui/theme.js'
import { createI18n } from './src/core/i18n.js'
import { storage } from './src/core/storage.js'
import { navigation } from './src/core/history.js'
import { detailSelection } from './selection.js'
import { flightInput } from './flight.js'
import { icon } from './icons.js'
import { noospheres } from './noosphere.js'
import { searchIndex } from './search.js'
import { orderCatalog } from './catalog.js'
import * as T from './vendor/three.module.js'
import { OrbitControls } from './vendor/OrbitControls.js'
import { tree } from './tree.js'
import { models } from './models.js'
import { nodes } from './data.js'
import { cosmos, sound } from './atmosphere.js'
const prefs = storage(window)
const nav = navigation(window)
const i18n = createI18n(prefs.get('lang') || navigator.language)
const { t: msg } = i18n
function localize() {
  document.documentElement.lang = i18n.locale
  document.title = msg('page.title')
}
localize()

const canvas = document.querySelector('#space'),
  hud = document.querySelector('#hud'),
  g = hud.getContext('2d')
const state = createState(prefs)
if (state.rendering) primePanorama()
const typography = textLayout(g)
const selection = detailSelection(g)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.035, 240)
const flight = flightInput(canvas, cam)
// ?render=0 skips world draws, never WebGL initialization.

const renderer = new T.WebGLRenderer({ canvas, antialias: true })
const backdrop = new T.Scene()
let backdropDirty = true
canvas.addEventListener('webglcontextrestored', () => {
  backdropDirty = true
})
const controls = new OrbitControls(cam, canvas),
  V = T.Vector3
controls.minDistance = 0.6
controls.maxDistance = 90
controls.zoomToCursor = true
scene.add(new T.HemisphereLight(0xe3f4ff, 0x695885, 1.3))
const sun = new T.DirectionalLight(0xcceaff, 2)
sun.position.set(-6, 10, 7)
scene.add(sun)

const { courtOrigin, major, core, minor, miniatures } = placeAtlas(nodes)
const pos = (n) => new V(n.x, n.y, n.z)
const { ordered, labelOrder } = orderCatalog(core, minor)
const search = searchIndex(
  ordered,
  () => {
    invalidate()
    scheduleSave()
    state.scroll = 0
    state.tab = 0
  },
  invalidate,
)
const clamp = T.MathUtils.clamp
const pins = prefs.bookmarks()
const particles = []
cosmos(scene)
backdrop.background = scene.background
const view = lodView()
const cityAnchor = nodes.find((n) => n.id === court.id)
const focusProbe = createFocusProbe([{ config: court, origin: courtOrigin }])
const { grow, hiddenByTree } = tree(
    scene,
    nodes.find((n) => n.id === 'king'),
    courtOrigin,
  ),
  animate = models(scene, miniatures),
  pulse = noospheres(scene)
const updateRegion = createRegion(court, courtOrigin, scene, scene.getObjectByName('Alagadda'))
scene.traverse((o) => {
  if (o.isPoints) particles.push(o.geometry)
})
function toggleRender() {
  state.rendering = !state.rendering
  state.region = null
  backdropDirty = true
  save()
}
const detailBar = { node: null, shown: 0, from: 1 }

// Each query creates a new result array. Reuse tab subsets across frames.
let filtered = {}
function results() {
  const source = search.results
  if (!state.tab) return source
  if (filtered.source !== source) filtered = { source }
  return (filtered[state.tab] ??= source.filter((n) =>
    state.tab === 1 ? major.includes(n.id) : pins.has(n.id),
  ))
}
function applyQuality() {
  backdropDirty = true
  const scale = [0.72, Math.min(devicePixelRatio, 1.5), Math.min(2, Math.max(1.35, devicePixelRatio))][
    state.quality
  ]
  renderer.setPixelRatio(Math.min(scale, 4096 / Math.max(state.W, state.H)))
  renderer.setSize(state.W, state.H, false)
  view.particleRatio = particlePercent[state.quality] / 100
  for (const geo of particles)
    geo.setDrawRange(0, Math.round(geo.attributes.position.count * view.particleRatio))
}
function resize() {
  flight.reset()
  state.W = innerWidth
  state.H = innerHeight
  state.mobile = state.W < breakpoints.mobile
  state.wide = state.W >= breakpoints.wide
  state.folded = state.W - 2 * inset() < 46 + 138 + 229 + 24
  state.D = Math.min(devicePixelRatio, 2.5)
  hud.width = state.W * state.D
  hud.height = state.H * state.D
  g.setTransform(state.D, 0, 0, state.D, 0, 0)
  applyQuality()
  layout()
  initializeCamera()
  if (state.selected?.region && !state.fly && !state.detailHidden) aim(state.selected)
}
// Entries in one browser tab share a navigation boundary across reloads.
function pushEntry(n) {
  save()
  nav.push(n, !state.rendering)
}
function snapshot() {
  return {
    list: state.list,
    scroll: state.scroll,
    tab: state.tab,
    infoScroll: state.infoScroll,
    detailHidden: state.detailHidden,
    query: search.value,
    width: state.W,
    height: state.H,
    eye: (state.tween?.q || cam.position).toArray(),
    target: (state.tween?.p || controls.target).toArray(),
  }
}
let pendingSave
function save() {
  clearTimeout(pendingSave)
  pendingSave = null
  nav.save(snapshot(), state.selected, !state.rendering)
}
function scheduleSave() {
  if (pendingSave) return
  pendingSave = setTimeout(() => {
    pendingSave = null
    save()
  }, 150)
}
for (const event of ['wheel', 'pointerup', 'keyup', 'paste', 'cut'])
  window.addEventListener(event, scheduleSave, true)
function focus(n, push = true, auto = false) {
  invalidate()
  selection.clear()
  if (push && (n !== state.selected || (!state.wide && state.list && n))) pushEntry(n)
  search.close()
  state.settings = false
  if (!state.wide || auto) state.list = false
  if (!auto) state.tour = 0
  mode(false)
  state.detailHidden = false
  detailBar.node = null
  state.selected = n
  prioritizeModel(n?.asset)
  state.infoScroll = 0
  layout()
  aim(n && mapped(n) ? n : null)
  save()
  if (navigator.userActivation?.hasBeenActive) sound(state.audio, n?.id)
}
function route(e) {
  clearTimeout(pendingSave)
  pendingSave = null
  const s = nav.restore(e?.state) ? e.state : null
  if (s) {
    search.set(s.query || '')
    state.tab = s.tab
    state.scroll = s.scroll
  }
  const n = nodes.find((n) => encodeURIComponent(n.id) === location.hash.slice(1))
  focus(n, false)
  // A fresh deep link has no previous viewpoint. Start at the destination
  // so the first LOD requests describe the shot, not the flight from home.
  if (!s && n && !state.last) {
    cam.position.copy(state.tween.q)
    controls.target.copy(state.tween.p)
    controls.update()
    state.tween = null
    save()
  }
  if (s) {
    state.infoScroll = s.infoScroll || 0
    state.detailHidden = !!s.detailHidden
    state.list = !!s.list
    if (n?.region && !state.detailHidden && (state.W !== s.width || state.H !== s.height)) aim(n)
    else if (s.eye && s.target) {
      state.tween.q.fromArray(s.eye)
      state.tween.p.fromArray(s.target)
      if (!state.last) {
        cam.position.copy(state.tween.q)
        controls.target.copy(state.tween.p)
        controls.update()
        state.tween = null
      }
    }
    layout()
    save()
  }
}
function navigate(d) {
  if (nav.cursor + d < 0 || nav.cursor + d > nav.end) return
  save()
  history.go(d)
}
function hideDetail() {
  state.detailHidden = true
  state.tour = 0
  save()
}
function toggleList() {
  state.list = !state.list
  state.tour = 0
  state.settings = false
  search.close()
  flight.reset()
  layout()
  if (state.wide && state.selected?.region && !state.detailHidden) aim(state.selected)
  save()
}
function step(d) {
  const items = results(),
    at = items.indexOf(state.selected)
  const i = at + d
  if (at < 0 || !items[i]) return
  focus(items[i])
  if (state.list && state.panelRect)
    state.scroll = clamp(
      i * directoryStyle.row - state.panelRect.viewport / 2 + directoryStyle.row / 2,
      0,
      state.maxScroll,
    )
}
function pin(n) {
  if (pins.has(n.id)) pins.delete(n.id)
  else pins.add(n.id)
  delete filtered[2]
  prefs.set('pins', JSON.stringify([...pins]))
}
let dirty = true,
  expiredAt = 0
function invalidate() {
  dirty = true
}
for (const event of [
  'resize',
  'pointerdown',
  'pointerup',
  'pointercancel',
  'pointermove',
  'pointerleave',
  'wheel',
  'keydown',
  'keyup',
  'blur',
  'popstate',
  'copy',
  'paste',
  'cut',
  'visibilitychange',
]) {
  window.addEventListener(event, invalidate, true)
}
document.fonts?.addEventListener('loadingdone', () => {
  typography.clear()
  invalidate()
})
function frame(t) {
  requestAnimationFrame(frame)
  if (
    t - state.last < (!state.rendering ? 55 : state.quality === 0 ? 31 : 0) &&
    !state.down &&
    state.last
  )
    return
  const dt = Math.min(0.06, (t - state.last) / 1000)
  state.last = t
  if (state.tour && t > state.next) {
    focus(core[(state.tour++ - 1) % core.length], false, true)
    state.next = t + 6800
  }
  updateCamera(t, dt)
  if (state.rendering) {
    const hit = focusProbe.sample(cam, state.region, t)
    if (state.motion) state.clock += dt
    view.update(cam, state.H, state.quality)
    const regionFrame = updateRegion(
      state.clock,
      view,
      hit,
      state.motion ? dt : Infinity,
      framingOutside(cityAnchor, court.focusedDistance),
    )
    const region = regionFrame.amount >= 0.5 ? court.id : null
    if (state.region !== region) {
      state.region = region
      invalidate()
    }
    if (regionFrame.amount < 1) {
      pulse(state.clock, view)
      grow(state.clock, view)
      animate(state.clock, view, state.selected?.id)
    }
    regionFrame.render(renderer, cam)
  } else {
    // Keep projecting interactive Canvas labels without traversing the world.
    cam.updateMatrixWorld()
    if (backdropDirty) {
      renderer.render(backdrop, cam)
      backdropDirty = false
    }
  }
  if (state.infoRect?.max) {
    const delta = selection.autoScroll(dt)
    if (delta) {
      state.infoScroll = clamp(state.infoScroll + delta, 0, state.infoRect.max)
      revealBar()
    }
  }
  // Scene and HUD have independent update schedules.
  const changed = cameraChanged(cam)
  const fading = detailBar.node && t - detailBar.shown < 1000
  const animating =
    search.needsRedraw() ||
    ((!state.list || state.wide) && labels.areasFading()) ||
    state.down ||
    flight.moving ||
    fading ||
    state.zones.some((b) => b.key === 'infoThumb')
  if (dirty || changed || animating || (expiredAt && t >= expiredAt)) {
    draw()
    dirty = false
    expiredAt = state.expires > t ? state.expires : 0
  }
}

function barOpacity(now) {
  const elapsed = now - detailBar.shown
  const rise = T.MathUtils.smoothstep(elapsed, 0, 120)
  const fall = T.MathUtils.smoothstep(elapsed, 600, 950)
  return (detailBar.from + (1 - detailBar.from) * rise) * (1 - fall)
}
function revealBar() {
  const now = performance.now()
  detailBar.from = barOpacity(now)
  detailBar.shown = now
}

function toggleAudio() {
  state.audio = !state.audio
  prefs.set('sound', state.audio ? 'on' : 'off')
  sound(state.audio, state.selected?.id)
}
function toggleLanguage() {
  i18n.cycle()
  prefs.set('lang', i18n.locale)
  localize()
  state.infoScroll = 0
}

// Wire the views once. Only state and the camera change between frames.
const dimensions = createLayout({ state, breakpoints, search, clamp })
const { inset } = dimensions
const { layout, initializeCamera, mode, aim, updateCamera, cameraChanged, framingOutside } =
  createCameraController({
    state,
    cam,
    controls,
    flight,
    pos,
    major,
    dimensions,
  })
const shared = {
  state,
  canvas,
  g,
  cam,
  controls,
  search,
  selection,
  flight,
  clamp,
  ...palette,
  ...typography,
  ...dimensions,
  icon,
  i18n,
  msg,
  name: i18n.name,
  description: i18n.description,
  pins,
  nav,
  prefs,
  focus,
  navigate,
  layout,
  toggleList,
  toggleAudio,
  toggleLanguage,
  invalidate,
  revealBar,
  sound,
  directoryStyle,
  results,
  hideDetail,
}
const widgets = createControls(shared)
const pointer = createPointer(shared)
const ui = { ...shared, ...widgets, ...pointer }
const keyboard = createKeyboard({ ...ui, step })
const labels = createLabels({ ...ui, hiddenByTree, core, pos, labelOrder: labelOrder.filter(mapped), major })
const { draw } = createHud({
  ...ui,
  ...keyboard,
  detailBar,
  ...labels,
  ...createDirectory(ui),
  ...createDetails({ ...ui, pos, pin, detailBar, barOpacity }),
  ...createHeader(ui),
  ...createSettings({ ...ui, toggleRender, applyQuality, particlePercent }),
  ...createToolbar({ ...ui, mode, pushEntry, save, core }),
})
// START APP
resize()
addEventListener('resize', resize)
addEventListener('popstate', route)
addEventListener('pagehide', save)
if (history.state?.trail || location.hash) route(history)
else save()
requestAnimationFrame(frame)
