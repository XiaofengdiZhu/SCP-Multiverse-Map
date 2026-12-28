import { lowerRoots, nevermeant } from './src/lower-roots.js'
import { createTreeOcclusion } from './src/tree-occlusion.js'
import { stem, boughs, centerline, radiusAt } from './src/crown.js'
import { grid, meshLevels, levels } from './src/lod.js'
import { extendCanopy } from './src/tree-crown-growth.js'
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
    const curve = centerline(path, steps);
    const length = curve.getLength();
    const frames = curve.computeFrenetFrames(steps,false);
    const phase = rand()*tau;
    const rings = [];
    const bands = sides>=32 ? 12 : (sides>=16 ? 6 : 3);
    for (let i=0; i<=steps; i++) {
      const p = i/steps;
      const t = curve.getUtoTmapping(p);
      const radius = radiusAt(path, t);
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
  const spine = limb(stem,164,80);
  const crowns = { stem: spine };
  for (const [name, path] of Object.entries(boughs)) crowns[name] = limb(path,72,32);
  crowns.lower = limb([[0,1,0,.69],[1.19,2,-.1,.53],[2.36,2.53,0,.38],[3.31,2.73,.18,.26],[4.26,3.16,.34,.003]],72,32);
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
  // SCP-1762: retain a living collar, then arch over the Library and
  // taper into a dry hook behind the paper dragons. No spores on dead wood.
  const dryStart = verts.length / 3
  limb([
    [0,1.31,.42,.42],[-.94,1.54,.9,.235],[-1.37,1.65,.97,.195],
    [-1.68,1.62,1.01,.168],[-1.82,1.64,1.02,.16],[-2.05,1.47,1.08,.14],
    [-2.17,1.27,1.12,.11],[-2.21,1.05,1.14,.091],[-2.39,.88,1.15,.067],
    [-2.61,.63,1.18,.047],[-2.57,.38,1.14,.032],[-2.61,.16,1.12,.004]
  ],60,20,1)
  const dryEnd = verts.length / 3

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
  // Sweep the twigs behind the surfaces occupied by the miniature worlds.
  const lengths = { lower: .52, ledge: .28, dreams: .35, eastTip: .48, innerTip: .56 };
  Object.entries(crowns).forEach(([name,branch],i)=>{
    const curl = name === 'dreams';
    for(let n=0;n<(curl?4:10);n++){
      const fraction = name === 'stem' ? .76+n*.021 : curl ? .16+n*.085 : .29+n*.068;
      const {c,radius}=branch[Math.floor(fraction*branch.length)];
      const a=n*2.4+i;
      const z = name === 'lower' ? Math.sin(a) : -.86 + .48*Math.sin(a);
      const axis=new V(Math.cos(a),.2+rand()*1.5,z).normalize();
      shoot(c,axis,(.9+rand()*1.8)*(lengths[name] ?? .82),Math.min(.14,radius*.42),2);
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
  // Supporting boughs under the upper roots.
  // Hang the two stations from their actual cable ends, not the camera pins.
  limb([[-.62,-2.44,.28,.32],[-1.14,-2.06,.58,.17],[-1.45,-1.92,.91,.082],
    [-1.74,-1.899,1.1,.048],[-1.892,-1.921,1.14,.003]],24,12,1)
  limb([[.69,-3.63,.2,.39],[1.53,-2.91,.4,.194],[2.16,-2.73,.5,.151],
    [2.85,-2.824,.73,.131],[3.66,-2.782,.76,.012]],32,18,1)
  const hellStart = verts.length / 3
  limb([[.61,-.21,.15,.32],[1.28,-.041,.43,.26],[1.84,.14,.71,.213],
    [2.45,.474,1.04,.155],[2.99,.585,1.25,.096],[3.35,.626,1.32,.005]],32,18,1)
  // Preserve the lower roots' random sequence when adding the thorns of Hell.
  const hellSeed = seed
  for (const [x,y,z,r,sign] of [
    [1.39,.01,.48,.097,-1],[1.74,.11,.66,.079,1],[1.94,.2,.77,.065,-1],
    [2.15,.31,.88,.086,1],[2.39,.44,1,.059,-1],[2.56,.5,1.09,.063,1],
    [2.78,.55,1.18,.049,-1],[3.22,.61,1.3,.027,1]
  ]) limb([[x,y,z,r],[x+.04,y+sign*r*2.9,z,r*.6],[x+.16,y+sign*r*5.4,z+.03,.002]],9,8,1)
  seed = hellSeed
  const hellEnd = verts.length / 3
  lowerRoots(limb)
  // Append the snapped twigs after the existing shoots to preserve their seed.
  const snagStart = verts.length / 3
  const savedSeed = seed
  for (const spur of [
    [[-1.78,1.61,1.04,.061],[-1.87,1.79,1.09,.039],[-2.02,1.87,1.13,.023],[-2.06,1.97,1.12,.004]],
    [[-1.87,1.79,1.09,.026],[-1.88,1.89,1.07,.015],[-1.85,1.94,1.05,.002]],
    [[-2.04,1.45,1.1,.048],[-1.98,1.36,1.22,.032],[-2.02,1.28,1.26,.018],[-2,1.21,1.28,.006]],
    [[-2.16,1.29,1.14,.046],[-2.31,1.44,1.08,.034],[-2.48,1.5,1.04,.016],[-2.56,1.58,1.05,.003]],
    [[-2.39,.88,1.14,.043],[-2.48,.8,1.09,.024],[-2.58,.74,1.05,.014],[-2.72,.69,1.04,.003]],
    [[-2.59,.48,1.15,.025],[-2.51,.38,1.19,.013],[-2.49,.27,1.19,.002]]
  ]) limb(spur,9,6,1)
  seed = savedSeed
  const paleStart = verts.length / 3
  nevermeant(limb)
  const paleEnd = verts.length / 3
  const outerIndex = index.length
  extendCanopy(limb, tips, point, rand)
  const outerBounds = new THREE.Box3()
  const sample = new V()
  for (let i = paleEnd * 3; i < verts.length; i += 3)
    outerBounds.expandByPoint(sample.fromArray(verts, i))
  const geo = new THREE.BufferGeometry();
  const pale = new Uint8Array(verts.length / 3).fill(1, paleStart, paleEnd)
  const dry = new Uint8Array(verts.length / 3).fill(1,dryStart,dryEnd).fill(1,snagStart,paleStart)
  geo.setAttribute('withered', new THREE.BufferAttribute(dry, 1));
  geo.setAttribute('hell', new THREE.BufferAttribute(new Uint8Array(dry.length).fill(1,hellStart,hellEnd), 1));
  geo.setAttribute('pale', new THREE.BufferAttribute(pale, 1));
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
      vec3 d=(pos-origin)*vec3(.244,.317,.268);
      d.z+=.135;
      return length(d)+.055*sin(pos.x*2.8+pos.y*2.1)*sin(3.*pos.z-pos.y);
    }
  `
  const bark = new THREE.ShaderMaterial({
    uniforms:{t:time,origin},transparent:true,
    vertexShader:`
      attribute float pale, withered, hell;
      varying float dry, infernal;
      varying vec2 f;
      varying vec3 N,V;
      varying float h, distanceToKing, ivory;
      ${infection}
      void main(){
        distanceToKing=reach(position);
        vec4 p=modelViewMatrix*vec4(position,1.);
        dry=withered*smoothstep(.82,1.68,-position.x);
        infernal=hell*smoothstep(.76,1.31,position.x);
        ivory=pale*smoothstep(1.6,3.4,-position.x);
        f=uv;N=normalMatrix*normal; V=-p.xyz;h=position.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float t;
      varying float dry, infernal;
      varying vec2 f;
      varying vec3 N,V;
      varying float h, distanceToKing, ivory;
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
        vec3 pearl=vec3(.34,.44,.57)*(.36+.64*light+.23*ribs-.23*hollow);
        pearl+=vec3(.76,.94,1.)*(rim*.76+strands*(.32+.36*pulse)+.24*vein);
        vec3 barkColor=mix(mix(rgb,charred,red),pearl,ivory);
        vec3 ember=vec3(.12,.001,.004)+vec3(.81,.013,.015)*(.18+.48*light+.26*ribs-.21*hollow);
        ember+=vec3(1.,.12,.035)*(.49*rim+strands*(.11+.54*pulse)+vein*sap);
        barkColor=mix(barkColor,ember,infernal);
        float opacity=.75+.15*rim+.07*red-.1*hollow;
        if(dry>0.){
          float bleached=smoothstep(.54,1.65,h);
          float rough=sin(7.*x+18.*y)*sin(12.*x-36.*y)*sin(5.*x+63.*y);
          float fracture=grain+.17*rough+.09*sin(24.*y+3.*x);
          float cracks=pow(.5+.5*cos(2.*fracture),14.)*midDetail;
          float fibres=.21+.44*light+.16*ribs+.14*strands+.13*rough*midDetail;
          fibres+=nearDetail*(.14*fine+.095*sin(17.*grain+18.*y+1.4*rough));
          vec3 wood=mix(vec3(.049,.024,.018),vec3(.39,.315,.265),bleached);
          wood*=fibres*(1.-.85*cracks)*(.93-.8*hollow-.36*vein);
          wood+=vec3(.09,.065,.036)*pow(.5+.5*sin(2.*fracture),9.)*midDetail;
          wood+=vec3(.21,.16,.12)*rim*(.3+.7*bleached);
          float decay=smoothstep(.02,.97,dry+.12*(g-.5));
          barkColor=mix(barkColor,wood,decay);
          opacity=mix(opacity,1.,decay);
        }
        gl_FragColor=vec4(barkColor,opacity);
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
  // Outer wood is one contiguous suffix at each LOD. Skip it below the
  // crown without splitting the bark into additional draw calls.
  const trunkCounts = []
  const wood = meshLevels(geo,(indices,step)=>{
    for(const [start,rows,sides] of strips) {
      if (start === paleEnd) trunkCounts.push(indices.length)
      grid(indices,start,rows,sides,step)
    }
  })
  trunkCounts.push(outerIndex)
  const detail = levels(25,52)
  mesh.name = 'Tree of Knowledge'
  function grow(seconds,view) {
    time.value=seconds
    const tier=detail(view.pixels(mesh.position))
    mesh.geometry=wood[tier]
    const outerVisible = view.visibleBox?.(outerBounds) ?? true
    mesh.geometry.setDrawRange(0, outerVisible ? Infinity : trunkCounts[tier])
    leafDetail(tier, view)
  }
  return { grow, hiddenByTree: createTreeOcclusion(geo, strips) }
}
