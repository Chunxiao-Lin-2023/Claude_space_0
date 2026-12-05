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
await pg.evaluate(()=>{const A=window.__dbg.api,S=A.S;for(const id of ['shuangli','lizi','yisha','jiaoling'])A.recruit(id,true);S.pawn.q=[makeCustomer(),makeCustomer()];A.save();});
for(const t of ['castle','pawn','pets','heroes','expe']){await pg.evaluate(t=>window.__dbg.api.go(t),t);await pg.waitForTimeout(1500);await shot('pg_'+t);}
await pg.evaluate(()=>window.__dbg.api.go('heroes'));await pg.waitForTimeout(500);await pg.evaluate(()=>window.scrollTo(0,9999));await pg.evaluate(()=>{const m=document.querySelector('#main')||document.scrollingElement;m.scrollTop=9999;});await pg.waitForTimeout(1200);await shot('pg_heroes2');
const mb=await pg.$('#menuBtn, .menu, [data-menu]');if(mb){await mb.evaluate(b=>b.click());await pg.waitForTimeout(500);await shot('pg_menu');}
console.log(errs.length?errs.join('\n'):'no errors');await br.close();})();
