const patterns={
 start:13,
 contact:28,
 contact_hard:16,
 contact_soft:22,
 contact_fragile:10,
 contact_spike:[14,22,12],
 pressure:11,
 pressure_hard:9,
 pressure_crinkle:[10,24,14],
 pressure_soft:16,
 pressure_fragile:7,
 crack:[18,34,23],
 burst:[55,38,29,45,19],
 burst_ceramic:[50,28,22,42,12,38,10,36,8],
 burst_can:[36,24,26,30,14],
 burst_glass:[26,18,16,18,12,24,10],
 burst_ice:[44,24,20,22,14,28,10],
 burst_egg:[18,24,32],
 burst_squish:[28,20,38],
 burst_puncture:[20,16,32,20,10],
 burst_blocks:[26,18,16,22,12,24,10,22,8],
 burst_metal:[48,26,24,34,16,32,12],
 pop:9,
 bottom:46,
 buy:[12,36,24],
 test:[24,72,45]
}
// 抖音小站 SDK（dy.vibrateShort / dy.vibrateLong）分材质节奏编排
// s=短震，l=长震；配合毫秒延迟在真机上还原不同材质的手感差异
const dySeq={
 start:[[0,'s','light']],
 contact:[[0,'s','medium']],
 contact_hard:[[0,'s','heavy']],
 contact_soft:[[0,'s','light']],
 contact_fragile:[[0,'s','light']],
 contact_spike:[[0,'s','heavy'],[48,'s','light']],
 pressure:[[0,'s','light']],
 pressure_hard:[[0,'s','medium']],
 pressure_crinkle:[[0,'s','light'],[52,'s','medium']],
 pressure_soft:[[0,'s','light']],
 pressure_fragile:[[0,'s','light']],
 crack:[[0,'s','heavy'],[68,'s','light']],
 burst:[[0,'l'],[120,'s','medium']],
 burst_ceramic:[[0,'l'],[95,'s','heavy'],[175,'s','light'],[245,'s','light'],[310,'s','light']],
 burst_can:[[0,'s','heavy'],[65,'s','medium'],[135,'s','light']],
 burst_glass:[[0,'s','heavy'],[42,'s','heavy'],[84,'s','medium'],[140,'s','light']],
 burst_ice:[[0,'l'],[70,'s','heavy'],[130,'s','medium']],
 burst_egg:[[0,'s','medium'],[64,'s','light']],
 burst_squish:[[0,'s','medium'],[82,'s','light']],
 burst_puncture:[[0,'s','heavy'],[54,'s','medium'],[112,'s','light']],
 burst_blocks:[[0,'s','heavy'],[48,'s','medium'],[96,'s','light'],[148,'s','light'],[204,'s','light']],
 burst_metal:[[0,'l'],[85,'s','heavy'],[165,'s','medium'],[245,'s','light']],
 pop:[[0,'s','light']],
 bottom:[[0,'s','heavy']],
 buy:[[0,'s','light'],[80,'s','medium']],
 test:[[0,'s','light'],[180,'l']]
}
const native=window.ReactNativeWebView
const hasDy=()=>typeof globalThis.dy!=='undefined'&&(typeof globalThis.dy.vibrateShort==='function'||typeof globalThis.dy.vibrateLong==='function')
let socket,connected=false,enabled=true,dyTimers=[]
const button=document.getElementById('haptic')
const relay=window.pressRelay
try{enabled=localStorage.pressHaptic!=='off'}catch{}
function clearDy(){dyTimers.forEach(clearTimeout);dyTimers=[]}
function playDy(type){
 const seq=dySeq[type];if(!seq)return
 if(type.startsWith('burst')||type==='test')clearDy()
 for(const [ms,kind,style] of seq){
  const t=setTimeout(()=>{
   const d=globalThis.dy;if(!d||!enabled)return
   try{
    if(kind==='l'&&typeof d.vibrateLong==='function')d.vibrateLong({})
    else if(typeof d.vibrateShort==='function')d.vibrateShort(style?{type:style}:{})
   }catch{}
  },ms)
  dyTimers.push(t)
 }
}
function render(){
 button.hidden=false
 button.style.display=native||hasDy()||navigator.vibrate||relay?'flex':'none'
 button.setAttribute('aria-pressed',String(enabled))
 button.title=enabled?'关闭震动':'开启震动'
 button.style.color=enabled?'#ffcf49':'#adb4be'
 button.innerHTML='<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="'+(enabled?'M3 7q-3 5 0 10M21 7q3 5 0 10':'M3 3l18 18')+'"/></svg>'
}
export function buzz(type){
 if(!enabled||document.hidden||!(type in patterns))return
 if(native)native.postMessage(type)
 else if(connected&&socket?.readyState===1)socket.send(type)
 else if(hasDy())playDy(type)
 else navigator.vibrate?.(patterns[type])
}
button.onclick=()=>{
 enabled=!enabled
 try{localStorage.pressHaptic=enabled?'on':'off'}catch{}
 if(enabled)buzz('test')
 else{clearDy();if(!native)navigator.vibrate?.(0)}
 render()
}
render()
if(relay){
 const pair=document.createElement('button')
 pair.id='pair';document.querySelector('header .row:last-child').prepend(pair)
 const panel=document.createElement('dialog')
 document.body.append(panel)
 panel.innerHTML='<div class="row">iPhone 联动<button>✕</button></div><img style="width:210px;height:210px;display:block;margin:15px auto;border-radius:12px" src="'+relay.qr+'"><p>电脑与 iPhone 连接同一 Wi-Fi</p><p>用相机扫码，在 Expo Go 中打开</p><p>选择「联动电脑」，保持应用在前台</p><button style="width:100%" id="tryBuzz">测试震动</button>'
 panel.querySelector('button').onclick=()=>panel.close()
 pair.onclick=()=>panel.showModal()
 const test=panel.querySelector('#tryBuzz')
 test.onclick=()=>{if(!enabled)button.click();else buzz('test')}
 function status(value){
  connected=value;pair.textContent=value?'● 已连接':'连接 iPhone'
  pair.style.color=value?'#82f6ac':'white'
  test.disabled=!value;test.textContent=value?'测试震动':'等待 iPhone 连接'
 }
 function connect(){
  status(false)
  socket=new WebSocket('ws://'+location.host+'/play/'+relay.key)
  socket.onmessage=e=>status(e.data==='ready')
  socket.onclose=()=>{status(false);setTimeout(connect,1600)}
 }
 connect()
}
