const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const o = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 1, 5); for (const q of W.p) q.ai = 1; STATE.paused = true;
    for (let k = 0; k < 300 * 60 && W.phase !== 'night'; k++) simStep(1 / 60);
    const S = W.p.find(q => !q.zk), t0 = W.t, out = []; let d0 = W.obj.downs | 0;
    for (let k = 0; k < 30 * 60 && (W.obj.downs | 0) === d0; k++) { simStep(1 / 60); if (k % 15 === 0) { const A = S._ai, z = zkKing(); const n3 = W.zs.filter(q => q.hp > 0 && q !== z && Math.hypot(q.x - S.x, q.y - S.y) < 3).length, n8 = W.zs.filter(q => q.hp > 0 && q !== z && Math.hypot(q.x - S.x, q.y - S.y) < 8).length;
      out.push([(W.t - t0).toFixed(2), Math.round(S.hp), 'v' + Math.hypot(S.vx, S.vy).toFixed(1), 'in' + Math.hypot(S.inp.mx, S.inp.my).toFixed(1), S.ride ? 'R' + S.veh : '-', 'n3=' + n3, 'n8=' + n8, 'esc' + (A.esc ? Math.round(Math.hypot(A.esc.x - S.x, A.esc.y - S.y)) : '-'), 'fl' + (A.flee && W.t < A.flee.t ? 1 : 0), 'kd' + (z ? Math.round(Math.hypot(z.x - S.x, z.y - S.y)) : '-'), 'grab' + ((S._grabT || 0) > W.t ? 1 : 0), S.medT > 0 ? 'MED' : '', 'th' + (A.th ? A.th.n.toFixed(1) : '')].join(' ')); } }
    return out; });
  console.log(o.join('\n')); await b.close();
})();
