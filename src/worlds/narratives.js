import * as T from '../../vendor/three.module.js'
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js'

// The four strata share a spine. SCP-3812 occupies the gap between the top two.
const x = -18.2,
  z = -2.5
const width = 6.25
const place = (dx, y, scale, dz = 0) => [x + dx, y, z + dz, scale]
export const narrativeMarks = {
  'map-114-98': place(-3.315, 13.45, 0.49),
  'map-150-106': place(2.52, 13.45, 0.45),
  'scp-3812': place(0, 10.92, 1.82),
  'map-161-207': place(-2.68, 9.54, 0.65),
  'scp-5500': place(-1.45, 8.68, 0.94),
  'map-220-242': place(1.45, 8.68, 0.95),
  'map-184-274': place(-2.84, 7.54, 0.54),
  'map-165-300': place(-2.75, 6.36, 0.58),
  'scp-423': place(-1.48, 5.48, 0.81, -0.12),
  'scp-3143': place(1.48, 5.48, 0.81, -0.12),
  'scp-4028': place(-1.48, 4.51, 0.81, 0.16),
  'scp-2747': place(1.48, 4.51, 0.81, 0.16),
}

// Every title opens the whole stack with the same framing.
function stratum(id, titleX, titleY, emphasis = 1) {
  const [left, y] = narrativeMarks[id]
  const dx = x + titleX - left
  const dy = (titleY ?? y) - y
  return {
    horizontal: true,
    style: 'folio',
    fadeSpan: 4.6,
    keepSelected: true,
    emphasis,
    curve: [
      [dx - 2.5, dy, 0],
      [dx, dy, 0],
      [dx + 2.5, dy, 0],
    ],
    overview: { offset: [x - left, 8.85 - y, 0], size: [9.55, 11.8] },
  }
}

export const narrativeAreas = {
  'map-114-98': stratum('map-114-98', 0, 12.45, 1.72),
  'map-150-106': { ...stratum('map-150-106', 0, 12.45), beside: 'map-114-98' },
  'map-161-207': stratum('map-161-207', 0.34),
  'map-184-274': stratum('map-184-274', 0.32),
  'map-165-300': stratum('map-165-300', 0.34),
}

// One transparent draw for the four glass leaves. Derivative-based strokes
// keep the page edges visible when viewed almost edge-on.
export function narrativePlanes(scene) {
  const leaves = [11.68, 10.16, 8.14, 6.95].map((y) =>
    new T.PlaneGeometry(width, 1.25).rotateX(-Math.PI / 2).translate(x, y, z),
  )
  const mesh = new T.Mesh(
    mergeGeometries(leaves),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 v;
      void main(){
        vec2 edge=min(v,1.-v);
        vec2 px=max(fwidth(v),vec2(.0001));
        vec2 d=edge/px;
        float rim=1.-smoothstep(.25,1.35,min(d.x,d.y));
        float rule=1.-smoothstep(.0,1.,abs(edge.y-.105)/px.y);
        float tick=1.-smoothstep(.1,.9,abs(fract(v.x*32.+.5)-.5)/(px.x*32.));
        float foil=max(rim, .42*rule + .55*tick*step(edge.y,.16));
        float corner=1.-smoothstep(.0,.065,edge.x);
        vec3 glass=mix(vec3(.15,.18,.41),vec3(.42,.28,.53),pow(abs(2.*v.x-1.),4.));
        vec3 color=mix(glass,mix(vec3(.81,.79,1.),vec3(1.,.75,.34),corner),foil);
        gl_FragColor=vec4(color,.43+.51*foil);
      }`,
    }),
  )
  mesh.name = 'Narrative partitions'
  scene.add(mesh)
  // A gilt page border follows the square curls of the original diagram.
  const spine = -width / 2 - 0.19
  const rails = []
  function trace(points) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i]
      rails.push(
        new T.BoxGeometry(Math.abs(c - a) + 0.039, Math.abs(d - b) + 0.039, 0.052).translate(
          x + (a + c) / 2,
          (b + d) / 2,
          z,
        ),
      )
    }
  }
  function curl(left, bottom, w) {
    trace(
      [
        [1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0.27],
        [0.28, 0.27],
        [0.28, 0.72],
        [0.72, 0.72],
        [0.72, 0.52],
      ].map(([u, v]) => [left + u * w, bottom + v * w]),
    )
  }
  trace([
    [spine, 6.95],
    [spine, 13.45],
    [3.23, 13.45],
  ])
  curl(spine - 0.88, 13.45, 0.88)
  curl(spine - 0.76, 6.95, 0.76)
  curl(2.52, 13.45, 0.71)
  const frame = new T.Mesh(mergeGeometries(rails), new T.MeshBasicMaterial({ color: 0xe9b466 }))
  frame.name = 'Narrative spine'
  scene.add(frame)
}
