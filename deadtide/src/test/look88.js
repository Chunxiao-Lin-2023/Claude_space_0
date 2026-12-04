// Round 88 look: a survivor with the 猎印 (violet smoke), a 狼群 squad round them, a 尸潭 with walkers climbing out, the wolf's 扑咬 landing ring.
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/dt';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 760 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { SET.diff = 'normal'; startSoloVs('zk', 'desert', 1, 5); window.__dbg.god = true; startNight(); });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { document.querySelectorAll('.banner,#banner').forEach(e => e.style.display = 'none'); window.aiTick = () => {}; const S = W.p[0], K = W.p[1], z = zkKing();
    let at = null; for (let r = 10; r < 230 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.2) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -8; dy <= 8 && good; dy += 2) for (let dx = -14; dx <= 14 && good; dx += 2) { if (!inMap(x + dx, y + dy) || gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    W.zs = W.zs.filter(q => q === z); S.x = at.x; S.y = at.y; S.L = 0; S.z = 0; S.ride = false; CAM.zoom = 10;
    K.x = z.x = at.x - 9; K.y = z.y = at.y + 1; z.L = K.L = 0; z.z = K.z = surfZ(z.x, z.y, 0); W.obj.kf = 1; K.kf = 1; zkFormFx(z, 1);
    zkSquad(z, 9, { x: S.x, y: S.y }, true); zkSquad(z, 11, { x: at.x - 6, y: at.y - 5 }, true); for (const q of W.zs) if (q.sq === 11) q.riseT = W.t + 30;
    fxEvent({ k: 'kmark', p: 0, t: 60 }); window.__sz = stepZombies; stepZombies = () => { for (const q of W.zs) q.anim += 0.016; };
    fxEvent({ k: 'ktell', s: 'disc', x: S.x - 0.5, y: S.y + 0.3, z: 0.02, r: VS.zk.pounce.r, t: 30, c: '#ff5ad2' }); });
  await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '/s88_night.png' });
  console.log('errs', errs.slice(0, 5)); await b.close();
})();
