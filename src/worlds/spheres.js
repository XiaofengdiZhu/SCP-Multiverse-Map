import * as T from '../../vendor/three.module.js'
import { levels } from '../lod.js'

// The circles in the drawing are timeline symbols. Their colour, contour
// lines and orbital notches encode identity, not geography or habitability.
export function spheres(scene, records) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 p, tint, normalV, eye;
      varying float phase;
      void main(){
        tint=instanceColor;
        p=position;
        phase=dot(instanceMatrix[3].xyz,vec3(2.87,4.17,1.72));
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        eye=-v.xyz;
        normalV=normalMatrix*normal;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 p,tint,normalV,eye;
      varying float phase;
      float field(vec3 q){
        float v=0.;
        for(int i=0;i<4;i++){
          v+=dot(sin(q),cos(q.zxy))*.29/exp2(float(i));
          q=q.yzx*2.07+vec3(1.73,2.7,.2);
        }
        return v;
      }
      void main(){
        vec3 n=normalize(normalV);
        float rim=pow(1.-clamp(dot(n,normalize(eye)),0.,1.),2.6);
        float sun=clamp(dot(n,normalize(vec3(-.65,.6,.54))),0.,1.);
        float a=time*.043+phase;
        vec3 q=p;
        q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
        float f=field(q*3.+sin(phase)*8.);
        float land=smoothstep(-.04,.02,f);
        float coast=1.-smoothstep(.0,.029,abs(f));
        float band=1.-smoothstep(.01,.08,abs(fract(f*6.)-.5));
        vec3 c=mix(tint*.21,tint*(.9+f),land)*(.19+sun);
        c+=tint*(coast*.63+band*.125)+vec3(.035,.055,.09)*sun;
        c+=rim*(vec3(.27,.42,.63)+tint*.85);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const tiers = [
    new T.IcosahedronGeometry(1),
    new T.IcosahedronGeometry(1, 2),
    new T.SphereGeometry(1, 36, 24),
  ].map((g, i) => {
    const m = new T.InstancedMesh(g, material, records.length)
    m.name = 'Timelines ' + i
    m.count = 0
    m.visible = false
    m.frustumCulled = false
    scene.add(m)
    return m
  })
  const data = records.map(({ n, color }) => {
    const center = new T.Vector3(n.x, n.y, n.z)
    const matrix = new T.Matrix4().makeScale(...Array(3).fill(n.scale * 0.3)).setPosition(center)
    return { center, matrix, tint: new T.Color(color), size: n.scale, detail: levels(13, 74), tier: -1 }
  })
  return (t, view) => {
    material.uniforms.time.value = t
    let changed = false
    for (const row of data) {
      const tier = view.visible(row.center, row.size * 0.4)
        ? row.detail(view.pixels(row.center, row.size))
        : -1
      if (tier !== row.tier) changed = true
      row.tier = tier
    }
    if (!changed) return
    for (const m of tiers) m.count = 0
    for (const row of data)
      if (row.tier >= 0) {
        const m = tiers[row.tier],
          i = m.count++
        m.setMatrixAt(i, row.matrix)
        m.setColorAt(i, row.tint)
      }
    for (const m of tiers) {
      m.visible = !!m.count
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
  }
}
