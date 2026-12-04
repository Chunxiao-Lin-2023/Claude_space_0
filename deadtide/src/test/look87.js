// Round 87 look: the survivor's screen while the king is under the ground — no mark for the king; an evil eye opens in the sky over you.
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/dt';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 760 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { SET.diff = 'normal'; startSoloVs('zk', 'town', 1, 5); W.clock = 200; W.night = 2; window.__dbg.god = true; });
  await p.waitForTimeout(2500);
  await p.evaluate(pr => { document.querySelectorAll('.banner,#banner').forEach(e => e.style.display = 'none'); VS.zk.day.eye.pair = pr; RND.eyeT = 0.01; }, +(process.env.PAIR || 0));
  for (const [n, ms] of (process.env.SHOTS || 'open:1500,stare:1600').split(',').map(s => s.split(':'))) { await p.waitForTimeout(+ms); await p.screenshot({ path: OUT + '/s87_' + n + '.png' }); }
  const r = await p.evaluate(() => ({ lat: zkLat(), marks: MODES.zk.marks().map(m => m.n), eyes: (RND.eyes || []).length }));
  console.log(JSON.stringify(r), 'errs', errs.slice(0, 5)); await b.close();
})();
