import { loadModel } from './model-loader.js'
import * as T from '../vendor/three.module.js'
import { levels, streamLevels } from './lod.js'
import { sceneFade } from './scene-fade.js'
import { courtFlock, courtRim, courtSky } from './court-sky.js'

// Local glTF coordinates, in Y-up space. Width and height include room for motion.
export const scarlet = {
  id: 'king',
  asset: 'scarlet-king',
  scale: 0.83,
  shots: {
    'scp-2317': {
      node: 'SaltPan',
      anchor: [-3.1, 0.79, 1.12],
      direction: [-0.21, 0.19, 1],
      size: [2.15, 2.13],
    },
    'scp-6462': {
      node: 'DaeviteCity',
      anchor: [-3.04, -1.02, 1.23],
      direction: [0.23, 0.39, 1],
      size: [1.8, 1.55],
    },
    'map-680-3261': {
      node: 'Jeser',
      anchor: [-2.04, -1.97, 1.79],
      direction: [-0.13, 0.11, 1],
      size: [1.17, 1.73],
    },
    'map-759-3362': {
      node: 'SevenBrides',
      anchor: [-1.48, -3.19, 1.86],
      direction: [0, 0.25, 1],
      size: [1.74, 1.1],
    },
    'map-778-3345': {
      node: 'Sanna',
      anchor: [-0.19, -3.06, 1.89],
      direction: [0.16, 0.14, 1],
      size: [1.02, 1.42],
    },
  },
}

export const court = {
  id: 'alagadda',
  asset: 'alagadda',
  scale: 0.235,
  focusedDistance: 6,
  proximityDistance: 4,
  fadeSeconds: 0.55,
  flock: courtFlock,
  environment: courtSky,
  finish: courtRim,
  // Local Y-up extents of the entire court, including the bridge and suspended king.
  bounds: { min: [-4.4, -2.8, -4.4], max: [4.4, 11.6, 6.1] },
  shots: {
    alagadda: {
      node: 'City',
      anchor: [0, 4.23, 0],
      direction: [-0.18, 0.13, 1],
      size: [11, 14.9],
    },
    'map-301-2195': {
      node: 'HangedKing',
      anchor: [0, 9.44, 0],
      direction: [-0.07, 0.02, 1],
      size: [2.94, 4.92],
    },
    'map-355-2244': {
      node: 'Lords',
      anchor: [2.64, 3.65, 1.03],
      direction: [0.15, 0.12, 1],
      size: [3.08, 2.22],
    },
    'map-387-2375': {
      node: 'Ambassador',
      anchor: [1.32, 1.05, 4.68],
      direction: [0.08, 0.135, 1],
      size: [1.95, 2.72],
    },
  },
}

export function placeRegion(config, nodes) {
  const origin = nodes.find((n) => n.id === config.id)
  origin.region = config.id
  origin.asset = config.asset
  const offset = new T.Vector3(origin.x, origin.y, origin.z)
  for (const [id, shot] of Object.entries(config.shots)) {
    const n = nodes.find((n) => n.id === id)
    const anchor = new T.Vector3(...shot.anchor).multiplyScalar(config.scale).add(offset)
    Object.assign(n, {
      x: anchor.x,
      y: anchor.y,
      z: anchor.z,
      region: config.id,
      asset: config.asset,
      shot,
      scale: config.scale,
    })
  }
  return offset
}

function framing(n, state, width, portrait) {
  const availableW = Math.max(
    130,
    width - (portrait ? 38 : T.MathUtils.clamp(width * 0.47, 274, 352) + 68),
  )
  const cardHeight = Math.max(230, Math.min(state.H - 155, state.H * 0.48))
  const availableH = Math.max(105, portrait ? state.H - cardHeight - 149 : state.H - 172)
  const centerY = portrait ? 70 + availableH / 2 + (n.id === n.region ? 10 : 0) : state.H / 2
  return { availableW, availableH, centerY }
}

export function regionShot(n, p, cam, state, width, portrait) {
  const { direction, overview } = n.shot
  const size = overview?.size ?? n.shot.size
  if (overview) p.add(new T.Vector3(...overview.offset))
  const { availableW, availableH, centerY } = framing(n, state, width, portrait)
  const focal = state.H * cam.projectionMatrix.elements[5] * 0.5
  const distance =
    (overview ? 1 : n.scale) *
    (focal * Math.max(size[0] / availableW, size[1] / availableH) + size[1] * 0.12)
  const eye = new T.Vector3(...direction).normalize()
  if (portrait) {
    const up = new T.Vector3(0, 1, 0)
    up.addScaledVector(eye, -eye.y).normalize()
    p.addScaledVector(up, (distance * (centerY - state.H / 2)) / focal)
  }
  return p.clone().addScaledVector(eye, distance)
}

export function createRegion(config, origin, world, proxy) {
  const root = new T.Group()
  root.name = config.id
  root.position.copy(origin)
  root.scale.setScalar(config.scale)
  const center = new T.Vector3(...config.shots[config.id].anchor)
    .multiplyScalar(config.scale)
    .add(origin)
  const exterior = { value: 1 }
  const flock = config.flock?.(root, exterior)
  const fade = sceneFade(config.fadeSeconds)
  const detail = levels(130, 360)
  let unavailable = false
  const resolve = streamLevels(
    async (tier) => {
      const { scene: model, animations } = await loadModel(config.asset, tier)
      for (const shot of Object.values(config.shots)) {
        if (!model.getObjectByName(shot.node)) throw Error('Missing region node ' + shot.node)
      }
      config.finish?.(model, exterior)
      const mixer = animations.length ? new T.AnimationMixer(model) : null
      for (const clip of animations) mixer.clipAction(clip).play()
      return { model, mixer, tier }
    },
    () => {
      unavailable = true
    },
  )
  let current, environment, previous
  const frame = {
    root,
    amount: 0,
    render(renderer, cam) {
      fade.render(renderer, frame.amount, (inside) => {
        const destination = inside ? environment.scene : world
        exterior.value = inside ? 0 : 1
        if (root.parent !== destination) destination.add(root)
        renderer.render(destination, cam)
      })
    },
  }
  return (time, view, hit, dt, exteriorShot = false) => {
    const focused = hit === config.id
    const threshold = focused ? config.focusedDistance : config.proximityDistance
    const distance = view.distance(center)
    const near = !exteriorShot && distance < threshold
    // Keep existing scenery through the fade without downloading objects
    // that will disappear as soon as the interior arrives.
    view.deferExterior = near && !unavailable
    if (near || view.visible(center, 2)) {
      const tier = detail(near || (focused && distance < 16) ? Infinity : view.pixels(center, 2.4))
      const next = resolve(tier)
      if (next && current !== next) {
        if (current) root.remove(current.model)
        current = next
        root.add(next.model)
        root.userData.lod = next.tier
        proxy.visible = false
        previous = undefined
      }
      if (current && previous !== time) {
        current.mixer?.setTime(time)
        previous = time
      }
    }
    root.visible = !!current
    frame.amount = fade.advance(near && current, dt)
    if (frame.amount > 0) {
      environment ??= config.environment(origin, config.scale)
      environment.update(time)
    }
    flock?.(time)
    return frame
  }
}
