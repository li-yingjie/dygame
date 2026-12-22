const $=s=>document.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),shell=new Image(),yolk=new Image()
shell.src='shell.png';yolk.src='yolk.png'
const {sin,cos,PI,hypot,random:r,min,max,abs}=Math,T=2*PI,D=2
cv.width=390*D;cv.height=402*D;c.scale(D,D);c.translate(195,201)
function fill(col){c.fillStyle=col;c.fill()}
function stroke(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function dot(x,y,a,b,col,rot=0){c.beginPath();c.ellipse(x,y,a,b,rot,0,T);fill(col)}
function grad(x,y,a,...cols){let g=c.createRadialGradient(x,y,0,x,y,a);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g}
function plate(){
 c.save();c.shadowColor='#5e36195e';c.shadowOffsetY=17;c.shadowBlur=29
 dot(0,0,183,183,'#c3b8a8');c.restore()
 dot(0,-3,183,183,grad(-61,-88,276,'#fff','#f9f8eb','#e5e4d7'))
 for(let a of [178,175,150,145]){dot(0,-3,a,a,'transparent');stroke('#275376',a==175?2.8:1)}
 c.save();c.translate(0,-3)
 for(let i=0;i<36;i++){
 c.rotate(T/36)
 if(i%3){dot(0,163,6,2.4,'#386187',i%3==1?.38:-.38);dot(0,156,2,2,'#386187')}
 else{c.save();c.translate(0,162);for(let k=0;k<6;k++){c.rotate(T/6);dot(0,5.3,1.9,3.4,'#25547c')}dot(0,0,2,2,'#be782d');c.restore()}
 }
 c.restore()
 dot(0,-3,144,144,grad(30,47,199,'#fffdf4','#fcfbf3','#fffef6','#bfc7c8'))
}
const back=document.createElement('canvas');back.width=cv.width;back.height=cv.height;plate();back.getContext('2d').drawImage(cv,0,0)
let ac,muted=false,noise
function audio(type){
 if(muted)return
 try{
 if(!ac){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*.45,ac.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=r()*2-1}
 if(ac.state==='suspended')ac.resume()
 let wet=type===2
 for(let i=0;i<(wet?3:7);i++){
 let s=ac.currentTime+i*.017*r(),g=ac.createGain(),o=wet||!i?ac.createOscillator():ac.createBufferSource(),b=ac.createBiquadFilter()
 b.type='bandpass';b.frequency.value=wet?600:1400+3900*r()
 if(o.frequency){o.frequency.value=wet?170+230*r():630;o.frequency.exponentialRampToValueAtTime(wet?780:155,s+.058);o.connect(g)}
 else{o.buffer=noise;o.connect(b);b.connect(g)}
 g.gain.setValueAtTime(.001,s);g.gain.exponentialRampToValueAtTime(wet?.067:i?.21:.09,s+.002);g.gain.exponentialRampToValueAtTime(.0001,s+.025+r()*.065)
 g.connect(ac.destination);o.start(s);o.stop(s+.13)
 }
 }catch{}
}
function eggPath(){
 c.beginPath();for(let i=0;i<120;i++){let a=i*T/120;c.lineTo(95*cos(a)*(1+.112*sin(a)),129*sin(a))}c.closePath()
}
function poly(o){c.beginPath();o.v.forEach(([a,b])=>c.lineTo(a,b));c.closePath()}
function pieces(){
 let points=[]
 for(let j=-6;j<=6;j++)for(let i=-5;i<=5;i++)points.push([i*24+22*r()-11,j*24+22*r()-11])
 return points.map(([x,y])=>{
 let v=[[-108,-141],[108,-141],[108,141],[-108,141]]
 for(let [a,b] of points){
 if(hypot(a-x,b-y)>74)continue
 let q=[],d=([u,w])=>(u-(x+a)/2)*(a-x)+(w-(y+b)/2)*(b-y)
 v.forEach((p,i)=>{let z=v[(i+1)%v.length],h=d(p),k=d(z)
 if(h<=0)q.push(p)
 if(h>0!==k>0)q.push(p.map((t,j)=>t+(z[j]-t)*h/(h-k)))})
 v=q
 }
 let rough=[]
 for(let i=0;i<v.length;i++){
 let a=v[i],b=v[(i+1)%v.length];rough.push(a)
 let h=hypot(b[0]-a[0],b[1]-a[1])
 if(h<6)continue
 const rev=a[0]>b[0]||(a[0]===b[0]&&a[1]>b[1])
 let [l,u]=rev?[b,a]:[a,b],j=sin(17*(u[0]+l[0])+13*(u[1]+l[1]))
 let zig=[.31,.57,.78].map((m,k)=>[l[0]+(u[0]-l[0])*m+(u[1]-l[1])*.094*j*(k===1?-1:1),l[1]+(u[1]-l[1])*m-(u[0]-l[0])*.094*j*(k===1?-1:1)])
 rough.push(...(rev?zig.reverse():zig))
 }
 return {x,y,v:rough,state:0}
 }).filter(o=>hypot(o.x/(95*(1+.112*o.y/129)),o.y/129)<1.14)
}
let parts,shards,drops,level=1,phase,held,x,y,pressure,speed,amount,time=0,next,dragX,dragY,auto=0,oil,flow,activeId
function update(p){
 phase=p;$('#hint').textContent=['轻敲青壳，听一声脆响','沿着裂纹捏开蛋壳','按住蛋白，挤出流心','拖一拖，把蛋黄揉开'][p]
 $('#action').textContent=['敲一下','一键剥壳','挤出蛋黄','再挤一下'][p]
 document.querySelectorAll('#phase span').forEach((el,i)=>el.classList.toggle('active',i===p))
}
function reset(){
 parts=pieces();shards=[];drops=[];x=y=pressure=speed=amount=next=dragX=dragY=auto=flow=0;held=false;activeId=null;oil=[];update(0)
}
function detach(o){
 o.state=2
 let a=Math.atan2(o.y-y,o.x-x)+r()-.5,d=2+r()*4
 shards.push({...o,u:d*cos(a),w:d*sin(a)-2,dx:0,dy:0,rot:0,spin:(r()-.5)*.32,age:0})
}
function squeeze(){
 speed+=.065;audio(2);amount=min(1,amount+.16)
 if(phase===2)update(3)
 for(let i=0;i<5;i++){let a=r()*T;drops.push({x:x*.48,y:y*.35,u:cos(a)*(1+r()*4),v:sin(a)*4-2,life:1,r:1.8+r()*4})}
}
function press(all=false){
 if(phase>=2){squeeze();return}
 speed=.05;audio(0)
 let near=parts.filter(o=>o.state<2).sort((a,b)=>hypot(a.x-x,a.y-y)-hypot(b.x-x,b.y-y))
 if(!phase){for(let o of near.slice(0,[26,16,9][level]))o.state=1;update(1);return}
 let count=[16,9,5][level]
 for(let o of near.slice(0,count*2+2))o.state=1
 let peel=all||near.length<=count+5
 for(let o of near.slice(0,peel?near.length:count))detach(o)
 if(peel)update(2)
}
function begin(a,b){
 if(held||hypot(a/105,b/141)>1.03)return
 x=a;y=b;held=true;press();next=time+[5,8,12][level]
}
function pos(e){let rect=cv.getBoundingClientRect();return [(e.clientX-rect.left)*390/rect.width-195,(e.clientY-rect.top)*402/rect.height-201]}
cv.onpointerdown=e=>{if(activeId!=null)return;activeId=e.pointerId;cv.setPointerCapture(e.pointerId);begin(...pos(e))}
cv.onpointermove=e=>{if(held&&activeId===e.pointerId){let [a,b]=pos(e);x=max(-100,min(100,a));y=max(-125,min(125,b))}}
function release(){held=false;activeId=null}
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{if(e.pointerId===activeId)release()}
window.onblur=release
cv.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)begin(0,0)}}
cv.onkeyup=release
$('#reset').onclick=reset
$('#action').onclick=()=>{x=y=0;press(true);if(phase===3){auto=18;amount=1}}
$('#sound').onclick=e=>{muted=!muted;e.currentTarget.classList.toggle('off',muted);e.currentTarget.setAttribute('aria-pressed',String(!muted));if(!muted)audio(2)}
document.querySelectorAll('.mode button').forEach((el,i)=>el.onclick=()=>{level=i;document.querySelectorAll('.mode button').forEach(o=>o.classList.toggle('chosen',o===el));reset()})
function white(){
 eggPath();fill(grad(-44,-62,205,'#ffffff','#fffdf3','#f8f4dd','#ded5ba','#91836a'));stroke('#fffafa99',1.3)
 dot(-44,-73,10,26,'#fffefdc4',.51)
 dot(0,21,86,88,grad(0,21,84,'#ffc4606e','#ffbc381c','#ffbb3700'))
}
function liquid(){
 let a=amount,dx=dragX*.57,dy=dragY*.65,A=69*a+9*pressure,B=66*a+7*pressure
 c.save();c.translate(dx,dy+6)
 function blob(k){
 c.beginPath()
 for(let i=0;i<144;i++){
 let b=T*i/144,t=1+.049*sin(b*7+time*.023)+.054*cos(b*5)+.03*sin(b*11+time*.04)
 c.lineTo(cos(b)*A*t*k,sin(b)*B*t*k)}
 c.closePath()
 }
 c.shadowColor='#bd4b0088';c.shadowBlur=15;c.shadowOffsetY=6;blob(1.12);fill('#ffb000c7')
 c.shadowBlur=0;c.shadowOffsetY=0;blob(1.02);fill('#a13800');stroke('#ffdf85',2)
 c.save();blob(1);c.clip();c.drawImage(yolk,-A*1.34,-B*1.34,A*2.68,B*2.68)
 dot(0,0,A*1.25,B*1.25,grad(-A*.18,-B*.19,A*1.16,'#ffa60000','#ff870000','#972b0077'))
 c.restore();dot(-A*.46,-B*.71,A*.22,B*.048,'#fff9d1d9',-.42)
 c.restore()
}
function render(dt){
 time+=dt;auto=max(0,auto-dt)
 if(held&&time>=next){press();next=time+(phase>=2?14:[5,8,12][level])}
 speed+=((held||auto?1:0)-pressure)*.065*dt;speed*=.72**dt;pressure+=speed*dt
 dragX+=((held?x:0)-dragX)*.15*dt;dragY+=((held?y:0)-dragY)*.15*dt
 c.clearRect(-195,-201,390,402);c.drawImage(back,-195,-201,390,402)
 c.save();c.translate(0,14);c.scale(1,1.25);dot(0,0,132,132,grad(0,0,130,'#59381ab5','#47241180','#39190000'));c.restore()
 function drizzle(){if(amount>.55){
 flow=min(1,flow+dt*.014)
 for(let i of [-1,0,1]){
 let h=39+(i===0?116:i===1?81:57)*flow,m=dragX*.56,b=i*42,w=(i?12:23)*flow
 c.save();c.translate(0,3)
 let g=c.createLinearGradient(b-w,0,b+w,0);g.addColorStop(0,'#e57002');g.addColorStop(.53,'#ffbd15');g.addColorStop(1,'#ea6400')
 c.beginPath();c.moveTo(m-13,5);c.bezierCurveTo(b-15,h*.46,b-w*1.7,h,b,h);c.bezierCurveTo(b+w*1.7,h,b+13,h*.46,m+13,0);fill(g);stroke('#df73009c',1)
 dot(b-w*.42,h-w*.66,1.8,4,'#fff9d4ba',-.4);c.restore()
 }
 }
 }
 c.save();c.translate(dragX*.12,dragY*.09);c.rotate(-dragX*.001)
 let bend=pressure*(phase<2?.038:.145)
 c.scale(1+bend,1-bend);white()
 if(phase<2){
 c.save();eggPath();c.clip()

 c.beginPath();for(let o of parts)if(o.state!==2){let v=o.v;c.moveTo(...v[0]);for(let i=1;i<v.length;i++)c.lineTo(...v[i]);c.closePath()}
 c.clip();c.drawImage(shell,-135,-139,274,272)
 for(let o of parts)if(o.state===1){poly(o);stroke('#304536c9',1.25);c.save();c.translate(0,1);poly(o);stroke('#fffff4b5',.75);c.restore()}
 c.restore()
 }else{
 if(held)dot(x*.7,y*.7,42,36,grad(x*.7,y*.7,39,'#97673544','#fffaf000'))
 drizzle();if(amount)liquid()
 }
 c.restore()
 for(let o of shards){
 o.age+=dt;o.dy+=dt*o.w;o.dx+=dt*o.u;o.w+=.18*dt;o.rot+=dt*o.spin
 let i=o.x+o.dx,j=o.y+o.dy
 if(hypot(i,j)>169){o.u*=-.21;o.w*=-.28;o.spin*=.4;o.dx*=.95;o.dy*=.95}
 c.save();c.globalAlpha=min(1,max(0,(64-o.age)/24));c.translate(i,j);c.rotate(o.rot);c.scale(1,.3+abs(cos(o.rot))*.7);c.translate(-o.x,-o.y)
 poly(o);fill('#e4e5d5');stroke('#788578',1.6);c.clip();c.drawImage(shell,-135,-139,274,272);c.restore()
 }
 shards=shards.filter(o=>o.age<64)
 for(let o of drops){o.life-=dt*.021;o.x+=dt*o.u;o.y+=dt*o.v;o.v+=dt*.19
 let a=o.r*max(.001,o.life);dot(o.x,o.y,a,a*1.1,grad(o.x-a*.4,o.y-a*.5,a*1.5,'#ffffbd','#ffb700','#dc4800'))}
 drops=drops.filter(o=>o.life>0&&hypot(o.x,o.y)<161)
}
let prev=0
function frame(now){render(min(2,(now-prev)*.06));prev=now;requestAnimationFrame(frame)}
reset();Promise.all([shell.decode(),yolk.decode()]).then(()=>requestAnimationFrame(frame))
