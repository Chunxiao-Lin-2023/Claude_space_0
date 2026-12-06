// (round 90d) status effects on you and the zombies' 强化 stages: screenshots (DEV=pc|phone)
const { chromium, devices } = require('playwright'); const OUT = '/tmp/dt/sshots'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const dev = process.env.DEV || 'pc', tag = process.env.TAG || 'a';
  const ctx = dev === 'phone' ? await b.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 2 }) : await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { SET.diff = 'normal'; startGame(31, ['测试'], 'normal', 0, 'classic', 'town'); document.body.classList.remove('guide'); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__dbg.skipDraw = true; window.__dbg.god = true; const S = W.p[0];
    let at = null; for (let r = 6; r < 120 && !at; r += 2) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(S.x + Math.cos(a) * r), y = Math.floor(S.y + Math.sin(a) * r); let g = true; for (let dy = -5; dy <= 5 && g; dy++) for (let dx = -5; dx <= 9 && g; dx++) if (!inMap(x + dx, y + dy) || gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) g = false; if (g) at = { x, y }; }
    S.x = at.x + 0.5; S.y = at.y + 0.5; S.L = 0; S.z = surfZ(S.x, S.y, 0); W.zs = []; W.spawnQ = []; W.night = 6; W.phase = 'night'; W.clock = 200;
    const put = (k, ev, dx, dy) => { const z = spawnZombie(k, 0); z.x = S.x + dx; z.y = S.y + dy; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.evB = ev; z.ev = 0; zEvSet(z, ev); z.sleep = false; z.spd = 0.001; z.face = Math.PI; z.aw = 0; };
    [0, 1, 2, 3].forEach((ev, i) => { const h = (i - 1.5) * 1.5; put('walker', ev, h + 1.8, h - 1.8); put('runner', ev, h + 3.2, h - 3.2); put('brute', ev, h * 1.5 + 5, h * 1.5 - 5); });
    for (let k = 0; k < 20; k++) simStep(1 / 60);
    S._grabT = W.t + 3; fxEvent({ k: 'proot', p: 0, t: 1.2, x: S.x, y: S.y, z: S.z }); S._psT = W.t + 6; S._psN = 2; fxEvent({ k: 'pdot', p: 0, d: [4, 0, 3] }); (W.cz = W.cz || []).push({ k: 1, x: S.x, y: S.y, z: 0, r: 2, t: 6 }); (W.goo = W.goo || []).push({ x: S.x, y: S.y, z: S.z, r: 1.5, t: 9, k: 1, g: 0 }); fxEvent({ k: 'kmark', p: 0, t: 4 }); fxEvent({ k: 'pvul', p: 0, x: S.x, y: S.y, z: S.z });
    S.aim = 0; window.__dbg.skipDraw = false; });
  await p.evaluate(() => { const bn = document.getElementById('banner'); if (bn) bn.style.display = 'none'; CAM.tx = W.p[0].x + 2; CAM.ty = W.p[0].y - 2; }); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/${dev}_${tag}.png` });
  await p.evaluate(() => { CAM.zoom = 4.5; const S = W.p[0]; CAM.tx = S.x + 3; CAM.ty = S.y - 3; const bn = document.getElementById('banner'); if (bn) bn.style.display = 'none'; }); await p.waitForTimeout(4500); await p.screenshot({ path: `${OUT}/${dev}_${tag}_z.png` });
  console.log('errs', errs.slice(0, 3)); await b.close();
})();
