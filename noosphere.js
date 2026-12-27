import * as T from './vendor/three.module.js'

// Stable IDs preserve links from the first preview.
export const landmarks={
 'map-162-1264':[-4.85,5.85,1.3],
 'map-66-1537':[-6.12,2.36,1.4],
 'scp-3125':[-4.18,3.96,1.58],
 'map-633-3556':[-2.2,-10.65,4.3],
 voru:[3.4,-11.45,3]
}
export function noospheres(scene){
 const V=T.Vector3,group=new T.Group()
 scene.add(group)
 const green=0x82ffc3,blue=0x5aafff
 const segments=[],colors=[],stars=[]
 function wire(a,b,c){
  segments.push(...a.toArray(),...b.toArray())
  const col=new T.Color(c).toArray()
  colors.push(...col,...col)
 }
 // Two membranes part around the point of intrusion.
 for(let side of [-1,1]){
  const c=side<0?green:blue
  const grid=[]
  for(let i=0;i<=62;i++){
   let row=[]
   grid.push(row)
   for(let j=0;j<=14;j++){
    const t=(i/62-.5)*6.8,s=(j-7)/7
    const gap=Math.exp(-t*t*2.4)
    const x=-5.38+side*(.17+.065*t*t+.5*s*s)+gap*(side<0?.93:.24)+.055*Math.cos(6*t+s*5)
    const p=new V(x,3.96+t,1.23+1.08*s+.26*Math.sin(2*t+s))
    row.push(p)
    if(i)wire(p,grid[i-1][j],c)
    if(j&&i%2===0)wire(p,row[j-1],c)
    if((i*31+j*17)%13===0)stars.push(...p.toArray())
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(segments,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 group.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.31,depthWrite:false,blending:T.AdditiveBlending})))
 const pts=new T.BufferGeometry()
 pts.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 group.add(new T.Points(pts,new T.PointsMaterial({color:0xd6ffed,size:.049})))
 const star=new T.Group()
 group.add(star);star.position.set(...landmarks['scp-3125'])
 const shell=new T.MeshBasicMaterial({color:0x59ff75,wireframe:true,transparent:true,opacity:.55})
 for(let i=0;i<5;i++){
  let blade=new T.Mesh(new T.ConeGeometry(.29,.77,7,5),shell)
  blade.geometry.translate(0,.36,0)
  blade.rotation.z=i*2*Math.PI/5+.27
  star.add(blade)
 }
 const eye=new T.Mesh(new T.IcosahedronGeometry(.245,2),new T.MeshBasicMaterial({color:0xdfffb4}))
 star.add(eye)
 for(let i=0;i<5;i++){
  const strand=[]
  for(let j=0;j<24;j++){
   let t=j/23
   strand.push(new V(-1.42*t,.17*Math.sin(t*6+i*1.25),.18*Math.cos(t*6+i*1.25)))
  }
  star.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(strand),32,.017,5),new T.MeshBasicMaterial({color:green})))
 }
 const tex=document.createElement('canvas');tex.width=tex.height=96
 const ctx=tex.getContext('2d'),gr=ctx.createRadialGradient(48,48,0,48,48,48)
 gr.addColorStop(0,'#baffbe');gr.addColorStop(.3,'#65ff7733');gr.addColorStop(1,'#00ff0000')
 ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
 const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tex),blending:T.AdditiveBlending,depthWrite:false}))
 star.add(halo)
 return t=>{
  halo.scale.setScalar(2.5+.32*Math.sin(t*2))
  star.rotation.x=.24*Math.sin(t)
  shell.opacity=.53+.16*Math.cos(t*2)
 }
}

