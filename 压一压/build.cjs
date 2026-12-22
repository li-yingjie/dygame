const fs=require('fs')
const js=require('esbuild').buildSync({entryPoints:['game.js'],bundle:true,minify:true,write:false,target:'es2020'}).outputFiles[0].text
fs.writeFileSync('index.html',fs.readFileSync('shell.html','utf8').replace('/*game*/',()=>js.replace(/<\/script/gi,'<\\/script')))
