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
  if(u.hostname==='api.anthropic.com'){const b=JSON.parse(r.request().postData());const tn=b.tools[0].input_schema.required.join(',');
    const L=(e,t)=>({ex:e,t});let inp;
    if(/flirt/.test(tn))inp={flirt:[0,1,2,3].map(i=>({a:L('w','测试撩人句'+i),o:[{t:'回应甲',g:2,r:[L('y','反应甲')]},{t:'回应乙',g:1,r:[L('h','反应乙')]},{t:'回应丙',g:0,r:[L('a','反应丙')]}]})),daily:[L('h','AI日常一'),L('n','AI日常二')]};
    else if(/beats/.test(tn))inp={title:'测试剧本',you:'船长',roles:['大副','厨娘','领航员'],intro:'旁白：测试',beats:[{who:0,lines:[L('w','开场')]},{ch:[{t:'选甲',g:2,who:0,r:[L('y','好')]},{t:'选乙',g:1,who:1,r:[L('h','嗯')]},{t:'选丙',g:0,who:0,r:[L('a','哼')]}]},{who:1,lines:[L('p','插话')]},{ch:[{t:'再甲',g:2,who:1,r:[L('y','好')]},{t:'再乙',g:1,who:0,r:[L('h','嗯')]},{t:'再丙',g:0,who:0,r:[L('a','哼')]}]},{who:0,lines:[L('h','落幕')]}]};
    else inp={lines:[L('h','你好')],choices:[{t:'a',b:1,r:[L('h','好')]},{t:'b',b:1,r:[L('h','好')]},{t:'c',b:0,r:[L('h','好')]}],mem:'测试',t:'x'};
    return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({content:[{type:'tool_use',name:'out',input:inp}],stop_reason:'tool_use'})});}
  return r.abort();});
await pg.goto('http://game.local/yedang/src/out/test.html');await pg.waitForTimeout(800);
await pg.click('text=新游戏');await pg.waitForTimeout(300);const st=await pg.$('text=开始');if(st){await st.click();await pg.waitForTimeout(300);}
for(let i=0;i<60&&await pg.$('#vn.on');i++){const c=await pg.$('#vn .ch button');if(c)await c.click();else await pg.click('#vn .box').catch(()=>{});await pg.waitForTimeout(50);}
await pg.evaluate(()=>{const A=window.__dbg.api,S=A.S;SET.anim=3;SET.autoBattle=0;S.ch=3;S.story.step='c2a';S.res.lantern=5;S.res.gem=30;for(const id of ['feiluo','xuetuan','suwan','manao'])A.recruit(id,true);for(const id of ['feiluo','xuetuan','suwan'])S.heroes[id].bond=7;S.party=[{k:'h',id:'feiluo'},{k:'h',id:'xuetuan'},{k:'h',id:'suwan'}];A.save();A.render();});
await pg.waitForTimeout(300);
const VC=process.env.VAR?fs.readFileSync(process.env.VAR,'utf8'):'';if(VC)await pg.addStyleTag({content:VC});
if(process.env.SAFE)await pg.addStyleTag({content:':root{--sat:62px!important;--sab:34px!important}'});
const shot=async n=>{await pg.screenshot({path:`shots2/${TAG}_${n}.png`});};

const vn=async(n,max=40,pickIdx=0)=>{for(let i=0;i<max&&await pg.$('#vn.on');i++){const c=await pg.$$('#vn .ch button');if(c.length){if(n)await shot(n+'_ch');await c[Math.min(pickIdx,c.length-1)].evaluate(b=>b.click());}else await pg.$eval('#vn .box',b=>b.click()).catch(()=>{});await pg.waitForTimeout(40);}};
const open=async id=>{if(!await pg.$('.sheet [data-lv]')){await pg.click('#nav button[data-t="heroes"]');await pg.waitForTimeout(300);await pg.click('.hcard[data-h="'+id+'"]');await pg.waitForTimeout(900);}};
await pg.evaluate(()=>{const A=window.__dbg.api,S=A.S;SET.tw=0;for(const id of ['yeqiang','xuetuan'])A.recruit(id,true);S.heroes.feiluo.bond=5;S.heroes.feiluo.aff=90;S.heroes.xuetuan.bond=4;S.heroes.yeqiang.bond=3;A.save();});
await pg.click('#nav button[data-t="heroes"]');await pg.waitForTimeout(400);
await pg.click('.hcard[data-h="feiluo"]');await pg.waitForTimeout(2200);await shot('L_sheet');
await pg.$eval('.sheet',e=>e.scrollTop=300);await pg.waitForTimeout(500);await shot('L_sheet2');
await pg.click('[data-lv="flirt"]');await pg.waitForTimeout(900);await shot('L_flirt');
await vn('L_flirt',60,0);await pg.waitForTimeout(800);
console.log('after flirt',await pg.evaluate(()=>{const h=window.__dbg.api.S.heroes.feiluo;return [h.bond,h.aff]}));
await open('feiluo');await pg.click('[data-lv="date"]');await pg.waitForTimeout(500);await shot('L_dates');
await pg.click('.lvplace[data-d="rampart"]');await pg.waitForTimeout(2800);await shot('L_date1');await vn('L_date',60,1);await pg.waitForTimeout(500);
await open('feiluo');await pg.click('[data-lv="rp"]');await pg.waitForTimeout(400);await shot('L_rp');
const gr=await pg.evaluate(()=>LOVE_DATA.rp.find(r=>r.n===2).id);await pg.click(`[data-r="${gr}"]`);await pg.waitForTimeout(300);
await pg.click('[data-p="yeqiang"]');await pg.waitForTimeout(300);await shot('L_rppick');await pg.click('#rpGo');await pg.waitForTimeout(2800);
for(let i=0;i<4;i++){await pg.$eval('#vn .box',b=>b.click()).catch(()=>{});await pg.waitForTimeout(500);}await shot('L_rpplay');await vn('L_rp',80,0);await pg.waitForTimeout(500);
await open('feiluo');await pg.click('[data-lv="diary"]');await pg.waitForTimeout(400);await shot('L_diary');
await pg.keyboard.press('Escape');
console.log('ai pack',await pg.evaluate(async()=>{localStorage.setItem('hub.ai',JSON.stringify({key:'sk-test'}));const n=await loveRefresh(true);return [n,JSON.stringify(LP).length,LP.rp.length]}));
console.log(JSON.stringify(await pg.evaluate(()=>{const S=window.__dbg.api.S;return Object.fromEntries(['feiluo','yeqiang','xuetuan'].map(i=>[i,[S.heroes[i].bond,S.heroes[i].aff]]))})));
console.log(errs.slice(0,15).join('\n')||'no errors');await br.close();})();