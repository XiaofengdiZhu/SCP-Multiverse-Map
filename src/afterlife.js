import * as T from '../vendor/three.module.js'
import { levels } from './lod.js'

// Author in world coordinates so the ground and the living branch meet.
// placeRegion reads the offsets relative to the original Corbenic pin.
const origin = new T.Vector3(3.55, -0.6, 1.1)
function shot(node, x, y, z, w, h, direction = [0.12, 0.21, 1]) {
  return { node, anchor: new T.Vector3(x, y, z).sub(origin).toArray(), size: [w, h], direction }
}
export const afterlifeRegion = {
  id: 'corbenic',
  scale: 1,
  shots: {
    corbenic: shot('Corbenic', 2.97, -0.31, 0.39, 1.54, 1.39, [-0.08, 0.025, 1]),
    'scp-3560': shot('Limbo', 3.99, -0.55, 0.35, 1.11, 1.12),
    'map-1500-1967': shot('Adlivun', 4.68, -0.61, 0.32, 5.14, 2.29, [0.2, 0.22, 1]),
    'map-1485-2119': shot('Mictlan', 4.97, -0.62, 0.32, 1.02, 0.69),
    'scp-1557': shot('GiraffeHell', 5.83, -0.52, 0.35, 0.95, 0.85),
    'scp-2759': shot('Ur', 6.64, -0.52, 0.24, 1.04, 0.72, [0.27, 0.37, 1]),
    'scp-6463': shot('Mirror', 5.99, -1.29, 0.22, 1.22, 1.14, [0.19, -0.28, 1]),
    'scp-4069': shot('OutOfRange', 4.93, 0.69, 0.2, 0.94, 0.83, [0.4, 0.33, 1]),
    'map-1518-2518': shot('BrothersDeath', 5.02, -3.15, 1.27, 1.75, 1.68, [0.03, 0.09, 1]),
  },
}
const tau = Math.PI * 2
const V = T.Vector3
const shade = 0x182137,
  basalt = 0x37405a,
  bone = 0xffe8c5,
  mint = 0x90ffe1,
  sky = 0x98eaff,
  gold = 0xfabd62
const up = new V(0, 1, 0)

// Batch each diorama into one indexed mesh. Extra details occupy the end
// of the index buffer, so changing tiers only updates its draw range.
function builder() {
  const shapes = {
    box: new T.BoxGeometry(),
    rock: new T.DodecahedronGeometry(0.5),
    oval: new T.SphereGeometry(0.5, 10, 8),
    gem: new T.OctahedronGeometry(0.5),
    shaft: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    peak: new T.ConeGeometry(0.5, 1, 7),
    skirt: new T.CylinderGeometry(0.23, 0.5, 1, 12),
    rim: new T.TorusGeometry(0.5, 0.017, 5, 32),
  }
  const m = new T.Matrix4(),
    n = new T.Matrix3(),
    vec = new V()
  const tint = new T.Color()
  return function build(shot, make, material) {
    const xyz = [],
      normals = [],
      colors = [],
      fx = [],
      ranges = [[], [], []]
    const center = new V(...shot.anchor).add(origin)
    function part(kind, color, x, y, z, w, h = w, d = w, rotation = null, glow = 0, tier = 0) {
      const shape = shapes[kind] || kind
      const q = rotation?.isQuaternion
        ? rotation
        : new T.Quaternion().setFromEuler(new T.Euler(...(rotation || [])))
      m.compose(new V(x, y, z).sub(center), q, new V(w, h, d))
      n.getNormalMatrix(m)
      const first = xyz.length / 3
      const { position, normal } = shape.attributes
      tint.set(color)
      for (let i = 0; i < position.count; i++) {
        vec.fromBufferAttribute(position, i).applyMatrix4(m)
        xyz.push(vec.x, vec.y, vec.z)
        vec.fromBufferAttribute(normal, i).applyNormalMatrix(n)
        normals.push(vec.x, vec.y, vec.z)
        colors.push(tint.r, tint.g, tint.b)
        fx.push(glow)
      }
      if (shape.index) for (const i of shape.index.array) ranges[tier].push(i + first)
      else for (let i = 0; i < position.count; i++) ranges[tier].push(i + first)
    }
    function rod(c, a, b, r, tier = 0, kind = 'shaft', glow = 0) {
      const v = new V(...b).sub(new V(...a)),
        h = v.length()
      const p = new V(...a).addScaledVector(v, 0.5)
      const q = new T.Quaternion().setFromUnitVectors(up, v.normalize())
      part(kind, c, p.x, p.y, p.z, r, h, r, q, glow, tier)
    }
    make(part, rod)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('glow', new T.Float32BufferAttribute(fx, 1))
    g.setIndex(ranges.flat())
    const mesh = new T.Mesh(g, material)
    mesh.name = shot.node
    mesh.position.copy(center)
    mesh.userData.counts = [ranges[0].length, ranges[0].length + ranges[1].length, g.index.count]
    return mesh
  }
}

