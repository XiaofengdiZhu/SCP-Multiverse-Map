import * as T from '../vendor/three.module.js'

// Each leaflet is a folded blade, attached at the centre of a twig. Interleave
// twigs so reducing the instance count thins the whole crown uniformly.
export function canopy(scene, tips, time) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -1, 0.39, 0, 0, 0.39, 0.14, 1, 0.39, 0, -0.68, 0.71, 0, 0, 0.71, 0.08, 0.68, 0.71, 0, 0,
        1, -0.13,
      ],
      3,
    ),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 6])
  let seed = 713
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Keep each LOD as a prefix of both batches. Changing the particle budget
  // only trims the falling batch, without re-seeding or thinning the branches.
  const attached = { starts: [], ends: [], counts: [] }
  const falling = { starts: [], ends: [], counts: [] }
  const layers = [8, 14, 24]
  const cutoff = Math.fround(0.966)
  const bounds = new T.Box3()
  for (let i = 0; i < layers.at(-1); i++) {
    for (const twig of tips) {
      const t = (i * 0.618034 + rand() * 0.08) % 1
      const k = (twig.length - 1) * t
      const j = Math.floor(k)
      const root = twig[j].c.clone().lerp(twig[j + 1].c, k - j)
      const a = i * 2.4 + root.x * 3 + rand() * 0.77
      const dir = twig[j + 1].c.clone().sub(twig[j].c).normalize()
      dir.multiplyScalar(0.85).add(new T.Vector3(Math.cos(a), rand() - 0.23, Math.sin(a)))
      dir.normalize().multiplyScalar(0.148 + 0.336 * rand())
      bounds.expandByPoint(root)
      const phase = rand()
      const tint = Math.fround(rand())
      const batch = tint > cutoff ? falling : attached
      batch.starts.push(root.x, root.y, root.z, phase)
      batch.ends.push(dir.x, dir.y, dir.z, tint)
    }
    if (layers.includes(i + 1)) {
      for (const batch of [attached, falling]) batch.counts.push(batch.starts.length / 4)
    }
  }
  // Instanced offsets and wind aren't reflected in the base blade bounds.
  bounds.min.y -= 3.4
  geometry.boundingSphere = bounds.expandByScalar(1.3).getBoundingSphere(new T.Sphere())
  const size = { value: 1 }
  const material = new T.ShaderMaterial({
    uniforms: { t: time, scale: size },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      attribute vec4 stem,blade;
      uniform float t,scale;
      varying vec2 f;
      varying vec4 color;
      void main() {
        f=position.xy;
        vec3 pos=stem.xyz;
        float phase=stem.w*6.283185;
        float wind=sin(t*1.2+pos.x*1.35+pos.z+phase*.34);
        float fall=0.,fade=1.;
        if (blade.w>${cutoff}) {
          fall=fract(stem.w+t*(.113+.052*blade.x));
          fade=1.-smoothstep(.52,1.,fall);
          pos+=fall*vec3(.79*sin(t+phase),-3.25,.75*cos(t*.94+phase));
        }
        vec3 axis=normalize(blade.xyz);
        vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
        float turn=phase+.62*wind+fall*14.;
        right=cos(turn)*right+sin(turn)*cross(right,axis);
        vec3 fold=cross(axis,right);
        float len=length(blade.xyz)*scale;
        pos+=len*(f.x*right*.215+f.y*axis+fold*(position.z+wind*f.y*f.y*.33));
        float light=.5+.5*dot(fold,normalize(vec3(-.45,.74,.35)));
        float wave=.5+.5*sin(t*.81-pos.y*1.45+pos.z*.75+stem.w*2.);
        // Light travels along each spray, with deep blue shade below and
        // turquoise highlights along the windward edges of the crown.
        float sky=smoothstep(8.,19.,stem.y);
        float pulse=.5+.5*sin(pos.x*1.35+pos.z*.93+pos.y*.61-t*.56);
        float shine=light*light*(.24+.76*wave);
        vec3 indigo=vec3(.003,.018,.14);
        vec3 tint=mix(indigo,vec3(.012,.25,.86),.09+.39*sky+.36*pulse);
        tint+=vec3(.10,.75,.61)*shine;
        tint+=vec3(.36,.95,.94)*smoothstep(.83,1.,blade.w)*(.18+.82*wave);
        color=vec4(tint,(.61+.23*wave)*fade);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader: `
      varying vec2 f;
      varying vec4 color;
      void main() {
        float ridge=1.-smoothstep(.01,.075,abs(f.x));
        float vein=pow(.5+.5*cos((f.y-abs(f.x)*.12)*49.),14.);
        float fine=1.-smoothstep(.02,.085,fwidth(f.y));
        vec3 glow=vec3(.19,.66,.94)*((ridge+.31*vein)*fine+.2*pow(f.y,5.));
        gl_FragColor=vec4(color.rgb*(.71+.29*f.y+.11*sign(f.x))+glow,color.a);
        #include <colorspace_fragment>
      }`,
  })
  function batchMesh(name, instances, { starts, ends }) {
    instances.setAttribute('stem', new T.InstancedBufferAttribute(new Float32Array(starts), 4))
    instances.setAttribute('blade', new T.InstancedBufferAttribute(new Float32Array(ends), 4))
    const mesh = new T.Mesh(instances, material)
    mesh.name = name
    mesh.renderOrder = -3
    scene.add(mesh)
    return mesh
  }
  const drift = batchMesh('Falling leaves', geometry.clone(), falling)
  const leaves = batchMesh('Tree canopy', geometry, attached)
  const fixedCounts = attached.counts
  const dropCounts = falling.counts
  return (tier, view) => {
    leaves.visible = drift.visible = view.visibleBox?.(bounds) ?? true
    leaves.geometry.instanceCount = fixedCounts[tier]
    drift.geometry.instanceCount = Math.round(dropCounts[tier] * (view.particleRatio ?? 1))
    size.value = [1.62, 1.27, 1][tier]
  }
}
