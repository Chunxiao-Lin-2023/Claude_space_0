/* node kit.js designs.json [names] -> OUT/<name>__full.png, __n.png */
const {chromium}=require('playwright');const fs=require('fs');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]?process.argv[3].split(','):null;const out=process.env.OUT||'/tmp/kit';fs.mkdirSync(out,{recursive:true});
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto('http://localhost:8765/vrmrender/render.html');await pg.waitForFunction(()=>window.ready);
for(const [name,d] of Object.entries(D)){if(only&&!only.includes(name))continue;
  const shots=Object.assign({full:{expr:'relaxed',exprW:0.3,armL:1.15,armR:-1.2,twist:0.18},n:{shot:'half',expr:'relaxed',exprW:0.25}},d.shots||{});
  for(const [k,p] of Object.entries(shots)){await pg.evaluate(l=>window.kit(l),d.parts);const url=await pg.evaluate(o=>window.pose(o),Object.assign({},d.pose||{},p));fs.writeFileSync(`${out}/${name}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',name);}
await br.close();})();
