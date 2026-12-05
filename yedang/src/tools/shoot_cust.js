/* node shoot_cust.js customers.json [ids] -> OUT/<id>__n.png (half-body portrait for the pawn-shop customers; round 13). Serves files through page.route. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]?process.argv[3].split(','):null;const out=process.env.OUT||'/tmp/cust';fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.vrm':'application/octet-stream','.json':'application/json'};
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.route('http://yd.local/**',r=>{const u=new URL(r.request().url());const f=path.join('/home/claude',decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'},body:fs.readFileSync(f)});});
await pg.goto('http://yd.local/vrmrender/render.html');await pg.waitForFunction(()=>window.ready,null,{timeout:60000});
for(const [id,d] of Object.entries(D)){if(only&&!only.includes(id))continue;
  await pg.evaluate(l=>window.kit(l),d.parts);await pg.evaluate(l=>window.addPrims(l),d.prims||[]);
  const url=await pg.evaluate(o=>window.pose(o),Object.assign({shot:'half',expr:'relaxed',exprW:0.25,twist:0.15},d.pose||{}));
  fs.writeFileSync(`${out}/${id}__n.png`,Buffer.from(url.split(',')[1],'base64'));console.log('ok',id);}
await br.close();})();
