/* node g3.js [w h mobile] -> shots/*.png : hero sheet, story, battle with real-time 3D (CDN mocked from local three) */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),path=require('path');
const REPO='/home/claude/claude_space_0',THREE='/home/claude/vrmrender/node_modules/three';
const W=+(process.argv[2]||1440),H=+(process.argv[3]||900),MOB=process.argv[4]==='m',TAG=process.env.TAG||(MOB?'m':'d');
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await br.newContext({viewport:{width:W,height:H},hasTouch:MOB,isMobile:MOB});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/GPU stall/.test(m.text()))errs.push('C '+m.text().slice(0,160))});
await pg.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.hostname==='cdn.jsdelivr.net'){let p=u.pathname.replace('/npm/three@0.160.0','').replace(/\/\+esm$/,'');if(p===''||p==='/')p='/build/three.module.js';
    let body=fs.readFileSync(THREE+p,'utf8').replace(/from\s+'three'/g,"from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm'").replace(/from\s+'(\.{1,2}\/[^']+)'/g,(m,rel)=>"from 'https://cdn.jsdelivr.net/npm/three@0.160.0"+path.posix.join(path.posix.dirname(p),rel)+"'");
    return r.fulfill({body,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});}
  if(u.hostname==='game.local'){let f=REPO+decodeURIComponent(u.pathname);if(u.pathname.startsWith('/yedang/src/out/art/'))f=REPO+'/yedang/art/'+u.pathname.slice(20);if(u.pathname.startsWith('/yedang/src/out/models/'))f=REPO+'/yedang/models/'+u.pathname.slice(23);
    if(!fs.existsSync(f)){errs.push('404 '+u.pathname);return r.fulfill({status:404,body:''});}
    const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':f.endsWith('.webp')?'image/webp':'application/octet-stream';return r.fulfill({body:fs.readFileSync(f),contentType:ct});}
  return r.abort();});
await pg.goto('http://game.local/yedang/src/out/test.html');await pg.waitForTimeout(800);
await pg.click('text=新游戏');await pg.waitForTimeout(300);const st=await pg.$('text=开始');if(st){await st.click();await pg.waitForTimeout(300);}
for(let i=0;i<60&&await pg.$('#vn.on');i++){const c=await pg.$('#vn .ch button');if(c)await c.click();else await pg.click('#vn .box').catch(()=>{});await pg.waitForTimeout(50);}
await pg.evaluate(()=>{const A=window.__dbg.api,S=A.S;SET.anim=3;SET.autoBattle=0;S.ch=3;S.story.step='c2a';S.res.lantern=5;S.res.gem=30;for(const id of ['feiluo','xuetuan','suwan','manao'])A.recruit(id,true);for(const id of ['feiluo','xuetuan','suwan'])S.heroes[id].bond=7;S.party=[{k:'h',id:'feiluo'},{k:'h',id:'xuetuan'},{k:'h',id:'suwan'}];A.save();A.render();});
await pg.waitForTimeout(300);
const VC=process.env.VAR?fs.readFileSync(process.env.VAR,'utf8'):'';if(VC)await pg.addStyleTag({content:VC});
if(process.env.SAFE)await pg.addStyleTag({content:':root{--sat:62px!important;--sab:34px!important}'});
const shot=async n=>{await pg.screenshot({path:`shots2/${TAG}_${n}.png`});};
await pg.click('#nav button[data-t="heroes"]');await pg.waitForTimeout(500);await shot('heroes');
await pg.click('.hcard[data-h="feiluo"]');await pg.waitForTimeout(2500);await shot('sheet');
const b=await pg.$('[data-ya="kiss"]');if(b){await b.click();await pg.waitForTimeout(1200);await shot('sheet_kiss');}
await pg.$eval('.sheet',e=>e.scrollTop=380);await pg.waitForTimeout(600);await shot('sheet_scr');
await pg.$eval('.sheet',e=>e.scrollTop=9999);await pg.waitForTimeout(600);await shot('sheet_end');
console.log(errs.slice(0,15).join('\n')||'no errors');await br.close();})();