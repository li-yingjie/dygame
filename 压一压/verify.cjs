const {chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
let p=await browser.newPage({viewport:{width:640,height:480}})
let errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.route('**/index.html',r=>r.fulfill({contentType:'text/html',body:require('fs').readFileSync('shell.html','utf8').replace('/*game*/',()=>require('esbuild').buildSync({stdin:{contents:require('fs').readFileSync('game.js','utf8')+`
window.test=()=>[...items,...items].map((name,n)=>{ let i=n%items.length;
 spike=n>=items.length;buttons();reset(i);muted=true;press()
 let old=cash
 for(let j=0;j<720;j++)simulate(.012)
 return [name,cash-old,depth,broken,down,debris.length]
})`,resolveDir:process.cwd()},write:false,bundle:true}).outputFiles[0].text)}))
await p.goto('http://localhost/index.html')
console.log(await p.evaluate(()=>window.test()),errors)
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
