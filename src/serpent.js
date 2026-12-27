import * as T from '../vendor/three.module.js'
import { grid, meshLevels, levels } from './lod.js'
import { archives } from './wanderers-library.js'

const tau = Math.PI * 2
const up = new T.Vector3(0, 1, 0)
const V = (x, y, z) => new T.Vector3(x, y, z)

// One uninterrupted sweep from tail to nose. The last ring of the neck and
// the first ring of the skull have the same basis, radius and animation.
function skinMesh(points, sides, uniforms) {
  const geometry = new T.BufferGeometry()
  const vertices = [],
    uv = [],
    folds = []
  let arc = 0
  points.forEach(({ center, axis, width, top, bottom, lip, face, motion }, i) => {
    if (i) arc += center.distanceTo(points[i - 1].center)
    const side = V().crossVectors(up, axis).normalize()
    const dorsal = V().crossVectors(axis, side)
    for (let j = 0; j <= sides; j++) {
      const a = (j * tau) / sides
      const y = Math.sin(a)
      const flat = T.MathUtils.lerp(y, Math.sign(y) * Math.abs(y) ** 0.84, face)
      const p = center
        .clone()
        .addScaledVector(side, width * Math.cos(a))
        .addScaledVector(dorsal, lip + flat * (y > 0 ? top : bottom))
      vertices.push(...p.toArray())
      uv.push(arc, j / sides)
      folds.push(face, motion)
    }
  })
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('profile', new T.Float32BufferAttribute(folds, 2))
  const build = (out, step) => grid(out, 0, points.length - 1, sides, step)
  const out = []
  build(out, 1)
  geometry.setIndex(out)
  geometry.computeVertexNormals()
  const n = geometry.attributes.normal
  for (let i = 0; i < n.count; i += sides + 1) {
    const avg = V()
      .fromBufferAttribute(n, i)
      .add(V().fromBufferAttribute(n, i + sides))
      .normalize()
    for (const j of [i, i + sides]) n.setXYZ(j, avg.x, avg.y, avg.z)
  }
  const tiers = meshLevels(geometry, build)
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float rise;
      attribute vec2 profile;
      varying vec3 N, eye;
      varying vec3 coords;
      void main(){
        vec3 p=position;
        p.y+=profile.y*rise;
        coords=vec3(uv,profile.x);
        N=normal;
        eye=cameraPosition-p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec3 N,eye,coords;
      uniform float time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(32.65,11.41)))*9345.25);}
      // The dark lines on the map become galleries of shelf bays, like
      // the books inside the Library. Keep fine lines out of the far tier.
      vec3 shelves(float x,float y,float glow){
        float row=floor(y*3.);
        float id=floor(31.*x+row);
        float b=hash(vec2(id,row));
        vec2 tile=fract(vec2(31.*x+row,3.*y));
        float spine=step(.09,tile.x)*step(tile.y,.62+.24*b);
        float band=step(abs(tile.y-.21),.033)+step(abs(tile.y-.53),.022);
        vec3 books=mix(vec3(.025,.09,.17),vec3(.29,.78,.66),b*b);
        vec3 gold=vec3(1.,.56,.17);
        vec3 c=vec3(.003,.024,.076)+spine*(books*.68+band*gold*.62);
        float rail=max(step(.88,tile.y),step(.955,fract(x*1.4)));
        return mix(c,gold*(.39+glow)+vec3(.06,.12,.18),rail);
      }
      void main(){
        float x=coords.x, a=coords.y*6.2831853;
        float face=coords.z;
        vec3 n=normalize(N),v=normalize(eye),l=normalize(vec3(-.43,.9,.46));
        float h=sin(a);
        float rim=pow(1.-max(0.,dot(n,v)),3.);
        float wave=.5+.5*sin(x*2.75-time*1.34+cos(5.*a));
        float flash=pow(wave,10.);
        vec3 c=mix(vec3(.004,.09,.18),vec3(.018,.63,.73),.5+.47*cos(3.9*x+3.*cos(a*2.)));
        vec2 cells=vec2(x*10.,coords.y*24.);
        float detail=1.-smoothstep(.27,.93,max(fwidth(cells.x),fwidth(cells.y)));
        cells.x+=.34*pow(abs(fract(cells.y)-.5)*2.,2.)+.5*mod(floor(cells.y),2.);
        vec2 t=fract(cells);
        float noise=hash(floor(cells));
        float edge=smoothstep(.0,.09,min(t.x,min(t.y,1.-t.y)));
        c*=mix(1.,(.43+.84*edge)*(.68+.41*noise),detail);
        c+=detail*vec3(.12,.34,.27)*smoothstep(.81,.99,t.x)*edge;
        float belly=1.-smoothstep(-.81,-.59,h);
        belly=mix(belly,1.-smoothstep(-.14,-.05,h),face);
        float plate=smoothstep(.025,.12,fract(9.*x+.35*h));
        c=mix(c,vec3(.51,.87,.71)*mix(1.,.48+.52*plate,detail),belly);
        float lip=1.-smoothstep(.022,.065,abs(h+.033));
        c=mix(c,vec3(.003,.014,.022),face*lip);
        float aisle=abs(coords.y-.5)*10.;
        float gallery=smoothstep(4.,7.,x)*(1.-smoothstep(.0,.39,face));
        float border=(1.-smoothstep(.59,.66,aisle))*gallery;
        float fine=1.-smoothstep(.4,1.,length(fwidth(vec2(x*31.,aisle*3.))));
        vec3 shelvesColor=mix(vec3(.015,.13,.2),shelves(x,aisle+.47,flash),fine);
        float trim=(1.-smoothstep(.0,max(.04,fwidth(aisle)),min(abs(aisle-.6),aisle)))*detail;
        c=mix(c,shelvesColor,border);
        c+=vec3(.98,.64,.18)*gallery*trim*(.53+flash);
        float spec=pow(max(0.,dot(n,normalize(l+v))),54.);
        vec3 color=c*(.49+.57*max(0.,dot(n,l)))+vec3(.23,.85,.95)*(rim*.53+spec*.48);
        color+=vec3(.02,.15,.14)*flash*(1.-belly);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(tiers[0], material)
  mesh.name = 'Archive scales'
  return { mesh, tiers }
}

