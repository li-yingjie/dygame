import {buzz} from './haptics.js'
import {watermelon} from './melon.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const $=id=>document.getElementById(id), pi=Math.PI, sin=Math.sin,cos=Math.cos,R=Math.random, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
const scene=new T.Scene,cam=new T.PerspectiveCamera(32,1,.1,70)
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function noise(c,w,h,n){
 let d=c.getImageData(0,0,w,h)
 for(let i=0;i<d.data.length;i+=4){let v=(R()-.5)*n;for(let k=0;k<3;k++)d.data[i+k]+=v}
 c.putImageData(d,0,0)
}
let env=texture(1024,512,c=>{
 c.fillStyle='#232029';c.fillRect(0,0,1024,512)
 for(let [x,w,col,y=60,h=250] of [[0,90,'#bbb5ab'],[130,40,'#fff'],[180,10,'#fff'],[225,90,'#4daff0'],[340,38,'#fff'],[425,170,'#aaa'],[640,80,'#ffbf70'],[757,54,'#fff'],[835,10,'#fff'],[900,63,'#ffc774'],[0,1024,'#e5e6df',0,110],[0,1024,'#70615a',352,160]]){c.fillStyle=col;c.fillRect(x,y,w,h)}
})
env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
scene.background=new T.Color(0x252428)
function mat(color,metalness=0,roughness=.45,map){return new T.MeshStandardMaterial({color,metalness,roughness,map:map||null})}
function pmat(opts){return new T.MeshPhysicalMaterial(opts)}
function put(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
const group=(p,...v)=>put(p,new T.Group,...v)
function mesh(p,g,m,...v){let a=put(p,new T.Mesh(g,m),...v);a.castShadow=a.receiveShadow=true;return a}
const box=(p,m,w,h,d,x,y,z,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
const cyl=(p,m,r,h,x,y,z,n=80,r2=r)=>mesh(p,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)
function ball(p,m,w,h,d,x,y,z){let a=mesh(p,new T.SphereGeometry(1,48,32),m,x,y,z);a.scale.set(w,h,d);return a}
function plane(p,t,w,h,x,y,z,flat=false){let a=put(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false})),x,y,z);if(flat)a.rotation.x=-pi/2;return a}
function light(s,col,k,x,y,z){let l=put(s,new T.DirectionalLight(col,k),x,y,z);return l}
let key=light(scene,0xffe4be,2.45,5,8,4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,bottom:-7,top:7,far:28});key.shadow.normalBias=.012;key.shadow.bias=-.0002
light(scene,0x98dfff,1.15,-6,3,2)
put(scene,new T.HemisphereLight(0xfffaff,0x998377,.53))
for(let i of [-1,1])put(scene,new T.PointLight(i<0?0x00afff:0xff8c24,46,11),i*4,3,-2.8)
const flashLight=put(scene,new T.PointLight(0xfff0b0,0,9),0,1.1,.4)
const brush=texture(1024,512,(c,w,h)=>{
 c.fillStyle='#aeaeae';c.fillRect(0,0,w,h)
 for(let i=0;i<9000;i++){c.fillStyle=R()<.5?'#fff1':'#0001';c.fillRect(R()*w-130,R()*h,R()*340,.8)}
 noise(c,w,h,28)
})
const dirty=texture(1024,1024,(c,w,h)=>{
 c.fillStyle='#aaa';c.fillRect(0,0,w,h)
 for(let i=0;i<4600;i++){let x=R()*w,y=R()*h,r=R()**4*100+2,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,R()<.5?'#2318072c':'#ffffff22');g.addColorStop(1,'#7770');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 noise(c,w,h,42)
})
const steel=mat(0xffffff,.77,.32,brush),chrome=mat(0xffffff,.96,.14),iron=mat(0x414750,.78,.36),orange=mat(0xff7905,.4,.33),black=mat(0x191a20,.5),slab=mat(0xc7c7cd,.68,.48,dirty)
const coinMat=mat(0xffc928,.9,.16)
steel.bumpMap=brush;steel.bumpScale=.009;slab.bumpMap=dirty;slab.bumpScale=.018
const brick=texture(1536,768,(c,w,h)=>{
 c.fillStyle='#444040';c.fillRect(0,0,w,h)
 for(let j=0;j<6;j++)for(let i=-1;i<6;i++){let x=256*i+j%2*128,y=j*128,b=70+R()*22;c.fillStyle='#262424';c.fillRect(x,y,255,127);c.fillStyle='#85817b';c.fillRect(x+2,y+3,252,124);c.fillStyle='rgb('+b+','+(b-4)+','+(b-8)+')';c.fillRect(x+3,y+5,251,122)}
 noise(c,w,h,19)
})
brick.repeat.set(2,1.4)
let wall=mat(0xffffff,0,.94,brick);wall.bumpMap=brick;wall.bumpScale=.09
box(scene,wall,34,12,.2,0,2,-6)
const stripe=texture(1024,64,c=>{c.fillStyle='#ffb408';c.fillRect(0,0,1024,64);c.fillStyle='#16171b';for(let i=-1;i<16;i++){c.beginPath();c.moveTo(i*64,64);c.lineTo(i*64+32,64);c.lineTo(i*64+68,0);c.lineTo(i*64+36,0);c.fill()}noise(c,1024,64,40)})
function bolt(p,x,y,z,front=false){let a=group(p,x,y,z);if(front)a.rotation.x=pi/2;cyl(a,iron,.125,.03,0,0,0);cyl(a,steel,.099,.095,0,.055,0,6)}
for(let i of [-1,1]){
 let x=i*4.5
 box(scene,orange,.78,11,1.18,x,4,-.65,.055)
 box(scene,orange,1.02,11,.16,x,4,-.02,.03)
 box(scene,orange,1.27,.24,2,x,-.31,-.4,.045)
 for(let h=0;h<7;h++)bolt(scene,x,h+.32,.07,true)
 for(let a of [-.4,.4])bolt(scene,x+a,-.19,.35)
 for(let a of [3,6.9,7.18]){cyl(scene,iron,.069,13,i*a,2,-5.68);for(let y of [-1,2.6,5])cyl(scene,steel,.086,.14,i*a,y,-5.68)}
 box(scene,black,.32,4,.21,6.24*i,2.4,-4.95,.06)
 box(scene,new T.MeshBasicMaterial({color:i<0?0xb9ffff:0xffedba}),.135,3.7,.22,6.24*i,2.4,-4.9,.06)
}
box(scene,iron,10.8,3,6.6,0,-2.15,0,.08)
box(scene,orange,11,.35,6.8,0,-.53,0,.055)
box(scene,mat(0xffffff,.3,.5,stripe),10.95,.2,.02,0,-.56,3.405)
box(scene,slab,7.76,.42,6.28,0,-.214,0,.055)
box(scene,steel,7.72,.33,.034,0,-.213,3.136,.014)
const gauge=group(scene,-4.51,2.19,.32)
cyl(gauge,iron,.74,.43,0,0,0).rotation.x=pi/2
cyl(gauge,chrome,.69,.08,0,0,.22).rotation.x=pi/2
plane(gauge,texture(512,512,c=>{
 c.translate(256,256);c.fillStyle='#efece0';c.beginPath();c.arc(0,0,252,0,7);c.fill()
 c.textAlign='center';c.font='bold 29px Arial';c.fillStyle='#232329';c.fillText('MPa',0,110)
 for(let i=0;i<=50;i++){let a=(i/50-.5)*4.72;c.save();c.rotate(a);c.fillStyle=i>=40?'#be3724':'#29292b';c.fillRect(-3,-233,6,i%5?20:39);c.restore();if(!(i%5))c.fillText(i*2,sin(a)*163,-cos(a)*163+10)}
}),1.28,1.28,0,0,.267)
let needle=group(gauge,0,0,.28);box(needle,mat(0xee2606),.033,.55,.02,0,.17,0);ball(gauge,iron,.069,.069,.035,0,0,.3)
let panel=group(scene,4.51,2.1,.23)
box(panel,iron,.77,1.64,.37,0,0,0,.07)
for(let i=0;i<3;i++){let y=.49-i*.49;cyl(panel,black,.203,.09,0,y,.21).rotation.x=pi/2;ball(panel,mat([0xd62409,0xf89c0a,0x27ca68][i],.2,.23),.15,.15,.113,0,y,.276)}
const ram=group(scene)
cyl(ram,iron,2.07,.035,0,.023,0)
cyl(ram,steel,2.125,.07,0,.065,0,128,2.075)
cyl(ram,steel,2.125,.38,0,.29,0,128)
cyl(ram,chrome,2.09,.035,0,.495,0,128,2.125)
box(ram,steel,2.16,.155,2.16,0,.59,0,.035)
for(let x of [-.89,.89])for(let z of [-.89,.89])bolt(ram,x,.675,z)
cyl(ram,steel,.89,.25,0,.79,0);cyl(ram,chrome,.73,.15,0,.99,0);cyl(ram,chrome,.549,8,0,5,0)
let teeth=group(ram)
for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)if(i*i+j*j<31)cyl(teeth,steel,.172,.4,i*.336,-.19,j*.336,12,.005)
const shadow=plane(scene,texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#090400fa');g.addColorStop(.46,'#09040097');g.addColorStop(1,'#09040000');c.fillStyle=g;c.fillRect(0,0,128,128)}),2.72,2.25,0,.012,0,true)

// 高写实程序化 PBR 贴图
const rind=texture(1024,512,(c,w,h)=>{
 let d=c.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=2*pi*x/w,v=y/512,a=4*sin(u*7+v*14)+2*sin(u*22-v*31)+sin(u*50+v*59)+.6*sin(u*79+v*143)
  let k=sin(15*u+a*.21+.25*R())+.44*sin(30*u+a*.43)+.22*sin(44*u-a)+.14*sin(u*108+v*99)
  let t=clamp(k*3+.65),l=sin(u*88+v*25)*5+R()*26+sin(v*43+u*21)*5
  d.data.set([10+123*t+l,51+129*t+l,31+49*t+l*.63,255],(y*w+x)*4)
 }c.putImageData(d,0,0)
})
const label=texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#b50610');g.addColorStop(.25,'#d90b17');g.addColorStop(.5,'#b80711');g.addColorStop(.75,'#df0d19');g.addColorStop(1,'#b50610')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#ffffff22';c.fillRect(0,0,w,26);c.fillRect(0,h-26,w,26)
 c.fillStyle='#fff';c.textAlign='center'
 for(let x of [128,384]){
  c.font='italic 900 84px Georgia,serif';c.fillText('Cola',x,268)
  c.font='700 18px Arial';c.fillStyle='#ffffffdd';c.fillText('ORIGINAL TASTE',x,308)
  c.font='600 12px Arial';c.fillStyle='#ffffff99';c.fillText('330 ml · SPARKLING',x,468)
  c.fillStyle='#fff'
 }
 c.beginPath();c.moveTo(0,375);c.bezierCurveTo(150,295,330,455,512,375);c.bezierCurveTo(330,495,150,320,0,398);c.fill()
 // 冷凝水珠高光点
 for(let i=0;i<140;i++){
  let x=R()*w,y=40+R()*(h-80),r=1.2+R()*3.2
  c.fillStyle='#00000028';c.beginPath();c.arc(x+1,y+1.4,r,0,7);c.fill()
  c.fillStyle='#ffffff55';c.beginPath();c.arc(x,y,r*.85,0,7);c.fill()
 }
})
const doughTex=texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#b86320');g.addColorStop(.38,'#d48335');g.addColorStop(.5,'#efd195');g.addColorStop(.62,'#d48335');g.addColorStop(1,'#b05b1b')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<3200;i++){
  let x=R()*w,y=R()*h,r=.8+R()*2.6
  c.fillStyle=R()<.5?'#6a320828':'#fff2cc22';c.beginPath();c.arc(x,y,r,0,7);c.fill()
 }
 noise(c,w,h,22)
})
const eggTex=texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f6e9d7');g.addColorStop(.5,'#eed7bc');g.addColorStop(1,'#e2c5a4')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<2400;i++){
  let x=R()*w,y=R()*h,r=.6+R()*1.8
  c.fillStyle=R()<.7?'#b3896420':'#ffffff28';c.beginPath();c.arc(x,y,r,0,7);c.fill()
 }
 for(let i=0;i<90;i++){
  let x=R()*w,y=R()*h,r=1+R()*2.4
  c.fillStyle='#8c5c3833';c.beginPath();c.arc(x,y,r,0,7);c.fill()
 }
 noise(c,w,h,12)
})
const orangeTex=texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f47408');g.addColorStop(.5,'#ff870a');g.addColorStop(1,'#e86504')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<4200;i++){
  let x=R()*w,y=R()*h,r=1.1+R()*2.1
  c.fillStyle='#a8420042';c.beginPath();c.arc(x,y,r,0,7);c.fill()
  c.fillStyle='#ffb64733';c.beginPath();c.arc(x-.6,y-.6,r*.6,0,7);c.fill()
 }
 noise(c,w,h,16)
})
const iceTex=texture(512,512,(c,w,h)=>{
 c.fillStyle='#9aa4ad';c.fillRect(0,0,w,h)
 for(let i=0;i<26;i++){
  c.strokeStyle=R()<.5?'#ffffff66':'#2c384455';c.lineWidth=.8+R()*1.8
  c.beginPath();let x=R()*w,y=R()*h;c.moveTo(x,y)
  for(let s=0;s<5;s++){x+=(R()-.5)*110;y+=(R()-.5)*110;c.lineTo(x,y)}
  c.stroke()
 }
 for(let i=0;i<900;i++){c.fillStyle='#ffffff28';c.beginPath();c.arc(R()*w,R()*h,1+R()*4,0,7);c.fill()}
 noise(c,w,h,18)
})
const pasteTex=texture(512,256,(c,w,h)=>{
 c.fillStyle='#f6fbff';c.fillRect(0,0,w,h)
 c.fillStyle='#198ce8';c.fillRect(0,0,w,68);c.fillRect(0,h-34,w,34)
 c.fillStyle='#24d4c8';c.fillRect(0,68,w,20)
 c.fillStyle='#0c5aa6';c.font='italic 900 54px Arial';c.textAlign='center';c.fillText('MINT+',256,162)
 c.fillStyle='#198ce8';c.font='700 20px Arial';c.fillText('FRESH GEL · 120g',256,198)
})
const clockFaceTex=texture(512,512,c=>{
 c.translate(256,256);c.fillStyle='#faf6ec';c.beginPath();c.arc(0,0,248,0,7);c.fill()
 c.strokeStyle='#222';c.lineWidth=8;c.beginPath();c.arc(0,0,236,0,7);c.stroke()
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1b1d21';c.font='900 42px Georgia,serif'
 for(let i=1;i<=12;i++){let a=i*pi/6;c.fillText(String(i),sin(a)*176,-cos(a)*176)}
 for(let i=0;i<60;i++){let a=i*pi/30;c.save();c.rotate(a);c.fillStyle=i%5?'#888':'#1d1f24';c.fillRect(-3,-228,6,i%5?12:24);c.restore()}
 c.save();c.rotate(-1.1);c.fillStyle='#1b1d21';c.fillRect(-8,-118,16,132);c.restore()
 c.save();c.rotate(.55);c.fillStyle='#1b1d21';c.fillRect(-5,-165,10,180);c.restore()
 c.save();c.rotate(2.4);c.fillStyle='#d92323';c.fillRect(-2.5,-178,5,212);c.restore()
 c.fillStyle='#d92323';c.beginPath();c.arc(0,0,14,0,7);c.fill()
})
const lcdTex=texture(256,256,(c,w,h)=>{
 c.fillStyle='#8ead4c';c.fillRect(0,0,w,h)
 c.fillStyle='#6c8c33'
 for(let y=0;y<h;y+=8)c.fillRect(0,y,w,1.5)
 c.fillStyle='#243814'
 for(let [x,y,rw,rh] of [[28,184,200,18],[44,144,36,40],[156,120,44,64],[96,68,52,22],[110,48,24,20],[182,52,28,28]])c.fillRect(x,y,rw,rh)
 c.font='bold 22px monospace';c.fillText('SCORE 999',26,34)
})
const coffeeSleeveTex=texture(512,256,(c,w,h)=>{
 c.fillStyle='#c99b66';c.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=8){c.fillStyle=x%16?'#b8885233':'#e0b68222';c.fillRect(x,0,4,h)}
 c.fillStyle='#1f5e3b';c.beginPath();c.arc(256,128,74,0,7);c.fill()
 c.fillStyle='#fff';c.textAlign='center';c.font='900 38px "PingFang SC",sans-serif';c.fillText('冰美式',256,126)
 c.font='700 18px Arial';c.fillStyle='#d6f5e3';c.fillText('ICED · 续命',256,158)
})
const punchLcdTex=texture(256,160,(c,w,h)=>{
 c.fillStyle='#0d2940';c.fillRect(0,0,w,h)
 c.strokeStyle='#2cc7ff66';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16)
 c.fillStyle='#58e1ff';c.font='900 54px monospace';c.textAlign='center';c.fillText('09:01',128,78)
 c.fillStyle='#ff5959';c.fillRect(48,98,160,38)
 c.fillStyle='#fff';c.font='900 24px "PingFang SC",sans-serif';c.fillText('迟到打卡',128,125)
})
const laptopScreenTex=texture(512,320,(c,w,h)=>{
 c.fillStyle='#1b2230';c.fillRect(0,0,w,h)
 c.fillStyle='#2a3448';c.fillRect(0,0,w,36)
 c.fillStyle='#ff5f56';c.beginPath();c.arc(24,18,7,0,7);c.fill()
 c.fillStyle='#ffbd2e';c.beginPath();c.arc(46,18,7,0,7);c.fill()
 c.fillStyle='#27c93f';c.beginPath();c.arc(68,18,7,0,7);c.fill()
 c.fillStyle='#e4eaf5';c.font='700 18px monospace';c.fillText('需求_终版_v9_改.pptx',102,24)
 c.fillStyle='#ffffff';c.fillRect(38,56,436,228)
 c.fillStyle='#2b579a';c.fillRect(38,56,436,42)
 c.fillStyle='#fff';c.font='900 24px "PingFang SC",sans-serif';c.fillText('Q4 紧急加班对齐会',56,85)
 c.fillStyle='#4a5568';for(let y=120;y<240;y+=28)c.fillRect(62,y,240+((y*7)%120),12)
 c.fillStyle='#e53e3e';c.fillRect(280,178,176,84)
 c.fillStyle='#fff';c.font='900 22px "PingFang SC",sans-serif';c.fillText('再改一版!',316,228)
})

