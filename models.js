import { grid, meshLevels, levels } from './src/lod.js'
import {nodes} from './data.js'
import {scarletKing} from './src/scarlet-king.js'
import {abyss} from './abyss.js'
import * as THREE from './vendor/three.module.js'

const V = (x,y,z) => new THREE.Vector3(x,y,z)
const up = V(0,1,0)
const tau = Math.PI * 2

// Batch repeated details locally, so a close camera can cull other regions.
export function models(scene) {
  let seed = 191
  const rand = () => (seed=seed*16807%2147483647)/2147483647
  const lit = new THREE.MeshStandardMaterial({vertexColors:false, roughness:.47, metalness:.22})
  const bright = new THREE.MeshBasicMaterial()
  const geos = {
    sphere:new THREE.SphereGeometry(1,18,12),
    box:new THREE.BoxGeometry(),
    spire:new THREE.ConeGeometry(1,1,7),
    gem:new THREE.OctahedronGeometry(),
    column:new THREE.CylinderGeometry(1,1,1,8)
  }
  let group
  const batches = new Map()
  function flush(){
    for(const [key,items] of batches){
      const mesh = new THREE.InstancedMesh(geos[key.slice(1)],key.startsWith('+')?bright:lit,items.length)
      items.forEach(([obj,c],i)=>{
        obj.updateMatrix()
        mesh.setMatrixAt(i,obj.matrix)
        mesh.setColorAt(i,new THREE.Color(c))
      })
      group.add(mesh)
    }
    batches.clear()
  }
  function region(name,x,y,z){
    flush()
    group=new THREE.Group()
    group.name=name
    scene.add(group)
    group.position.set(x,y,z)
    return group
  }
  function detail(kind,color,x,y,z,w,h=w,d=w,glow=false){
    const key=(glow?'+':'-')+kind
    if(!batches.has(key)) batches.set(key,[])
    const obj=new THREE.Object3D()
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    batches.get(key).push([obj,color])
    return obj
  }
  function spike(a,b,r,c,glow=false){
    const mid=a.clone().lerp(b,.5)
    const obj=detail('spire',c,mid.x,mid.y,mid.z,r,a.distanceTo(b),r,glow)
    obj.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  const grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [k,a] of [[0,1],[.16,.58],[.45,.14],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,128,128)
  const map=new THREE.CanvasTexture(canvas)
  function aura(color,x,y,z,size,opacity){
    const obj=new THREE.Sprite(new THREE.SpriteMaterial({map,color,opacity,blending:THREE.AdditiveBlending,depthWrite:false}))
    obj.scale.setScalar(size)
    obj.position.set(x,y,z)
    group.add(obj)
    return obj
  }
  const gold=0xffb752, lemon=0xffedac, cyan=0x62ffed, night=0x06172a

  region('Serpent',0,0,0)
  const path=[]
  for(let i=0;i<=96;i++){
    const t=i/96, a=1.3+t*(tau*2-2.52), r=1.93+.13*Math.cos(2*a)
    path.push(V(r*Math.sin(a),-3.65+t*8.18,r*Math.cos(a)))
  }
  path.push(V(-1.95,4.99,.91),V(-2.14,5.34,1.1),V(-2.5,5.55,1.24))
  const curve=new THREE.CatmullRomCurve3(path)
  const body=new THREE.TubeGeometry(curve,300,1,24,false)
  const {position,normal}=body.attributes
  const colors=[]
  const radius=t=>.018+.316*Math.pow(Math.min(t*2.4,1),.72)
  for(let i=0;i<=300;i++){
    const t=i/300,p=curve.getPointAt(t)
    for(let j=0;j<=24;j++){
      const k=i*25+j,n=V().fromBufferAttribute(normal,k)
      const pat=Math.abs(Math.cos(i*.46+j*.54)*Math.sin(i*.46-j*.54))
      const col=new THREE.Color(0x035778).lerp(new THREE.Color(0x10ffe5),.2+.42*pat+.21*n.y)
      if(n.y<-.7)col.set(0x92eede)
      colors.push(col.r,col.g,col.b)
      const v=p.clone().addScaledVector(n,radius(t))
      position.setXYZ(k,v.x,v.y,v.z)
    }
  }
  body.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const coils=new THREE.Mesh(body,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,emissive:0x013544}))
  group.add(coils)
  const bodies=meshLevels(body,(indices,step)=>grid(indices,0,300,24,step,{reverse:true}))
  for(let i=1;i<144;i++){
    const t=i/144,p=curve.getPointAt(t),r=radius(t),tan=curve.getTangentAt(t)
    const out=V().crossVectors(tan,up).normalize(), dorsal=V().crossVectors(out,tan)
    for(const side of [-1,1]){
      const v=p.clone().addScaledVector(out,side*r*.98)
      detail('gem',i%6===0?lemon:cyan,v.x,v.y,v.z,.055,r*.24,.12,true).quaternion.setFromUnitVectors(V(0,0,1),tan)
    }
    const v=p.clone().addScaledVector(dorsal,r*.88)
    if(t<.965)spike(v,v.clone().addScaledVector(tan,-r*.79).addScaledVector(dorsal,r*.58),r*.21,i%5===0?gold:cyan,true)
  }

  const head=region('Serpent head',-2.55,5.6,1.25)

  head.rotation.y=-.97
  head.rotation.x=-.12
  // Cross sections widen behind the eyes and taper to a flattened snout.
  const scales=[],skin=[],faces=[]
  const profile=[[-.43,.18,.17],[-.24,.34,.31],[0,.43,.347],[.21,.41,.31],[.47,.325,.257],[.72,.279,.17],[.86,.24,.139],[.95,.131,.09],[.987,.007,.01]]
  const rings=56, sides=64
  for(let i=0;i<=rings;i++){
    const u=i/rings*(profile.length-1)
    const k=Math.min(profile.length-2,Math.floor(u))
    const [z,w,h]=profile[k].map((a,j)=>THREE.MathUtils.lerp(a,profile[k+1][j],u-k))
    for(let j=0;j<sides;j++){
      const a=tau*j/sides, y=Math.sin(a)
      const tile=Math.cos(16*a+Math.PI*Math.floor(i/4))*.5+.5
      const f=1+.016*tile*Math.sin(Math.PI*(i%4)/4)
      const mouth=-.107+.042*Math.cos(z*4.7)
      const pigment=new THREE.Color(y<-.16?0xb1f9e8:y<-.06?night:0x007578)
      if(y>=-.06)pigment.lerp(new THREE.Color(0x33ece0),.16+.46*tile+.14*Math.cos(i*1.57))
      const elevation=y*(y>0?1.16:.58)*h*f
      skin.push(w*Math.cos(a)*f,mouth+elevation,z)
      scales.push(pigment.r,pigment.g,pigment.b)
      if(i){
        const b=i*sides+j,c=i*sides+(j+1)%sides
        faces.push(b,b-sides,c,c,b-sides,c-sides)
      }
    }
  }
  const skull=new THREE.BufferGeometry()
  skull.setAttribute('position',new THREE.Float32BufferAttribute(skin,3))
  skull.setAttribute('color',new THREE.Float32BufferAttribute(scales,3))
  skull.setIndex(faces);skull.computeVertexNormals()
  const face=new THREE.Mesh(skull,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.33,emissive:0x00202a}))
  head.add(face)
  const heads=meshLevels(skull,(indices,step)=>grid(indices,0,rings,sides,step,{wrap:true}))
  const snakeDetail=levels(28,60), headDetail=levels(32,66)
  for(const s of [-1,1]){
    detail('sphere',night,s*.344,.066,.334,.098,.127,.139)
    detail('sphere',gold,s*.374,.068,.348,.091,.104,.11,true)
    detail('sphere',night,s*.456,.071,.375,.018,.098,.023,true)
    detail('sphere',lemon,s*.456,.121,.402,.015,.016,.017,true)
    detail('sphere',night,s*.178,-.028,.817,.025,.016,.042)
  }
  const tongue=new THREE.Group()
  tongue.position.set(0,-.142,.915)
  head.add(tongue)
  const tongueMat=new THREE.MeshBasicMaterial({color:0xff506f})
  for(const s of [-1,1]){
    const fork=new THREE.CatmullRomCurve3([V(0,0,0),V(0,-.034,.24),V(0,-.012,.45),V(s*.054,.025,.61),V(s*.18,.039,.865)])
    tongue.add(new THREE.Mesh(new THREE.TubeGeometry(fork,28,.013,7),tongueMat))
  }
  const king=nodes.find(n=>n.id==='king')
  const kingProxy=region('Scarlet King proxy',king.x,king.y,king.z)
  const red=0xe41631, ruby=0x810e21, hot=0xff5532
  const flame=aura(red,0,0,-.6,6,.84)
  for(let i=-3;i<=3;i++){
    const x=i*.22
    spike(V(x*.74,.21,0),V(x*1.35,1.28-.33*Math.abs(Math.sin(i*1.45)),0),.133,red,true)
    detail('gem',hot,x*1.35,1.39-.33*Math.abs(Math.sin(i*1.45)),0,.034,.085,.034,true)
  }
  detail('gem',0x240923,0,0,0,.57,.65,.44)
  detail('gem',gold,0,.21,.41,.074,.155,.08,true)
  for(const s of [-1,1]){
    detail('gem',hot,s*.181,.015,.33,.169,.044,.054,true).rotation.z=s*.35
    spike(V(s*.41,.02,0),V(s*.94,.35,0),.17,ruby)
    spike(V(s*.9,.28,0),V(s*1.1,.78,-.14),.097,red,true)
    detail('gem',ruby,s*.65,-.53,0,.52,.31,.39).rotation.z=s*.4
    for(let i=0;i<14;i++){
      const d=i/14
      spike(V(s*.39,-.6,0),V(s*(.1+d*1.66),-2.37+d*.5+rand()*.46,rand()-.5),.33,i%3?ruby:red)
    }
    for(let i=0;i<60;i++)detail('gem',i%3?red:hot,s*rand()*2,rand()*3.7-2.15,rand(),.013,.035,.013,true)
  }
  detail('gem',hot,0,-.65,.45,.143,.31,.103,true)
  detail('box',gold,1.16,-.19,.43,.107,1.14,.1)
  detail('gem',red,1.16,.17,.43,.65,.135,.134,true)
  detail('gem',red,1.16,1.75,.43,.17,1.86,.12,true)
  detail('gem',lemon,1.16,1.75,.54,.046,1.73,.04,true)
  aura(red,1.16,1.1,.2,2.3,.73)

  // Coarse silhouettes for the first frame and offline fallback.
  for(const n of nodes.filter(n=>n.region==='king' && n.shot)){
    const x=n.x-king.x,y=n.y-king.y,z=n.z-king.z
    const [w,h]=n.shot.size.map(v=>v*n.scale*.34)
    detail('gem',ruby,x,y-h*.39,z,w,h*.57,w*.63)
    const salt=n.id==='scp-2317', count=salt||n.shot.node==='SevenBrides'?7:n.id==='scp-6462'?5:1
    for(let i=0;i<count;i++){
      const u=count===1?0:i/(count-1)-.5
      const a=salt?i*tau/7:0
      const dx=x+w*(salt?.69*Math.sin(a):u*1.62),dz=z+w*.42*Math.cos(a)
      detail('column',salt?lemon:gold,dx,y+h*.31,dz,w/(count*1.9),h*(.62-Math.abs(u)*.3))
      detail('gem',hot,dx,y+h*.84,dz,w/(count*2.4),h*.13,w/(count*2.4),true)
    }
  }
  const updateKing=scarletKing(scene,kingProxy,map)
  region('Alagadda',-4,-2.1,1)
  aura(gold,0,.23,-.15,3,.8)
  detail('gem',0x6e3341,0,-.22,0,1,.59,.92)
  detail('column',gold,0,-.07,0,.79,.14)
  for(let i=0;i<30;i++){
    const a=i*2.4,d=.7*Math.sqrt(i/30),x=Math.sin(a)*d,z=Math.cos(a)*d
    const h=(1-d)*(.55+rand()*.66),r=.093+rand()*.061
    detail('column',i%2?0xfdd68e:0xbd6641,x,h/2,z,r,h)
    detail('column',lemon,x,h,z,r*1.22,.045,r*1.22,true)
    detail('spire',i%3?gold:ruby,x,h+r*1.63,z,r*1.26,r*3.26)
    detail('gem',lemon,x,h+r*3.47,z,.02,.11,.02,true)
    for(let j=0;j<6;j++){
      const b=tau*j/6
      detail('box',night,x+Math.sin(b)*r,h-.11,z+Math.cos(b)*r,.03,.112,.03)
    }
  }

  region('Corbenic',3.55,-.6,1.1)
  for(let i=0;i<52;i++){
    const x=rand()*2.95-1.46,z=rand()*.8-.4,h=.29+rand()*.59
    detail('gem',0x395659,x,-.35,z,.41,rand()*.42+.28,.31)
    detail('column',0x5c3240,x,-.03,z,.023,h*.6)
    for(let j=0;j<3;j++)detail('spire',[0x146763,0x52b89d,0xafffcf][j],x,h*(.22+j*.19),z,h*(.22-j*.04),h*.57)
  }

  const galaxy=region('Mainline',2.25,6.65,2.5)
  galaxy.rotation.x=.5
  aura(gold,0,0,0,3.7,.88)
  detail('sphere',lemon,0,0,0,.23,.23,.23,true)
  const stars=[],hues=[]
  for(let i=0;i<3600;i++){
    const r=Math.pow(rand(),1.55),a=r*5+i%3*tau/3+rand()*.52
    stars.push(r*Math.cos(a)+rand()*.08-.04,(rand()-.5)*.14,r*Math.sin(a))
    hues.push(1,.53+rand()*.46,.25+rand()*.42)
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(stars,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(hues,3))
  galaxy.add(new THREE.Points(geo,new THREE.PointsMaterial({size:.024,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})))

  flush()
  const tide=abyss(scene,rand,king)
  return (t,view,selected)=>{
    tide(t,view)
    coils.geometry=bodies[snakeDetail(view.pixels(coils.position))]
    face.geometry=heads[headDetail(view.pixels(head.position))]
    tongue.scale.z=.32+.67*Math.pow(.5+.5*Math.sin(t*2.15),2)
    tongue.rotation.x=.12*Math.sin(t*12)
    galaxy.rotation.y=.14*t
    head.position.y=5.6+.046*Math.sin(t*.86)
    updateKing(t,view,selected)
    flame.material.opacity=.77+.09*Math.sin(2*t)
  }
}


