/* node run.js cells.json out.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),path=require('path');
const REPO='/home/claude/claude_space_0',THREE='/home/claude/vrmrender/node_modules/three';
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cells=JSON.parse(fs.readFileSync(process.argv[2]));const cols=Math.min(cells.length,8);
const pg=await br.newPage({viewport:{width:224*cols,height:404*Math.ceil(cells.length/cols)}});pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('C',m.text().slice(0,200))});
await pg.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.hostname==='cdn.jsdelivr.net'){let p=u.pathname.replace('/npm/three@0.160.0','').replace(/\/\+esm$/,'');if(p===''||p==='/')p='/build/three.module.js';
    let body=fs.readFileSync(THREE+p,'utf8').replace(/from\s+'three'/g,"from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm'").replace(/from\s+'(\.{1,2}\/[^']+)'/g,(m,rel)=>"from 'https://cdn.jsdelivr.net/npm/three@0.160.0"+path.posix.join(path.posix.dirname(p),rel)+"'");return r.fulfill({body,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});}
  if(u.hostname==='lab.local'){let f=u.pathname==='/lab.html'?''+__dirname+'/y3lab.html':REPO+u.pathname;if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':'application/octet-stream';return r.fulfill({body:fs.readFileSync(f),contentType:ct});}
  return r.abort();});
await pg.goto('http://lab.local/lab.html');await pg.waitForFunction(()=>typeof Y3!=='undefined');
const n=await pg.evaluate(c=>window.lab(c),cells);await pg.waitForTimeout(200);
if(process.env.PROBE)console.log(await pg.evaluate(process.env.PROBE));await pg.screenshot({path:process.argv[3]});console.log('cells',n);await br.close();})();