const green=pmat({color:0xffffff,metalness:0,roughness:.36,map:rind,bumpMap:rind,bumpScale:.01,clearcoat:.28,clearcoatRoughness:.42})
const stemMat=mat(0x3a6e22,0,.62)
const red=mat(0xef1021,0,.25)
const pink=pmat({color:0xffb2bc,metalness:0,roughness:.16,clearcoat:.95,clearcoatRoughness:.06})
const pinkDeep=pmat({color:0xf47a8e,metalness:0,roughness:.24,clearcoat:.6})
const gold=pmat({color:0xffc314,metalness:0,roughness:.34,clearcoat:.34,clearcoatRoughness:.42})
const white=mat(0xffffff,0,.22)
const beak=pmat({color:0xff5d0a,metalness:0,roughness:.3,clearcoat:.35})
const milk=mat(0xffffff,0,.56,eggTex);milk.bumpMap=eggTex;milk.bumpScale=.014
const glass=pmat({color:0xe5f8ff,metalness:.04,roughness:.06,transparent:true,opacity:.38,clearcoat:1,clearcoatRoughness:.04,ior:1.5})
const iceMat=pmat({color:0xdaf5ff,metalness:.04,roughness:.08,transparent:true,opacity:.56,clearcoat:1,clearcoatRoughness:.05,bumpMap:iceTex,bumpScale:.032})
const frostMat=mat(0xffffff,0,.7);frostMat.transparent=true;frostMat.opacity=.34
const colaMat=mat(0xffffff,.62,.22,label)
const doughMat=mat(0xffffff,0,.72,doughTex);doughMat.bumpMap=doughTex;doughMat.bumpScale=.028
const glazeMat=pmat({color:0xff5d96,metalness:0,roughness:.14,clearcoat:.92,clearcoatRoughness:.08})
const citrusMat=pmat({color:0xffffff,metalness:0,roughness:.34,map:orangeTex,bumpMap:orangeTex,bumpScale:.045,clearcoat:.42,clearcoatRoughness:.36})
const leafMat=pmat({color:0x3c8f18,metalness:0,roughness:.38,clearcoat:.28})
const cubeCols=[0xe62229,0x1967e5,0x18a94e,0xffcf14,0xff7414,0xf5f6f8].map(c=>pmat({color:c,roughness:.18,clearcoat:.85,clearcoatRoughness:.1}))
const pasteMat=pmat({color:0xffffff,roughness:.24,clearcoat:.55,map:pasteTex})
const mintGel=pmat({color:0x32d4db,roughness:.16,clearcoat:.82})
const clockRed=pmat({color:0xd82520,metalness:.36,roughness:.22,clearcoat:.85})
const clockFace=mat(0xffffff,0,.35,clockFaceTex)
const bubbleMat=pmat({color:0xe8f6ff,metalness:.02,roughness:.12,transparent:true,opacity:.52,clearcoat:1,clearcoatRoughness:.06})
const kraftMat=mat(0xb88652,0,.85)
const kbBody=mat(0x30353e,.62,.34),kbKey=mat(0xd7dce3,0,.46),kbDark=mat(0x525a66,0,.48)
const gbShell=mat(0xdcd8cc,0,.48),gbBezel=mat(0x4b515c,0,.42),gbBtn=pmat({color:0xb51f5a,roughness:.25,clearcoat:.5}),gbLcd=mat(0xffffff,0,.35,lcdTex),pcbMat=mat(0x1f6e38,.28,.4)
const coffeeMat=pmat({color:0x2b1307,roughness:.12,clearcoat:.85,transparent:true,opacity:.92})
const sleeveMat=mat(0xffffff,0,.78,coffeeSleeveTex)
const strawMat=mat(0x0b7a43,0,.32)
const mouseShell=pmat({color:0xd8dde5,metalness:.18,roughness:.24,clearcoat:.65})
const punchBody=mat(0x232730,.42,.38),punchLcd=new T.MeshBasicMaterial({map:punchLcdTex})
const staplerBlue=pmat({color:0x1b64c9,metalness:.35,roughness:.26,clearcoat:.72})
const laptopAlu=mat(0xcad0da,.82,.26),laptopLcd=new T.MeshBasicMaterial({map:laptopScreenTex})
const thermosMat=pmat({color:0x1c2028,metalness:.55,roughness:.38,clearcoat:.22})
const gojiMat=pmat({color:0xd62418,roughness:.28,clearcoat:.45})
red.side=milk.side=T.DoubleSide

