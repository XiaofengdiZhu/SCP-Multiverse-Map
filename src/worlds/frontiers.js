import * as T from '../../vendor/three.module.js'
import { levels, streamLevels } from '../lod.js'

export const frontiers = {
  'map-1497-1259': { asset: 'worm', node: 'Worm', size: [1.42, 1.18], direction: [-0.11, 0.15, 1] },
  'scp-5005': {
    asset: 'lamplight',
    node: 'Anglerfish',
    size: [1.24, 1.15],
    direction: [-0.37, -0.066, 1],
  },
}

// A single sprite texture is shared with the atlas lights. Motion follows the
// map clock, including pauses and the reduced motion setting.
function effects(root, map, worm) {
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: worm ? 0xe552ff : 0xffb44f,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const target = worm ? new T.Vector3(-0.208, 0.12, 0.18) : new T.Vector3(-0.132, 0.392, 0)
  halo.position.copy(target)
  halo.scale.setScalar(worm ? 0.31 : 0.42)
  const dust = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(3 * 164), 3)
  dust.setAttribute('position', points)
  const stream = new T.Points(
    dust,
    new T.PointsMaterial({
      color: worm ? 0xff96ff : 0xffefd3,
      size: 0.012 * root.scale.x,
      map,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  stream.frustumCulled = false
  root.add(stream, halo)
  const worlds = []
  const path = new T.Vector3(-0.33, 0.19, 0.265)
  if (worm) {
    const geometry = new T.IcosahedronGeometry(1, 2)
    const mat = new T.ShaderMaterial({
      vertexShader: `varying vec3 p,n;
        void main(){
          p=position; n=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec3 p,n;
        void main(){
          float rim=pow(1.-abs(normalize(n).z),2.);
          vec3 q=p*4.;
          float field=0.;
          for(int i=0;i<4;i++){
            field+=dot(sin(q),cos(q.zxy))/exp2(float(i));
            q=q.yzx*2.13+sin(q);
          }
          float stars=pow(max(0.,sin(q.x)*sin(q.y)*sin(q.z)),6.);
          vec3 col=vec3(.018,.009,.084)+vec3(.16,.42,.89)*smoothstep(-.2,1.8,field);
          col+=vec3(.59,.21,.5)*exp(-abs(field)*3.)+stars;
          gl_FragColor=vec4(col+vec3(.7,.82,1.)*rim,1.);
        }`,
    })
    for (let i = 0; i < 3; i++) {
      const orb = new T.Mesh(geometry, mat)
      worlds.push(orb)
      root.add(orb)
    }
  }
  return (t, tier) => {
    halo.material.opacity = 0.78 + 0.19 * Math.cos(t * 2.51)
    stream.visible = tier > 0
    for (const [i, orb] of worlds.entries()) {
      const u = 1 - ((t * 0.127 + i / 3) % 1)
      orb.position.copy(target).addScaledVector(path, u)
      orb.scale.setScalar(0.049 * Math.sin(Math.PI * u) ** 0.7)
      orb.rotation.y = t * 0.75 + i
    }
    if (!stream.visible) return
    for (let i = 0; i < points.count; i++) {
      const u = 1 - ((i * 0.618034 + t * (0.11 + 0.013 * (i % 6))) % 1)
      const a = i * 2.4 + t + 7 * u
      if (worm) {
        const r = 0.05 * u + 0.064 * u * u
        points.setXYZ(
          i,
          target.x + path.x * u + r * Math.sin(a),
          target.y + path.y * u + r * Math.cos(a),
          target.z + path.z * u + r * Math.sin(a),
        )
      } else {
        points.setXYZ(
          i,
          -0.058 + 0.28 * Math.sin(i * 51) + 0.025 * Math.cos(a),
          0.123 + 0.32 * u,
          0.144 * Math.cos(i * 37),
        )
      }
    }
    points.needsUpdate = true
  }
}

// The dead fish stays motionless. Break up the flank with overlapping scales,
// a pale belly and irregular patches around the gills, in model space.
function weatherSkin(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 flank;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nflank=position;')
    shader.fragmentShader =
      'varying vec3 flank;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uvScale=vec2(flank.x*52.-flank.y*13.,flank.y*71.+sin(flank.x*9.));
      float mottling=sin(flank.z*80.+sin(uvScale.x*2.))*sin(uvScale.y+cos(uvScale.x));
      vec2 cell=uvScale;
      cell.x+=.5*floor(cell.y);
      vec2 tile=fract(cell)-.5;
      float scaleEdge=smoothstep(.3,.49,length(tile*vec2(1.,.68)+vec2(.12,0.)));
      float detail=1.-smoothstep(.16,.52,length(fwidth(uvScale)));
      float scales=detail*(.5+.5*mottling)*smoothstep(.06,.16,abs(flank.z));
      diffuseColor.rgb*=.9+.27*mottling-.24*scaleEdge*scales;
      diffuseColor.rgb+=vec3(.13,.07,.11)*(1.-smoothstep(-.3,-.11,flank.y));
      diffuseColor.rgb+=vec3(.1,.04,.17)*scales*pow(1.-scaleEdge,4.);
    `,
      )
  }
}

export function landmark(scene, n, config, proxy, map) {
  const root = new T.Group()
  root.name = config.asset
  root.position.copy(n)
  root.scale.setScalar(n.scale)
  root.visible = false
  scene.add(root)
  const update = effects(root, map, config.asset === 'worm')
  const detail = levels(117, 204)
  const resolve = streamLevels(async (tier) => {
    const { GLTFLoader } = await import('../../vendor/GLTFLoader.js')
    const suffix = ['-far', '-mid', ''][tier]
    const url = new URL(`../../assets/${config.asset}${suffix}.glb`, import.meta.url)
    const { scene: model, animations } = await new GLTFLoader().loadAsync(url.href)
    if (!model.getObjectByName(config.node)) throw Error('Missing ' + config.node)
    if (tier > 0 && config.asset === 'lamplight')
      model.traverse((o) => {
        if (o.material?.name === 'Aubergine') weatherSkin(o.material)
      })
    const mixer = new T.AnimationMixer(model)
    for (const clip of animations) mixer.clipAction(clip).play()
    return { model, mixer, tier }
  })
  let current
  return (t, view) => {
    // Keep the existing batched miniature at overview scale and on network errors.
    const px = view.visible(root.position, n.scale * 0.84) ? view.pixels(root.position, n.scale) : 0
    const next = px >= (root.visible ? 59 : 68) && resolve(detail(px))
    proxy.hidden = root.visible = !!next
    if (!next) return
    if (current !== next) {
      if (current) root.remove(current.model)
      current = next
      root.add(next.model)
      root.userData.lod = next.tier
    }
    current.mixer.setTime(t)
    update(t, current.tier)
  }
}
