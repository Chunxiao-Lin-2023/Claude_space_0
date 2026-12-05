/* Round 18: shoot_kit.js without a web server (files served through page.route, like export_glb.js).
   node shoot_kit18.js designs.json ids [tags] -> $OUT (default /tmp/r18/out)/<id>__<tag>.png
   tags: the portrait set (full n h a s u y l w p … from expr_poses.json, k, full2) plus preview views back side side2 b3; default = portrait set */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),path=require('path');
const D=JSON.parse(fs.readFileSync(process.argv[2]));const only=process.argv[3]&&process.argv[3]!=='all'?process.argv[3].split(','):null;
const want=process.argv[4]?process.argv[4].split(','):null;const out=process.env.OUT||'/tmp/r18/out';fs.mkdirSync(out,{recursive:true});
const P2=JSON.parse(fs.readFileSync(__dirname+'/pose2.json')),EP=JSON.parse(fs.readFileSync(__dirname+'/expr_poses.json'));
const ROOTS=['/vrmrender/','/madjin/'];
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json'};
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(/prim\?/.test(m.text()))console.log('C',m.text())});
await pg.route('http://yd.local/**',r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname);const f=path.join('/home/claude',p);
  if(!ROOTS.some(x=>p.startsWith(x))||!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'},body:fs.readFileSync(f)});});
for(const [id,d] of Object.entries(D)){if(only&&!only.includes(id))continue;
  await pg.goto('http://yd.local/vrmrender/render.html?'+Date.now());await pg.waitForFunction(()=>window.ready,null,{timeout:60000});
  const base=d.pose||{},bw=base.exprW??0.25,be=base.expr||'relaxed',V={armL:1.15,armR:-1.2,expr:be,exprW:Math.max(bw,0.3)};
  const ALL={full:Object.assign({},V,{twist:0.18})};
  for(const [t,p] of Object.entries(EP)) ALL[t]=Object.assign({},p,t==='n'?{expr:be,exprW:bw}:{});
  ALL.k=Object.assign({},EP.n,{expr:be,exprW:bw,ex:Object.assign({},base.ex||{},{blink:1})});
  ALL.full2=Object.assign({},P2[d.pose2||'default']);
  const VIEW={back:{twist:Math.PI},side:{twist:1.4},side2:{twist:-1.4},b3:{twist:2.4}};for(const [t,v] of Object.entries(VIEW))ALL[t]=Object.assign({},V,v);
  const tags=want||Object.keys(ALL).filter(t=>!VIEW[t]);
  for(const k of tags){const p=ALL[k];if(!p){console.log('no tag',k);continue;}
    await pg.evaluate(l=>window.kit(l),d.parts);
    const o=Object.assign({},base,p,{scale:base.scale,prims:d.prims});if(p.bones&&base.bones)o.bones=Object.assign({},base.bones,p.bones);
    const url=await pg.evaluate(o=>window.pose(o),o);fs.writeFileSync(`${out}/${id}__${k}.png`,Buffer.from(url.split(',')[1],'base64'));}
  console.log('ok',id);}
await br.close();})();