function twilight(time) {
  return new T.ShaderMaterial({
    uniforms: { t: time },
    vertexShader: `
   uniform float t;
   attribute vec3 tint;
   attribute float glow;
   varying vec3 paint,localPoint;
   void main(){
    vec3 n=normalize(normalMatrix*normal);
    vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;
    float rim=pow(1.-max(0.,dot(n,normalize(-p))),3.);
    float light=max(0.,dot(n,normalize(vec3(-.48,.75,.42))));
    float wave=.75+.25*sin(t*1.65+position.y*7.+position.x*4.);
    paint=tint*(.27+light*.84+wave*glow)+vec3(.11,.27,.36)*rim;
    vec3 local=position; localPoint=local;
    if(glow>1.25)local.y+=.018*sin(t*.95+floor(glow*100.)*.25);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
   }`,
    fragmentShader: `
   varying vec3 paint,localPoint;
   void main(){
    // Fine mineral inclusions appear only within a few metres.
    vec3 uv=localPoint*143.;
    float textureMask=1.-smoothstep(.42,2.1,length(fwidth(uv)));
    float fleck=sin(uv.x+uv.y)*sin(uv.z-uv.x+uv.y*1.4);
    gl_FragColor=vec4(paint*(1.+textureMask*.081*fleck),1.);
    #include <colorspace_fragment>
   }`,
  })
}

function forest(part, rod, x, y, z, h, evergreen) {
  const bark = evergreen ? 0x62493f : 0x32304a
  rod(bark, [x, y, z], [x, y + h, z], h * 0.073, 0, 'skirt')
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      level = i / 13,
      yy = y + h * (0.22 + level)
    const r = h * (0.25 - level * 0.25)
    const dx = r * Math.cos(a),
      dz = r * Math.sin(a)
    rod(bark, [x, yy, z], [x + dx, yy + r * 0.63, z + dz], h * 0.026, 0, 'peak')
    if (evergreen) {
      part(
        'rock',
        i % 3 === 0 ? 0x71d2a6 : 0x1e877b,
        x + dx * 0.66,
        yy + r * 0.71,
        z + dz * 0.66,
        r,
        r * 1.7,
        r,
        [0, -a, 0.46],
        0.17,
      )
      rod(
        mint,
        [x + dx * 0.4, yy + r * 0.61, z + dz * 0.4],
        [x + dx, yy + r * 1.44, z + dz],
        r * 0.37,
        1,
        'peak',
        0.35,
      )
    } else {
      rod(
        bark,
        [x + dx * 0.6, yy + r * 0.4, z + dz * 0.6],
        [x + dx * 0.65, yy + r, z + dz * 0.65],
        0.009,
        1,
        'peak',
      )
    }
  }
}

