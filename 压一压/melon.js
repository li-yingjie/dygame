// Each pair of panels shares a jagged boundary until pressure opens it.
// Distances are in scene units. q is the fraction of fruit height lost.
export function watermelon({T,root,mat,green,dirty,mesh,put,clamp,sound}){
 const {sin,cos,PI:pi,random:rand}=Math, tau=pi*2
 const ease=(a,b,x)=>{let f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
 let seed=82469
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const white=mat(0xcce994,0,.48),fruit=mat(0xf4112d,0,.33,dirty),core=mat(0xf8071d,0,.39,dirty)
 core.emissive.setHex(0x7c0412);fruit.emissive.setHex(0x66020c)
 fruit.bumpMap=core.bumpMap=dirty;fruit.bumpScale=.032;core.bumpScale=.052
 for(let m of [white,fruit,green,core])m.side=T.DoubleSide
 const parts=[green,white,fruit,core].map(m=>{
  let geo=new T.BufferGeometry(),o=mesh(root,geo,m)
  o.frustumCulled=false
  return {geo,verts:[],uv:[],ix:[],o}
 })
 const cols=[-.31,.35,.86,1.49,2.47,3.1,3.95,4.62,5.29,tau-.31]
 const W=14,H=32
 function boundary(j,k){
  const n=j%9,f=k/H
  return cols[j]+(.09*sin(9*f+n*2)+.047*sin(16*f+n)+.015*sin(31*f+2*n)+.009*sin(72*f+8*n))+(n===0?.23*(.49-f):0)
 }
 function split(j,u){
  let a=cols[j]+(cols[j+1]-cols[j])*u
  return .515+.125*sin(3*a+1.4)+.045*cos(7*a)+.013*sin(21*a)+.006*sin(64*a)
 }
 function node(j,i,k,layer,band,offset){
  let b=parts[layer],index=b.verts.length,u=i/W
  let a=boundary(j,k)*(1-u)+boundary(j+1,k)*u
  let f=k/H+(split(j,u)-.5)*sin(pi*k/H)
  let t=f*pi,sa=sin(a),ca=cos(a),r=sin(t)
  let seam=i<W/2?j:(j+1)%9
  let sign=i<W/2?1:-1
  let start=[.225,.26,.31,.24,.35,.3,.35,.33,.275][seam]+Math.abs(f-.64)*.285
  let gap=(seam===0?.169:seam===1?.065:.052+.033*sin(8*seam))*(.36+.64*sin(t))*(1+.42*sin(f*7+seam+3))
  b.verts.push({sa,ca,r,y:-cos(t),j,u,f,offset,band,start,gap,sign,weight:Math.pow(Math.abs(2*u-1),1.48),w:1-Math.abs(2*k/H-1),noise:random()-.5})
  b.uv.push(a/tau+.3,f)
  return index
 }
 function grid(b,w,h,v){
  let base=b.verts.length
  for(let k=0;k<=h;k++)for(let i=0;i<=w;i++){
   v(i,k)
   if(k*i){let p=base+k*(w+1)+i;b.ix.push(p-w-2,p-w-1,p,p-w-2,p,p-1)}
  }
 }
 for(let j=0;j<9;j++){
  for(let band=0;band<2;band++){
   let start=band*H/2
   grid(parts[0],W,H/2,(i,k)=>node(j,i,start+k,0,band,0))
   for(let layer=1;layer<=2;layer++){
    let depths=layer===1?[0,.064]:[.064,.32]
    for(let side of [0,W])grid(parts[layer],1,H/2,(i,k)=>node(j,side,k+start,layer,band,depths[i]))
    grid(parts[layer],W,1,(i,k)=>node(j,i,H/2,layer,band,depths[k]))
   }
  }
  grid(parts[3],W,H,(i,k)=>node(j,i,k,3,0,.14))
 }
 for(let b of parts){
  b.pos=new T.BufferAttribute(new Float32Array(3*b.verts.length),3).setUsage(T.DynamicDrawUsage)
  b.geo.setAttribute('position',b.pos);b.geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));b.geo.setIndex(b.ix)
 }
 let last=-1
 function deform(q,p){
  if(q===last)return
  last=q
  const h=Math.max(.006,1.04*(1-q)),flatten=1+.51*q,bulge=1+.21*q+.16*q*q
  let tear=ease(.34,.53,p),collapse=ease(.53,.98,p)
  for(let b of parts){
   const inside=b===parts[3],skin=b===parts[0]
   b.o.visible=skin||p>.22
   if(!b.o.visible)continue
   let idx=0
   for(let v of b.verts){
    let {sa,ca,r,y,j,u,f,offset,band,start,gap,sign,weight,w,noise}=v
    let open=inside?0:weight*sign*(.012*ease(start,start+.039,p)+gap*ease(start+.085,start+.235,p)*(1+.48*collapse))
    let flap=inside?0:ease(.305+.04*sin(j*4),.52,p)*w*w
    let stretch=inside?0:flap*(band?1:-1)*(.035+.038*sin(j*7+u*4)+.097*collapse)
    let fold=inside?0:tear*(.031*sin(j*3+band*2)+.047*cos(u*pi+j+band)+collapse*(.055*sin(16*f+j)+.1*sin(j*17)))
    let lip=inside?0:ease(.72,.98,p)*(.43+.25*sin(j*4+band)+.1*cos(u*4+j))*r*r
    let radius=(r*(bulge-offset)+fold+lip)* (1+.011*sin(9*f+8*sa)+.008*sin(15*f+6*ca))
    if(inside)radius+=.018*noise*tear
    let z=y*flatten*(1-offset*.8)+stretch
    let py=h*(1+clamp(z,-1,1))+ease(2.13,2.34,radius*1.09)*(.046+.03*sin(13*f+sa*6))
    b.pos.setXYZ(idx++,1.16*sa*radius+ca*open,py,1.08*ca*radius-sa*open)
   }
   b.pos.needsUpdate=true;b.geo.computeVertexNormals()
   if(skin&&p<.34){
    let norm=b.geo.attributes.normal
    for(let i=0;i<b.verts.length;i++){
     let v=b.verts[i],s=ease(.205,.34,p),k=1-ease(.88,1,Math.abs(v.y*flatten))
     norm.setXYZ(i,norm.getX(i)*s+(1-s)*v.sa*v.r*k,norm.getY(i)*s+(1-s)*v.y,norm.getZ(i)*s+(1-s)*v.ca*v.r*k)
    }
    b.geo.normalizeNormals()
   }
  }
 }
 // A shallow meniscus with travelling ripples and a non-circular wet front.
 const liquid=mat(0x87000a,.18,.23),fluid=new T.BufferGeometry()
 liquid.envMapIntensity=.48
 const ring=mesh(root,fluid,liquid);ring.castShadow=false;ring.frustumCulled=false
 let N=180,M=22,P=new T.BufferAttribute(new Float32Array(3*(N+1)*(M+1)),3),ix=[]
 for(let k=1;k<=M;k++)for(let i=1;i<=N;i++){
  let l=k*(N+1)+i;ix.push(l-N-2,l,l-N-1,l-N-2,l-1,l)
 }
 fluid.setIndex(ix);fluid.setAttribute('position',P)
 function spread(p,t){
  ring.visible=p>.063
  if(!ring.visible)return
  let size=.45+.93*ease(.063,.24,p)+1.51*ease(.21,.665,p)+.52*ease(.6,.97,p)
  for(let i=0;i<=N;i++){
   let a=tau*i/N,s=sin(a),c=cos(a)
   let r=size*(1+.047*sin(5*a+t*.42)+.032*sin(9*a-2*p)+.019*sin(17*a+p*4)+.008*sin(35*a+t)+.006*sin(51*a))
   for(let k=0;k<=M;k++){
    let f=k/M,d=r*f
    let wave=.005*sin(19*d-15*t+sin(a*7))+.003*cos(31*d-9*t+3*a)
    let y=.022+wave*(1-.69*f)+.007*ease(.89,.97,f)-.026*ease(.97,1,f)
    P.setXYZ(k*(N+1)+i,s*d,y,c*d*.83)
   }
  }
  P.needsUpdate=true;fluid.computeVertexNormals()
 }
 const tmp=new T.Object3D(),color=new T.Color(),particles=[]
 function batch(geo,m,count){
  let o=put(root,new T.InstancedMesh(geo,m,count));o.frustumCulled=false;o.count=0;o.receiveShadow=true
  return o
 }
 let spray=batch(new T.SphereGeometry(1,7,5),mat(0xffffff,.02,.16),650)
 let chunks=batch(new T.DodecahedronGeometry(1,0),mat(0xffffff,0,.37),270)
 chunks.castShadow=true
 let pits=batch(new T.SphereGeometry(1,7,4),mat(0x1e0d08,0,.26),38)
 const palette=[0xcb071c,0xf62035,0xa70615,0xff4651,0xdc1529]
 function jet(angle,count,speed,height,radius,force){
  let slope=rand()*.26
  for(let n=0;n<count;n++){
   let a=angle+(rand()-.5)*(.21+rand()*.8),s=sin(a),c=cos(a)
   let m=rand()<.23?chunks:spray
   if(force&&rand()<.048)m=pits
   if(m.count>=m.instanceMatrix.count)continue
   let i=m.count++,v=speed*(.16+.84*rand()),sz=m===pits?.025:m===chunks?.013+.044*rand()**2:.007+.023*rand()**2
   if(m!==pits)m.setColorAt(i,color.setHex(palette[Math.floor(rand()*palette.length)]))
   particles.push({m,i,delay:rand()*.12,x:s*radius,y:height*(.58+rand()*.53),z:c*radius*.94,vx:v*s,vz:v*c,vy:.18+rand()*(force?1.55:.61)+v*slope,sz,a,spin:rand()*9,stuck:false})
  }
 }
 function move(dt,q){
  for(let d of particles){
   if(d.stuck)continue
   if(d.delay>0){d.delay-=dt;tmp.scale.setScalar(0);tmp.updateMatrix();d.m.setMatrixAt(d.i,tmp.matrix);continue}
   let {m,i,sz}=d
   d.vy-=12*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt
   let r=d.x*d.x+d.z*d.z,limit=2.08*(1-q)
   if(r<4.5&&d.y>limit-sz){d.y=limit-sz;d.vy=-Math.abs(d.vy)*.3}
   let floor=sz*.47+.017
   if(d.y<floor&&Math.abs(d.x)<3.84&&Math.abs(d.z)<3.11){
    d.y=floor;d.vx*=.54;d.vz*=.54;d.vy*=-.18
    if(Math.abs(d.vy)<.21)d.stuck=true
   }
   if(d.y< -3)d.stuck=true
   tmp.position.set(d.x,d.y,d.z)
   if(m===spray){
    let len=1+Math.min(3,Math.hypot(d.vx,d.vz)*.52)
    tmp.rotation.set(d.stuck?0:-Math.atan2(d.vy,Math.hypot(d.vx,d.vz)),d.a,0,'YXZ')
    tmp.scale.setScalar(sz);tmp.scale.y*=d.stuck?.26:1;tmp.scale.z*=d.stuck?1.85:len
    if(d.stuck)tmp.scale.x*=1.53
   }else{
    tmp.rotation.set(d.stuck?0:d.spin+=dt*5,d.a,0)
    tmp.scale.set(sz,m===pits?.38*sz:.7*sz,sz*(m===pits?1.85:1.3))
   }
   tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix)
  }
  for(let m of [spray,chunks,pits]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 let peak=0,time=0,pressure=0,next=.054
 function step(dt,q,spike){
  time+=dt
  let p=clamp(q*(spike?1.57:1))
  let old=peak;peak=Math.max(p,peak)
  pressure=Math.max(q,peak*(spike?.615:.953)*ease(.06,.28,peak))
  while(peak>=next){
   let a=rand()*tau
   jet(a,10,1.1+rand()*1.75,.048,.43+Math.sqrt(next)*.86,false)
   next+=.021
  }
  for(let [t,a,n,s] of [[.09,.17,39,5],[.167,-1.38,31,6],[.248,.39,28,4],[.326,-.29,37,4],[.4,-.33,86,6.8],[.437,1.33,59,5.4],[.54,-1.14,56,5.9],[.72,.6,56,5],[.84,-.29,43,5.5]]){
   if(old<t&&peak>=t){
    jet(a,n,s,t<.19?.065:(1-pressure)*(.48+rand()*.54),t<.19?.74:1.14+t*.21,t>.32)
    sound(t)
   }
  }
  move(dt,pressure)
 }
 function draw(){deform(pressure,peak);spread(peak,time)}
 return {step,draw}
}
