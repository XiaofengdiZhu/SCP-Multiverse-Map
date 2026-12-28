import { worlds } from './src/worlds/index.js'
import { mainline } from './src/worlds/mainline.js'
import { afterlife } from './src/afterlife.js'
import { serpent } from './src/serpent.js'
import {nodes} from './data.js'
import {scarletKing} from './src/scarlet-king.js'
import {abyss} from './abyss.js'
import * as THREE from './vendor/three.module.js'

const V = (x,y,z) => new THREE.Vector3(x,y,z)
const up = V(0,1,0)
const tau = Math.PI * 2

// Batch repeated details locally, so a close camera can cull other regions.
export function models(scene,miniatures) {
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
  const updateWorlds=worlds(scene,miniatures,map)
  function aura(color,x,y,z,size,opacity){
    const obj=new THREE.Sprite(new THREE.SpriteMaterial({map,color,opacity,blending:THREE.AdditiveBlending,depthWrite:false}))
    obj.scale.setScalar(size)
    obj.position.set(x,y,z)
    group.add(obj)
    return obj
  }
  const gold=0xffb752, lemon=0xffedac, night=0x06172a

  const updateSerpent=serpent(scene,nodes)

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

  const updateAfterlife=afterlife(scene)
  const updateGalaxy=mainline(scene,nodes.find(n=>n.id==='mainline'),map)
  flush()
  const tide=abyss(scene,rand,king)
  return (t,view,selected)=>{
    updateAfterlife(t,view,selected)
    tide(t,view)
    updateSerpent(t,view)
    updateGalaxy(t,view)
    updateWorlds(t,view)
    updateKing(t,view,selected)
    flame.material.opacity=.77+.09*Math.sin(2*t)
  }
}


