const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage();await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
await pg.evaluate(u=>window.load(u),process.argv[2]);
for(const re of ['Face_00_SKIN','FaceMouth','FaceEyeline','FaceBrow','FaceEyelash','EyeIris','EyeWhite','EyeHighlight','EyeExtra']){const r=await pg.evaluate(re=>window.matTexURL(re),re);if(r)fs.writeFileSync('/tmp/tex/'+process.argv[3]+'_'+re+'.png',Buffer.from(r.split(',')[1],'base64'));console.log(re,!!r);}
await br.close();})();
