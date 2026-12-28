import * as T from './vendor/three.module.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { escapee } from './src/escapee.js'
import { meshLevels, levels } from './src/lod.js'

// Stable IDs preserve links from the first preview.
const star = [-9.58, 3.96, 1.58]
const tau = Math.PI * 2
const V = T.Vector3
// Model pivots and camera targets share the same offsets from SCP-3125.
function shot(node, anchor, direction, size) {
  return { node, anchor, direction, size }
}

export const ideas = {
  id: 'scp-3125',
  scale: 1,
  shots: {
    'scp-3125': shot('Escapee', [0, 0, 0], [0.16, 0.04, 1], [2.25, 1.94]),
    'map-162-1264': shot('OurNoosphere', [-0.71, 1.42, -0.03], [0.61, 0.13, 1], [2.99, 4.89]),
    'map-287-1272': {
      ...shot('Horizon', [0.26, 1.65, -0.09], [0.12, 0.04, 1], [0.9, 1.68]),
      // Head, chest, hands and feet after the figure's lean.
      pickRadius: 0.12,
      pickPoints: [
        [-0.21, 0.39], [0.09, 0.43], [-0.11, 0.42], [-0.05, 0.24], [0, 0.06],
        [0.02, -0.1], [-0.13, -0.11], [0.17, -0.11], [0.05, -0.26],
        [0, -0.46], [0.17, -0.46],
      ],
    },
    'map-66-1537': shot('OtherNoospheres', [-1.75, -1.2, -0.02], [-0.41, 0.05, 1], [3.1, 4.92]),
    'map-203-1104': shot('Constructs', [-0.91, 2.95, 0.93], [0.22, 0.12, 1], [2.11, 1.85]),
    'scp-5800': shot('FifthGate', [-2.29, 1.86, 0], [-0.18, 0.07, 1], [1.79, 1.61]),
  },
}

function membrane(id) {
  return ideas.shots[id].anchor.map((v, i) => star[i] + v)
}

export const landmarks = {
  'map-162-1264': membrane('map-162-1264'),
  'map-66-1537': membrane('map-66-1537'),
  'scp-3125': star,
  'map-633-3556': [-2.2, -10.65, 4.3],
  voru: [3.4, -11.45, 3],
}

function path(points, radius, rows = 24, columns = 6) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
  return new T.TubeGeometry(curve, rows, radius, columns)
}

