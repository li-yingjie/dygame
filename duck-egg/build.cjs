const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
let js=read('egg.js')
for(const name of ['shell','yolk'])js=js.replace(name+'.png','data:image/png;base64,'+fs.readFileSync(name+'.png').toString('base64'))
fs.writeFileSync('../捏味小馆-流油咸鸭蛋.html',read('index.html').replace('<script src="egg.js"></script>',()=>'<script>'+js+'</script>'))
