const fs=require('node:fs'),http=require('node:http'),os=require('node:os'),crypto=require('node:crypto')
const {spawn,execFileSync}=require('node:child_process'),QR=require('qrcode'),{WebSocketServer}=require('ws')
const ip=process.env.PRESS_IP||Object.values(os.networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
if(!ip)throw Error('请先连接 Wi-Fi')
const host='127.0.0.1:8097',address='exp://'+ip+':8081'
const secret=()=>crypto.randomBytes(18).toString('hex')
const rx='/phone/'+secret(),tx=secret()
const html=fs.readFileSync('index.html','utf8')
const web=new WebSocketServer({noServer:true,maxPayload:100})
const viewers=new Set(),senders=new Set()
let page,child
const server=http.createServer((req,res)=>{
 if(req.headers.host!==host||req.url!=='/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','X-Frame-Options':'DENY'})
 res.end(page)
})
function notify(){for(const s of senders)if(s.readyState===1)s.send(viewers.size?'ready':'offline')}
server.on('upgrade',(req,socket,head)=>{
 const phone=req.url===rx
 if(!phone&&!(req.headers.host===host&&req.headers.origin==='http://'+host&&req.url==='/play/'+tx))return socket.destroy()
 web.handleUpgrade(req,socket,head,s=>{
  const set=phone?viewers:senders
  set.add(s);notify()
  s.on('error',()=>s.terminate())
  s.on('close',()=>{set.delete(s);notify()})
  let last=0
  s.on('message',buf=>{
   const msg=buf.toString()
   if(phone||(msg.startsWith('pressure')&&Date.now()-last<85)||!/^(start|contact(_hard|_soft|_fragile|_spike)?|pressure(_hard|_crinkle|_soft|_fragile)?|crack|pop|burst(_ceramic|_can|_glass|_ice|_egg|_squish|_puncture|_blocks|_metal)?|bottom|buy|test)$/.test(msg))return
   last=Date.now()
   for(const v of viewers)if(v.readyState===1&&v.bufferedAmount<128)v.send(msg)
  })
 })
})
async function main(){
 const qr=await QR.toDataURL(address,{width:420})
 page=html.replace('<script>',()=>'<script>window.pressRelay='+JSON.stringify({key:tx,qr})+';')
 server.listen(8097,'0.0.0.0',async()=>{
  fs.writeFileSync('phone/session.js','export const receiver='+JSON.stringify('ws://'+ip+':8097'+rx)+';export const html='+JSON.stringify(html))
  await QR.toFile('iPhone.png',address,{width:420})
  console.log(address,'http://'+host)
  child=spawn(process.execPath,['node_modules/expo/bin/cli','start','--lan','--port','8081'],{cwd:'phone',stdio:'inherit',env:{...process.env,CI:'1',EXPO_NO_TELEMETRY:'1',REACT_NATIVE_PACKAGER_HOSTNAME:ip,EXPO_OFFLINE:'1'}})
  child.on('exit',code=>process.exit(code??1))
  if(process.argv.includes('--open'))spawn('open',['http://'+host])
 })
}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{child?.kill();process.exit()})
main()