function robe(part, rod, x, y, z, h, accent, pose = 0) {
  const black = 0x171424
  const base = new T.CylinderGeometry(0.082, 0.167, 0.8, 32, 8)
  const p = base.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = 0.4 - p.getY(i)
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const f = 1 + 0.137 * Math.sin(11 * a + u * 2)
    p.setXYZ(i, p.getX(i) * f, p.getY(i) + 0.022 * u * Math.cos(a * 7), p.getZ(i) * f - 0.146 * u * u)
  }
  base.computeVertexNormals()
  part(base, black, x, y + h * 0.4, z, h, h, h)
  part('oval', black, x, y + h * 0.76, z, 0.305 * h, 0.192 * h, 0.212 * h)
  part('oval', black, x, y + h * 0.905, z, 0.227 * h, 0.275 * h, 0.24 * h)
  part('rim', accent, x, y + h * 0.91, z + h * 0.091, 0.165 * h, 0.21 * h, 0.16 * h, null, 0.37)
  part('oval', 0x060712, x, y + h * 0.9, z + h * 0.093, 0.158 * h, 0.2 * h, 0.077 * h)
  for (const s of [-1, 1]) {
    const elbow = [x + s * h * 0.17, y + h * 0.586, z + 0.028 * h]
    const raised = pose === s
    const hand = [x + s * h * (raised ? 0.278 : 0.092), y + h * (raised ? 0.71 : 0.49), z + 0.178 * h]
    rod(black, elbow, [x + s * h * 0.091, y + h * 0.772, z], h * 0.103, 0, 'skirt')
    rod(black, hand, elbow, h * 0.122, 0, 'skirt')
    part('rock', bone, ...hand, h * 0.049, h * 0.077, h * 0.08)
    for (let k = 0; k < 4; k++) {
      const dx = (k - 1.5) * 0.01 * h
      rod(
        bone,
        [hand[0] + dx, hand[1], hand[2] + 0.032 * h],
        [hand[0] + dx, hand[1] - 0.051 * h, hand[2] + 0.044 * h],
        0.009 * h,
        2,
      )
    }
    part(
      'gem',
      accent,
      x + s * 0.032 * h,
      y + h * 0.924,
      z + 0.131 * h,
      0.024 * h,
      0.011 * h,
      0.017 * h,
      null,
      1.17,
      1,
    )
    rod(
      accent,
      [x, y + h * 0.6, z + 0.114 * h],
      [x + s * h * 0.102, y + h * 0.806, z + 0.084 * h],
      0.009 * h,
      1,
      'shaft',
      0.5,
    )
    for (let k = 0; k < 5; k++) {
      const a = 0.32 * k
      rod(
        accent,
        [x + s * h * 0.158 * Math.sin(a), y + h * 0.025, z + h * (0.17 * Math.cos(a) - 0.09)],
        [
          x + s * h * 0.13 * Math.sin(a),
          y + h * (k === 0 ? 0.41 : 0.135),
          z + h * (0.141 * Math.cos(a) - 0.035),
        ],
        0.009 * h,
        2,
        'peak',
        0.62,
      )
    }
  }
  part('gem', accent, x, y + h * 0.6, z + 0.117 * h, 0.054 * h, 0.083 * h, 0.04 * h, null, 1.04)
}

function terrain(part, rod) {
  // A low, irregular stone shelf embedded along the existing bough.
  for (let i = 0; i < 29; i++) {
    const x = 2.19 + i * 0.17,
      y = floor(x),
      z = 0.3 + 0.044 * Math.sin(i * 0.8)
    const r = 0.33 + 0.055 * Math.cos(i * 1.8)
    const height = (0.33 + 0.08 * Math.sin(i * 3)) * (i < 3 ? 0.86 : i > 19 && i < 26 ? 0.65 : 1)
    part('rock', i % 2 ? basalt : 0x4a4b62, x, y - height * 0.48, z, 0.536, height, r * 2.7, [
      0,
      i * 0.4,
      0,
    ])
    part('shaft', [0x245f58, 0x285d59, 0x265860, 0x26645b][i % 4], x, y - 0.033, 0.31, 0.55, 0.075, 0.73)
    if (i > 1 && i < 28) {
      for (const sign of [-1, 1]) {
        const side = 0.31 + sign * 0.284
        const yOffset = 0.005 + 0.007 * Math.cos(i * 0.83)
        part(
          'rock',
          i % 2 ? 0x3c8171 : 0x397869,
          x,
          y + yOffset,
          side,
          0.16,
          0.029,
          0.119,
          [0, i * 2, 0],
          0,
          1,
        )
      }
    }
    if (i < 5 || i > 24) continue
    rod(0x25595e, [x, y - 0.05, 0.67], [x + 0.04, y - 0.17 - 0.048 * (i % 3), 0.7], 0.041, 1, 'peak')
    part('gem', mint, x, y - 0.088, 0.69, 0.018, 0.04, 0.02, null, 0.61, 2)
  }
  for (let i = 0; i < 46; i++) {
    const x = 2.58 + i * 0.096,
      y = floor(x)
    if (Math.abs(x - 4.97) < 0.128 || Math.abs(x - 6.677) < 0.119) continue
    const z = 0.592 + 0.037 * Math.cos(i * 2.17)
    part('rock', i % 3 ? 0x9aeace : 0x436f78, x, y + 0.013, z, 0.08, 0.05, 0.085, [0, i, 0], 0.2, 1)
    for (let k = -1; k <= 1; k++)
      rod(
        0x80dbac,
        [x, y, z + 0.024],
        [x + k * 0.03, y + 0.05 + 0.022 * Math.cos(i + k), z + 0.031],
        0.016,
        2,
        'peak',
      )
  }
}
function floor(x) {
  return -1.027 + (x - 2.32) * 0.087
}

