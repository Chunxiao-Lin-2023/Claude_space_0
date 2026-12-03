const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage();await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);fs.mkdirSync('/tmp/tex',{recursive:true});
for(const m of process.argv.slice(2)){await pg.evaluate(u=>window.load(u),m);
 const r=await pg.evaluate(()=>window.bodyTexURL());
 if(r){fs.writeFileSync('/tmp/tex/'+m.split('/').pop().replace('.vrm','')+'.png',Buffer.from(r.split(',')[1],'base64'));console.log('ok',m);}else console.log('none',m);}
await br.close();})();
