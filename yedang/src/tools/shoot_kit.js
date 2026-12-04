/* full portrait set for kitbashed heroines: node shoot_kit.js designs.json [ids] -> out_h/<id>__<tag>.png */
const {chromium}=require('playwright');const fs=require('fs');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]?process.argv[3].split(','):null;const out=process.env.OUT||__dirname+'/out_h';
const P2=JSON.parse(fs.readFileSync(__dirname+'/pose2.json'));
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
for(const [id,d] of Object.entries(D)){if(only&&!only.includes(id))continue;
  const base=d.pose||{}, bw=base.exprW??0.25, be=base.expr||'relaxed';
  const ALL={full:{expr:be,exprW:Math.max(bw,0.3),armL:1.15,armR:-1.2,twist:0.18},
   n:{shot:'half',expr:be,exprW:bw},h:{shot:'half',expr:'happy',exprW:0.7,ex:{}},a:{shot:'half',expr:'angry',exprW:0.75,headRoll:0.04,ex:{}},
   s:{shot:'half',expr:'sad',exprW:0.75,nod:0.12,ex:{}},u:{shot:'half',expr:'surprised',exprW:0.8,nod:-0.05,ex:{}},
   k:{shot:'half',expr:be,exprW:bw,ex:Object.assign({},base.ex||{},{blink:1})},
   y:{shot:'half',expr:'happy',exprW:0.35,ex:{relaxed:0.3},nod:0.1,tilt:-0.12,roll:0.05,blush:1},
   full2:Object.assign({},P2[d.pose2||'default'])};
  const TG=d.tags?d.tags.split(','):null;
  for(const [k,p] of Object.entries(ALL)){ if(TG&&!TG.includes(k)&&k!=='full')continue;
    await pg.evaluate(l=>window.kit(l),d.parts);
    const o=Object.assign({},base,p,{scale:base.scale});
    const url=await pg.evaluate(o=>window.pose(o),o);fs.writeFileSync(`${out}/${id}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',id);}
await br.close();})();