// Bow both noospheres around the same breach. Its axial extent displaces
// only the outer membrane so the green sheath actually crosses the blue.
function field(group, side, time) {
  const other = side < 0
  const center = new V(...star)
  const pts = [],
    seeds = [],
    pos = [],
    coords = [],
    indices = []
  const rows = 72,
    sides = 24
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= sides; j++) {
      const t = (i / rows - 0.5) * 6.65,
        s = (j / sides - 0.5) * 2.42
      const radius = Math.hypot(t, s)
      const bend = other ? 0.91 * Math.exp(-3.6 * radius * radius) : 0.07
      const w = 0.45 * t + 0.35 * Math.sin(t * 1.25)
      const x =
        -1.21 + side * (0.351 + 0.055 * t * t + 0.29 * s * s) + bend + 0.089 * Math.cos(3 * t + s * 3)
      const v = new V(x + 0.17 * s, t, s + 0.13 * Math.sin(w) * s).add(center).sub(group.position)
      pos.push(...v.toArray())
      coords.push(t, s)
      if (radius > 0.37 && (i * 31 + j * 13) % 17 === i % 8) {
        pts.push(...v.toArray())
        seeds.push(1 + Math.cos(i * 4.7 + j))
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  const uniforms = {
    time,
    tint: { value: other ? new T.Vector3(0.18, 1, 0.56) : new T.Vector3(0.16, 0.57, 1) },
  }
  const vertexShader = `
    uniform float time;
    varying vec2 p;
    void main(){
      p=uv;
      vec3 q=position;
      q.x+=.036*sin(time*.63+q.z*5.+q.y*3.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`
  function build(out, step) {
    for (let i = 0; i < rows; i += step)
      for (let j = 0; j < sides; j += step) {
        const t = ((i + step * 0.5) / rows - 0.5) * 6.65,
          s = ((j + step * 0.5) / sides - 0.5) * 2.42
        if (Math.hypot(t, s) < 0.34) continue
        const a = i * (sides + 1) + j,
          b = a + step,
          c = a + (sides + 1) * step
        out.push(a, b, c + step, a, c + step, c)
      }
  }
  build(indices, 1)
  geo.setIndex(indices)
  const tiers = meshLevels(geo, build)
  const sheet = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fragmentShader: `
      uniform float time;
      uniform vec3 tint;
      varying vec2 p;
      void main(){
        float r=length(p);
        vec2 q=p+.035*sin(p.yx*8.+time*.38)+.067*sin(p.yx*3.+p*4.);
        vec3 net=vec3(q.x+q.y*.5,q.x-q.y*.5,q.y)*3.7;
        vec3 dist=abs(fract(net)-.5)/max(fwidth(net),vec3(.003));
        float wire=1.-smoothstep(.04,.83,min(min(dist.x,dist.y),dist.z));
        float front=.5+.5*sin(7.*r-time*1.36);
        float cut=1.-smoothstep(.34,.59,r);
        float border=1.-smoothstep(.005,.035,abs(abs(p.y)-1.13));
        float density=.06+.43*cut+.41*border+wire*(.14+.28*pow(front,4.));
        float fade=(1.-smoothstep(2.68,3.325,abs(p.x)))*(1.-smoothstep(1.13,1.21,abs(p.y)));
        gl_FragColor=vec4(tint,density*fade);
      }`,
    }),
  )
  group.add(sheet)
  const particles = new T.BufferGeometry()
  particles.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  particles.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1))
  group.add(
    new T.Points(
      particles,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
      uniform float time;
      attribute float seed;
      varying float light;
      void main(){
        vec3 q=position;
        q.x+=.036*sin(time*.63+q.z*5.+q.y*3.);
        vec4 eye=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*eye;
        light=.65+.35*sin(time+seed*4.+q.y);
        gl_PointSize=clamp((19.+seed*20.)/max(.1,-eye.z),1.4,16.);
      }`,
        fragmentShader: `
      uniform vec3 tint;
      varying float light;
      void main(){
        float s=1.-smoothstep(.02,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint+.22,s*s*light);
      }`,
      }),
    ),
  )
  return (tier) => {
    sheet.geometry = tiers[tier]
  }
}

function breach(group, time) {
  const threads = []
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    const points = []
    for (let j = 0; j <= 10; j++) {
      const u = j / 10
      const r = 0.35 + 0.21 * u * u - 0.19 * Math.exp(-3 * u)
      const b = a + 0.65 * Math.sin(u * 4.1)
      points.push([-0.31 - 1.13 * u, r * Math.cos(b), r * Math.sin(b)])
    }
    threads.push(path(points, 0.005 + (i % 4) * 0.0012, 14, 4))
  }
  const veil = new T.Mesh(
    mergeGeometries(threads),
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying float u;
      void main(){
        u=uv.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float time;
      varying float u;
      void main(){
        float flash=pow(.5+.5*cos(u*14.+time*2.3),6.);
        gl_FragColor=vec4(.16+.74*flash,1.,.48+.35*flash,.29+.55*flash);
      }`,
    }),
  )
  group.add(veil)
}

// Nested paths knot into the angular green trace on the map.
function gate(group) {
  const pieces = []
  for (let i = 0; i < 5; i++) {
    const ring = new T.TorusGeometry(0.3, 0.009, 5, 48)
    ring
      .scale(1.26, 0.94, 1)
      .rotateX(0.65)
      .rotateZ((i * tau) / 5)
    pieces.push(ring)
  }
  const lattice = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({
      color: 0x8affc5,
      emissive: 0x146f46,
      roughness: 0.31,
      metalness: 0.34,
    }),
  )
  const core = new T.Mesh(
    new T.TorusKnotGeometry(0.17, 0.034, 90, 6, 2, 5),
    new T.MeshStandardMaterial({
      color: 0x39bf91,
      emissive: 0x051b27,
      metalness: 0.46,
      roughness: 0.32,
    }),
  )
  const links = [
    [
      [-0.85, -0.46, 0],
      [-0.69, -0.09, 0.04],
      [-0.56, -0.22, 0.01],
      [-0.33, 0.01, 0],
    ],
    [
      [0.32, -0.09, 0],
      [0.49, -0.11, 0.05],
      [0.6, 0.19, 0.05],
      [0.77, 0.11, 0.01],
    ],
  ]
  const edges = []
  for (const line of links)
    for (let k = 0; k < line.length - 1; k++) edges.push(path([line[k], line[k + 1]], 0.008, 2))
  const trace = new T.Mesh(
    mergeGeometries(edges),
    new T.MeshStandardMaterial({ color: 0x51ffbe, emissive: 0x07534a }),
  )
  const beads = []
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    beads.push(
      new T.IcosahedronGeometry(0.022, 1).translate(0.378 * Math.cos(a), 0.378 * Math.sin(a), 0),
    )
  }
  lattice.add(new T.Mesh(mergeGeometries(beads), new T.MeshBasicMaterial({ color: 0xe6ffe7 })))
  group.add(lattice, core, trace)
  return (t) => {
    lattice.rotation.z = 0.17 * t
    core.rotation.x = t * 0.26
    core.rotation.z = t * -0.13
  }
}

