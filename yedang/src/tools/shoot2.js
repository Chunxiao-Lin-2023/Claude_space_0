const {chromium}=require('playwright');const fs=require('fs');
const L=JSON.parse(fs.readFileSync(__dirname+'/heroines.json'));const out=__dirname+'/out_h';fs.mkdirSync(out,{recursive:true});
const only=process.argv[2]?process.argv[2].split(','):null;
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
for(const h of L){ if(only&&!only.includes(h.id))continue;
  await pg.evaluate(u=>window.load(u),'/'+h.m);
  if(h.rc) console.log(h.id,'recolored',await pg.evaluate(([f,i,e])=>window.recolor(f,i,e),[h.rc[0],h.rc[1],h.rc[2]||'SKIN|FACE|EyeWhite|EyeHighlight']));
  const ALL={full:{expr:'relaxed',exprW:0.3,armL:1.15,armR:-1.2,twist:0.18},
   n:{shot:'half',expr:'relaxed',exprW:0.25},h:{shot:'half',expr:'happy',exprW:0.7},a:{shot:'half',expr:'angry',exprW:0.75,headRoll:0.04},
   s:{shot:'half',expr:'sad',exprW:0.75,nod:0.12},u:{shot:'half',expr:'surprised',exprW:0.8,nod:-0.05}};
  const P=h.tags?Object.fromEntries(Object.entries(ALL).filter(([k])=>h.tags.includes(k))):ALL;
  for(const [k,p] of Object.entries(P)){
    await pg.evaluate(u=>window.load(u),'/'+h.m);
    if(h.rc) await pg.evaluate(([f,i,e])=>window.recolor(f,i,e),[h.rc[0],h.rc[1],h.rc[2]||'SKIN|FACE|EyeWhite|EyeHighlight']);
    const url=await pg.evaluate(o=>window.pose(o),p);fs.writeFileSync(`${out}/${h.id}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',h.id);
}
await br.close();})();
