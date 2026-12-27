import { grid, meshLevels, levels } from './src/lod.js'
import * as T from './vendor/three.module.js'

// A continuous sheet and rising filaments share one surface shader.
export function abyss(scene,rand,king) {
 const time={value:0}
 const tar=new T.ShaderMaterial({
  uniforms:{time,source:{value:new T.Vector3(king.x,king.y,king.z)}},side:T.DoubleSide,transparent:true,
  vertexShader:`
   uniform float time;
   attribute float reach;
   varying vec3 world;
   varying float isSea;
   void main(){
    vec3 p=position;
    isSea=step(reach,-.5);
    if(reach<0.){
     p.y+=.065*sin(p.z*2.+time*.5+p.x)+.041*cos(p.x*3.5+time*.81-p.z);
    }else{
     p.y+=reach*.19*sin(time*.64+p.x*2.);
     p.x+=reach*.12*cos(p.y+time*.72+p.z);
     p.z+=reach*.1*sin(p.y*2.+time*.41+p.x);
    }
    world=p;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float time;
   uniform vec3 source;
   varying vec3 world;
   varying float isSea;
   void main(){
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    vec3 v=normalize(cameraPosition-world);
    vec2 p=world.xz+vec2(.32,.61)*world.y;
    float t=time*.62;
    float fade=1.-smoothstep(12.,50.,length(world.xz));
    vec2 ripples=vec2(sin(p.x*4.2+p.y*2.1-t),cos(p.y*5.6-p.x+t));
    ripples+=.54*cos(p.yx*10.2+sin(p*6.+t)-t);
    ripples+=.26*sin(p*21.+cos(p.yx*9.-t)+t);
    n=normalize(n+vec3(ripples.x,.03,ripples.y)*mix(.045,.13,isSea));
    vec3 r=reflect(-v,n);
    float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float strip=pow(max(0.,1.-abs(r.y-.42)),12.);
    vec3 c=vec3(.008,.012,.028)+vec3(.08,.105,.16)*fresnel;
    c+=vec3(.22,.28,.41)*strip*(.3+.7*fresnel);
    c+=vec3(.21,.065,.095)*pow(max(0.,dot(r,normalize(vec3(-.3,.64,-.82)))),17.);
    c+=vec3(.45,.56,.75)*pow(max(0.,dot(r,normalize(vec3(.7,.41,-.6)))),55.);
    // Broken reflections of the scarlet roots on the tar, not a sea-wide tint.
    vec3 toKing=source-world;
    float reflection=pow(max(dot(normalize(toKing),r),0.),10.);
    float pool=1.-smoothstep(.7,5.8,length(toKing.xz));
    c+=pool*vec3(.85,.004,.008)*(.048+.62*reflection+.17*fresnel);
    c=mix(vec3(.015,.025,.056),c,fade);
    float cover=1.-smoothstep(18.,65.,length(world.xz)); if(cover<.001)discard; gl_FragColor=vec4(c,cover);
   }`
 })
 const sea=new T.PlaneGeometry(2,2,160,160).rotateX(-Math.PI/2)
 const pos=sea.attributes.position
 for(let i=0;i<pos.count;i++){
  const spread=v=>v*(14+135*v**4)
  pos.setXYZ(i,spread(pos.getX(i)),-12.35,spread(pos.getZ(i)))
 }
 sea.setAttribute('reach',new T.BufferAttribute(new Float32Array(pos.count).fill(-1),1))
 const surface=new T.Mesh(sea,tar)
 surface.renderOrder=-8; surface.name='Voru'
 scene.add(surface)
 const strips=[]
 const xyz=[],reach=[],indices=[]
 function strand(x,z,h,w,dx,dz){
  const start=reach.length,sections=38,sides=24
  strips.push([start,sections,sides])
  for(let j=0;j<=sections;j++){
   const u=j/sections
   const radius=w*(.066+.99*(1-u)**6+.12*(1-u)**2+.022*Math.sin(10*u))
   for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides
    xyz.push(x+dx*u+radius*Math.cos(a)+.06*Math.sin(6*u+z),-12.62+u*h,z+dz*u+radius*Math.sin(a))
    reach.push(u)
    if(j){
     const b=start+j*sides+i,c=start+j*sides+(i+1)%sides
     indices.push(b,c,c-sides,b,c-sides,b-sides)
    }
   }
  }
  const cx=x+dx+.06*Math.sin(6+z),cz=z+dz
  for(let i=0;i<4;i++){
   const r=i===0?w*.097:rand()*.07+.018
   const drop=new T.SphereGeometry(r,10,8).scale(1,1.42,1).translate(cx+.24*i*(rand()-.5),-12.62+h+i*.25,cz)
   const offset=reach.length
   xyz.push(...drop.attributes.position.array)
   for(const k of drop.index.array)indices.push(k+offset)
   for(let k=0;k<drop.attributes.position.count;k++)reach.push(1)
  }
 }
 strand(3.65,3.55,5.08,1.58,-.43,-.6)
 strand(4.29,3.56,4.75,.89,-.13,-.52)
 strand(2.68,3.1,4.23,.77,-.3,.11)
 strand(2.07,3.52,3.89,.61,-.22,.65)
 strand(-5.2,2.5,3.17,.84,.66,-.42)
 for(let i=0;i<41;i++){
  const a=i*2.4,d=4.5+rand()*4.3
  strand(Math.sin(a)*d,Math.cos(a)*d,1.05+rand()**2*(Math.cos(a)>.6?1.25:3.4),.36+rand()*.65,.44-rand(),.54-rand())
 }
 const filaments=new T.BufferGeometry()
 filaments.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 filaments.setAttribute('reach',new T.Float32BufferAttribute(reach,1))
 filaments.setIndex(indices)
 const tendrils=new T.Mesh(filaments,tar); tendrils.renderOrder=-7; scene.add(tendrils)

 // Pale fragments of two broken shells survive just above the surface.
 const shell=new T.Group()
 shell.position.y=-10.64
 shell.name='Remains of the First Hytoth'
 scene.add(shell)
 const vertices=[],faces=[],colors=[]
 for(let j=0;j<2;j++)for(let i=0;i<79;i++){
  const a=i*.07953
  if(rand()<.18||Math.sin(a)>.39&&Math.cos(a)>.48)continue
  const start=vertices.length/3,step=.071+rand()*.008
  const radius=4.7+j*1.35+.32*Math.sin(a*5),y=.22*Math.sin(3*a)+rand()*.21-.14
  const thickness=.05+rand()*.19,brightness=.56+rand()*.41
  for(let k=0;k<4;k++){
   const b=a+(k>1?step:0),r=radius+(k%2?1:-1)*(.39+rand()*.48)
   for(let m=0;m<2;m++){
    // Leave an opening beneath Sanna's outcrop in the broken shell.
    const gap=1-T.MathUtils.smoothstep(Math.hypot(r*Math.sin(b)+.9,r*Math.cos(b)-4.9),1.25,3.1)
    vertices.push(r*Math.sin(b),y+rand()*.1-thickness*m-gap*.89,r*Math.cos(b))
    const l=brightness*(m?.32:1)
    const dist=Math.hypot(r*Math.sin(b)-king.x,r*Math.cos(b)-king.z)
    const shade=T.MathUtils.smoothstep(dist,1.2,5.58)
    colors.push(l*(.56+.28*shade),l*(.014+.896*shade),l*(.022+.978*shade))
   }
  }
  for(const k of [0,2,4,2,6,4,1,5,3,3,5,7,0,1,2,2,1,3,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6])faces.push(start+k)
 }
 const fragments=new T.BufferGeometry()
 fragments.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 fragments.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 fragments.setIndex(faces)
 shell.add(new T.Mesh(fragments,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 const dust=[]
 for(let i=0;i<1550;i++){
  const a=rand()*6.28,r=3+rand()*4.4
  dust.push(r*Math.sin(a),.26*Math.sin(a*3)+rand()**3*.76-.25,r*Math.cos(a))
 }
 const points=new T.BufferGeometry()
 points.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 shell.add(new T.Points(points,new T.PointsMaterial({size:.036,color:0xfff5de})))
 const planes=meshLevels(sea,(out,step)=>grid(out,0,160,160,step,{reverse:true}))
 const strands=meshLevels(filaments,(out,step)=>{
  for(const [start,rows,sides] of strips)grid(out,start,rows,sides,step,{wrap:true,reverse:true})
 })
 const detail=levels(26,51)
 return (t,view)=>{
  time.value=t
  shell.position.y=-10.64+.051*Math.sin(t*.37)
  const tier=detail(view.pixels(shell.position))
  surface.geometry=planes[tier]
  tendrils.geometry=strands[tier]
 }
}

