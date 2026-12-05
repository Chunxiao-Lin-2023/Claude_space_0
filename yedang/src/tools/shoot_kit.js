/* full portrait set for kitbashed heroines: node shoot_kit.js designs.json [ids] -> out_h/<id>__<tag>.png */
const {chromium}=require('playwright');const fs=require('fs');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]?process.argv[3].split(','):null;const out=process.env.OUT||__dirname+'/out_h';
const P2=JSON.parse(fs.readFileSync(__dirname+'/pose2.json'));
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
for(const [id,d] of Object.entries(D)){if(only&&!only.includes(id))continue;
  await pg.goto('http://localhost:8765/vrmrender/render.html?'+Date.now());await pg.waitForFunction(()=>window.ready); /* fresh page per design (blob memory runs out otherwise) */
  const base=d.pose||{}, bw=base.exprW??0.25, be=base.expr||'relaxed';
  const EP=JSON.parse(fs.readFileSync(__dirname+'/expr_poses.json'));
  const ALL={full:{expr:be,exprW:Math.max(bw,0.3),armL:1.15,armR:-1.2,twist:0.18}};
  for(const [t,p] of Object.entries(EP)) ALL[t]=Object.assign({},p,t==='n'?{expr:be,exprW:bw}:{});
  ALL.k=Object.assign({},EP.n,{expr:be,exprW:bw,ex:Object.assign({},base.ex||{},{blink:1})});
  ALL.full2=Object.assign({},P2[d.pose2||'default']);
  if(d.noArms) for(const t of Object.keys(EP)) if(ALL[t].bones) ALL[t]=Object.assign({},ALL[t],{bones:{}});
  const TG=d.tags?d.tags.split(','):null;
  for(const [k,p] of Object.entries(ALL)){ if(TG&&!TG.includes(k)&&k!=='full')continue;
    await pg.evaluate(l=>window.kit(l),d.parts);
    const o=Object.assign({},base,p,{scale:base.scale,prims:d.prims});if(p.bones&&base.bones)o.bones=Object.assign({},base.bones,p.bones);
    const url=await pg.evaluate(o=>window.pose(o),o);fs.writeFileSync(`${out}/${id}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',id);}
await br.close();})();
