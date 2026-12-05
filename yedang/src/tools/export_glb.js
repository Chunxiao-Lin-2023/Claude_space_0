/* node export_glb.js designs.json [ids] -> OUT/<id>.glb (raw, uncompressed). Serves files through page.route (no web server). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]?process.argv[3].split(','):null;const out=process.env.OUT||'/tmp/glb';fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.vrm':'application/octet-stream','.json':'application/json'};
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.route('http://yd.local/**',r=>{const u=new URL(r.request().url());const f=path.join('/home/claude',decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'},body:fs.readFileSync(f)});});
await pg.goto('http://yd.local/vrmrender/render.html');await pg.waitForFunction(()=>window.ready,null,{timeout:60000});
for(const [id,d] of Object.entries(D)){if(only&&!only.includes(id))continue;
  const b64=await pg.evaluate(dd=>window.exportKit(dd),Object.assign({id},d));
  fs.writeFileSync(`${out}/${id}.glb`,Buffer.from(b64,'base64'));console.log('ok',id,Math.round(fs.statSync(`${out}/${id}.glb`).size/1024)+'KB');}
await br.close();})();
