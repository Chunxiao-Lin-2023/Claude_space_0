/* extra portraits: k = blink frame of n, y = shy (blush), full2 = bond pose. usage: node shoot3.js [ids] [tags] */
const {chromium}=require('playwright');const fs=require('fs');
const L=JSON.parse(fs.readFileSync(__dirname+'/heroines.json')).filter(h=>!h.tags);const out=process.env.OUT||__dirname+'/out_h';fs.mkdirSync(out,{recursive:true});
const only=process.argv[2]&&process.argv[2]!=='all'?process.argv[2].split(','):null, tags=process.argv[3]?process.argv[3].split(','):null;
const POSE2=JSON.parse(fs.readFileSync(__dirname+'/pose2.json'));
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
for(const h of L){ if(only&&!only.includes(h.id))continue;
  const p2=typeof POSE2[h.id]==='string'?POSE2[POSE2[h.id]]:Object.assign({},POSE2.default,POSE2[h.id]||{});
  const ALL={k:{shot:'half',expr:'relaxed',exprW:0.25,ex:{blink:1}},
    y:{shot:'half',expr:'happy',exprW:0.35,ex:{relaxed:0.3},nod:0.1,tilt:-0.12,roll:0.05,blush:1,...(POSE2.blush[h.id]||{})},
    full2:p2};
  for(const [k,p] of Object.entries(ALL)){ if(tags&&!tags.includes(k))continue;
    await pg.evaluate(u=>window.load(u),'/'+h.m);
    if(h.rc) await pg.evaluate(([f,i,e])=>window.recolor(f,i,e),[h.rc[0],h.rc[1],h.rc[2]||'SKIN|FACE|EyeWhite|EyeHighlight']);
    const url=await pg.evaluate(o=>window.pose(o),p);fs.writeFileSync(`${out}/${h.id}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',h.id);
}
await br.close();})();
