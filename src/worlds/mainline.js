import * as T from '../../vendor/three.module.js'
import { levels } from '../lod.js'

// A small sun at the centre of the local branch. The winding arms are
// independent of the photosphere so rotating them cannot tilt the surface.
export function mainline(scene, n, map) {
  const group = new T.Group()
  group.name = 'Mainline'
  group.position.copy(n)
  scene.add(group)
  const time = { value: 0 }
  const surface = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec3 q, eye, norm;
      void main(){
        q=normalize(position);
        vec4 v=modelViewMatrix*vec4(position,1.);
        norm=normalMatrix*normal;
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 q, eye, norm;
      uniform float time;
      void main(){
        vec3 v=q*5.;
        float heat=0.;
        for(int i=0;i<5;i++){
          float a=time*.18+float(i);
          v+=.42*sin(v.yzx+a);
          heat+=abs(dot(sin(v+a),cos(v.zxy-a)))*.44/exp2(float(i));
          v=v.zxy*2.1;
        }
        float rim=1.-max(0.,dot(normalize(norm),normalize(eye)));
        float gas=smoothstep(.18,.94,heat+.48*rim);
        vec3 col=mix(vec3(.92,.093,.009),vec3(1.,.91,.36),gas);
        col+=vec3(.35,.64,.56)*pow(rim,3.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  const geos = [1, 3, 9].map((i) => new T.IcosahedronGeometry(0.32, i))
  const sun = new T.Mesh(geos[0], surface)
  group.add(sun)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: 0xff9438,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  group.add(halo)
  const disk = new T.Group()
  disk.rotation.x = 0.56
  group.add(disk)
  let seed = 67511
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const xyz = [],
    rgb = []
  for (let i = 0; i < 3200; i++) {
    const r = 0.29 + Math.pow(rand(), 1.48) * 0.73
    const a = r * 5 + ((i % 3) * Math.PI * 2) / 3 + rand() * 0.51
    xyz.push(r * Math.cos(a) + rand() * 0.082 - 0.041, (rand() - 0.5) * 0.11, r * Math.sin(a))
    rgb.push(1, 0.31 + rand() * 0.51, 0.13 + rand() * 0.24)
  }
  function geometry(pos, colors) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return g
  }
  const options = {
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }
  disk.add(new T.Points(geometry(xyz, rgb), new T.PointsMaterial({ ...options, size: 0.012 })))
  const lines = [],
    tints = []
  for (let i = 0; i < 47; i++) {
    const a = i * 2.4,
      lat = rand() * 2 - 1
    const axis = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    const span = 0.05 + 0.27 * rand(),
      lift = 0.012 + rand() ** 3 * 0.13
    for (let j = 0; j < 24; j++) {
      for (const k of [j, j + 1]) {
        const t = k / 24
        const point = new T.Vector3().setFromSphericalCoords(
          0.307 + lift * Math.sin(Math.PI * t),
          Math.acos(lat),
          a,
        )
        point.addScaledVector(axis.clone().cross(new T.Vector3(0, 1, 0)), (t - 0.5) * span)
        lines.push(...point.toArray())
        tints.push(1, 0.26 + 0.35 * t, 0.07)
      }
    }
  }
  const loops = new T.LineSegments(
    geometry(lines, tints),
    new T.LineBasicMaterial({ ...options, opacity: 0.64 }),
  )
  group.add(loops)
  const detail = levels(58, 144)
  return (t, view) => {
    group.visible = view.visible(group.position, 1.3)
    if (!group.visible) return
    const tier = detail(view.pixels(group.position))
    sun.geometry = geos[tier]
    loops.visible = tier > 0
    loops.rotation.y = sun.rotation.y = 0.073 * t
    time.value = t
    disk.rotation.y = 0.14 * t
    halo.scale.setScalar(2.97 + 0.09 * Math.sin(t * 1.3))
  }
}
