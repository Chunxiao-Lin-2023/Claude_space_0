/* node calib.js cells.json out.png [crop: upper|full|hands]  big cells, front 3/4 views */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),path=require('path');
const REPO='/home/claude/claude_space_0',THREE='/home/claude/vrmrender/node_modules/three';
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cells=JSON.parse(fs.readFileSync(process.argv[2]));const crop=process.argv[4]||'full';const cols=Math.min(cells.length,6);
const CW=+(process.env.CW||300),CH=CW*2;const pg=await br.newPage({viewport:{width:(CW+4)*cols,height:(CH+4)*Math.ceil(cells.length/cols)}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.hostname==='cdn.jsdelivr.net'){let p=u.pathname.replace('/npm/three@0.160.0','').replace(/\/\+esm$/,'');if(p===''||p==='/')p='/build/three.module.js';
    let body=fs.readFileSync(THREE+p,'utf8').replace(/from\s+'three'/g,"from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm'").replace(/from\s+'(\.{1,2}\/[^']+)'/g,(m,rel)=>"from 'https://cdn.jsdelivr.net/npm/three@0.160.0"+path.posix.join(path.posix.dirname(p),rel)+"'");return r.fulfill({body,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});}
  if(u.hostname==='lab.local'){let f=u.pathname==='/lab.html'?'/home/claude/lab/lab.html':REPO+u.pathname;if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});}
  return r.abort();});
await pg.goto('http://lab.local/lab.html');await pg.waitForFunction(()=>typeof Y3!=='undefined');
await pg.addStyleTag({content:`.st{width:${CW}px!important;height:${CH}px!important}`});
await pg.evaluate(c=>window.lab(c),cells);await pg.waitForTimeout(300);
await pg.screenshot({path:'/tmp/calib_raw.png'});await br.close();
const {execSync}=require('child_process');execSync(`python3 -c "
from PIL import Image
im=Image.open('/tmp/calib_raw.png');cols=${cols};n=${cells.length};CW=${CW+4};CH=${CH+4}
f={'full':(0,0,1,1),'upper':(0.1,0.07,0.9,0.55),'hands':(0.05,0.25,0.95,0.65),'lhand':(0.5,0.3,0.95,0.6),'face':(0.25,0.05,0.8,0.35)}.get('${crop}') or tuple(map(float,'${crop}'.split(',')));box=tuple(int(v*(CW if i%2==0 else CH)) for i,v in enumerate(f))
w=box[2]-box[0];h=box[3]-box[1];C=Image.new('RGB',(w*cols,h*((n+cols-1)//cols)))
for k in range(n):
  x=(k%cols)*CW;y=(k//cols)*CH;C.paste(im.crop((x+box[0],y+box[1],x+box[2],y+box[3])),((k%cols)*w,(k//cols)*h))
C.save('${process.argv[3]}')"`);console.log('ok');})();
