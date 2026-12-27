import * as T from '../vendor/three.module.js'

// The sea uses two overlapping wave trains. Fine capillary waves live only
// in the normal, attenuated with screen footprint to protect the horizon.
export function tarMaterial(uniforms, pale = false) {
  return new T.ShaderMaterial({
    uniforms,
    defines: pale ? { PALE: 1 } : {},
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    vertexShader: `
      uniform float time;
      attribute vec2 flow;
      varying vec3 world, outward;
      varying float isSea;
      void main(){
        vec3 p=position;
        outward=normal;
        isSea=1.-step(-.5,flow.x);
        if(flow.x<0.){
          vec2 q=p.xz-vec2(3.55,4.15);
          float r=length(q);
          vec3 waves=vec3(p.x+2.*p.z+.51*time,3.5*p.x-p.z+.81*time,7.*r+1.1*time);
          float wake=.082/(1.+.12*r*r);
          vec2 slope=.072*cos(waves.x)*vec2(1.,2.)-.033*sin(waves.y)*vec2(3.5,-1.);
          slope+=wake*7.*cos(waves.z)*q/max(.01,r);
          p.y+=.072*sin(waves.x)+.033*cos(waves.y)+wake*sin(waves.z);
          outward=vec3(-slope.x,1.,-slope.y);
        }else if(flow.x>1.){
          p.y+=.18*sin(time*.94+flow.y);
          p.xz+=.045*vec2(cos(time+flow.y),sin(time+flow.y));
        }else{
          float bend=sin(flow.x*3.14159265);
          p.xz+=.082*bend*vec2(cos(p.y+time*.72+flow.y),sin(p.y*2.+time*.41+p.x));
          p+=.027*normal*bend*sin(p.y*9.-time*2.8+flow.y);
        }
        world=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 source;
      varying vec3 world, outward;
      varying float isSea;
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec2 p=world.xz+vec2(.32,.61)*world.y;
        float t=time*.41;
        float distanceXZ=length(world.xz);
        float cover=1.-smoothstep(18.,65.,distanceXZ);
        if(cover<.001) discard;
        float detail=1.-smoothstep(.04,.19,length(fwidth(p)));
        vec2 drift=vec2(sin(p.x*3.8+p.y*2.1-t),cos(p.y*5.6-p.x+t));
        vec2 warp=p+drift*.12;
        vec2 ripple=drift+.41*cos(warp.yx*10.2+sin(p*6.+t)-t);
        ripple+=detail*.25*sin(warp*21.+cos(p.yx*9.-t)+t);
        vec3 n=normalize(outward+vec3(ripple.x,.02,ripple.y)*mix(.061,.138,isSea));
        if(dot(n,v)<0.) n=-n;
        vec3 r=reflect(-v,n);
        float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float strip=pow(max(0.,1.-abs(r.y-.39)),14.);
        vec3 toKing=source-world;
        float pool=1.-smoothstep(.7,5.8,length(toKing.xz));
        #ifdef PALE
          float line=sin(world.y*6.-time*1.7+warp.x*4.+ripple.x);
          vec3 c=mix(vec3(.17,.27,.45),vec3(.96,.97,.91),.55+.38*line);
          c+=.24*strip+.32*fresnel;
          c*=.55+.45*smoothstep(-11.,-10.3,world.y);
          // The long white stream picks up light from the seven embers.
          float amber=smoothstep(-7.32,-6.28,world.y);
          c=mix(c,vec3(1.,.32+.14*line,.045),amber);
        #else
          vec3 c=vec3(.009,.01,.021)+vec3(.083,.128,.195)*fresnel;
          c+=vec3(.35,.51,.69)*strip*(.21+.79*fresnel);
          c+=vec3(.56,.74,.92)*pow(max(0.,dot(r,vec3(.724,.41,-.554))),56.);
          // The three broad reflections represent ice-blue boughs, white
          // wreckage and scarlet roots, all distorted by the moving film.
          vec3 trunk=normalize(vec3(0.,-4.,0.)-world);
          c+=vec3(.05,.35,.68)*pow(max(dot(trunk,r),0.),19.);
          vec3 relic=vec3(world.x*.83,-10.64,world.z*.83)-world;
          c+=vec3(.37,.41,.51)*pow(max(dot(r,normalize(relic)),0.),13.)*
            (1.-smoothstep(0.,4.,abs(distanceXZ-5.4)));
          float reflection=pow(max(dot(normalize(toKing),r),0.),10.);
          c+=pool*vec3(.85,.004,.008)*(.048+.66*reflection+.17*fresnel);
          float film=warp.x*4.+warp.y*2.+ripple.x+3.*r.y-.6*t;
          vec3 oil=.5+.5*cos(film+vec3(1.,3.,5.));
          c+=oil*(.026+.065*strip)*detail;
          if(isSea<.5){
            float current=sin(world.y*13.-time*3.+warp.x*5.);
            c+=vec3(.15,.18,.27)*(.27+fresnel)*pow(.5+.5*current,8.);
            c+=mix(vec3(.12,.22,.4),vec3(.64,.022,.012),pool)*fresnel;
          }
        #endif
        gl_FragColor=vec4(mix(vec3(.015,.025,.056),c,1.-smoothstep(12.,50.,distanceXZ)),cover);
      }`,
  })
}