function spine(head, forward) {
  // The two passages across the front ascend towards the right. The
  // north-east bend supports the tiny offshoot marked SCP-5024.
  const controls = [V(1.14, -3.35, 1.55), V(0.93, -3, 1.79), V(1.15, -2.78, 1.96)]
  for (let i = 0; i <= 74; i++) {
    const a = 0.93 + i * 0.2
    const y = (a - tau) * 0.537 + 0.22
    const r =
      1.88 +
      0.29 * T.MathUtils.smoothstep(y, 1.8, 3.65) +
      0.27 * (1 - T.MathUtils.smoothstep(y, -2.5, -1.65))
    controls.push(V(r * Math.sin(a), y, r * Math.cos(a)))
  }
  controls.push(
    V(-1.47, 5.02, -1.79),
    V(-2.16, 5.17, -1.05),
    V(-2.32, 5.26, -0.21),
    V(-2.19, 5.37, 0.56),
    head.clone().addScaledVector(forward, -0.36),
  )
  const curve = new T.CatmullRomCurve3(controls)
  curve.arcLengthDivisions = 680
  const points = []
  const rings = 432
  for (let i = 0; i < rings; i++) {
    const p = i / rings
    const width = 0.004 + 0.308 * T.MathUtils.smoothstep(p, 0, 0.29) ** 0.5
    const motion = T.MathUtils.smoothstep(p, 0.945, 1)
    const axis = curve
      .getTangentAt(p)
      .lerp(forward, T.MathUtils.smoothstep(p, 0.983, 1))
      .normalize()
    points.push({
      center: curve.getPointAt(p),
      axis,
      width,
      top: width,
      bottom: width,
      lip: 0,
      face: 0,
      motion,
    })
  }
  // z, cheek width, crown height, lower jaw depth, mouth line.
  const sections = [
    [-0.36, 0.312, 0.312, 0.312, 0],
    [-0.19, 0.41, 0.357, 0.25, -0.051],
    [0, 0.47, 0.39, 0.184, -0.118],
    [0.19, 0.447, 0.39, 0.168, -0.134],
    [0.39, 0.387, 0.363, 0.15, -0.126],
    [0.57, 0.319, 0.306, 0.145, -0.107],
    [0.75, 0.286, 0.249, 0.129, -0.092],
    [0.877, 0.221, 0.183, 0.103, -0.081],
    [0.943, 0.132, 0.117, 0.068, -0.079],
    [0.976, 0.067, 0.063, 0.036, -0.078],
    [0.988, 0.001, 0.001, 0.001, -0.078],
  ]
  for (let i = 0; i <= 60; i++) {
    const k = Math.min(Math.floor(i / 6), sections.length - 2)
    const [z, width, top, bottom, lip] = sections[k].map((a, j) =>
      T.MathUtils.lerp(a, sections[k + 1][j], i / 6 - k),
    )
    points.push({
      center: head.clone().addScaledVector(forward, z),
      axis: forward,
      width,
      top,
      bottom,
      lip,
      face: T.MathUtils.smoothstep(i, 0, 14),
      motion: 1,
    })
  }
  return points
}

