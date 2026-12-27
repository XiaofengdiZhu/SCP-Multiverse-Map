import * as T from '../vendor/three.module.js'

// Trace the black figures and chain against the atlas sky only.
export function courtRim(model, exterior) {
  const materials = new Set()
  model.traverse((obj) => {
    if (obj.isMesh && obj.material.name === 'Obsidian') materials.add(obj.material)
  })
  for (const mat of materials) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.exterior = exterior
      shader.fragmentShader =
        'uniform float exterior;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
        outgoingLight+=exterior*vec3(.32,.156,.045)*(.045+edge*edge*edge);
        #include <opaque_fragment>`,
        )
    }
  }
}

// Camera-centred celestial sphere. The black ocean stays level as the camera orbits.
export function courtSky(origin, scale) {
  const scene = new T.Scene()
  const clock = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(105, 40, 24),
    new T.ShaderMaterial({
      uniforms: { clock, sea: { value: origin.y - scale * 1.66 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
      fragmentShader: `
    uniform float clock,sea;
    varying vec3 ray;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float clouds(vec2 p){
      float f=0.;
      for(int i=0;i<4;i++){
        f+=noise(p)*exp2(-float(i)-1.);
        p=mat2(1.72,1.14,-1.14,1.72)*p;
      }
      return f;
    }
    void main(){
      vec3 v=normalize(ray);
      float longitude=atan(v.x,-v.z);
      float a=longitude/6.283185+.5;
      float h=abs(v.y);
      vec2 p=vec2(a*32.,h*5.6);
      float t=clock*.016;
      float dust=clouds(vec2(v.x*3.+v.z*2.+t,v.y*10.+v.z*4.));
      float sun=length(v-normalize(vec3(.63,.066,-1.)));
      vec3 gold=mix(vec3(.09,.022,.004),vec3(1.,.67,.15),clamp(.85-h*1.26+(dust-.5)*1.92,0.,1.));
      gold+=vec3(.5,.32,.1)*exp(-sun*5.);
      vec2 delta=abs(fract(p)-.2-.6*vec2(hash(floor(p)+23.),hash(floor(p)+12.)));
      float star=pow(sqrt(delta.x)+sqrt(delta.y*.68),2.);
      float r=pow(hash(floor(p)),4.)*.122+.012;
      gold*=1.-smoothstep(.02,.065,h)*(1.-smoothstep(r,r+.02,star))*.96;
      gold*=1.-.99*(1.-smoothstep(.098,.1,sun));
      gold+=vec3(.45,.28,.06)*(exp(-abs(sun-.111)*600.)+.35*exp(-abs(sun-.152)*900.));
      gold+=vec3(.38,.18,.04)*pow(max(0.,1.-h),14.);
      // Serrated distant campaniles form a continuous, layered horizon.
      for(int i=0;i<3;i++){
        float x=a*(190.+float(i)*66.);
        float b=hash(vec2(floor(x),float(i)));
        float u=abs(fract(x)-.5);
        float roof=(.012+.066*b*b*b+.042*max(0.,1.-u*3.5)*b)*(1.-.29*float(i));
        gold=mix(gold,vec3(.49,.19,.023)*(1.-.409*float(i)),1.-smoothstep(roof,roof+.003,h));
      }
      if(v.y<0.){
        vec2 w=cameraPosition.xz+v.xz*max(.06,cameraPosition.y-sea)/max(.0001,h);
        float waves=noise(w*vec2(2.,19.)+t*9.)+.43*noise(w*vec2(6.,37.)-t*6.);
        float streak=smoothstep(.94,1.38,waves)*smoothstep(.02,.18,h);
        float shine=exp(-abs(v.x-.49)*8.)*step(v.z,0.);
        gold=mix(vec3(.004,.002,.005)+vec3(.017,.005,.003)*waves,
          vec3(.83,.38,.065),clamp(.148*exp(-h*16.)+(.04+.87*shine)*streak,0.,1.));
      }
      gl_FragColor=vec4(gold,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  scene.add(sky, new T.HemisphereLight(0xffefd2, 0xbe5434, 1.11))
  const key = new T.DirectionalLight(0xffefd4, 1.96)
  key.position.set(-4, 7, 4)
  const rim = new T.DirectionalLight(0xffb943, 2.53)
  rim.position.set(3, 2, -4)
  scene.add(key, rim)
  return {
    scene,
    update(time) {
      clock.value = time
    },
  }
}

// Local coordinates stay attached to the city through LOD swaps and the sky fade.
export function courtFlock(root, exterior) {
  const clock = { value: 0 }
  const positions = [],
    seeds = []
  for (let i = 0; i < 12; i++) {
    const triangle = (...points) => {
      for (const point of points) {
        positions.push(...point)
        seeds.push(i)
      }
    }
    for (const s of [-1, 1]) {
      // Keel, nape, pointed bill and splayed tail.
      const wingRoot = [s * 0.093, 0.012, 0.02],
        back = [0, 0.112, 0.024],
        breast = [0, -0.076, 0.03]
      const head = [0, 0.105, 0.339],
        base = [0, 0, -0.35],
        cheek = [s * 0.079, 0.063, 0.277]
      triangle(wingRoot, back, base, wingRoot, base, breast)
      triangle(wingRoot, back, head, wingRoot, head, cheek, wingRoot, cheek, breast)
      triangle(cheek, head, [0, 0.043, 0.504], cheek, [0, 0.043, 0.504], breast)
      triangle([0, 0, -0.21], [s * 0.143, 0.017, -0.58], [0, 0.038, -0.61])
      const elbow = [s * 0.42, 0.141, 0.164],
        wrist = [s * 0.697, 0.094, 0.147]
      const joint = [s * 0.47, 0.078, -0.22]
      triangle(back, elbow, wingRoot, wingRoot, elbow, joint, wingRoot, joint, base)
      triangle(joint, elbow, wrist)
      for (let j = 0; j < 6; j++) {
        const f = j / 6
        triangle(
          wrist,
          [s * (1.05 - 0.39 * f * f), -0.039, -0.023 - 0.394 * f],
          [s * (0.96 - 0.58 * f), 0.034, -0.196 - 0.128 * f],
        )
        triangle(wrist, joint, [s * (0.96 - 0.58 * f), 0.034, -0.196 - 0.128 * f])
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 7.6, 0), 6.9)
  const flock = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { clock, exterior },
      side: T.DoubleSide,
      vertexShader: `
    attribute float seed;
    uniform float clock;
    varying float highlight;
    void main(){
      float a=seed*2.4+clock*(.32+.07*sin(seed*1.75));
      vec3 radial=vec3(cos(a),0.,sin(a));
      vec3 forward=vec3(-sin(a),0.,cos(a));
      float radius=4.4+1.08*sin(seed*4.3)+.37*sin(2.*a);
      vec3 p=radial*radius+vec3(0.,8.1+1.48*sin(seed*1.57)+.68*sin(2.*a+seed),0.);
      float phase=clock*(6.7+.44*cos(seed))+seed*4.5;
      float flap=sin(phase)*smoothstep(-.6,.52,sin(a*2.1+seed));
      float span=abs(position.x);
      float lift=position.y+flap*span*.63+.22*sin(phase-1.1)*max(span-.5,0.);
      float bank=.28+.12*cos(3.*a);
      vec2 wing=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*vec2(position.x*(1.-.19*flap*flap),lift);
      p+=(.275+.035*sin(seed))* (wing.x*radial+position.z*forward+vec3(0.,wing.y,0.));
      highlight=smoothstep(.38,1.,span)*.6+smoothstep(.03,.12,position.y)*.44;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `uniform float exterior;
      varying float highlight;
      void main(){
        gl_FragColor=vec4(vec3(.004,.002,.003)+vec3(.28,.14,.038)*highlight*(.047+.84*exterior),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  flock.name = 'Court flock'
  root.add(flock)
  return (time) => {
    clock.value = time
  }
}
