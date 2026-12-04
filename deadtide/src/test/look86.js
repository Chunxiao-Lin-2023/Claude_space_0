// Round 86 look: a trap cracking open (the ring with its gaps, mounds) and then bursting (zombies half out of the ground, the clutching ground, hands on you).
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/dt';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 760 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5, null, { timeout: 90000 });
  await p.evaluate(() => { window.__dbg.god = true; W.clock = 999; document.getElementById('hud').style.opacity = 0; W.zs.length = 0; window.__sz = stepZombies; stepZombies = () => { for (const z of W.zs) z.anim += 0.016; };
    const me = W.p[0]; let at = null; for (let r = 4; r < 200 && !at; r += 2) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy++) for (let dx = -6; dx <= 6 && good; dx++) { if (gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    me.x = at.x; me.y = at.y; me.L = 0; me.z = surfZ(me.x, me.y, 0); window.__at = at; CAM.zoom = 4; CAM.rot = 0;
    const C = VS.zk.day.trap, gaps = [1, 5], m = []; for (const g of gaps) for (const o of [-0.62, 0.62]) { const a = (g + o) / 8 * 6.283; m.push([at.x + Math.cos(a) * (C.R - 0.4), at.y + Math.sin(a) * (C.R - 0.4), me.z]); }
    window.__tw = { k: 'trapw', p: 0, x: at.x, y: at.y, z: me.z, R: C.R, core: C.core, band: C.band, gaps, m, t: 1 }; stgFx(__tw); const q = RND.trw[RND.trw.length - 1]; q.t0 = W.t - 3; q.tE = W.t + 0.7; });
  const shot = async n => { await p.evaluate(() => { INP.mx = VW / 2; INP.my = VH / 2; INP.mouseT = performance.now(); }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/s86_' + n + '.png' }); };
  await shot('crack');
  await p.evaluate(() => { const C = VS.zk.day.trap, me = W.p[0], at = __at; VS.zk.day.trap.rise = 10; VS.zk.day.trap.hold = 30;
    const ids = []; for (const mm of __tw.m) { const z = spawnZombie('walker', 0); z.x = mm[0]; z.y = mm[1]; z.L = 0; z.z = mm[2]; z.face = Math.atan2(at.y - z.y, at.x - z.x); z.ev = 1; ids.push(z.id); }
    stgFx({ k: 'trape', x: __tw.x, y: __tw.y, z: __tw.z, ids, t: 5 }); for (const z of W.zs) if (ids.includes(z.id)) z.riseT = W.t + 5;
    for (let s = 0; s < 8; s++) if (!__tw.gaps.includes(s)) { const a = s / 8 * 6.283; zoneAdd(at.x + Math.cos(a) * C.R, at.y + Math.sin(a) * C.R, me.z, 5, C.band * 1.05, 99); } zoneAdd(at.x, at.y, me.z, 5, C.core * 0.95, 99); me._grabT = W.t + 99; });
  await shot('burst');
  console.log('errs', errs.slice(0, 5)); await b.close();
})();