function corbenic(part, rod) {
  for (const [x, z, h] of [
    [2.43, 0.29, 0.75],
    [2.54, 0.08, 0.59],
    [3.19, 0.21, 0.94],
    [3.39, 0.45, 0.52],
    [3.26, 0.02, 0.71],
  ]) {
    forest(part, rod, x, floor(x), z, h, true)
  }
  robe(part, rod, 2.864, floor(2.864), 0.465, 0.65, 0xe0b984, -1)
  // Crescent bodies with actual thickness and a shared open side.
  const profile = new T.Shape()
  profile.absarc(0, 0, 1, 0.84, tau - 0.84, false)
  profile.absarc(0.46, 0, Math.hypot(Math.cos(0.84) - 0.46, Math.sin(0.84)), -1.299, 1.299, true)
  const crescent = new T.ExtrudeGeometry(profile, {
    depth: 0.21,
    bevelSegments: 2,
    bevelSize: 0.032,
    bevelThickness: 0.055,
    curveSegments: 18,
  })
  for (let i = 0; i < 3; i++) {
    const r = 0.156 - 0.02 * i,
      x = 2.57 + i * 0.365,
      y = 0.006 + i * 0.102
    part(crescent, [0xff9363, sky, 0xd590ff][i], x, y, 0.341, r, r, r, [0, 0, 0.21], 1.42)
    part('rim', [0xff9363, sky, 0xd590ff][i], x, y, 0.329, r * 2.38, r * 2.38, r * 0.62, null, 1.42, 1)
  }
  part('gem', 0xa57fde, 3.473, -0.09, 0.238, 0.171, 0.36, 0.172, null, 1.54)
  for (let i = 0; i < 9; i++) {
    const r = 0.26 - 0.011 * i
    part('rim', sky, 3.473, -0.18 + 0.024 * i, 0.238, r, r, 0.12, [1.3, 0, 0], 1.54, 1)
  }
}

function limbo(part, rod) {
  for (let i = 0; i < 5; i++) {
    const x = 3.632 + 0.188 * i
    forest(part, rod, x, floor(x), i === 2 ? 0.049 : 0.246, 0.675 + 0.22 * Math.sin(i * 2.26), false)
  }
  for (let i = 0; i < 6; i++) {
    part(
      'rim',
      i % 2 ? sky : bone,
      4,
      -0.692,
      0.421,
      0.243 + 0.024 * Math.cos(i),
      0.398 + 0.03 * Math.sin(i),
      0.105,
      [0, i * 0.08, 0],
      0.96,
      i < 2 ? 0 : 1,
    )
  }
  for (let i = 0; i < 57; i++) {
    const a = (tau * i) / 57,
      r = 0.88 + 0.23 * Math.sin(i * 8)
    part(
      'gem',
      bone,
      4 + 0.125 * r * Math.cos(a),
      -0.692 + 0.192 * r * Math.sin(a),
      0.426 + 0.054 * Math.sin(i * 3),
      0.016,
      0.029,
      0.022,
      null,
      1.37 + i * 0.01,
      2,
    )
  }
  for (let i = 0; i < 3; i++) {
    const x = 3.73 + i * 0.259,
      y = -0.226 + 0.12 * Math.cos(i * 2)
    part('gem', basalt, x, y, 0.34, 0.073, 0.045, 0.06)
    for (let s of [-1, 1])
      rod(sky, [x, y, 0.34], [x + s * 0.073, y + 0.03, 0.31], 0.034, 1, 'peak', 0.46)
    part('gem', mint, x, y, 0.376, 0.016, 0.009, 0.012, null, 1.2, 1)
  }
}