function gaze(head, uniforms) {
  const irises = []
  const iris = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 globe;
      varying vec3 normalView,eye;
      void main(){
        globe=position;
        normalView=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      varying vec3 globe,normalView,eye;
      uniform float time;
      void main(){
        vec2 p=globe.xy;
        float radial=length(p);
        float angle=atan(p.y,p.x);
        float fibres=.5+.23*sin(angle*29.+sin(radial*17.))+.27*sin(angle*67.+radial*7.);
        vec3 color=mix(vec3(.02,.53,.33),vec3(.84,1.,.25),1.-smoothstep(.23,.77,radial));
        color*=.58+.77*fibres;
        color*=1.-smoothstep(.64,.99,radial);
        color+=vec3(.28,1.,.7)*pow(max(0.,1.-abs(radial-.77)*14.),2.);
        float slit=abs(p.x)*(.9+.12*sin(time*1.7))+pow(abs(p.y),2.)*.46;
        color=mix(vec3(.001,.005,.01),color,smoothstep(.205,.229,slit));
        vec3 reflection=reflect(-normalize(eye),normalize(normalView));
        float gleam=dot(reflection,normalize(vec3(-.4,.81,.42)));
        color+=vec3(.37,.86,.95)*pow(max(0.,gleam),9.)+vec3(1.3)*smoothstep(.962,.991,gleam);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const inks = [0x061623, 0x2cffe1, 0x1e907a].map((color) => new T.MeshBasicMaterial({ color }))
  const eyes = [
    new T.SphereGeometry(1, 6, 4),
    new T.SphereGeometry(1, 10, 6),
    new T.SphereGeometry(1, 18, 12),
  ]
  const sphere = eyes[2]
  const pieces = []
  function oval(obj, ink, x, y, z, w, h, d) {
    const mesh = new T.Mesh(sphere, inks[ink])
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    obj.add(mesh)
    pieces.push(mesh)
    return mesh
  }
  for (const s of [-1, 1]) {
    const eye = new T.Group()
    eye.position.set(s * 0.345, 0.045, 0.326)
    eye.rotation.y = s * 1.24
    eye.rotation.order = 'YXZ'
    eye.rotation.x = -0.42
    head.add(eye)
    oval(eye, 0, 0, 0, 0, 0.162, 0.139, 0.086)
    oval(eye, 2, 0, 0, 0.026, 0.143, 0.122, 0.074)
    const jewel = new T.Mesh(sphere, iris)
    jewel.name = 'Iris'
    jewel.position.z = 0.055
    jewel.scale.set(0.123, 0.109, 0.081)
    eye.add(jewel)
    irises.push(jewel)
    for (const a of [-1, 1]) {
      oval(eye, 0, 0.192 * a, 0.012 * a, -0.013, 0.034, 0.029, 0.042)
      oval(eye, 1, 0.192 * a, 0.012 * a, -0.006, 0.025, 0.021, 0.04)
    }
    const nostril = oval(head, 0, s * 0.187, 0.083, 0.786, 0.029, 0.024, 0.049)
    nostril.rotation.z = -s * 0.69
    nostril.rotation.x = 0.4
  }
  // Use one indexed sphere per feature, packed into a single draw.
  const batch = new T.InstancedMesh(sphere, new T.MeshBasicMaterial(), pieces.length)
  head.updateWorldMatrix(true, true)
  const inv = head.matrixWorld.clone().invert()
  pieces.forEach((m, i) => {
    batch.setMatrixAt(i, inv.clone().multiply(m.matrixWorld))
    batch.setColorAt(i, m.material.color)
    m.removeFromParent()
  })
  batch.name = 'Jade eyes'
  head.add(batch)
  return (tier) => {
    batch.geometry = eyes[tier]
    for (const jewel of irises) jewel.geometry = eyes[tier]
  }
}

function tongueMesh() {
  const root = new T.Group()
  root.position.set(0, -0.09, 0.96)
  const rose = new T.MeshBasicMaterial({ color: 0xff6977 })
  for (const s of [-1, 1]) {
    const curve = new T.CatmullRomCurve3([
      V(0, 0, 0),
      V(0, -0.034, 0.21),
      V(0, -0.048, 0.38),
      V(s * 0.044, -0.023, 0.53),
      V(s * 0.132, 0.046, 0.74),
    ])
    const fork = new T.TubeGeometry(curve, 24, 0.016, 7)
    const pos = fork.attributes.position
    for (let i = 13; i <= 24; i++) {
      const p = curve.getPointAt(i / 24)
      for (let j = 0; j < 8; j++) {
        const k = i * 8 + j
        const v = V()
          .fromBufferAttribute(pos, k)
          .lerp(p, (i - 12) / 12)
        pos.setXYZ(k, v.x, v.y, v.z)
      }
    }
    root.add(new T.Mesh(fork, rose))
  }
  return root
}

// Flecks of gold leaf spiral from the stacks, past the neck and into the
// crown. Static seeds keep their motion independent of frame rate.
function goldLeaf(root, points, uniforms) {
  const xyz = [],
    seeds = []
  for (let i = 0; i < 380; i++) {
    const point = points[140 + ((i * 179) % 292)]
    const offset = point.axis.clone().cross(up).normalize()
    const phase = i * 2.39996
    const p = point.center.clone().addScaledVector(offset, 0.341 + 0.14 * Math.sin(phase) ** 2)
    p.y += 0.16 * Math.cos(phase)
    xyz.push(...p.toArray())
    seeds.push(phase, ((i * 41) % 97) / 97)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      attribute vec2 seed;
      varying float intensity;
      void main(){
        float t=fract(seed.y+time*.14);
        intensity=sin(3.14159*t);
        float a=seed.x+time*1.3;
        vec3 p=position+vec3(.25*sin(a),.89,.22*cos(a))*t;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((7.+5.*cos(seed.x))/max(.1,-mv.z),1.,8.);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      varying float intensity;
      void main(){
        vec2 p=abs(gl_PointCoord-.5);
        float glow=max(0.,1.-(p.x+p.y)*2.);
        gl_FragColor=vec4(1.,.72,.26,intensity*glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const dust = new T.Points(geo, material)
  dust.name = 'Gold leaf'
  root.add(dust)
  return dust
}

export function serpent(scene, nodes) {
  const root = new T.Group()
  root.name = 'Serpent'
  scene.add(root)
  const head = new T.Group()
  head.name = 'Serpent head'
  const anchor = nodes.find((n) => n.id === 'serpent')
  head.position.copy(anchor)
  const forward = V(-0.694, 0.396, 0.601).normalize()
  head.lookAt(head.position.clone().add(forward))
  root.add(head)
  const uniforms = { time: { value: 0 }, rise: { value: 0 } }
  const points = spine(head.position, forward)
  const { mesh, tiers } = skinMesh(points, 36, uniforms)
  root.add(mesh)
  const dust = goldLeaf(root, points, uniforms)
  const updateEyes = gaze(head, uniforms)
  const tongue = tongueMesh()
  head.add(tongue)
  const updateArchives = archives(root, nodes, points)
  const lod = levels(52, 132)
  const waist = V(0, 0.22, 1.88)
  return (t, view) => {
    const nearHead = view.visible(head.position, 1.6)
    const tier = lod(
      Math.max(
        nearHead ? view.pixels(head.position) : 0,
        view.visible(waist, 5) ? view.pixels(waist) : 0,
      ),
    )
    dust.visible = tier > 0
    updateEyes(nearHead ? tier : 0)
    tongue.visible = nearHead && tier > 0
    mesh.geometry = tiers[tier]
    uniforms.time.value = t
    uniforms.rise.value = 0.048 * Math.sin(t * 0.85)
    head.position.y = anchor.y + uniforms.rise.value
    tongue.scale.z = 0.02 + 0.98 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.15), 3)
    tongue.rotation.x = 0.14 * Math.sin(t * 12)
    updateArchives(t, view)
  }
}
