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
const shot=async n=>{await pg.screenshot({path:`shots2/${TAG}_${n}.png`});};
/* hero sheet */
await pg.click('#nav button[data-t="heroes"]');await pg.waitForTimeout(500);await shot('heroes');
const card=await pg.$('.hcard[data-h="feiluo"]');if(card){await card.click();await pg.waitForTimeout(2500);await shot('sheet');
  for(const a of ['legs','kiss']){const b=await pg.$(`[data-ya="${a}"]`);if(b){await b.click();await pg.waitForTimeout(1600);await shot('sheet_'+a);}}
  await pg.keyboard.press('Escape');await pg.waitForTimeout(300);}
/* story: play a bond scene with a heroine speaking */
await pg.evaluate(()=>{const A=window.__dbg.api;const k=Object.keys(A.SCENES).find(x=>/^bond_feiluo_/.test(x))||Object.keys(A.SCENES).find(x=>/^fr1/.test(x));window.__sc=k;A.playScene(k);});
for(let i=0;i<4;i++){await pg.waitForTimeout(1300);await shot('story'+i);const c=await pg.$('#vn .ch button');if(c)await c.evaluate(b=>b.click());else await pg.$eval('#vn .box',b=>b.click()).catch(()=>{});}
for(let i=0;i<60&&await pg.$('#vn.on');i++){const c=await pg.$('#vn .ch button');if(c)await c.evaluate(b=>b.click());else await pg.$eval('#vn .box',b=>b.click()).catch(()=>{});await pg.waitForTimeout(60);}
await pg.waitForTimeout(300);
/* battle */
await pg.click('#nav button[data-t="expe"]');await pg.waitForTimeout(300);await pg.click('.region[data-r="forest"]');await pg.waitForTimeout(300);await pg.click('.stg[data-s="1"]');await pg.waitForTimeout(500);
if(await pg.$('#swFight'))await pg.click('#swFight');await pg.waitForTimeout(2500);await shot('battle0');
for(let r=0;r<3;r++){await pg.waitForSelector('#bActs [data-a="hit"]',{timeout:15000}).catch(()=>{});const hb=await pg.$('#bActs [data-a="'+(r===1?'sk':'hit')+'"]');if(!hb)break;await hb.evaluate(b=>b.click());
  for(const ms of [120,260,420,700,1100]){await pg.waitForTimeout(ms===120?120:ms-[120,260,420,700,1100][[120,260,420,700,1100].indexOf(ms)-1]);await shot('atk'+r+'_'+ms);}}
const au=await pg.$('#bAuto');if(au)await au.click();
for(let i=0;i<60&&!(await pg.$('#bOk'));i++)await pg.waitForTimeout(300);await pg.waitForTimeout(600);await shot('battle_end');
console.log(errs.slice(0,15).join('\n')||'no errors');await br.close();})();
