const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const o = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 1, 5); for (const q of W.p) q.ai = 1; STATE.paused = true;
    for (let k = 0; k < 300 * 60 && W.phase !== 'night'; k++) simStep(1 / 60);
    const S = W.p.find(q => !q.zk), t0 = W.t; let ring = [];
    const oh = hurtPlayer; window.hurtPlayer = function (q, d, s) { const h0 = q.hp, inv = q.invT; const r = oh.apply(this, arguments); if (q === S) ring.push([+(W.t - t0).toFixed(2), s ? (s.k + (s.sq ? '/sq' : s.kmin ? '/min' : '') + ' ev' + (s.ev | 0)) : 'none', +d.toFixed(1), +(h0 - q.hp).toFixed(1), Math.round(q.hp), +(inv||0).toFixed(1), q.ride ? 'R' + q.veh : '', q.medT > 0 ? 'MED' : ''].join(' ')); return r; };
    const ov = vsDown; let out = null; window.vsDown = function (q, s) { if (!out) out = ring.slice(-40); return ov.apply(this, arguments); };
    for (let k = 0; k < 40 * 60 && !out; k++) simStep(1 / 60);
    return out || ring.slice(-30);
  });
  console.log(o.join('\n')); await b.close();
})();
