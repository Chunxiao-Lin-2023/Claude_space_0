/* node cards.js ids -> /tmp/cards/<id>_full.png from the live GLB (front idle) */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),path=require('path');
const REPO='/home/claude/claude_space_0',THREE='/home/claude/vrmrender/node_modules/three';fs.mkdirSync('/tmp/cards',{recursive:true});
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:1100},deviceScaleFactor:2});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.hostname==='cdn.jsdelivr.net'){let p=u.pathname.replace('/npm/three@0.160.0','').replace(/\/\+esm$/,'');if(p===''||p==='/')p='/build/three.module.js';
    let body=fs.readFileSync(THREE+p,'utf8').replace(/from\s+'three'/g,"from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm'").replace(/from\s+'(\.{1,2}\/[^']+)'/g,(m,rel)=>"from 'https://cdn.jsdelivr.net/npm/three@0.160.0"+path.posix.join(path.posix.dirname(p),rel)+"'");return r.fulfill({body,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});}
  if(u.hostname==='lab.local'){let f=u.pathname==='/lab.html'?'/home/claude/lab/lab.html':REPO+u.pathname;if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});}
  return r.abort();});
await pg.goto('http://lab.local/lab.html');await pg.waitForFunction(()=>typeof Y3!=='undefined');
await pg.addStyleTag({content:'.st{width:500px!important;height:1000px!important;background:none!important}.lb{display:none}'});
for(const id of process.argv[2].split(',')){await pg.evaluate(c=>window.lab(c),[{id,face:'front',anim:'idle',u:0,label:''}]);await pg.waitForTimeout(200);
  const url=await pg.evaluate(()=>document.querySelector('.st canvas').toDataURL('image/png'));fs.writeFileSync(`/tmp/cards/${id}_full.png`,Buffer.from(url.split(',')[1],'base64'));console.log('ok',id);}
await br.close();})();