function mictlan(part, rod) {
  const x = 4.968,
    y = floor(x),
    z = 0.32
  for (let i = 0; i < 5; i++) {
    const r = 0.69 - 0.112 * i
    part('box', i % 2 ? 0x986150 : 0x9d4545, x, y + 0.032 + i * 0.065, z, r, 0.065, r * 0.72)
    part('box', gold, x, y + 0.064 + i * 0.065, z, r + 0.019, 0.014, r * 0.72 + 0.026, null, 0.24, 1)
    for (let k = 0; k < 7 - i; k++) {
      part(
        'box',
        k % 2 ? mint : 0xdc4956,
        x + (k - (6 - i) * 0.5) * 0.09,
        y + 0.033 + i * 0.065,
        z + r * 0.36,
        0.045,
        0.032,
        0.014,
        null,
        0.45,
        1,
      )
    }
  }
  for (let k = 0; k < 12; k++)
    part('box', bone, x, y + 0.014 + k * 0.027, z + 0.347 - k * 0.019, 0.126, 0.028, 0.041, null, 0, 1)
  for (let s of [-1, 1]) {
    let v = [x + s * 0.363, y, 0.32]
    for (let i = 0; i < 13; i++) {
      const p = [
        x + s * (0.328 - i * 0.019 + 0.035 * Math.sin(i * 1.36)),
        y + 0.046 * i,
        0.33 + 0.05 * Math.cos(i * 1.01),
      ]
      rod(0x31967b, v, p, 0.042 - i * 0.002, 0, 'shaft', 0.32)
      v = p
    }
  }
}

function giraffes(part, rod) {
  const y = floor(5.83),
    z = 0.38
  part('box', 0x0a0b15, 5.82, y + 0.158, 0.142, 0.159, 0.332, 0.036)
  for (const s of [-1, 1]) {
    const x = 5.818 + s * 0.186
    const fur = 0xffbb53,
      spot = 0x803d22
    const head = x + 0.114 * s
    part('oval', fur, x, y + 0.217, z, 0.221, 0.117, 0.101)
    rod(fur, [x + s * 0.067, y + 0.211, z], [head, y + 0.482, z], 0.069, 0, 'skirt')
    part('oval', fur, head + 0.017 * s, y + 0.477, z, 0.113, 0.073, 0.071)
    part('oval', spot, head + 0.067 * s, y + 0.467, z, 0.058, 0.041, 0.064, null, 0, 1)
    for (let j = 0; j < 2; j++) {
      part(
        'gem',
        shade,
        head + 0.018 * s,
        y + 0.491,
        z + (j - 0.5) * 0.071,
        0.014,
        0.013,
        0.01,
        null,
        0,
        1,
      )
      rod(
        fur,
        [head, y + 0.498, z + (j - 0.5) * 0.028],
        [head - 0.013 * s, y + 0.548, z + (j - 0.5) * 0.039],
        0.015,
        1,
      )
      part(
        'rock',
        spot,
        head - 0.013 * s,
        y + 0.548,
        z + (j - 0.5) * 0.039,
        0.021,
        0.017,
        0.017,
        null,
        0,
        1,
      )
      for (let k = 0; k < 2; k++) {
        const px = x + (j - 0.5) * 0.128,
          pz = z + (k - 0.5) * 0.055,
          foot = floor(px) - 0.012
        rod(fur, [px, y + 0.197, pz], [px + (k - 0.5) * 0.037, foot, pz], 0.027, 0, 'skirt')
        part('rock', spot, px + (k - 0.5) * 0.037, foot + 0.026, pz, 0.033, 0.045, 0.033, null, 0, 1)
      }
      for (let k = 0; k < 5; k++) {
        part(
          'rock',
          spot,
          x + s * (0.076 + k * 0.007),
          y + 0.281 + 0.038 * k,
          z + (j - 0.5) * (0.054 - 0.004 * k),
          0.027,
          0.031,
          0.011,
          null,
          0,
          1,
        )
        part(
          'rock',
          spot,
          x + (k - 2) * 0.036,
          y + 0.218 + 0.024 * Math.sin(k * 1.4),
          z + (j - 0.5) * (0.097 - 0.006 * Math.abs(k - 2)),
          0.031,
          0.037,
          0.014,
          null,
          0,
          1,
        )
      }
    }
    for (const side of [-1, 1]) {
      rod(
        fur,
        [head - 0.019 * s, y + 0.49, z + side * 0.021],
        [head - 0.045 * s, y + 0.514, z + side * 0.055],
        0.026,
        1,
        'peak',
      )
    }
    for (let i = 0; i < 7; i++)
      part(
        'rock',
        spot,
        x + s * (0.046 + i * 0.008),
        y + 0.285 + i * 0.03,
        z,
        0.026,
        0.04,
        0.016,
        null,
        0,
        2,
      )
    rod(spot, [x - s * 0.09, y + 0.231, z], [x - s * 0.13, y + 0.101, z], 0.009, 1)
    part('oval', sky, x - s * 0.1, y + 0.583, 0.33, 0.062, 0.062, 0.062, null, 1.7)
  }
}

