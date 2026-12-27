import { regionShot } from './regions.js'
import * as T from '../vendor/three.module.js'
export function createCameraController({ state, cam, controls, flight, pos, major, dimensions }) {
  const { dock, sideCard } = dimensions
  const V = T.Vector3,
    clamp = T.MathUtils.clamp
  const home = () => new V(0, 0, Math.max(37, 18.5 / cam.aspect))
  const target = () => (state.mobile ? new V(0, -0.3, 0) : new V(0, 0.15, 0))
  function layout() {
    state.desiredShift =
      (dock() -
        (state.selected && sideCard() && (!state.list || state.wide)
          ? Math.min(360, (state.W - dock()) * 0.48)
          : 0)) /
      2
    if (!state.motion || !state.last) state.viewShift = state.desiredShift
    cam.setViewOffset(state.W, state.H, -state.viewShift, 0, state.W, state.H)
  }
  function mode(f) {
    state.fly = f
    controls.enabled = !state.fly
    flight.reset()
    if (state.fly) {
      cam.rotation.reorder('YXZ')
      flight.focus()
    } else controls.update()
  }
  // An adjacent diorama may have a camera inside the city's proximity sphere.
  // Keep its exterior visible while orbiting that exact pivot. Panning or
  // flying releases the shot, regardless of which entry remains selected.
  let shotPivot
  function framingOutside(region, radius) {
    return (
      !!shotPivot &&
      !state.fly &&
      region.id !== shotPivot.region &&
      shotPivot.point.distanceToSquared(region) < radius * radius &&
      (state.tween?.p ?? controls.target).distanceToSquared(shotPivot.point) < 1e-6
    )
  }
  function aim(n) {
    const p = n ? pos(n) : target()
    let dist =
      n?.id === 'tree'
        ? 18
        : major.includes(n?.id)
          ? state.mobile
            ? Math.max(9, 4.6 / cam.aspect)
            : 8
          : 3
    let eye
    if (n?.shot) eye = regionShot(n, p, cam, state, state.W - dock(), !sideCard())
    else if (n?.id === 'king') {
      const portrait = !sideCard()
      const width = state.W - dock()
      const freeWidth = portrait ? width - 36 : width - clamp(width * 0.47, 274, 352) - 58
      const freeHeight = portrait ? Math.max(148, state.H * 0.52 - 151) : Math.max(140, state.H - 175)
      // Allow for the raised blade and hanging chains in the available viewport.
      dist = Math.max(9.35, 0.36 + state.H * Math.max(6.91 / freeWidth, 8.95 / freeHeight))
      p.y += 0.28 - (portrait ? dist * 0.193 : 0)
    } else if (n && !sideCard()) p.y -= dist * 0.16
    shotPivot = n?.shot ? { region: n.region, point: p.clone() } : null
    const low = n?.id === 'voru'
    state.tween = {
      start: performance.now(),
      a: cam.position.clone(),
      b: controls.target.clone(),
      p,
      q: eye ?? (n ? p.clone().add(new V(0, low ? 3.6 : 0, dist)) : home()),
    }
  }
  function updateCamera(t, dt) {
    controls.minDistance =
      state.selected?.shot && state.selected.id !== state.selected.region ? 0.12 : 0.6
    if (state.tween) {
      let u = state.motion ? clamp((t - state.tween.start) / 900, 0, 1) : 1
      u = u * u * (3 - 2 * u)
      controls.target.lerpVectors(state.tween.b, state.tween.p, u)
      cam.position.lerpVectors(state.tween.a, state.tween.q, u)
      if (u === 1) state.tween = null
    }
    if (state.fly) {
      flight.move(dt)
      controls.target.copy(cam.position).add(cam.getWorldDirection(new V()).multiplyScalar(4))
    } else controls.update()
    if (state.viewShift !== state.desiredShift) {
      state.viewShift = T.MathUtils.lerp(state.viewShift, state.desiredShift, 1 - Math.exp(-dt * 14))
      if (!state.motion || Math.abs(state.viewShift - state.desiredShift) < 0.25)
        state.viewShift = state.desiredShift
      cam.setViewOffset(state.W, state.H, -state.viewShift, 0, state.W, state.H)
    }
  }
  function initializeCamera() {
    if (!state.last && !state.tween && !state.selected) {
      controls.target.copy(target())
      cam.position.copy(home())
      controls.update()
    }
  }
  let lastView = new T.Matrix4(),
    lastProjection = new T.Matrix4()
  function cameraChanged(camera) {
    if (lastView.equals(camera.matrixWorld) && lastProjection.equals(camera.projectionMatrix))
      return false
    lastView.copy(camera.matrixWorld)
    lastProjection.copy(camera.projectionMatrix)
    return true
  }
  return { layout, initializeCamera, mode, aim, updateCamera, cameraChanged, framingOutside }
}
