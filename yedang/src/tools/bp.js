/* back-projection captures: node bp.js <designs.json> <ids> <tags> -> bp/<id>__<tag>__{img,uvB,shB,uvF,shF}.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');const T='/home/claude/claude_space_0/yedang/src/tools/';
const D=JSON.parse(fs.readFileSync(process.argv[2]));const ids=process.argv[3].split(',');const tags=process.argv[4].split(',');
const out='/home/claude/work/bp';fs.mkdirSync(out,{recursive:true});const exists=u=>fs.existsSync('/home/claude'+u);
const P2=JSON.parse(fs.readFileSync(T+'pose2.json')),EP=JSON.parse(fs.readFileSync(T+'expr_poses.json'));
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage({viewport:{width:600,height:900}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8765/vrmrender/render_bp.html');await pg.waitForFunction(()=>window.ready);
for(const id of ids){const d=JSON.parse(JSON.stringify(D[id]));let skip=false;
  for(const p of d.parts){if(!exists(p.url))skip=true;if(p.tex&&!exists(p.tex))delete p.tex;for(const k of Object.keys(p.texs||{}))if(!exists(p.texs[k]))delete p.texs[k];}
  if(skip){console.log('skip',id);continue;}
  const base=d.pose||{},bw=base.exprW??0.25,be=base.expr||'relaxed';
  const ALL={full:{expr:be,exprW:Math.max(bw,0.3),armL:1.15,armR:-1.2,twist:0.18}};
  for(const [t,p] of Object.entries(EP))ALL[t]=Object.assign({},p,t==='n'?{expr:be,exprW:bw}:{});
  ALL.full2=Object.assign({},P2[d.pose2||'default']);
  if(d.noArms)for(const t of Object.keys(EP))if(ALL[t].bones)ALL[t]=Object.assign({},ALL[t],{bones:{}});
  for(const k of tags){for(let tr=0;tr<3;tr++){try{await pg.evaluate(l=>window.kit(l),d.parts);break;}catch(e){console.log('retry',id,k,e.message.slice(0,80));}}
    const p=ALL[k==='back'?'full':k];const o=Object.assign({},base,p,{scale:base.scale});if(p.bones&&base.bones)o.bones=Object.assign({},base.bones,p.bones);o.blush=false;
    const back=k==='back';if(back)Object.assign(o,ALL.full,{scale:base.scale});
    const r=await pg.evaluate(([o,back])=>{let img=window.pose(o);if(back){window.__rotY(Math.PI);img=window.__rend();}return {img,texB:window.bodyTexURL(),texF:window.matTexURL('Face_00_SKIN'),uvB:uvPass('Body_00_SKIN'),shB:shadePass('Body_00_SKIN'),uvF:uvPass('Face_00_SKIN'),shF:shadePass('Face_00_SKIN')};},[o,back]);
    for(const [n,u] of Object.entries(r))fs.writeFileSync(`${out}/${id}__${k}__${n}.png`,Buffer.from(u.split(',')[1],'base64'));}
  console.log('ok',id);}
await br.close();})();
