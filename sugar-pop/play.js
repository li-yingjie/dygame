function sugar(c){
const {sin,cos,PI,random:R,hypot}=Math,tau=2*PI
const flavors=[['蜜桃星星','#fff2dd','#ffa493','#ff506c','#bc254a','#ffc43b'],['青提泡泡','#fff8dc','#cdf684','#66cf91','#11867a','#ff79a0'],['蓝莓花花','#ffefe5','#dac1ff','#9a80fb','#6241bc','#7cfaff']]
const ink='#502535',paper='#fffaf0'
let n=0,f,held=false,x=0,y=0,p=0,v=0,t=0,bits=[],juice=[],cells=[],done=0,muted=false,ac
function fill(color){c.fillStyle=color;c.fill()}
function oval(x,y,r,h,color,a=0){c.beginPath();c.ellipse(x,y,r,h,a,0,tau);fill(color)}
function line(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function label(s,y,size,color=ink,x=180){c.font='900 '+size+'px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y)}
function pill(x,y,w,h,col,r=h/2){c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);fill(col)}
function radial(x,y,r,...colors){const g=c.createRadialGradient(x,y,0,x,y,r);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function star(x,y,r,color){c.beginPath();for(let i=0;i<8;i++){let a=i*PI/4,d=i%2?r*.32:r;c.lineTo(x+cos(a)*d,y+sin(a)*d)}c.closePath();fill(color)}
function path(k=1){
 c.beginPath()
 for(let i=0;i<180;i++){
 let a=i*tau/180-PI/2,d=k*(n===0?110+17*cos(5*(a+PI/2)):n===1?114:111+12*cos(7*(a+PI/2)))
 c.lineTo(cos(a)*d,sin(a)*d*.94)}
 c.closePath()
}
function reset(){
 f=flavors[n].slice(1);p=v=done=0;bits=[];juice=[];held=false
 const seeds=Array.from({length:84},()=>[R()*268-134,R()*268-134])
 cells=seeds.map(([a,b])=>{
 let poly=[[-140,-140],[140,-140],[140,140],[-140,140]]
 for(let [u,w] of seeds){
 let dist=([i,j])=>(i-(u+a)/2)*(u-a)+(j-(w+b)/2)*(w-b)
 let next=[]
 poly.forEach((A,i)=>{let B=poly[(i+1)%poly.length],h=dist(A),l=dist(B)
 if(h<=0)next.push(A)
 if((h>0)!=(l>0))next.push(A.map((z,j)=>z+(B[j]-z)*h/(h-l)))})
 poly=next}
 return {a,b,poly}
 }).filter(({a,b})=>hypot(a,b)<115)
}
reset()
function sound(freq,volume=.09){
 if(muted)return
 try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()
 const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime
 o.frequency.setValueAtTime(freq,s);o.frequency.exponentialRampToValueAtTime(freq*.23,s+.095)
 g.gain.setValueAtTime(volume,s);g.gain.exponentialRampToValueAtTime(.0001,s+.13);o.connect(g);g.connect(ac.destination);o.start();o.stop(s+.14)
 }catch{}
}
function crack(){
 let left=cells.filter(o=>!o.gone).sort((a,b)=>hypot(a.a-x,a.b-y)-hypot(b.a-x,b.b-y))
 if(!left.length)return
 sound(700+R()*920);v=.055
 for(const o of left.slice(0,5)){
 o.gone=true;done++
 for(let j=0;j<3;j++)bits.push({x:o.a,y:o.b,u:R()*8-4,w:-R()*8-1,r:R()*7+2,l:1,col:[paper,f[1],f[2]][j]})
 }
 if(done===cells.length){sound(460,.22);for(let i=0;i<70;i++)bits.push({x:0,y:0,u:R()*16-8,w:-R()*16,r:R()*6+2,l:1.4,col:[f[4],paper,f[2]][i%3]})}
}
function down(a,b,tap=false){
 if(b<92&&a>277){muted=!muted;sound(700);return}
 if(b>581&&b<657){if(a>135)n=(n+1)%3;reset();sound(850);return}
 if(hypot(a-180,b-327)>140)return
 x=a-180;y=b-327;held=!tap;v=.075
 if(done===cells.length)sound(330)
 else crack()
 if(tap)p=.52
}
function draw(dt){
 dt=Math.min(2.5,dt*60);t+=dt
 v+=((held?.86:0)-p)*.14*dt;v*=.71**dt;p+=v*dt
 if(held&&t-(draw.last||0)>7){draw.last=t;crack()
 juice.push({x:x*.6,y:y*.6,r:8+R()*15,l:1})}
 c.save();c.lineCap='round';c.fillStyle=f[0];c.fillRect(-500,-900,1360,2500)
 for(let j=0;j<27;j++)for(let i=0;i<14;i++)oval(i*30+j%2*15,j*30,1.3,1.3,'#bd634d20')
 pill(85,54,110,26,ink);label('S U G A R   P O P',55,10,paper,85)
 pill(303,54,58,31,paper);label(muted?'静音':'♫ 开',55,13,ink,303)
 label('糖壳噗噗',112,39);label('0'+(n+1)+'   /   '+flavors[n][0]+'   ·   脆皮软糖',154,15)
 for(let i=0;i<8;i++){let a=i*2.4;star(180+cos(a)*148,326+sin(a)*138,8+3*sin(t*.05+i),i%2?f[2]:'#ffad26')}
 oval(180,456,118,24,radial(180,456,113,'#93332d44','#94372c00'))
 c.save();c.translate(180,327+3*sin(t*.045)+p*12);c.scale(1+p*.13,1-p*.18)
 c.save();c.translate(0,9);path();fill(f[3]);c.restore()
 path();fill(radial(-24,-48,166,paper,f[4],f[2],f[3]));line('#ffffffcc',4)
 c.save();path();c.clip()
 for(let i=0;i<25;i++){let a=i*2.4,d=18+((i*41)%88);oval(cos(a)*d,sin(a)*d,3+i%5,3+i%5,'#ffffff58')}
 for(let o of juice){o.l-=.022*dt;if(o.l<=0)continue;o.y+=dt;oval(o.x,o.y,o.r*o.l,o.r*o.l,paper+'66')}
 juice=juice.filter(o=>o.l>0)
 const glaze=radial(-37,-63,183,'#fff6e8',f[1],f[2],f[3])
 if(!done){path();fill(glaze)}else for(let o of cells)if(!o.gone){
 c.beginPath();for(let [i,j] of o.poly)c.lineTo(i,j);c.closePath();fill(glaze);line(done?'#fff4dc88':glaze,done?1.35:2)}
 c.restore()
 if(done===cells.length){
  for(let i=-1;i<=1;i++){
   let a=i*43,h=28+14*cos(t*.04+i*4)+16*p,b=68+12*(n===1)
   let drip=c.createLinearGradient(a-11,0,a+11,0)
   drip.addColorStop(0,f[2]);drip.addColorStop(.5,f[4]);drip.addColorStop(1,f[2])
   c.beginPath();c.moveTo(a-21,b-12);c.bezierCurveTo(a,b,a-19,b+h,a,b+h)
   c.bezierCurveTo(a+18,b+h,a+1,b,a+21,b-12);fill(drip)
   oval(a-3,b+h-9,2,5,paper+'aa')
  }
 }
 oval(-35,-67,29,10,'#ffffff99',-.5);oval(-63,-43,7,5,paper,-.6)
 for(let s of [-1,1]){
 oval(s*49,14,14,7,'#fd537e99')
 oval(s*35,-5,8,held?2:12,ink);if(!held)oval(s*35-2,-9,3,3,paper)
 }
 c.beginPath();c.arc(0,5,10,.15,PI-.15);line(ink,4)
 if(held)oval(0,10,6,7,ink)
 c.restore()
 for(let o of bits){o.x+=o.u*dt;o.y+=o.w*dt;o.w+=.36*dt;o.l-=dt*.031
 c.save();c.translate(o.x+180,o.y+327);c.rotate(o.x*.1);c.globalAlpha=Math.max(0,Math.min(1,o.l));pill(0,0,o.r*1.6,o.r,o.col,1);c.restore()}
 bits=bits.filter(o=>o.l>0)
 let q=done/cells.length
 label(q===1?'爆浆啦！再揉一揉':done?'继续捏，露出糖心':'按住软糖，捏碎糖壳',510,19)
 pill(156,550,200,10,'#632b361a');if(q)pill(56+100*q,550,200*q,10,f[2])
 label(Math.round(q*100)+'%',551,14,ink,288)
 for(let [a,w,s,bg,fg] of [[78,100,'↻ 重捏',paper,ink],[234,192,'下一颗  →',ink,paper]]){
 pill(a,623,w,54,'#773d3533');pill(a,619,w,54,bg);label(s,620,18,fg,a)}
 c.restore()
}
return {draw,down,move(a,b){if(held){x=a-180;y=b-327}},up(){held=false},reset}
}
