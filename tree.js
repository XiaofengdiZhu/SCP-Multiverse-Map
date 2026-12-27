import { grid, meshLevels, levels } from './src/lod.js'
import { canopy } from './src/tree-canopy.js'
import * as THREE from './vendor/three.module.js';

// A swept, fluted trunk. Each path specifies x, y, z and local radius.
// Branches share a single indexed mesh. The grain follows each path's frame.
export function tree(scene, king, courtOrigin) {
  let seed = 22951;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const V = THREE.Vector3, tau = Math.PI*2;
  const strips = [], tips = []
  const verts = [], uvs = [], index = [], sparks = [], dust = [];
  const time = {value:0};
  function point(p, size, brightness) {
    sparks.push(p.x,p.y,p.z);
    dust.push(size, brightness);
  }
  function limb(path, steps, sides, level=0) {
    strips.push([verts.length/3,steps,sides])
    const curve = new THREE.CatmullRomCurve3(path.map(([x,y,z])=>new V(x,y,z)));
    curve.arcLengthDivisions = steps*2;
    const length = curve.getLength();
    const frames = curve.computeFrenetFrames(steps,false);
    const phase = rand()*tau;
    const rings = [];
    const bands = sides>=32 ? 12 : (sides>=16 ? 6 : 3);
    for (let i=0; i<=steps; i++) {
      const p = i/steps;
      const t = curve.getUtoTmapping(p);
      const k = t*(path.length-1), j = Math.min(Math.floor(k),path.length-2);
      const radius = THREE.MathUtils.lerp(path[j][3],path[j+1][3],k-j);
      const c = curve.getPoint(t);
      rings.push({c,radius});
      const d = length*p;
      const twist = d*.23+Math.sin(d*1.22+phase)*.13+phase;
      for(let s=0;s<=sides;s++){
        const a = tau*s/sides;
        const b = a+twist;
        const r = radius*(1+.072*Math.sin(b*4+d*.41)+.046*Math.sin(b*9+d*.2)+.027*Math.sin(b*17));
        const pt = c.clone().addScaledVector(frames.normals[i],Math.cos(a)*r)
          .addScaledVector(frames.binormals[i],Math.sin(a)*r);
        const id=verts.length/3;
        verts.push(pt.x,pt.y,pt.z);
        uvs.push((a+twist)*bands/tau, d+phase*10);
        if(i&&s) {
          const prev=id-sides-1;
          index.push(prev-1,prev,id,prev-1,id,id-1);
        }
        if(level===0 && s%6===0 && i%2===0)
          point(pt,.5+radius*.9,.045);
      }
    }
    return rings;
  }
  const spine = limb([
    [0,-7.4,-.35,.05],[0,-6.6,-.28,1.68],[-.15,-5.5,-.08,1.72],
    [-.11,-4,0,1.34],[.12,-2,.02,1.24],[0,.25,0,1.32],[-.16,2.2,0,1.43],
    [-.07,4.15,0,1.59],[.3,5.8,0,1.42],[1.6,7.48,-.3,1.03],
    [3.14,8.93,-.48,.7],[4.35,10.36,-.6,.38],[4.78,11.7,-.4,.14],[5.9,12.75,-.5,.002]
  ],164,80);
  const crowns=[spine];
  function crown(...path) { crowns.push(limb(path,72,32)); }
  crown([0,3.3,.03,1],[-.91,5.56,.16,1.14],[-2.43,7.54,.2,.84],[-3.46,8.73,.6,.57],[-4.41,10.7,.8,.33],[-5.95,12.05,.4,.008]);
  crown([-.32,4.42,-.16,.78],[.54,6.66,-.57,.91],[1.29,8.28,-1,.62],[1.94,10.36,-1.4,.39],[1.78,11.74,-1.5,.24],[2.82,13.32,-1.75,.002]);
  crown([-1.43,6.34,.07,.64],[-1.97,8.49,-.22,.48],[-2.61,10.3,-.67,.22],[-2.33,11.7,-.58,.007]);
  crown([-2.23,7.35,.22,.49],[-3.78,8.02,.28,.34],[-5.3,8.76,-.42,.19],[-6.33,9.61,-.48,.004]);
  crown([0,4.6,.14,.57],[-1.14,6.71,.98,.47],[-1.73,8.62,1.21,.31],[-1.18,10.94,1.08,.24],[-.26,11.86,.95,.18],[.72,11.61,.85,.14],[.78,10.77,.78,.1],[.21,10.57,.79,.07],[.12,10.97,.81,.03],[.36,11,.9,.003]);
  crown([.15,4.79,0,.85],[2.24,6.62,.46,.63],[3.57,7.14,1.1,.38],[4.78,8.78,1.72,.2],[6.41,9.94,1.97,.002]);
  crown([0,4,-.25,.65],[-1.82,5.4,-1.9,.45],[-3.7,6.62,-3.34,.27],[-4.1,9.2,-4.1,.002]);
  crown([0,4.2,-.2,.56],[.83,6.3,-2.1,.51],[3.25,7.5,-3.24,.32],[4.22,9.9,-4.04,.002]);
  crown([0,1,0,.69],[1.19,2,-.1,.53],[2.36,2.53,0,.38],[3.31,2.73,.18,.26],[4.26,3.16,.34,.003]);
  limb([[0,-3.95,0,.68],[1.15,-2.26,.08,.63],[2.38,-1.46,.14,.35],[4.6,-1.17,.05,.18],[6.24,-.85,.18,.007]],48,30);
  // The terminal bough wraps the basalt underside up to the stairs at Alagadda.
  const {x:cx,y:cy,z:cz}=courtOrigin
  const tip=(x,y,z,r)=>[cx+x,cy+y,cz+z,r]
  limb([[0,-5.61,0,.74],[-1.53,-5.19,.16,.56],[-2.68,-4.02,.52,.35],
    tip(.69,-.93,.29,.28),tip(.34,-.48,.22,.29),tip(.02,-.25,.09,.24),tip(-.32,-.12,-.14,.09)],56,30)
  for(const sign of [-1,1]) {
    limb([tip(.64,-.93,.27,.21),tip(.46,-.58,.43*sign+.18,.18),
      tip(.1,-.33,.81*sign,.129),tip(-.41,-.21,.77*sign,.09),tip(-.78,-.09,.45*sign,.017)],30,14,1)
  }
  limb([tip(.56,-.67,.37,.146),tip(.33,-.41,.86,.126),tip(.05,-.22,1.21,.105),
    tip(.012,-.079,1.38,.099),tip(0,.004,1.39,.031)],28,14,1)
  limb([[0,1.31,.42,.42],[-1.02,1.57,.94,.23],[-2.29,1.15,1.11,.11],[-2.54,.48,1.21,.01]],32,18);

  // Free-growing lateral shoots and a field of luminous spores near the tips.
  function shoot(start, direction, len, width, depth, root=false) {
    const side = new V(rand()-.5,rand()-.5,rand()-.5).normalize();
    const path=[ [...start.toArray(),width] ];
    const axis = direction.clone();
    let p=start.clone();
    for(let i=1;i<=4;i++){
      axis.addScaledVector(side,.55*Math.sin(i*1.83)).normalize();
      p = p.clone().addScaledVector(axis,len/4);
      path.push([...p.toArray(),width*(1.02-i*.25)]);
    }
    const rings = limb(path,depth?14:7,depth?8:5,1);
    if(depth) {
      for(const sign of [-1,1]){
        const fork = new V(sign*(.28+rand()*.51),root?-.4:.5,rand()-.5);
        shoot(rings[sign<0?6:10].c,axis.clone().multiplyScalar(.4).add(fork).normalize(),
          len*(.38+rand()*.47),width*.47,depth-1,root);
      }
    } else if(!root) {
      // Frame Dreams, leave a clear window above the Serpent's head and keep
      // the small lateral world at the right of the trunk free of foliage.
      if (p.y>7 && (p.y<9.3 || p.y>12.6 || Math.abs(p.x) > 1.65)) tips.push(rings)
      for(let n=0;n<24;n++){
        const loc = p.clone().addScaledVector(new V(rand()-.5,rand()-.5,rand()-.5),rand()*1.46);
        point(loc, .026+rand()**4*.17,.32+rand()*.69);
        if(n%6===0) point(loc,1.18,.038);
      }
    }
  }
  crowns.forEach((branch,i)=>{
    for(let n=0;n<(i===5?4:10);n++){
      const fraction = (i===0?.76:i===5?.16:.29)+n*(i===0?.021:i===5?.085:.068);
      const {c,radius}=branch[Math.floor(fraction*branch.length)];
      const a=n*2.4+i;
      const axis=new V(Math.cos(a),.2+rand()*1.5,Math.sin(a)).normalize();
      shoot(c,axis,(.9+rand()*1.8)*(i===9?.52:1),Math.min(.14,radius*.42),2);
    }
  });
  // Two buttresses form a vault over the King, then curl back towards his shroud.
  // Keep the front shoots low, clear of his face, sword and outstretched hand.
  const vault = side => [
    [0,-3.83,0,.62],
    [side*.74,-5.06,.94,.76],
    [side*1.91,-5.94,1.38,.58],
    [side*2.59+.11,-6.98+.19*side,king.z-.46,.48],
    [side*2.55,-8.32+.14*side,king.z+.17,.38],
    [side*1.84,-9.32+.22*side,king.z+.41+.21*side,.29],
    [side*.93,-9.96+.23*side,king.z+.21+.36*side,.16],
    [side*.47,-10.42+.09*side,king.z-.51+.29*side,.012]
  ]
  for(let i=0;i<15;i++) {
    // Route the front-left root behind the Daevite palace.
    const a = i*tau/15 + (i===5 ? .32 : 0);
    const x=Math.cos(a), z=Math.sin(a);
    const reach=5.15+rand()*3;
    const y=-8-rand()*1.25;
    const base = Math.abs(x)>.9?1:.54+rand()*.33;
    const inner = i===3 || i===4
    const root = limb(inner ? vault(i===3?1:-1) : [
      [0,-3.16-rand(),0,.71*base],[x,-5.21,z,base],
      [2.06*x,-6.25-rand()*.61,2.07*z,.87*base],
      [3.5*x,y+.87,3.5*z+x,.67*base],[5*x,y+.38,5*z,.38*base],
      [x*reach,y-1.12,z*reach+x,.016]
    ],45,24);
    for(let j=0;j<6;j++){
      const {c,radius}=root[16+j*5];
      const growth = new V(x+rand()-.5,-rand()-.32,z+rand()-.5)
      if(inner) {
        growth.x=(i===3?1:-1)*(.3+Math.abs(growth.x))
        growth.z*=.44
      }
      shoot(c,growth.normalize(),(1.1+rand()*1.56)*(inner ? .72 : 1),radius*.39,1,true);
    }
  }
  // Smaller roots entwine the lower silhouette at staggered depths.
  for (const side of [-1,1]) {
    const z=king.z
    limb([
      [side*2.55,-8.25,z+.19,.19],[side*2.29,-8.98,z+.58,.135],
      [side*1.45,-9.46+.21*side,z+.79,.084],[side*.99,-9.72+.3*side,z+.62,.05],
      [side*.38,-9.73+.27*side,z+.41,.005]
    ],30,12,1)
    limb([
      [side*2.22,-8.99,z+.31,.17],[side*2.04,-9.64,z+.61,.134],
      [side*1.47,-10.02,z+1.22,.086],[side*1.26,-10.5,z+1.3,.005]
    ],24,12,1)
  }
  // Drooping sprays break up the upright twigs. Append after all structural
  // work so additional growth never shifts the root or court random stream.
  const terminal = tips.length
  for (let i=0; i<terminal; i+=3) {
    const twig = tips[i]
    const start = twig[twig.length-1].c
    if (start.y<8.45 || Math.abs(start.x)<2.25) continue
    const sign = Math.sign(start.x)
    const len = .51+rand()*1.09
    const depth = (rand()-.5)*.65
    const spray = limb([
      [...start.toArray(),.023],
      [start.x+.24*sign,start.y-.08,start.z+depth*.46,.02],
      [start.x+.43*sign,start.y-len*.52,start.z+depth,.013],
      [start.x+.61*sign,start.y-len,start.z+depth*.87,.001]
    ],8,5,1)
    tips.push(spray)
    point(spray[4].c,2.18,.12)
  }
  // Supporting boughs for the five fixed placements in src/worlds/index.js.
  // Hang the two stations from their actual cable ends, not the camera pins.
  limb([[-.62,-2.44,.28,.32],[-1.14,-2.06,.58,.17],[-1.45,-1.92,.91,.082],
    [-1.74,-1.899,1.1,.048],[-1.892,-1.921,1.14,.003]],24,12,1)
  limb([[-1.48,-5.26,.19,.28],[-2.09,-5.68,.6,.167],[-2.75,-5.96,1.17,.09],
    [-3.22,-6.043,1.48,.052],[-3.5,-5.998,1.63,.004]],28,14,1)
  // The bear leans out over a ledge. The other two platforms curve under
  // the blue warehouse and the red castle between turns of the Serpent.
  limb([[.55,-4.32,.59,.33],[1.15,-4.25,.97,.21],[1.71,-4.186,1.26,.123],
    [1.99,-4.105,1.37,.072],[2.24,-4.059,1.38,.004]],24,14,1)
  limb([[.69,-3.63,.2,.39],[1.57,-3.14,.4,.242],[2.16,-2.88,.64,.204],
    [2.85,-2.824,.73,.131],[3.66,-2.782,.76,.012]],32,18,1)
  limb([[.61,-.21,.15,.32],[1.28,-.041,.43,.26],[1.84,.14,.71,.213],
    [2.45,.474,1.04,.155],[2.99,.585,1.25,.096],[3.35,.626,1.32,.005]],32,18,1)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Weld shading at the UV cut. Both ends must keep distinct UVs so grain
  // doesn't interpolate backwards through the last sector of each ring.
  const normals=geo.getAttribute('normal')
  const seam=new V(), opposite=new V()
  for (const [offset,rows,sides] of strips) {
    for (let i=0; i<=rows; i++) {
      const first=offset+i*(sides+1), last=first+sides
      seam.fromBufferAttribute(normals,first).add(opposite.fromBufferAttribute(normals,last)).normalize()
      normals.setXYZ(first,seam.x,seam.y,seam.z)
      normals.setXYZ(last,seam.x,seam.y,seam.z)
    }
  }
  // Continuous world-space field shared by the wood and spores. Grain breaks
  // up its boundary so the corruption travels along individual bark fibres.
  const origin = {value:new V(king.x,king.y,king.z)}
  const infection = `
    uniform vec3 origin;
    float reach(vec3 pos) {
      vec3 d=(pos-origin)*vec3(.191,.266,.225);
      d.z+=.135;
      return length(d)+.055*sin(pos.x*2.8+pos.y*2.1)*sin(3.*pos.z-pos.y);
    }
  `
  const bark = new THREE.ShaderMaterial({
    uniforms:{t:time,origin},transparent:true,
    vertexShader:`
      varying vec2 f;
      varying vec3 N,V;
      varying float h, distanceToKing;
      ${infection}
      void main(){
        distanceToKing=reach(position);
        vec4 p=modelViewMatrix*vec4(position,1.);
        f=uv;N=normalMatrix*normal; V=-p.xyz;h=position.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float t;
      varying vec2 f;
      varying vec3 N,V;
      varying float h, distanceToKing;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(1.-clamp(dot(n,normalize(V)),0.,1.),2.);
        float light=.5+.5*dot(n,normalize(vec3(-.8,.55,.28)));
        float x=6.283185*f.x,y=f.y;
        // Annual ridges spread around lens-shaped knots. Only integer angular
        // frequencies keep the full profile periodic across the UV cut.
        float knot=.5+.5*cos(1.62*y+sin(x-y*.46)*1.7);
        float grain=x+.42*sin(y*.91+x)+.91*sin(x+y*.37)*pow(knot,4.);
        float a=grain+.43*sin(grain*2.+y*2.)+.1*sin(5.*grain-y*4.);
        float ribs=.5+.5*cos(a+.5*sin(y*3.));
        float g=.5+.5*sin(3.*grain+sin(a*2.)+y*1.5);
        float footprint=fwidth(x);
        float nearDetail=1.-smoothstep(.033,.24,footprint);
        float midDetail=1.-smoothstep(.12,.88,footprint);
        float strands=mix(.236,pow(g,14.)*.64+pow(ribs,9.)*.68,midDetail);
        float fine=sin(grain*11.+a*4.+y*7.)*sin(23.*grain-y*9.)*nearDetail;
        float pulse=.58+.42*cos(y*1.72-t*.78+sin(a));
        float stain=distanceToKing+.082*sin(a)+.045*sin(y*3.+x)-.09*strands;
        float red=1.-smoothstep(.64,1.11,stain);
        float crown=smoothstep(4.,11.,h);
        float sap=pow(.5+.5*cos(y*1.51-t*1.3+.7*sin(grain+y)),9.);
        float split=pow(.5+.5*cos(2.*grain+.35*sin(x*3.+y)),33.);
        float vein=mix(.096,split,midDetail);
        float hollow=pow(1.-ribs,4.)*midDetail;
        vec3 core=vec3(.002,.015,.077);
        vec3 glow=vec3(.023,.305,.91);
        vec3 ice=vec3(.33,.88,1.);
        vec3 rgb=core+glow*(.29*light*light+.13*ribs+.08*fine+.42*rim);
        rgb+=ice*(.61*rim+strands*(.08+.45*pulse)*(.19+.95*light));
        rgb*=1.-.64*hollow;
        rgb+=mix(vec3(.076,.36,.84),ice,crown)*vein*(.21+sap*1.88);
        rgb+=ice*crown*(.087+.44*rim+.31*sap);
        rgb*=.69+.31*smoothstep(-7.,8.,h);
        float current=.52+.48*cos(distanceToKing*21.-t*1.65+.4*sin(y));
        vec3 charred=vec3(.028,.0005,.002)+vec3(.29,.002,.005)*(.31*light+.32*ribs+.11*fine);
        charred+=vec3(1.,.022,.009)*(.36*rim+(.104+.69*current)*strands);
        charred+=vec3(.74,.067,.019)*pow(ribs,26.)*pow(g,5.)*current;
        gl_FragColor=vec4(mix(rgb,charred,red),.75+.15*rim+.07*red-.1*hollow);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,bark);
  mesh.renderOrder=-4;
  scene.add(mesh);
  const leafDetail=canopy(scene,tips,time)
  const swarm=new THREE.BufferGeometry();
  swarm.setAttribute('position',new THREE.Float32BufferAttribute(sparks,3));
  swarm.setAttribute('seed',new THREE.Float32BufferAttribute(dust,2));
  const material=new THREE.ShaderMaterial({
    uniforms:{t:time,origin},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      ${infection}
      attribute vec2 seed;
      uniform float t;
      varying float opacity,scarlet;
      void main(){
        vec3 pos=position;
        float phi=t*.32+position.x*62.;
        if(seed.y>.1) pos+=vec3(sin(phi),cos(phi),0.)*.08;
        vec4 p=modelViewMatrix*vec4(pos,1.);
        opacity=seed.y*(.78+.22*sin(phi*4.));scarlet=1.-smoothstep(.6,1.13,reach(pos));
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(730.*seed.x*projectionMatrix[1][1]/(-p.z),1.,128.);
      }`,
    fragmentShader:`
      varying float opacity,scarlet;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        vec3 col=mix(vec3(.18,.68,1.),vec3(1.,.014,.005),scarlet);
        gl_FragColor=vec4(col,pow(max(0.,1.-r),3.)*opacity);
      }`
  });
  const stars=new THREE.Points(swarm,material);
  stars.renderOrder=-3;
  scene.add(stars);
  const wood = meshLevels(geo,(indices,step)=>{
    for(const [start,rows,sides] of strips) grid(indices,start,rows,sides,step)
  })
  const detail = levels(25,52)
  mesh.name = 'Tree of Knowledge'
  return (seconds,view)=>{
    time.value=seconds
    const tier=detail(view.pixels(mesh.position))
    mesh.geometry=wood[tier]
    leafDetail(tier)
  }
}
