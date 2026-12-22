const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
let p=await browser.newPage({viewport:{width:1100,height:730}})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('file://'+process.cwd()+'/index.html')
async function shot(s){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/yaya'+s+'.jpg'})}
await shot(1)
await p.keyboard.down('Space');await p.waitForFunction(()=>document.querySelector('#cash').textContent==='60');await shot(2);await p.keyboard.up('Space')
await p.setViewportSize({width:390,height:844});await p.click('text=存钱罐');await shot(3);await p.click('#head');await p.click('#shop');await p.click('text=甜甜圈');await shot(4)
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
