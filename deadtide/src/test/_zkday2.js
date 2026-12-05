const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  for (let r = 0; r < (+process.env.N || 2); r++) {
  const o = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 1, 5); for (const q of W.p) q.ai = 1; STATE.paused = true;
    W.night = 1; W.obj.downs = 0; for (let k = 0; k < 10; k++) simStep(1/60); zkDawnK();
    const S = W.p.find(q => !q.zk), t0 = W.t, src = {}, downs = [], ring = [];
    const oh = hurtPlayer; window.hurtPlayer = function (q, d, s) { const h0 = q.hp; const r = oh.apply(this, arguments); if (q === S && h0 > q.hp) { const k = !s ? 'none' : s.k === 'zking' ? 'king' : (s.sq ? 'sq_' : s.kmin ? 'min_' : 'nat_') + s.k; src[k] = (src[k] || 0) + (h0 - q.hp); ring.push(Math.round(W.t - t0) + ':' + k + ':' + Math.round(h0 - q.hp)); if (ring.length > 25) ring.shift(); } return r; };
    const ov = vsDown; window.vsDown = function (q, s) { downs.push({ t: Math.round(W.t - t0), last: ring.slice(-12).join(' '), grab: (q._grabT || 0) > W.t, tq: (W.tq||[]).length, lat: zkLat() }); return ov.apply(this, arguments); };
    for (let k = 0; k < 240 * 60 && !W.over && W.phase !== 'night'; k++) simStep(1 / 60);
    window.hurtPlayer = oh; window.vsDown = ov;
    return { src: Object.fromEntries(Object.entries(src).map(([k, v]) => [k, Math.round(v)])), downs, O: { dS: W.obj.dS, dSu: W.obj.dSu, trC: W.obj.trC }, st: W.obj.st };
  });
  console.log(JSON.stringify(o, null, 0)); }
  await b.close();
})();