function ur(part, rod) {
  const x = 6.677,
    y = floor(x)
  for (let i = 0; i < 3; i++) {
    const r = 0.741 - i * 0.119
    part('box', 0xbb7034, x, y + 0.064 + i * 0.104, 0.265, r, 0.124, r * 0.679)
    part('box', gold, x, y + 0.126 + i * 0.104, 0.265, r + 0.008, 0.024, r * 0.69, null, 0.21)
    for (let j = 0; j < 11 - 2 * i; j++) {
      part(
        'box',
        0x88452e,
        x + (j - 5 + i) * 0.06,
        y + 0.07 + i * 0.104,
        0.265 + r * 0.34,
        0.017,
        0.093,
        0.017,
        null,
        0,
        1,
      )
    }
  }
  for (let i = 0; i < 17; i++) {
    const z = 0.657 - i * 0.011
    part('box', 0xf0c787, x, y + 0.011 + i * 0.02, z, 0.144, 0.021, 0.038)
  }
  for (let s of [-1, 1]) rod(gold, [x + s * 0.083, y, 0.669], [x + s * 0.083, y + 0.35, 0.474], 0.029, 1)
  part('box', 0x6e4624, x, y + 0.371, 0.263, 0.18, 0.086, 0.112)
  part('box', 0x423329, x, y + 0.373, 0.325, 0.041, 0.072, 0.013, null, 0, 1)
}

function mirror(part, rod) {
  const x = 5.99,
    y = -1.067,
    z = 0.235
  part('shaft', 0x4bacc0, x, y, z, 0.789, 0.023, 0.625, null, 0.45)
  part('shaft', basalt, x, y + 0.094, z, 0.42, 0.174, 0.392)
  for (let i = 0; i < 4; i++)
    part(
      'rim',
      sky,
      x,
      y - 0.014,
      z,
      0.202 + i * 0.127,
      0.129 + i * 0.101,
      0.11,
      [Math.PI / 2, 0, 0],
      0.78,
      1,
    )
  part('rim', mint, x, y - 0.011, z, 0.793, 0.632, 0.264, [Math.PI / 2, 0, 0], 0.81)
  const trunk = 0x814938
  rod(trunk, [x, y, z], [x + 0.035, y - 0.744, z], 0.091, 0, 'skirt')
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      dx = 0.246 * Math.cos(a) * (1 - i / 22),
      dz = 0.196 * Math.sin(a) * (1 - i / 22)
    const yy = y - 0.103 - i * 0.031
    const p = [x + 0.02 + dx, yy - 0.129, z + dz]
    rod(trunk, [x + 0.018, yy, z], p, 0.028, 0, 'skirt')
    part('rock', i % 2 ? 0x688b65 : 0xbdba69, ...p, 0.111, 0.155, 0.115, [0, -a, 0.49], 0.15)
    rod(bone, [x + dx * 0.55, yy - 0.066, z + dz * 0.55], [p[0], yy - 0.225, p[2]], 0.019, 1, 'peak')
  }
}

function cube(part, rod) {
  const c = [4.93, 0.69, 0.2]
  part('box', shade, ...c, 0.32)
  for (let axis = 0; axis < 3; axis++) {
    for (const s of [-1, 1]) {
      for (const sign of [-1, 1]) {
        const a = c.slice(),
          b = c.slice()
        a[axis] -= 0.167
        b[axis] += 0.167
        for (const p of [a, b]) {
          p[(axis + 1) % 3] += s * 0.167
          p[(axis + 2) % 3] += sign * 0.167
        }
        rod(bone, a, b, 0.012, 0, 'shaft', 0.65)
      }
      for (let k = 0; k < 5; k++) {
        const p = c.slice(),
          size = [0.105, 0.105, 0.105]
        p[axis] += s * 0.162
        p[(axis + 1) % 3] += 0.051 * (k % 2)
        p[(axis + 2) % 3] += 0.052 * (k - 2)
        size[axis] = 0.006
        size[(axis + 2) % 3] = 0.008
        part('box', k === 2 ? 0xff865a : sky, ...p, ...size, null, 0.68, 1)
      }
    }
  }
}

