// Round 80 showcase: each ground zombie at stages I / II / III, wind-up poses, the hold ring, ground zones, short-lived walls.
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/dt';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 760 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5, null, { timeout: 90000 });
  await p.evaluate(() => { window.__dbg.god = true; W.clock = 999; document.getElementById('hud').style.opacity = 0; });
  const kinds = ['walker', 'crawler', 'runner', 'climber', 'spitter', 'bloater', 'screamer', 'armored', 'brute', 'dog'];
  await p.evaluate(kinds => { const X = W.radio.x + 6, Y = W.radio.y + 8, me = W.p[0]; me.x = X + 6; me.y = Y + 2; me.L = 0;
    W.zs.length = 0; window.__sz = stepZombies; stepZombies = () => { for (const z of W.zs) z.anim += 0.016; };
    window.__put = (list, tkOf) => { W.zs.length = 0; list.forEach((k, j) => { for (let e = 1; e <= 3; e++) { const z = spawnZombie(k, 0); z.x = X - 4 + j * 1.25; z.y = Y - 1 + (e - 1) * 1.6; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.face = Math.PI * 0.5; z.ev = e; z.evB = e; z.seed = 35; z.tk = tkOf ? tkOf(k, e) : 0; z.tok = e === 2 && (k === 'walker' || k === 'crawler' || k === 'brute') ? 1 : 0; } }); };
    __put(kinds); CAM.zoom = 3.6; CAM.lookX = -2; CAM.lookY = 0; CAM.rot = 0; }, kinds);
  const shot = async n => { await p.evaluate(() => { INP.mx = VW / 2; INP.my = VH / 2; INP.mouseT = performance.now(); }); await p.waitForTimeout(900); await p.screenshot({ path: OUT + '/s80_' + n + '.png' }); };
  await shot('stages');
  await p.evaluate(kinds => { const tk = { walker: 1, crawler: 1, brute: 2, screamer: 3, bloater: 4, armored: 5 }; __put(kinds, (k, e) => e === 3 ? (tk[k] || 0) : 0); window.__dbg.dark = 0.6; }, kinds);
  await shot('windups_night');
  await p.evaluate(() => { W.zs.length = 0; window.__dbg.dark = 0; const me = W.p[0], X = me.x - 6, Y = me.y - 2; zoneAdd(X, Y, 0, 1, 0.5, 30); zoneAdd(X + 0.6, Y + 0.3, 0, 1, 0.5, 30); zoneAdd(X + 1.2, Y + 0.4, 0, 1, 0.5, 30); zoneAdd(X + 1.8, Y + 0.9, 0, 1, 0.5, 30);
    zoneAdd(X + 3, Y, 0, 2, 1, 30); zoneAdd(X + 4.3, Y + 0.3, 0, 2, 1, 30); zoneAdd(X + 5.6, Y + 0.6, 0, 2, 1, 30); zoneAdd(X + 1, Y + 3, 0, 3, 2.2, 30); zoneAdd(X + 5, Y + 3, 0, 4, 1.8, 30); zoneAdd(X - 2, Y + 2, 0, 0, 1.7, 30);
    const L = 0; tWall([[Math.floor(X) - 1, Math.floor(Y) - 2, L], [Math.floor(X), Math.floor(Y) - 2, L], [Math.floor(X) + 1, Math.floor(Y) - 2, L]], 61, 99); tWall([[Math.floor(X) + 4, Math.floor(Y) - 2, L], [Math.floor(X) + 5, Math.floor(Y) - 3, L]], 60, 99);
    const z = spawnZombie('crawler', 0); z.x = X + 7; z.y = Y + 1; z.L = 0; z.z = 0; z.bur = 1; z.hidden = 1; me.x = X + 3; me.y = Y + 1.5; me._grabT = W.t + 99; me.dot = [W.t + 99, 0, 0]; CAM.lookX = 0; });
  await shot('zones');
  console.log('errs', errs.slice(0, 5));
  await b.close();
})();