const items=['西瓜','存钱罐','可乐','灯泡','小黄鸭','甜甜圈','冰块','鸡蛋','橙子','魔方','牙膏','闹钟','泡泡纸','键盘','掌机','冰美式','鼠标','打卡机','订书机','笔记本','保温杯']
const matTags=['多汁果皮','釉面陶瓷','拉丝铝罐','脆性玻璃','软弹橡胶','烘焙糖霜','晶莹冰块','薄壳流心','鲜嫩柑橘','塑料拼块','软管挤膏','金属机芯','气泡爆破','机械键帽','电子电路','续命冰咖','微动塑料','硬核考勤','弹簧钢体','铝合金本','304不锈钢']
const prices=[0,0,0,0,0,30,50,70,100,40,60,80,90,120,150,50,70,110,85,160,180]
const rewards=[10,15,10,10,10,15,20,25,30,20,25,30,30,35,45,25,30,40,30,55,65]
const heights=[2.08,1.92,2.35,2.25,1.94,1.96,1.8,2.19,2,1.68,1.05,2.15,1.82,.72,1.98,2.38,.78,1.92,.88,1.76,2.42]
// 现实物理硬度参数：
// spd=接触后下压速度(越小阻力越大), mpa=极限压力(MPa), drop=破碎后是否瞬间泄压,
// shk=破碎震屏强度, hit=破碎顿挫停顿(秒), tier=硬度标签, cls=标签配色类
const physicsProfile=[
 {spd:.56,mpa:38,  drop:true, shk:.09, hit:.015,tier:'中等 · 韧皮',  cls:''},       // 0 西瓜
 {spd:.38,mpa:62,  drop:true, shk:.11, hit:.032,tier:'硬脆 · 陶瓷',  cls:''},       // 1 存钱罐
 {spd:.58,mpa:46,  drop:false,shk:.07, hit:.012,tier:'中硬 · 铝罐',  cls:''},       // 2 可乐
 {spd:.95,mpa:6.8, drop:true, shk:.04, hit:.008,tier:'极脆 · 玻璃',  cls:'soft'},   // 3 灯泡
 {spd:.82,mpa:18,  drop:false,shk:.04, hit:0,   tier:'软弹 · 橡胶',  cls:'soft'},   // 4 小黄鸭
 {spd:.98,mpa:12,  drop:false,shk:.035,hit:0,   tier:'极软 · 烘焙',  cls:'soft'},   // 5 甜甜圈
 {spd:.34,mpa:76,  drop:true, shk:.12, hit:.036,tier:'坚硬 · 冰块',  cls:'extreme'},// 6 冰块
 {spd:1.12,mpa:4.5,drop:true, shk:.03, hit:0,   tier:'极脆 · 薄壳',  cls:'soft'},   // 7 鸡蛋
 {spd:.72,mpa:26,  drop:true, shk:.06, hit:.01, tier:'偏软 · 果皮',  cls:'soft'},   // 8 橙子
 {spd:.42,mpa:68,  drop:true, shk:.11, hit:.03, tier:'硬质 · ABS',   cls:''},       // 9 魔方
 {spd:1.05,mpa:14, drop:false,shk:.035,hit:0,   tier:'柔软 · 软管',  cls:'soft'},   // 10 牙膏
 {spd:.25,mpa:99.5,drop:true, shk:.16, hit:.048,tier:'超硬 · 金属',  cls:'extreme'},// 11 闹钟
 {spd:1.18,mpa:9.5,drop:false,shk:.03, hit:0,   tier:'极软 · 气泡',  cls:'soft'},   // 12 泡泡纸
 {spd:.29,mpa:91,  drop:true, shk:.14, hit:.042,tier:'超硬 · 铝壳',  cls:'extreme'},// 13 键盘
 {spd:.31,mpa:84,  drop:true, shk:.13, hit:.038,tier:'高硬 · 工程塑',cls:'extreme'},// 14 掌机
 {spd:.88,mpa:16,  drop:true, shk:.06, hit:.01, tier:'偏脆 · 塑杯',  cls:'soft'},   // 15 冰美式
 {spd:.48,mpa:54,  drop:true, shk:.09, hit:.022,tier:'硬质 · ABS',   cls:''},       // 16 鼠标
 {spd:.28,mpa:88,  drop:true, shk:.14, hit:.042,tier:'超硬 · 考勤机',cls:'extreme'},// 17 打卡机
 {spd:.34,mpa:74,  drop:true, shk:.12, hit:.034,tier:'高硬 · 弹簧钢',cls:'extreme'},// 18 订书机
 {spd:.25,mpa:96,  drop:true, shk:.16, hit:.046,tier:'超硬 · 铝合金',cls:'extreme'},// 19 笔记本
 {spd:.22,mpa:100, drop:true, shk:.18, hit:.052,tier:'极硬 · 304钢', cls:'extreme'} // 20 保温杯
]
// 按物品材质映射：接触、持续加压、破碎专属震动波形
const hapticProfile=[
 {c:'contact',p:'pressure',b:'burst'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_ceramic'},
 {c:'contact_hard',p:'pressure_crinkle',b:'burst_can'},
 {c:'contact_hard',p:'pressure_fragile',b:'burst_glass'},
 {c:'contact_soft',p:'pressure_soft',b:'burst_squish'},
 {c:'contact_soft',p:'pressure_soft',b:'burst_squish'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_ice'},
 {c:'contact_fragile',p:'pressure_fragile',b:'burst_egg'},
 {c:'contact',p:'pressure',b:'burst'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_blocks'},
 {c:'contact_soft',p:'pressure_soft',b:'burst_squish'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'},
 {c:'contact_soft',p:'pop',b:'burst_blocks'},
 {c:'contact_hard',p:'pressure_crinkle',b:'burst_blocks'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'},
 {c:'contact_fragile',p:'pressure_crinkle',b:'burst'},
 {c:'contact_hard',p:'pop',b:'burst_blocks'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'},
 {c:'contact_hard',p:'pressure_hard',b:'burst_metal'}
]
function model(id,p){
 let a=group(p),s=(m,...v)=>ball(a,m,...v)
 if(id===0){
  s(green,1.16,1.04,1.08,0,1.04,0).rotation.z=-.08
  let st=cyl(a,stemMat,.055,.22,-.04,2.08,0,12,.08);st.rotation.z=.22
  let st2=cyl(a,stemMat,.036,.16,-.11,2.18,0,10,.052);st2.rotation.z=.72
 }
 if(id===1){
  s(pink,1,.79,.84,0,.93,0)
  for(let i of [-1,1]){
   for(let j of [-1,1])s(pink,.22,.29,.21,.52*i,.255,j*.41)
   let ear=cyl(a,pink,.04,.58,i*.48,1.62,.22,20,.27);ear.rotation.z=-i*.36;ear.rotation.x=.14
   let inner=cyl(a,pinkDeep,.025,.38,i*.48,1.59,.28,16,.17);inner.rotation.z=-i*.36;inner.rotation.x=.14
   s(black,.078,.094,.06,.38*i,1.18,.735)
   s(white,.026,.026,.02,.38*i-.018,1.215,.782)
   s(pinkDeep,.15,.085,.048,.56*i,.94,.69)
  }
  s(pinkDeep,.36,.23,.18,0,.92,.835)
  for(let i of [-1,1])s(iron,.048,.084,.026,.132*i,.92,.999)
  box(a,black,.44,.035,.09,0,1.714,0)
  // 投币口插着半截闪亮金币
  let coin=cyl(a,coinMat,.21,.034,0,1.82,0,24);coin.rotation.set(pi/2,0,.18)
  let tail=mesh(a,new T.TorusGeometry(.13,.042,12,24,pi*1.55),pink,0,1.02,-.84);tail.rotation.y=pi/2
  a.rotation.y=-.29
 }
 if(id===2){
  // 注意：第一个 child 必须是主罐身，供折皱变形逻辑使用
  mesh(a,new T.CylinderGeometry(.676,.676,2,64,36),colaMat,0,1.17,0).rotation.y=pi/2
  for(let i of [-1,1]){
   cyl(a,steel,.575,.16,0,1.17+i*1.07,0,80,.675).rotation.z=i<0?pi:0
   cyl(a,chrome,.595,.055,0,1.17+i*1.15,0)
  }
  cyl(a,iron,.51,.02,0,2.318,0,48)
  cyl(a,steel,.05,.035,0,2.335,0,16)
  let tab=mesh(a,new T.TorusGeometry(.11,.022,10,24),chrome,0,2.345,-.12);tab.rotation.x=pi/2
  let sip=cyl(a,iron,.09,.015,0,2.33,.18,18);sip.scale.set(1.2,1,.8)
 }
 if(id===3){
  s(glass,.82,.85,.82,0,1.41,0);cyl(a,glass,.67,.56,0,.76,0,48,.31)
  cyl(a,glass,.085,.52,0,.88,0,18,.13)
  for(let i=0;i<6;i++){
   let r=mesh(a,new T.TorusGeometry(.298,.034,12,36),steel,0,.11+i*.078,0);r.rotation.x=pi/2;r.rotation.y=.08
  }
  cyl(a,steel,.285,.44,0,.31,0,36)
  cyl(a,black,.25,.085,0,.055,0,32,.14)
  s(chrome,.095,.045,.095,0,.018,0)
  for(let i of [-1,1])cyl(a,iron,.016,.88,.11*i,1.02,0,10).rotation.z=-i*.17
  let fil=mesh(a,new T.TorusGeometry(.21,.022,10,36,pi),new T.MeshBasicMaterial({color:0xffcb66}),0,1.42,0)
  fil.castShadow=false
  let fil2=mesh(a,new T.TorusGeometry(.16,.014,8,28,pi),new T.MeshBasicMaterial({color:0xffe9a6}),0,1.44,0)
  fil2.castShadow=false
 }
 if(id===4){
  s(gold,.85,.56,1.03,0,.55,0);s(gold,.66,.65,.63,0,1.27,.34)
  s(gold,.14,.18,.14,-.05,1.89,.32).rotation.z=.28
  s(gold,.1,.14,.1,.08,1.87,.29).rotation.z=-.35
  for(let i of [-1,1]){
   let wing=s(gold,.22,.33,.6,.69*i,.66,-.04);wing.rotation.z=-i*.14
   s(black,.086,.112,.07,.31*i,1.38,.885)
   s(white,.03,.03,.024,.31*i-.015,1.418,.945)
   s(pinkDeep,.11,.065,.038,.44*i,1.21,.82)
  }
  s(beak,.39,.105,.28,0,1.14,1);s(beak,.32,.078,.22,0,1.035,.985)
  let tail=s(gold,.32,.34,.36,0,.85,-.82);tail.rotation.x=-.35
  a.rotation.y=.51
 }
 if(id===5){
  mesh(a,new T.TorusGeometry(.66,.32,36,72),doughMat,0,.98,0)
  mesh(a,new T.TorusGeometry(.66,.306,36,72),glazeMat,0,.98,.075)
  // 波浪状垂坠糖霜滴落边缘
  for(let k=0;k<18;k++){
   let u=k*pi*2/18,rad=.94+.04*sin(k*3),dr=.085+.03*sin(k*5)
   s(glazeMat,dr,dr,dr*.82,rad*cos(u),.98+rad*sin(u),.055)
  }
  const sprColors=[gold,white,red,leafMat,new T.MeshStandardMaterial({color:0x5ce1ff,roughness:.25})]
  for(let j=0;j<80;j++){
   let u=R()*pi*2,r=.46+.38*R(),dz=.085+Math.sqrt(Math.max(.001,.095-(r-.66)**2))
   let sp=cyl(a,sprColors[j%sprColors.length],.018,.078,r*cos(u),.98+r*sin(u),dz,8)
   sp.rotation.set(R()*2,R()*2,R()*3)
  }
 }
 if(id===6){
  let c=box(a,iceMat,1.8,1.8,1.8,0,.9,0,.17);c.rotation.y=.3
  // 内部冰雾霜芯与悬浮气泡
  let core=box(a,frostMat,.92,.88,.92,0,.9,0,.25);core.rotation.set(.12,.38,.08);core.castShadow=false
  for(let k=0;k<14;k++){
   let bx=(R()-.5)*1.1,by=.35+R()*1.1,bz=(R()-.5)*1.1,br=.03+R()*.065
   let bub=ball(a,frostMat,br,br*1.15,br,bx,by,bz);bub.castShadow=false
  }
 }
 if(id===7){
  let e=s(milk,.81,1.095,.81,0,1.095,0),pos=e.geometry.attributes.position
  for(let i=0;i<pos.count;i++){let k=1-pos.getY(i)*.18;pos.setX(i,pos.getX(i)*k);pos.setZ(i,pos.getZ(i)*k)}
  e.geometry.computeVertexNormals()
 }
 if(id===8){
  s(citrusMat,1.02,.98,1.02,0,.98,0)
  // 五角星绿萼 + 木质小梗 + 鲜绿橘叶
  for(let k=0;k<5;k++){
   let ang=k*pi*2/5
   let sep=s(stemMat,.13,.04,.07,cos(ang)*.12,1.95,sin(ang)*.12);sep.rotation.y=-ang;sep.rotation.z=-.18
  }
  cyl(a,stemMat,.038,.14,0,2.01,0,10,.05)
  let lf1=s(leafMat,.36,.042,.16,.24,2.02,.03);lf1.rotation.set(.18,-.15,.22)
  let lf2=s(leafMat,.24,.035,.12,-.18,2.01,.1);lf2.rotation.set(-.12,.45,-.28)
 }
 if(id===9){
  // 3x3x3 经典魔方
  let g=group(a,0,.84,0);g.rotation.y=.48
  box(g,black,1.62,1.62,1.62,0,0,0,.08)
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
   let o=.825,st=.46
   box(g,cubeCols[0],st,st,.03,x*.52,y*.52,o,.01)
   box(g,cubeCols[4],st,st,.03,x*.52,y*.52,-o,.01)
   box(g,cubeCols[1],.03,st,st,o,y*.52,x*.52,.01)
   box(g,cubeCols[2],.03,st,st,-o,y*.52,x*.52,.01)
   box(g,cubeCols[3],st,.03,st,x*.52,o,y*.52,.01)
   box(g,cubeCols[5],st,.03,st,x*.52,-o,y*.52,.01)
  }
 }
 if(id===10){
  // 牙膏软管（扁尾 + 柱体 + 螺纹白盖）
  let g=group(a,0,.52,0);g.rotation.y=-.32
  let tube=new T.CylinderGeometry(.46,.52,2.45,32,16),pos=tube.attributes.position
  for(let i=0;i<pos.count;i++){
   let y=pos.getY(i),f=clamp((y+1.225)/2.45)
   let sx=1+.34*(1-f),sz=Math.max(.14,f**.75)
   pos.setX(i,pos.getX(i)*sx);pos.setZ(i,pos.getZ(i)*sz)
  }
  tube.computeVertexNormals()
  let tm=mesh(g,tube,pasteMat,-.12,0,0);tm.rotation.z=-pi/2
  box(g,white,.08,.12,1.22,-1.36,0,0,.02)
  let neck=cyl(g,white,.22,.22,1.18,0,0,24,.34);neck.rotation.z=-pi/2
  let cap=cyl(g,white,.21,.34,1.44,0,0,20);cap.rotation.z=-pi/2
 }
 if(id===11){
  // 复古双铃金属闹钟
  let g=group(a,0,1.02,0);g.rotation.y=-.18
  cyl(g,clockRed,.88,.54,0,0,0,56).rotation.x=pi/2
  cyl(g,chrome,.86,.08,0,0,.27,56).rotation.x=pi/2
  mesh(g,new T.CircleGeometry(.79,56),clockFace,0,0,.312)
  cyl(g,glass,.82,.025,0,0,.33,48).rotation.x=pi/2
  for(let i of [-1,1]){
   let bell=mesh(g,new T.SphereGeometry(.34,24,16,0,pi*2,0,pi*.56),chrome,i*.58,.78,0)
   bell.rotation.z=-i*.52
   cyl(g,chrome,.04,.32,i*.46,.68,0,12).rotation.z=-i*.52
   cyl(g,chrome,.075,.34,i*.48,-.86,.06,16,.05).rotation.z=i*.35
  }
  cyl(g,chrome,.035,.32,0,.95,0,12)
  ball(g,chrome,.085,.085,.085,0,1.12,0)
  let arch=mesh(g,new T.TorusGeometry(.55,.045,10,32,pi),chrome,0,.46,-.06)
 }
 if(id===12){
  // 泡泡纸卷筒
  let g=group(a,0,.91,0);g.rotation.y=.25
  cyl(g,kraftMat,.38,1.76,0,0,0,36)
  cyl(g,bubbleMat,.82,1.78,0,0,0,48)
  for(let row=0;row<6;row++)for(let col=0;col<14;col++){
   let ang=col*pi*2/14+(row%2)*.22,y=-.68+row*.27
   let b=ball(g,bubbleMat,.1,.1,.065,cos(ang)*.82,y,sin(ang)*.82)
   b.lookAt(cos(ang)*2,y,sin(ang)*2);b.castShadow=false
  }
 }
 if(id===13){
  // 60% 工业风机械键盘
  let g=group(a,0,.28,0);g.rotation.y=.18;g.rotation.x=.08
  box(g,kbBody,3.35,.26,1.32,0,0,0,.05)
  const rows=[12,12,11,10]
  for(let r=0;r<rows.length;r++){
   let n=rows[r],w=2.98/n
   for(let c=0;c<n;c++){
    let x=-1.49+w*(c+.5),z=-.44+r*.275
    let m=(r===0&&c===0)?orange:(r===2&&c===n-1)?gold:(c===0||c===n-1)?kbDark:kbKey
    box(g,m,w-.035,.15,.22,x,.19,z,.022)
   }
  }
  box(g,kbDark,1.38,.15,.22,0,.19,.44,.025)
  box(g,kbDark,.42,.15,.22,-1.18,.19,.44,.025)
  box(g,kbDark,.42,.15,.22,1.18,.19,.44,.025)
 }
 if(id===14){
  // 怀旧复古掌机
  let g=group(a,0,.99,0);g.rotation.y=-.22
  box(g,gbShell,1.24,1.96,.36,0,0,0,.09)
  box(g,gbBezel,1.02,.82,.04,0,.44,.175,.04)
  box(g,gbLcd,.78,.62,.02,0,.44,.195)
  // 十字键 + A/B 键 + 扬声器槽
  box(g,black,.32,.11,.06,-.32,-.32,.19,.015)
  box(g,black,.11,.32,.06,-.32,-.32,.19,.015)
  cyl(g,gbBtn,.095,.07,.24,-.36,.19,20).rotation.x=pi/2
  cyl(g,gbBtn,.095,.07,.44,-.24,.19,20).rotation.x=pi/2
  box(g,kbDark,.16,.045,.04,-.06,-.66,.185,.01).rotation.z=.32
  box(g,kbDark,.16,.045,.04,.14,-.66,.185,.01).rotation.z=.32
 }
 if(id===15){
  // 打工人续命冰美式
  cyl(a,glass,.64,1.72,0,.86,0,48,.46)
  cyl(a,coffeeMat,.58,1.38,0,.72,0,40,.43)
  for(let k=0;k<5;k++){
   let ang=k*pi*2/5,ic=box(a,iceMat,.22,.22,.22,cos(ang)*.22,1.3+R()*.1,sin(ang)*.22,.03)
   ic.rotation.set(R()*2,R()*2,R()*2);ic.castShadow=false
  }
  cyl(a,sleeveMat,.61,.68,0,.84,0,48,.53).rotation.y=-pi/2
  let dome=mesh(a,new T.SphereGeometry(.64,32,16,0,pi*2,0,pi*.48),glass,0,1.72,0);dome.scale.y=.72
  cyl(a,white,.67,.06,0,1.72,0,48)
  let straw=cyl(a,strawMat,.052,1.25,.08,1.98,0,16);straw.rotation.z=-.14
 }
 if(id===16){
  // 办公无线鼠标
  let g=group(a,0,.36,0);g.rotation.y=.42
  let body=ball(g,mouseShell,.62,.36,1.02,0,0,0)
  box(g,iron,.025,.05,.62,0,.31,.36)
  box(g,iron,1.1,.025,.025,0,.22,.05)
  cyl(g,chrome,.095,.14,0,.31,.42,20).rotation.z=pi/2
  box(g,new T.MeshBasicMaterial({color:0x39e58c}),.08,.025,.04,0,.28,-.42)
 }
 if(id===17){
  // 考勤打卡机（09:01 迟到打卡）
  let g=group(a,0,.96,0);g.rotation.y=-.16
  box(g,punchBody,1.48,1.88,.44,0,0,0,.08)
  box(g,black,1.22,.78,.04,0,.44,.21,.03)
  box(g,punchLcd,1.12,.68,.02,0,.44,.23)
  // 发光指纹采集窗 + 实体数字按键
  box(g,new T.MeshBasicMaterial({color:0x27d87c}),.36,.42,.04,-.36,-.34,.215,.04)
  for(let r=0;r<4;r++)for(let c=0;c<3;c++){
   box(g,r===3&&c===2?orange:kbDark,.18,.11,.05,.04+c*.22,-.18-r*.16,.22,.015)
  }
 }
 if(id===18){
  // 办公金属订书机
  let g=group(a,0,.34,0);g.rotation.y=-.34
  box(g,black,2.45,.16,.58,0,-.24,0,.04)
  box(g,chrome,2.2,.12,.42,0,-.12,0,.02)
  let top=group(g,-1.02,.04,0);top.rotation.z=-.14
  box(top,staplerBlue,2.35,.32,.52,1.12,.14,0,.07)
  box(top,steel,2.1,.14,.34,1.08,-.04,0,.02)
  // 露出银色订书钉条
  for(let k=0;k<8;k++)box(top,chrome,.03,.08,.26,1.65+k*.055,-.1,0)
 }
 if(id===19){
  // 办公铝合金笔记本（需求_终版_v9_改.pptx）
  let g=group(a,0,.08,0);g.rotation.y=-.26
  box(g,laptopAlu,2.35,.14,1.62,0,0,0,.04)
  box(g,kbBody,2.04,.03,.82,0,.075,-.18,.02)
  box(g,kbDark,.68,.02,.42,0,.075,.48,.02)
  let lid=group(g,0,.06,-.78);lid.rotation.x=-.24
  box(lid,laptopAlu,2.35,1.56,.08,0,.78,0,.04)
  box(lid,black,2.18,1.4,.03,0,.78,.04,.02)
  box(lid,laptopLcd,2.06,1.28,.02,0,.78,.055)
 }
 if(id===20){
  // 304 不锈钢枸杞保温杯
  cyl(a,thermosMat,.54,1.88,0,.94,0,56)
  cyl(a,chrome,.548,.09,0,1.88,0,56)
  cyl(a,thermosMat,.52,.44,0,2.16,0,56,.54)
  cyl(a,chrome,.55,.06,0,.04,0,56)
  cyl(a,coinMat,.48,.05,0,2.38,0,48)
  // 杯身低调极简“304”金属饰环
  cyl(a,steel,.544,.04,0,1.52,0,56)
 }
 return a
}

const shared=new Set([green,stemMat,red,pink,pinkDeep,gold,white,beak,milk,glass,iceMat,frostMat,colaMat,doughMat,glazeMat,citrusMat,leafMat,steel,chrome,black,iron,coinMat,...cubeCols,pasteMat,mintGel,clockRed,clockFace,bubbleMat,kraftMat,kbBody,kbKey,kbDark,gbShell,gbBezel,gbBtn,gbLcd,pcbMat,coffeeMat,sleeveMat,strawMat,mouseShell,punchBody,punchLcd,staplerBlue,laptopAlu,laptopLcd,thermosMat,gojiMat])
let icons=items.map((name,id)=>{
 const stage=new T.Scene;stage.environment=env;light(stage,0xfff2de,2.6,3,5,4);light(stage,0xabcfff,1.2,-4,2,2)
 let toy=model(id,stage),camera=new T.OrthographicCamera(-1.36,1.36,1.36,-1.36,.1,20)
 camera.position.set(0,2.45,8);camera.lookAt(0,heights[id]/2,0)
 renderer.setSize(160,160,false);renderer.render(stage,camera);let url=renderer.domElement.toDataURL();dispose(toy);return url
})
function dispose(a){a.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();if(m.material&&!shared.has(m.material))m.material.dispose()});a.removeFromParent()}

let cash=50,crushed=0,owned=[0,1,2,3,4],slots=owned.slice(),id=0,obj,down=false,broken=false,spike=false,depth=0,hold=0,shake=0,muted=false,ctx,motor,volume
let restTimer=0,spawnAnim=0,flashPow=0,mpaShow=0,mpaPeak=0,hitStop=0
try{let data=JSON.parse(localStorage.pressSave);cash=data.cash;owned=data.owned;slots=data.slots;if(typeof data.crushed==='number')crushed=data.crushed}catch{}
function save(){
 $('cash').textContent=cash
 if($('scash'))$('scash').textContent=cash
 if($('ccnt'))$('ccnt').textContent='已压 '+crushed
 try{localStorage.pressSave=JSON.stringify({cash,owned,slots,crushed})}catch{}
}
function bumpCash(){
 let el=$('money');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')
 setTimeout(()=>el.classList.remove('bump'),220)
}
const svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
function buttons(){
 $('head').classList.toggle('spike',spike)
 $('head').innerHTML='<i class=dot></i>'+svg('M9 3h6v6H9zM3 9h18v5H3z'+(spike?'M4 14l2 6 3-6 3 6 3-6 3 6 2-6':'M4 19h16'))+'<span>'+(spike?'尖刺压头':'平板压头')+'</span>'
 $('sound').innerHTML=svg('M3 9h4l5-5v16l-5-5H3z'+(muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q6 7 0 14'))
 $('full').innerHTML=svg('M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5')
 teeth.visible=spike
}
let message
function toast(t){
 let el=$('pop');el.textContent=t;el.classList.remove('show');void el.offsetWidth;el.classList.add('show')
 clearTimeout(message);message=setTimeout(()=>{el.classList.remove('show');el.textContent=''},1300)
}
function clearFocus(){if(document.activeElement instanceof HTMLElement)document.activeElement.blur()}
function tile(i,shop){
 let b=document.createElement('button');b.className='item'+(id===i?' on':'')
 let has=owned.includes(i)
 b.innerHTML='<img draggable=false src="'+icons[i]+'"><span>'+items[i]+'</span>'+(shop?'<span class=mat-tag>'+matTags[i]+'</span><small class='+(has?'owned':'')+'>'+(has?'已拥有':prices[i]+' 金币')+'</small><small class=reward>+'+rewards[i]+' 金币/次</small>':'')
 b.onclick=()=>{
  clearFocus()
  if(!owned.includes(i)){
   if(cash<prices[i]){b.querySelector('small').textContent='还差 '+(prices[i]-cash);tone(180,.14,120,'sawtooth',.08);return}
   cash-=prices[i];owned.push(i);buzz('buy');tone(660,.09,990,'triangle',.16);setTimeout(()=>tone(990,.16,1320,'triangle',.14),85)
   toast('已解锁 '+items[i]+'!')
  }
  if(!slots.includes(i))slots[4]=i
  dlg.close();reset(i)
 }
 return b
}
const dlg=document.querySelector('dialog')
$('shop').onclick=()=>{release();clearFocus();if($('scash'))$('scash').textContent=cash;$('grid').replaceChildren(...items.map((_,i)=>tile(i,true)));dlg.showModal()}
$('close').onclick=()=>{dlg.close();clearFocus()}
dlg.addEventListener('close',clearFocus)
$('head').onclick=()=>{clearFocus();spike=!spike;buttons();reset(id);toast(spike?'尖刺压头 · 提早刺破':'平板压头 · 均匀压扁');tone(spike?440:310,.09,spike?640:210,'triangle',.12)}
$('sound').onclick=()=>{clearFocus();muted=!muted;buttons();tone(560,.11)}
$('full').onclick=()=>{clearFocus();document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
function tone(f,d,end=f,type='sine',vol=.1){
 if(muted||!window.AudioContext)return
 if(!ctx){ctx=new AudioContext;motor=ctx.createOscillator();motor.type='sawtooth';volume=ctx.createGain();volume.gain.value=0;motor.connect(volume).connect(ctx.destination);motor.start()}
 ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(Math.max(10,end),t+d);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start();o.stop(t+d)
}
let melon,melonStem,debris=[],pool,poolExtra,impact=false
const poolMap=texture(512,512,c=>{
 c.translate(256,256);c.fillStyle='#fff';c.beginPath()
 for(let i=0;i<=200;i++){let a=i*pi/100,r=201+sin(a*7)*13+sin(13*a)*9+R()*6;c.lineTo(r*cos(a),r*sin(a))}
 c.fill()
 for(let i=0;i<62;i++){let a=R()*pi*2,r=200+R()*52;c.beginPath();c.arc(r*cos(a),r*sin(a),R()*5,0,7);c.fill()}
})
function setHint(show){let el=$('hint');if(el)el.classList.toggle('show',show)}
function reset(i,animate=true){
 release();id=i;depth=shake=hold=restTimer=mpaPeak=hitStop=0;broken=impact=false
 spawnAnim=animate?1:0
 setHint(false)
 let phy=physicsProfile[id]
 if($('mhard')){$('mhard').textContent=phy.tier;$('mhard').className='hard'+(phy.cls?' '+phy.cls:'')}
 if($('mpeak'))$('mpeak').textContent='PEAK 0.0'
 if(obj)dispose(obj)
 debris.forEach(d=>dispose(d.m));debris=[]
 if(pool){dispose(pool);pool=null}
 if(poolExtra){dispose(poolExtra);poolExtra=null}
 obj=id===0?group(scene):model(id,scene)
 melonStem=null
 if(id===0){
  melon=watermelon({T,root:obj,mat,green,dirty,mesh,put,clamp,sound:wetSound})
  melonStem=group(obj,0,2.04,0)
  let st=cyl(melonStem,stemMat,.052,.2,-.04,.04,0,12,.075);st.rotation.z=.22
  let st2=cyl(melonStem,stemMat,.034,.15,-.1,.13,0,10,.05);st2.rotation.z=.72
 }else melon=null
 document.querySelectorAll('nav img').forEach(m=>m.parentNode.remove())
 for(let j of slots)$('shop').before(tile(j,false))
 save()
}
function spawnFlash(hex,intensity){
 flashLight.color.setHex(hex);flashPow=Math.max(flashPow,intensity)
}
function burst(power){
 let liquid=[red,null,mat(0x5d1d09),null,null,null,null,gold,beak,null,mintGel,null,null,null,null,coffeeMat,null,null,null,null,mat(0xa84b10)][id]
 if(liquid&&!pool){
  let m=mat(liquid.color,0,.16,poolMap);m.alphaTest=.5
  pool=mesh(scene,new T.PlaneGeometry(1,1),m,0,.009,0);pool.rotation.x=-pi/2;pool.scale.setScalar(.1);pool.castShadow=false
 }
 if(id===7&&!poolExtra){
  let em=mat(0xf7f4e8,.06,.12,poolMap);em.transparent=true;em.opacity=.72;em.alphaTest=.35
  poolExtra=mesh(scene,new T.PlaneGeometry(1,1),em,0,.005,0);poolExtra.rotation.x=-pi/2;poolExtra.scale.setScalar(.15);poolExtra.castShadow=false
 }
 if(id===10&&!poolExtra){
  let wm=mat(0xf2fbff,.04,.14,poolMap);wm.alphaTest=.48
  poolExtra=mesh(scene,new T.PlaneGeometry(1,1),wm,0,.012,0);poolExtra.rotation.x=-pi/2;poolExtra.scale.setScalar(.08);poolExtra.castShadow=false
 }
 let shell=[red,pink,colaMat,glass,gold,glazeMat,iceMat,milk,citrusMat,cubeCols[0],pasteMat,clockRed,bubbleMat,kbKey,gbShell,sleeveMat,mouseShell,punchBody,staplerBlue,laptopAlu,thermosMat][id]
 let baseCount=power?(spike?98:82):(spike?30:23)
 if(power&&[9,13].includes(id)){
  // 魔方彩色方块 / 机械键盘键帽漫天飞舞
  let mats=id===9?cubeCols:[kbKey,kbDark,kbKey,orange,gold]
  for(let j=0;j<46;j++){
   let a=R()*pi*2,r=.2+R()*.85,v=2+R()*5.5,sz=id===9?.22:.16
   let g=id===9?new T.BoxGeometry(sz,sz,sz):new T.BoxGeometry(sz*1.15,sz*.75,sz)
   let m=mesh(scene,g,mats[j%mats.length],r*cos(a),.25+R()*.8,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2.4+R()*4.6,v*sin(a)),s:sz*.75,w:R()*18-9,coin:true})
  }
  for(let j=0;j<10;j++)setTimeout(()=>tone((id===9?900:1350)+R()*700,.045+R()*.06,420+R()*280,'triangle',.06),j*36)
 }else{
  for(let j=0;j<baseCount;j++){
   let a=R()*pi*2,r=.8+R()*.25,v=(spike?1.8:1.4)+R()*(spike?7.2:6),size=(power?.036:.018)+R()**2*(power?.17:.052),skin=power&&j%3===0
   let m=mesh(scene,new T.IcosahedronGeometry(size,0),skin?shell:(liquid||shell),r*cos(a),R()*.42+.075,r*sin(a))
   m.scale.set(skin?1.55:1,skin?.34:.76,1);m.rotation.set(R(),a,R())
   debris.push({m,v:new T.Vector3(v*cos(a),1+R()*4.2,v*sin(a)),s:size,w:R()*14-7})
  }
 }
 // 冰美式专属：飞溅透明冰块
 if(power&&id===15){
  for(let j=0;j<14;j++){
   let a=R()*pi*2,r=.2+R()*.6,v=2+R()*4.5,sz=.16+R()*.06
   let m=mesh(scene,new T.BoxGeometry(sz,sz,sz),iceMat,r*cos(a),.4+R()*.6,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2+R()*3.8,v*sin(a)),s:sz*.65,w:R()*15-7.5,coin:true})
  }
 }
 // 订书机专属：几十根银色金属订书钉弹跳四射
 if(power&&id===18){
  for(let j=0;j<32;j++){
   let a=R()*pi*2,r=.2+R()*.6,v=2.6+R()*5.5
   let m=mesh(scene,new T.BoxGeometry(.03,.05,.22),chrome,r*cos(a),.3+R()*.5,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2.5+R()*4.6,v*sin(a)),s:.06,w:R()*22-11,coin:true})
  }
  for(let j=0;j<8;j++)setTimeout(()=>tone(2400+R()*1100,.04,1600,'triangle',.05),j*34)
 }
 // 保温杯专属：满地鲜红枸杞粒飞溅
 if(power&&id===20){
  for(let j=0;j<36;j++){
   let a=R()*pi*2,r=.25+R()*.65,v=2.2+R()*5.2
   let m=mesh(scene,new T.SphereGeometry(.075,10,8),gojiMat,r*cos(a),.35+R()*.7,r*sin(a))
   m.scale.set(1.6,.82,.85);m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2.2+R()*4.4,v*sin(a)),s:.07,w:R()*16-8,coin:true})
  }
 }
 // 存钱罐专属：爆出叮当弹跳的金色硬币
 if(power&&id===1){
  for(let j=0;j<24;j++){
   let a=R()*pi*2,r=.25+R()*.65,v=2.2+R()*4.8,size=.14
   let m=mesh(scene,new T.CylinderGeometry(size,size,.034,18),coinMat,r*cos(a),.35+R()*.6,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2.4+R()*4.4,v*sin(a)),s:.08,w:R()*18-9,coin:true})
  }
  for(let j=0;j<6;j++)setTimeout(()=>tone(1750+R()*900,.09+R()*.08,1350+R()*600,'sine',.055),j*48)
 }
 // 闹钟专属：爆出金属齿轮零件与玻璃碎渣
 if(power&&id===11){
  for(let j=0;j<18;j++){
   let a=R()*pi*2,r=.25+R()*.6,v=2+R()*4.8,sz=.12+R()*.07
   let m=mesh(scene,new T.TorusGeometry(sz,.032,6,10),j%2?coinMat:chrome,r*cos(a),.35+R()*.6,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2.2+R()*4.2,v*sin(a)),s:.09,w:R()*18-9,coin:true})
  }
  for(let j=0;j<7;j++)setTimeout(()=>tone(2100+(j%2)*380,.06,1800,'sine',.07),j*38)
 }
 // 电子设备专属（掌机/鼠标/打卡机/笔记本）：蓝白电火花 + PCB 绿色电路碎片 + 电子崩坏音
 if(power&&[14,16,17,19].includes(id)){
  spawnFlash(0x74d4ff,id===19?75:58)
  let n=id===19?28:18
  for(let j=0;j<n;j++){
   let a=R()*pi*2,r=.2+R()*.7,v=2.2+R()*5.4,sz=.14+R()*.08
   let m=mesh(scene,new T.BoxGeometry(sz,.04,sz*.8),j%3===0?pcbMat:j%3===1?kbDark:shell,r*cos(a),.3+R()*.6,r*sin(a))
   m.rotation.set(R()*3,a,R()*3)
   debris.push({m,v:new T.Vector3(v*cos(a),2+R()*4.4,v*sin(a)),s:.08,w:R()*16-8,coin:true})
  }
  tone(880,.08,440,'square',.09);setTimeout(()=>tone(440,.16,120,'square',.08),75)
 }
 // 灯泡专属：瞬间电火花闪光与高音玻璃裂声
 if(power&&id===3){
  spawnFlash(0xfff0b8,55)
  for(let j=0;j<8;j++)tone(2600+R()*1600,.05+R()*.09,900+R()*400,'triangle',.045)
 }
 // 尖刺压头专属：金属刺破火花
 if(power&&spike)spawnFlash(0xffb74d,28)
 tone(spike?185:142,.45,24,'triangle',.42)
 for(let j=0;j<13;j++)tone(([1,3,6,7,11,18,20].includes(id)?1550:230)+R()*780,.04+R()*.19,50+R()*320,'triangle',.036)
}
function wetSound(p){
 if(p===.248||p===.326||p===.54||p===.72)buzz('crack')
 if(!ctx||muted)return
 const t=ctx.currentTime,heavy=p===.4||p===.54
 let buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*(heavy?.41:.19)),ctx.sampleRate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(R()*2-1)*(1-i/data.length)**2*(.25+.75*Math.sin(i*.0017)**8)
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
 src.buffer=buffer;filter.type='bandpass';filter.frequency.value=heavy?2200:3400;filter.frequency.exponentialRampToValueAtTime(360,t+.17)
 g.gain.value=heavy?.55:.24
 src.connect(filter).connect(g).connect(ctx.destination);src.start()
 tone(heavy?167:380,.13,55,'triangle',heavy?.21:.075)
}
let pulse=0
function simulate(dt){
 if(hitStop>0){hitStop=Math.max(0,hitStop-dt);return}
 let prevDepth=depth
 let h=heights[id],bottom=spike?.398:.006,travel=3.06-bottom,contact=travel-h
 let phy=physicsProfile[id],prof=hapticProfile[id]
 let thresh=spike?(melon?.255:.14):[.4,.17,.53,.12,.85,.65,.19,.18,.41,.28,.36,.32,.72,.35,.34,.22,.28,.34,.31,.33,.36][id]
 if(spawnAnim>0)spawnAnim=Math.max(0,spawnAnim-dt*3.8)
 if(down){
  // 按现实硬度动态调整下压速度：接触硬物明显吃力减速，破碎后阻力骤失猛然下沉
  let preRatio=clamp((depth-contact)/(h*Math.max(.08,thresh)))
  let pressSpeed=depth<contact?1.69:melon?(depth-contact<h*.4?.36:.56):broken?1.42:phy.spd*(spike?1.22:1)*(1-.36*preRatio*(phy.mpa/100))
  depth=Math.min(travel,depth+dt*Math.max(.14,pressSpeed))
  if(depth>=travel){hold+=dt;if(hold>.42)release()}
 }else depth=Math.max(0,depth-dt*2.25)
 let q=clamp((depth-contact)/h)
 let strain=broken?0:clamp(q/Math.max(.08,thresh))
 if(down){
  if(prevDepth<contact&&depth>=contact){buzz(spike&&id!==0?'contact_spike':prof.c);pulse=.26}
  else if(prevDepth<travel&&depth>=travel)buzz('bottom')
  else if(q>0&&q<.96&&(pulse-=dt)<=0){
   buzz(prof.p)
   if(id===12){tone(520+R()*460,.035,140,'sine',.14);pulse=.11-.04*q}
   else if(id===13||id===16){tone(1450+R()*550,.025,620,'triangle',.075);pulse=.15-.05*q}
   else pulse=(id===2?.24:.31)-.13*q
  }
 }
 // 硬物憋力接近临界时的受力高频微颤
 if(down&&!broken&&q>0&&phy.mpa>=45&&strain>.45){
  let vib=(strain-.45)*(phy.mpa/100)
  shake=Math.max(shake,vib*.026)
 }
 melon?.step(dt,q,spike)
 if(melonStem){
  melonStem.visible=q<.18
  melonStem.position.y=Math.max(.05,2.04*(1-q))
 }
 if(!impact&&q>.05&&melon)impact=true
 if(!impact&&q>.085){
  impact=true
  if([2,8,10,15].includes(id)){burst(false);buzz(id===2?'pressure_crinkle':id===10?'pressure_soft':'crack')}
  if(id===4){tone(880,.36,310,'sine',.24);buzz('pressure_soft')}
  if(id===11){tone(2200,.06,2400,'sine',.12);setTimeout(()=>tone(2400,.06,2200,'sine',.12),65)}
  if(id===17){tone(1760,.11,1760,'sine',.14)}
  if(id===18){tone(960,.04,320,'square',.1)}
  if(id===14||id===19){tone(620,.07,980,'square',.07)}
 }
 if(!broken&&q>thresh){
  broken=true;shake=phy.shk*(spike?1.22:1);hitStop=phy.hit;pulse=.32
  buzz(id===4&&spike?'burst_puncture':prof.b)
  if(id===4&&!spike)tone(320,.26,1080,'sine',.24)
  else if(id===4&&spike){tone(1450,.22,260,'sawtooth',.16);burst(false)}
  else if(!melon)burst(true)
  let reward=rewards[id]
  const tags={1:' · 爆金币!',11:' · 闹钟报废!',12:' · 啵啵解压!',13:' · 键帽满天飞!',15:' · 续命翻车!',16:' · 拒绝加班!',17:' · 考勤自由!',18:' · 钉针四射!',19:' · 需求清空!',20:' · 枸杞洒满地!'}
  cash+=reward;crushed++;save();bumpCash();toast('+'+reward+' 金币'+(tags[id]||''))
 }
 if(!down&&depth===0&&(impact||broken)){
  if(restTimer===0){restTimer=broken?1.45:.65;setHint(broken)}
  restTimer-=dt
  if(restTimer<=0){reset(id);return}
 }
 let sy=Math.max(.018,1-q)
 if(broken&&id!==4)sy=Math.min(sy,Math.max(id===2?.12:.045,obj.scale.y-dt*3))
 let width=1+(1-sy)*(id===2?.1:.44)
 if(!melon){
  if(spawnAnim>0&&!impact&&!broken){
   let p=1-spawnAnim,s=1+sin(p*pi*2.2)*Math.exp(-p*4)*.16
   obj.scale.set(1/Math.sqrt(s),s,1/Math.sqrt(s))
   obj.position.y=Math.max(0,sin(p*pi)*(.32*(1-p)))
  }else{
   let jitter=(down&&!broken&&q>0&&phy.mpa>=45&&strain>.45)?(strain-.45)*.024*(phy.mpa/100):0
   obj.position.set(jitter*(R()-.5),0,jitter*(R()-.5))
   obj.scale.set(width,sy,width)
  }
 }else if(spawnAnim>0&&!impact&&!broken){
  let p=1-spawnAnim
  obj.position.y=Math.max(0,sin(p*pi)*(.24*(1-p)))
 }else obj.position.set(0,0,0)
 if(broken&&![0,2,4,5,10,12].includes(id))obj.visible=false
 if(id===2){
  let g=obj.children[0].geometry,pos=g.attributes.position
  if(!g.orig)g.orig=pos.array.slice()
  for(let i=0;i<pos.count;i++){
   let y=g.orig[3*i+1],r=1+(1-sy)*(.15*cos(16*y)+.07*sin(7*y+g.orig[i*3]*5))
   pos.setX(i,g.orig[3*i]*r+.12*(1-sy)*sin(8*y));pos.setZ(i,g.orig[3*i+2]*r)
  }pos.needsUpdate=true;g.computeVertexNormals()
 }
 shadow.scale.set(width,width,1)
 ram.position.y=3.06-depth
 // 按真实硬度计算实时液压压力：未接触极低，接触后按材质硬度爬升，硬脆物体破碎瞬间骤泄
 let targetMpa=0
 if(depth>0){
  let idle=depth*1.2
  if(q<=0)targetMpa=idle
  else if(!broken){
   let curve=phy.mpa>=50?Math.pow(strain,1.25):Math.pow(strain,.85)
   targetMpa=idle+phy.mpa*(spike?.78:1)*curve
  }else{
   targetMpa=phy.drop?(idle+phy.mpa*.08*(1-q)):(idle+phy.mpa*(.45+.55*q))
  }
 }
 targetMpa=clamp(targetMpa,0,100)
 if(targetMpa>mpaPeak)mpaPeak=targetMpa
 mpaShow+=(targetMpa-mpaShow)*clamp(dt*(broken&&phy.drop?18:13))
 needle.rotation.z=2.36-4.72*clamp(mpaShow/100)
 if(pool){let n=Math.min(broken?(id===7?2.9:id===10?5.2:6.6):3.55,pool.scale.x+dt*6);pool.scale.set(n,n*.85,1)}
 if(poolExtra){let n=Math.min(id===10?3.4:5.9,poolExtra.scale.x+dt*6.4);poolExtra.scale.set(n,n*.88,1)}
 for(let d of debris){
  let m=d.m,p=m.position
  if(p.y< -4)continue
  d.v.y-=13*dt;p.addScaledVector(d.v,dt)
  if(Math.abs(p.x)<3.84&&Math.abs(p.z)<3.1&&p.y<d.s*.62&&d.v.y<0){
   p.y=d.s*.62;d.v.y*=d.coin?-.46:-.29;d.v.x*=d.coin?.78:.68;d.v.z*=d.coin?.78:.68;d.w*=d.coin?.72:.57
  }
  if(p.x*p.x+p.z*p.z<4.4&&p.y>travel-depth-d.s){p.y=Math.max(.01,travel-depth-d.s);d.v.y=-.2;if(!d.coin)m.scale.y=Math.min(m.scale.y,(travel-depth+.01)/d.s)}
  m.rotation.x+=dt*d.w;m.rotation.z+=dt*d.w*.77
 }
 if(flashPow>0){flashPow=Math.max(0,flashPow-dt*180);flashLight.intensity=flashPow}
 // 液压马达音效随真实负载动态下沉加重
 if(ctx){
  let load=clamp(mpaShow/100)
  volume.gain.setTargetAtTime(!muted&&(down||depth>0)?(.018+load*.022):0,ctx.currentTime,.03)
  motor.frequency.value=down?(76-load*44):94
 }
}
function press(){
 if(dlg.open||down)return
 clearFocus()
 if(broken&&depth===0){reset(id,false)}
 else if(broken)return
 down=true;hold=0;restTimer=0;setHint(false);buzz('start');$('press').classList.add('down');tone(110,.1,42)
}
function release(){down=false;$('press').classList.remove('down')}
$('press').onpointerdown=e=>{e.preventDefault();$('press').setPointerCapture(e.pointerId);press()}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',release)
window.onkeydown=e=>{if(e.code==='Space'&&!dlg.open){e.preventDefault();if(!e.repeat)press()}}
window.onkeyup=e=>{if(e.code==='Space')release()}
let yaw=.096,pitch=.167,zoom=1,drag
const canvas=renderer.domElement
canvas.onpointerdown=e=>{clearFocus();drag=[e.clientX,e.clientY,yaw,pitch,0];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(drag){
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  drag[4]=Math.max(drag[4],Math.hypot(dx,dy))
  yaw=clamp(drag[2]-dx*.004,-.58,.58);pitch=clamp(drag[3]+dy*.003,.06,.56)
 }
}
canvas.onpointerup=e=>{
 if(drag&&drag[4]<6&&!down&&!dlg.open&&(broken||impact||depth===0)){
  if(broken||impact){reset(id);tone(480,.07,720,'triangle',.09)}
 }
 drag=null
}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>{yaw=.096;pitch=.167;zoom=1}
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.0008,.81,1.25)
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight,false)}
window.onresize=resize
buttons();resize();reset(slots[0],false)
let focus=0,last=performance.now()
function frame(now){
 let dt=Math.min(.08,(now-last)*.001);last=now
 for(let t=dt;t>0;t-=.012)simulate(Math.min(.012,t))
 melon?.draw()
 if($('mfill')){
  $('mfill').style.width=clamp(mpaShow/100)*100+'%'
  $('mval').textContent=mpaShow.toFixed(1)+' MPa'
  if($('mton'))$('mton').textContent=(mpaShow*.42).toFixed(1)+' T'
  if($('mpeak'))$('mpeak').textContent='PEAK '+mpaPeak.toFixed(1)
  $('meter').classList.toggle('hot',mpaShow>55)
 }
 focus+=((melon?clamp(depth/.99):0)-focus)*(1-Math.exp(-dt*5))
 let ratio=cam.aspect,y=ratio<.72?.89:1.24,dist=Math.max(13.35,8.66/ratio)*zoom*(1-depth*.036)
 let close=focus*clamp((ratio-.55)/.7,.21,1)
 dist*=1-.39*close
 y-=close*(.14+depth*.132)
 shake*=Math.exp(-dt*10)
 let viewAngle=Math.max(.038,pitch-close*.077)
 cam.position.set(dist*sin(yaw)*cos(viewAngle)+shake*(R()-.5),y+dist*sin(viewAngle)+shake*R(),dist*cos(yaw)*cos(viewAngle));cam.lookAt(0,y,0)
 renderer.render(scene,cam);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