// Related concepts form one connected graph, with satellites orbiting
// local hubs. Nodes and edges have separate materials but share one pivot.
function constructs(group) {
  const points = [],
    edges = []
  function node(p, r, q) {
    points.push(new T.IcosahedronGeometry(r, r > 0.05 ? 1 : 0).translate(...p))
    if (q) edges.push(...p, ...q)
  }
  const center = [0, 0, 0]
  node(center, 0.093)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    const hub = [0.47 * Math.cos(a), 0.43 * Math.sin(a), 0.23 * Math.sin(a * 3)]
    node(hub, 0.053, center)
    let last
    for (let j = 0; j < 6; j++) {
      const b = (tau * j) / 6
      const p = [
        hub[0] + 0.18 * Math.cos(b),
        hub[1] + 0.18 * Math.sin(b),
        hub[2] + 0.13 * Math.sin(b * 2),
      ]
      node(p, 0.011 + 0.023 * (j % 2), hub)
      if (last) edges.push(...last, ...p)
      last = p
    }
  }
  const links = new T.BufferGeometry()
  links.setAttribute('position', new T.Float32BufferAttribute(edges, 3))
  group.add(
    new T.LineSegments(links, new T.LineBasicMaterial({ color: 0x458acb })),
    new T.Mesh(
      mergeGeometries(points),
      new T.MeshStandardMaterial({
        color: 0x8bccff,
        emissive: 0x06345e,
        roughness: 0.25,
        metalness: 0.37,
      }),
    ),
  )
}

// The figure and the empty suit have separate map anchors.
function silhouette(figure) {
  const pieces = [
    new T.SphereGeometry(0.072, 12, 8).scale(0.88, 1.51, 0.89).translate(-0.036, 0.42, 0),
    new T.SphereGeometry(0.06, 12, 8).scale(0.9, 3.57, 0.81).translate(0, 0.07, 0),
    path(
      [
        [-0.02, 0.38, 0],
        [-0.014, 0.23, 0.01],
        [0, 0.17, 0],
      ],
      0.025,
    ),
    path(
      [
        [-0.03, 0.347, 0.025],
        [-0.135, 0.341, 0.043],
      ],
      0.014,
      3,
    ),
  ]
  for (const s of [-1, 1]) {
    pieces.push(
      path(
        [
          [s * 0.014, 0.25, 0],
          [s * 0.095, 0.17, 0],
          [s * 0.133, 0.01, 0],
          [s * 0.162, -0.16, 0.03],
        ],
        0.013,
        12,
      ),
    )
    pieces.push(
      path(
        [
          [s * 0.026, -0.08, 0],
          [s * 0.062, -0.27, 0.011],
          [s * 0.094, -0.56, 0],
        ],
        0.018,
        12,
      ),
    )
    const wing = new T.ConeGeometry(0.111, 0.47, 3)
      .scale(1, 1, 0.21)
      .rotateZ(0.27 * s)
      .translate(s * 0.149, 0.417, -0.052)
    pieces.push(wing)
  }
  figure.rotation.z = 0.18
  figure.add(
    new T.Mesh(
      mergeGeometries(pieces),
      new T.ShaderMaterial({
        vertexShader: `
      varying vec3 eye,N;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;N=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
        fragmentShader: `
      varying vec3 eye,N;
      void main(){
        float edge=pow(1.-clamp(dot(normalize(eye),normalize(N)),0.,1.),2.);
        gl_FragColor=vec4(vec3(.006,.025,.059)+vec3(.18,.46,.72)*edge,1.);
      }`,
      }),
    ),
  )
}

export function noospheres(scene) {
  const root = new T.Group(),
    time = { value: 0 }
  root.name = 'Noospheres'
  scene.add(root)
  function pivot(id) {
    const shot = ideas.shots[id]
    const node = new T.Group()
    node.name = shot.node
    node.position.set(...star).add(new V(...shot.anchor))
    root.add(node)
    return node
  }
  const human = field(pivot('map-162-1264'), 1, time)
  const other = field(pivot('map-66-1537'), -1, time)
  const body = pivot('scp-3125')
  const pulse = escapee(body, time)
  const rift = new T.Group()
  rift.position.copy(body.position)
  root.add(rift)
  breach(rift, time)
  const twist = gate(pivot('scp-5800'))
  const graph = pivot('map-203-1104')
  constructs(graph)
  silhouette(pivot('map-287-1272'))
  const detail = levels(35, 80)
  return (t, view) => {
    time.value = t
    const tier = detail(view ? view.pixels(body.position) : 120)
    human(tier)
    other(tier)
    pulse(t, view)
    twist(t)
    graph.rotation.y = 0.31 * Math.sin(t * 0.42)
    graph.rotation.z = 0.115 * t
  }
}
