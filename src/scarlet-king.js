import * as T from '../vendor/three.module.js'
import { scarlet } from './regions.js'
import { levels, streamLevels } from './lod.js'

const assets = ['-far', '-mid', ''].map(
  (suffix) => new URL(`../assets/scarlet-king${suffix}.glb`, import.meta.url),
)

// Coal-black skin, narrow hot rim and fine branching mineral veins.
function finish(material, clock) {
  material.side = T.DoubleSide
  material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasTime = clock
    shader.vertexShader =
      'varying vec3 shell;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    shell = position;
    `,
      )
    shader.fragmentShader =
      'varying vec3 shell; uniform float atlasTime;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.65);
    vec3 p=shell*24.;
    float strata=sin(p.y+4.*sin(p.x*.48+p.z*.71)+sin(p.z*2.5)+.47*sin(p.y*4.));
    float cracks=smoothstep(.974,1.,strata);
    float pulse=.52+.48*sin(2.2*atlasTime+3.*shell.y+shell.x);
    float scarlet=max(0.,dot(normal,normalize(vec3(.84,-.2,.28))));
    outgoingLight*=.83+.1*strata;
    outgoingLight+=vec3(.95,.014,.019)*(.055+.025*pulse)*scarlet;
    outgoingLight+=rim*vec3(.68,.024,.01)*(.82+.14*pulse);
    outgoingLight+=vec3(.46,.009,.007)*cracks*(.06+.17*pulse)*max(.04,1.-diffuseColor.r);
    #include <opaque_fragment>
    `,
      )
  }
}

export function scarletKing(scene, proxy, glow) {
  const root = new T.Group()
  root.name = 'Scarlet King'
  root.position.copy(proxy.position)
  root.visible = false
  scene.add(root)
  root.scale.setScalar(scarlet.scale)
  // Layered plumes follow the lower body and billow up behind the horns.
  const clock = { value: 0 }
  const mist = new T.Mesh(
    new T.PlaneGeometry(8.8, 8.8),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { clock },
      vertexShader: `varying vec2 v;
    void main(){ v=(uv-.5)*8.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v;
    uniform float clock;
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec2 p=v*vec2(.92,.63);
      p.y-=clock*.32;
      #ifdef FAR
      float t=.5+.66*noise(p*2.);
      #else
      float g=noise(p*1.4)+.5*noise(p*2.9-vec2(clock*.17,0.));
      float t=noise(p*3.+g)+.46*noise(p*7.-g)+.24*noise(15.*p+g);
      #endif
      float d=length((v+vec2(0.,.59))*vec2(1.,.87));
      float strength=1.-smoothstep(1.54,4.12,d+.75*(1.-t));
      float wisps=pow(max(0.,1.-abs(t-.87)),6.);
      vec3 c=mix(vec3(.017,.0004,.007),vec3(.59,.007,.009),smoothstep(.43,1.53,t));
      c+=vec3(.13,.007,.003)*wisps;
      float alpha=strength*clamp(.28+.64*t,0.,.95);
      alpha*=1.-smoothstep(3.15,4.36,max(abs(v.x),abs(v.y)));
      gl_FragColor=vec4(c,alpha);
      #include <colorspace_fragment>
    }`,
    }),
  )
  mist.position.set(0, 0, -0.88)
  mist.renderOrder = -1
  root.add(mist)
  const embers = new T.BufferGeometry()
  const seeds = Array.from({ length: 240 }, (_, i) => [
    i * 2.39996,
    Math.sqrt(((i * 73) % 241) / 241) * 2.48,
    ((i * 13) % 239) / 239,
  ])
  const coords = new T.BufferAttribute(new Float32Array(seeds.length * 3), 3)
  embers.setAttribute('position', coords)
  embers.boundingSphere = new T.Sphere(new T.Vector3(), 4.6)
  const ash = new T.Points(
    embers,
    new T.PointsMaterial({
      map: glow,
      size: 0.088,
      color: 0xff6127,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  root.add(ash)
  function flare(x, y, z, size, opacity, color = 0xff1424) {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    obj.position.set(x, y, z)
    obj.scale.setScalar(size)
    root.add(obj)
    return obj
  }
  for (const [x, y] of [
    [-0.294, 0.038],
    [0.294, 0.038],
    [-0.263, -0.253],
    [0.263, -0.253],
    [-0.213, -0.542],
    [0.213, -0.542],
    [0, -0.812],
  ])
    flare(x, y, 0.44, 0.52, 0.39, 0xff1606)
  const aura = flare(0, 1.78, 0.08, 1.24, 0.77)
  const fullMist = mist.material
  const distantMist = fullMist.clone()
  distantMist.defines = { FAR: 1 }
  const detail = levels(300, 480)
  let active,
    previous = -1
  const resolve = streamLevels(async (tier) => {
    const { GLTFLoader } = await import('../vendor/GLTFLoader.js')
    const { scene: model, animations } = await new GLTFLoader().loadAsync(assets[tier].href)
    const materials = new Set()
    model.traverse((obj) => {
      if (obj.isMesh) materials.add(obj.material)
    })
    for (const material of materials) {
      if (material.name.startsWith('Court /')) {
        material.side = T.DoubleSide
        continue
      }
      if (tier === 2) finish(material, clock)
      else {
        material.side = T.DoubleSide
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `float edge = 1.-max(0.,dot(normal,normalize(vViewPosition)));
             outgoingLight += vec3(.32,.012,.006)*edge*edge*edge;
             #include <opaque_fragment>`,
          )
        }
      }
    }
    const mixer = animations.length ? new T.AnimationMixer(model) : null
    for (const clip of animations) mixer.clipAction(clip).play()
    return { model, mixer, tier }
  })
  return (t, view, selected) => {
    if (!view.visible(proxy.position, 5.5)) {
      proxy.visible = root.visible = false
      return
    }
    // Portrait detail cards leave few pixels for the subject, even at focus.
    const span = 7
    const focusPixels =
      selected === 'king' || Object.hasOwn(scarlet.shots, selected)
        ? (span * 2000) / view.distance(proxy.position)
        : 0
    const target = detail(Math.max(focusPixels, view.pixels(proxy.position, span)))
    const next = resolve(target)
    proxy.visible = !next
    root.visible = !!next
    if (!next) return
    if (active !== next) {
      if (active) root.remove(active.model)
      active = next
      root.add(active.model)
      root.userData.lod = active.tier
      mist.material = active.tier === 0 ? distantMist : fullMist
      ash.visible = active.tier === 2
      previous = -1
    }
    if (previous === t || (active.tier === 0 && previous !== -1)) return
    previous = t
    active.mixer?.setTime(t)
    root.position.y = proxy.position.y + (active.tier ? 0.038 * Math.sin(t * 0.84) : 0)
    clock.value = t
    aura.material.opacity = 0.67 + 0.17 * Math.sin(t * 2.7)
    if (!ash.visible) return
    seeds.forEach(([a, r, h], i) => {
      const f = (h + t * (0.057 + 0.004 * (i % 16))) % 1
      coords.setXYZ(
        i,
        Math.sin(a) * r + 0.09 * Math.sin(10 * f + a),
        f * 7.19 - 3.61,
        0.65 * Math.cos(a) * r,
      )
    })
    coords.needsUpdate = true
  }
}