export function relics(uniforms, rand) {
  const glass = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
      uniform float time;
      attribute vec2 lightSeed;
      varying vec2 light;
      varying vec3 world;
      void main(){
        light=lightSeed;
        world=(modelMatrix*vec4(position,1.)).xyz;
        world.y+=.055*sin(time*.31+light.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 source;
      varying vec3 world;
      varying vec2 light;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec3 view=normalize(cameraPosition-world);
        float edge=pow(1.-clamp(dot(view,n),0.,1.),2.);
        float radius=length(world.xz);
        float tide=radius*16.+light.y-.38*time;
        float arc=pow(.5+.5*cos(tide+sin(world.x*4.+light.y)),11.);
        float crossing=pow(.5+.5*cos(12.*world.x+4.*world.z+light.y),14.);
        float scar=1.-smoothstep(1.2,5.35,length(world.xz-source.xz));
        float lightness=.52+.25*n.y+.15*sin(light.y)+.19*edge;
        vec3 surface=mix(vec3(.55,.81,.97),vec3(.99,.89,.74),light.x*.64);
        vec3 c=surface*light.x*lightness;
        c+=vec3(.28,.41,.56)*(.22*edge+arc+.55*crossing)*light.x;
        c+=vec3(.54,.68,.84)*smoothstep(.98,1.2,light.x);
        c=mix(c,vec3(1.,.072,.041)*c.r,scar*.74);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const inversion = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 local, eye, N;
      void main(){
        local=position;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 local, eye, N;
      void main(){
        float f=1.-clamp(dot(normalize(eye),normalize(N)),0.,1.);
        vec3 p=normalize(local);
        float bend=sin(p.x*8.+p.y*6.+time*.4);
        float veil=sin(p.z*12.+time*.34+2.*bend);
        float hoop=pow(.5+.5*cos(p.y*36.+time*.3+p.z*8.+veil),26.);
        float net=pow(.5+.5*cos(p.x*25.+p.z*7.+2.*bend-time*.45),20.);
        vec3 c=mix(vec3(.007,.009,.019),vec3(.13,.16,.28),f);
        c+=vec3(.55,.76,.98)*(hoop+.8*net)*(.06+f);
        c+=vec3(.94,.96,1.)*smoothstep(.5,.96,f);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const xyz = [],
    seeds = []
  for (let i = 0; i < 1650; i++) {
    const a = rand() * Math.PI * 2,
      r = 3.45 + rand() * 3.61
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    const gap = 1 - T.MathUtils.smoothstep(Math.hypot(x + 0.9, z - 4.9), 1.25, 3.1)
    xyz.push(x, 0.26 * Math.sin(a * 3) + rand() ** 3 * 0.82 - 0.25 - gap, z)
    seeds.push(rand() * 6.28, rand() ** 4)
  }
  const motes = new T.BufferGeometry()
  motes.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  motes.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  const starlight = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      attribute vec2 seed;
      varying float shine;
      void main(){
        vec3 p=position;
        shine=.56+.41*sin(seed.x+time*.85);
        p.y+=.15*sin(time*.38+seed.x);
        p.xz+=vec2(-p.z,p.x)*(.026*cos(seed.x+time*.23));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((13.+seed.y*52.)/max(.1,-mv.z),1.,18.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float shine;
      void main(){
        float l=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.72,.87,1.,l*l*shine);
      }`,
  })
  return { glass, inversion, dust: new T.Points(motes, starlight) }
}
