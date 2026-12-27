import * as T from '../vendor/three.module.js'
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js'
import { grid, meshLevels, levels } from './lod.js'

const tau = Math.PI * 2
const V = T.Vector3

// A single closed five-lobed surface. The tips curl forward on alternate
// arms and roll around the central disk without separating from the eye.
function mantle() {
  const rows = 36,
    sides = 150
  const xyz = [],
    uv = []
  for (let row = 0; row <= rows; row++) {
    const t = (Math.PI * row) / rows
    const s = Math.sin(t)
    for (let i = 0; i < sides; i++) {
      const a = (tau * i) / sides
      const lobe = (0.5 + 0.5 * Math.cos(5 * a)) ** 2
      const reach = lobe * s ** 3
      const angle = a + 0.28 + reach * (0.13 + 0.085 * Math.sin(2 * a + 1))
      const radius = 0.328 * s + 0.401 * reach + 0.009 * Math.sin(35 * a) * s ** 9
      xyz.push(
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        Math.cos(t) * (0.175 + 0.046 * reach) + reach * reach * 0.148 * Math.sin(a * 3),
      )
      uv.push(radius, reach)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const build = (out, step) => grid(out, 0, rows, sides, step, { wrap: true, reverse: true })
  const index = []
  build(index, 1)
  geo.setIndex(index)
  geo.computeVertexNormals()
  return meshLevels(geo, build)
}

function skin(time) {
  return new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    vertexShader: `
      uniform float time;
      varying vec3 N,eye,p;
      varying vec2 lobe;
      void main(){
        lobe=uv;
        p=position;
        float wave=sin(time*1.18+4.*p.x+3.*p.y);
        p.z+=.095*wave*uv.y;
        p.xy+=uv.y*.032*wave*vec2(-p.y,p.x);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        eye=-mv.xyz;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 N,eye,p;
      varying vec2 lobe;
      void main(){
        vec3 n=normalize(N);
        float r=lobe.x;
        float a=atan(p.y,p.x)-.28-.13*lobe.y;
        float crest=.5+.5*cos(a*5.);
        float fresnel=pow(1.-clamp(abs(dot(n,normalize(eye))),0.,1.),2.);
        float seam=pow(crest,22.);
        float scroll=r*94.+sin(a*5.)*2.+crest*5.+time*1.75;
        float ribs=pow(.5+.5*cos(scroll),5.);
        float suckers=pow(.5+.5*cos(scroll*.5),8.)*pow(.5+.5*cos(a*15.),5.);
        float flash=.5+.5*sin(r*17.-time*2.);
        float rim=1.-smoothstep(.015,.069,abs(p.z-.14*lobe.y*lobe.y*sin(3.*a)));
        vec3 dark=mix(vec3(.042,.018,.105),vec3(.009,.18,.14),smoothstep(-.13,.08,p.z));
        vec3 c=dark+vec3(.04,.41,.21)*(.22+crest*.41+.38*n.y+.35*ribs);
        c+=vec3(.18,1.,.53)*(.51*seam+.7*suckers+.94*rim+.91*fresnel)*(.55+.45*flash);
        c+=vec3(.39,.095,.48)*ribs*(1.-crest);
        float pores=pow(.5+.5*cos(a*55.+r*11.),4.)*pow(.5+.5*sin(scroll*2.5),5.);
        c+=vec3(.21,.47,.29)*pores;
        c*=1.-.55*exp(-75.*(r-.18)*(r-.18));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}

function eye(time) {
  const iris = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec2 pupil;
      void main(){
        pupil=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 pupil;
      uniform float time;
      void main(){
        vec2 p=pupil;
        vec2 q=p*vec2(1.49,1.06)-vec2(.11*sin(.67*time),.06*cos(.43*time));
        float r=length(q);
        float a=atan(q.y,q.x);
        float spokes=sin(35.*a+r*8.)*sin(45.*a-r*4.);
        vec3 iris=vec3(.88,.125,.18)*(.61+.38*spokes+.22*sin(11.*r));
        iris+=vec3(.96,.49,.13)*pow(.5+.5*cos(19.*r),12.);
        float slit=length((q+vec2(.05*sin(8.*q.y),0.))*vec2(2.4,1.));
        iris=mix(vec3(.025,.001,.039),iris,smoothstep(.28,.33,slit));
        vec3 c=mix(iris,vec3(.032,.006,.062),smoothstep(.56,.64,r));
        float veins=pow(.5+.5*cos(27.*a+sin(a*14.+19.*r)+r*7.),13.);
        vec3 white=mix(vec3(.97,1.,.79),vec3(.36,.21,.31),pow(length(p),3.));
        white-=vec3(.012,.18,.11)*veins*smoothstep(.68,.95,r);
        c=mix(c,white,smoothstep(.68,.73,r));
        c*=1.-smoothstep(.79,.97,length(p));
        c+=vec3(1.)*(1.-smoothstep(.058,.097,length(q-vec2(.18,.23))));
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 20), iris)
  mesh.position.z = 0.156
  mesh.scale.set(0.177, 0.122, 0.083)
  return mesh
}

// Short hooked cilia along the silhouette. Bake into one draw per tier.
function hooks(tier) {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const d = (i * tau) / 5
    for (const sign of [-1, 1]) {
      const count = [2, 4, 7][tier]
      for (let j = 0; j < count; j++) {
        const a = d + sign * (0.09 + (j * 0.34) / count)
        const arm = (0.5 + 0.5 * Math.cos(5 * a)) ** 2
        const b = a + 0.28 + arm * (0.13 + 0.085 * Math.sin(2 * a + 1))
        const r = 0.288 + 0.401 * arm,
          z = 0.148 * arm * arm * Math.sin(3 * a)
        const point = (x, y) =>
          new V(
            (r + x) * Math.cos(b) - sign * y * Math.sin(b),
            (r + x) * Math.sin(b) + sign * y * Math.cos(b),
            z,
          )
        const path = new T.CatmullRomCurve3([
          point(0, 0),
          point(0.057, 0.022),
          point(0.088, 0.03),
          point(0.104, 0.016),
        ])
        const tube = new T.TubeGeometry(path, 3 + tier, 0.011, 4 + tier)
        const pos = tube.attributes.position
        for (let k = 0; k < pos.count; k++) {
          const u = tube.attributes.uv.getX(k)
          const p = new V().fromBufferAttribute(pos, k).lerp(path.getPointAt(u), u)
          pos.setXYZ(k, p.x, p.y, p.z)
        }
        parts.push(tube)
      }
    }
  }
  return mergeGeometries(parts)
}

export function escapee(group, time) {
  const tiers = mantle(),
    spurs = []
  const body = new T.Mesh(tiers[0], skin(time))
  const fringe = new T.Mesh(tiers[0], body.material)
  // Use the mantle vertex deformation on the fringe so that moving tips stay attached.
  const pupil = eye(time)
  const glow = new T.Mesh(
    new T.PlaneGeometry(2.16, 2.16),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(p,0.,0.));
      }`,
      fragmentShader: `
      varying vec2 p;
      void main(){gl_FragColor=vec4(.08,.97,.46,.29*pow(max(0.,1.-length(p)),1.8));}`,
    }),
  )
  group.add(body, fringe, pupil, glow)
  const detail = levels(44, 112)
  return (t, view) => {
    const tier = detail(view ? view.pixels(group.position) : 120)
    body.geometry = tiers[tier]
    if (!spurs[tier]) {
      const geo = hooks(tier)
      const { position, uv } = geo.attributes
      for (let i = 0; i < uv.count; i++) {
        const r = Math.hypot(position.getX(i), position.getY(i))
        uv.setXY(i, r, T.MathUtils.clamp((r - 0.328) / 0.401, 0, 1))
      }
      spurs[tier] = geo
    }
    fringe.geometry = spurs[tier]
    group.rotation.x = 0.19 * Math.sin(0.69 * t)
    group.rotation.z = 0.052 * Math.cos(0.83 * t)
    pupil.scale.y = 0.122 * (1 - 0.94 * Math.pow(0.5 + 0.5 * Math.cos(1.19 * t + 1.1), 65))
  }
}
