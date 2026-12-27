import * as T from './vendor/three.module.js'
export function cosmos(scene){
 let seed=77
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const c=document.createElement('canvas'),n=1024
 c.width=c.height=n
 const g=c.getContext('2d'),pixels=g.createImageData(n,n),d=pixels.data
 const noise=Float32Array.from({length:65536},rand)
 function sample(x,y){
  let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  a=a*a*(3-2*a);b=b*b*(3-2*b)
  let k=(i+j*256)&65535
  return (noise[k]*(1-a)+noise[k+1&65535]*a)*(1-b)+(noise[k+256&65535]*(1-a)+noise[k+257&65535]*a)*b
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n-.5,y=j/n-.5,k=4*(j*n+i)
  let f=0
  for(let a=5,w=.48;a<700;a*=2.12,w*=.59)f+=w*sample(x*a+49,y*a+8)
  const mist=Math.pow(f,3)*Math.exp(-Math.abs(y+.52*x+.27*(f-.5))*6)*210
  const v=Math.max(0,1-2.9*(x*x+y*y)),red=Math.exp(-40*((y-.32)**2+x*x))
  d[k]=3+mist*.27+v*3+red*52*f
  d[k+1]=6+mist*.63+v*10
  d[k+2]=15+mist+v*22+red*9
  d[k+3]=255
 }
 g.putImageData(pixels,0,0)
 for(let i=0;i<4100;i++){
  g.fillStyle='rgba(192,222,255,'+rand()*.68+')'
  let r=rand()**4+.35
  g.fillRect(rand()*n,rand()*n,r,r)
 }
 scene.background=new T.CanvasTexture(c);scene.background.colorSpace=T.SRGBColorSpace
 const points=[]
 for(let i=0;i<3300;i++)points.push((rand()-.5)*95,(rand()-.5)*75,(rand()-.6)*59)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 scene.add(new T.Points(geo,new T.PointsMaterial({size:.045,color:0xbbeeff,transparent:true,opacity:.68})))
}
let ctx,volume,filter
export function sound(on,id){
 if(!ctx){
  if(!on||!window.AudioContext)return
  ctx=new AudioContext()
  volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination)
  filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=4;filter.connect(volume)
  const b=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  const src=ctx.createBufferSource();src.buffer=b;src.loop=true;src.connect(filter);src.start()
  const wind=ctx.createOscillator(),gain=ctx.createGain()
  wind.frequency.value=.083;gain.gain.value=34;wind.connect(gain).connect(filter.frequency);wind.start()
 }
 if(on&&ctx.state==='suspended')ctx.resume()
 filter.frequency.setTargetAtTime(({king:92,voru:68,serpent:410,corbenic:520})[id]||205,ctx.currentTime,.6)
 volume.gain.setTargetAtTime(on?.28:0,ctx.currentTime,.15)
}
