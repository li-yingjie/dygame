const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
let browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
let p=await browser.newPage({viewport:{width:960,height:660}})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
let src=fs.readFileSync('game.js','utf8').replaceAll('requestAnimationFrame(frame)','')+`
window.showStage=(q)=>{
 muted=true
 if(q>0){press();for(let i=0;i<700&&depth<.974+2.08*q;i++)simulate(.01);focus=1}
 frame(last)
 return canvas.toDataURL('image/jpeg',.94)
}`
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},write:false,bundle:true}).outputFiles[0].text
await p.route('**/index.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('/*game*/',()=>js)}))
await p.goto('http://localhost/index.html')
for(let q of [0,.17,.325,.45,.55,.73,.94]){let data=await p.evaluate(q=>window.showStage(q),q);fs.writeFileSync('/tmp/wm'+Math.round(q*100)+'.jpg',Buffer.from(data.split(',')[1],'base64'))}
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