function brothers(part, rod) {
  const x = 5.02,
    y = -3.491,
    z = 1.27
  part('rock', basalt, x, y - 0.118, z, 1.22, 0.323, 0.779)
  part('peak', shade, x, y - 0.298, z, 0.781, 0.493, 0.557, [Math.PI, 0, 0])
  part('shaft', shade, x, y - 0.027, z, 1.174, 0.058, 0.75)
  part('rim', gold, x, y + 0.002, z, 1.162, 0.761, 0.186, [Math.PI / 2, 0, 0], 0.63)
  for (let k = 0; k < 16; k++) {
    const a = (k * tau) / 16
    part(
      'gem',
      k % 2 ? 0xbeb3ec : gold,
      x + 0.564 * Math.cos(a),
      y - 0.067,
      z + 0.365 * Math.sin(a),
      0.033,
      0.082,
      0.032,
      null,
      0.58,
      1,
    )
  }
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * 0.377,
      h = [0.573, 1.11, 0.838][i],
      c = [bone, 0xf57099, sky][i]
    robe(part, rod, px, y, z, h, c, i === 2 ? 1 : 0)
    if (i === 0) {
      part('oval', bone, px, y + h * 0.897, z + 0.069, 0.069, 0.082, 0.026, null, 0, 1)
      for (let s of [-1, 1])
        part('oval', shade, px + s * 0.016, y + h * 0.91, z + 0.081, 0.021, 0.024, 0.016, null, 0, 1)
    }
    if (i === 1) {
      for (let s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          rod(
            0x803854,
            [px + s * 0.098, y + 0.971 + k * 0.047, z + 0.021],
            [px + s * (0.253 - 0.039 * k), y + 1.102 + k * 0.042, z - 0.074],
            0.079,
            0,
            'peak',
            0.36,
          )
        }
      }
      part('gem', c, px, y + 1.095, z + 0.096, 0.044, 0.105, 0.028, null, 0.84)
      for (let s of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          rod(
            c,
            [px, y + 0.69 + k * 0.034, z + 0.135],
            [px + s * 0.145, y + 0.768 + k * 0.03, z + 0.052],
            0.009,
            1,
            'shaft',
            0.55,
          )
        }
      }
    }
    if (i === 2) {
      rod(gold, [px + 0.15, y, z + 0.134], [px + 0.246, y + 0.703, z + 0.153], 0.019)
      part('gem', c, px + 0.247, y + 0.739, z + 0.153, 0.036, 0.053, 0.034, null, 1.23, 1)
      part('rim', c, px + 0.247, y + 0.739, z + 0.153, 0.091, 0.092, 0.27, null, 0.64)
    }
  }
}

const makers = {
  corbenic,
  'map-1500-1967': terrain,
  'scp-3560': limbo,
  'map-1485-2119': mictlan,
  'scp-1557': giraffes,
  'scp-2759': ur,
  'scp-6463': mirror,
  'scp-4069': cube,
  'map-1518-2518': brothers,
}

export function afterlife(scene) {
  const time = { value: 0 },
    material = twilight(time),
    build = builder()
  const pieces = Object.entries(afterlifeRegion.shots).map(([id, shot]) => {
    const mesh = build(shot, makers[id], material)
    mesh.geometry.computeBoundingSphere()
    const sphere = mesh.geometry.boundingSphere.clone().translate(mesh.position)
    sphere.radius += 0.03
    scene.add(mesh)
    return { id, mesh, sphere, detail: levels(62, 176) }
  })
  return (t, view, selectedId) => {
    time.value = t
    for (const { id, mesh, sphere, detail } of pieces) {
      mesh.visible = view.visible(sphere.center, sphere.radius)
      if (!mesh.visible) continue
      if (id === 'scp-4069') mesh.rotation.y = t * 0.201
      const tier = detail(id === selectedId ? Infinity : view.pixels(sphere.center))
      mesh.geometry.setDrawRange(0, mesh.userData.counts[tier])
    }
  }
}
