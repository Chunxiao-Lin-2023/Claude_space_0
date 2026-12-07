// full 尸王夜袭 games, computer on both sides; anomaly detectors
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const runs = (process.env.RUNS || 'normal:1:town,normal:0:town').split(',');
  for (const r of runs) {
    const [diff, kp, map] = r.split(':');
    await p.evaluate(([d, kp, map]) => { window.__dbg.skipDraw = true; SET.diff = d; startSoloVs('zk', map, +kp, 5); for (const q of W.p) q.ai = 1; STATE.paused = true; window.__L = []; window.__A = {}; window.__ex = []; }, [diff, kp, map]);
    let over = null;
    for (let t = 0; t < (+process.env.T || 3600) && !over; t += 20) {
      over = await p.evaluate(() => {
        const A = window.__A, an = (k, v) => { A[k] = (A[k] || 0) + 1; if (A[k] <= 3) window.__ex.push(Math.round(W.t) + ' ' + k + ' ' + (v || '')); };
        const S = W.p.find(q => !q.zk), K = W.p.find(q => q.zk);
        const s0 = { x: S.x, y: S.y }, k0 = { x: K.x, y: K.y };
        let dmgIn = 0, minHp = 999;
        for (let k = 0; k < 20 * 60 && !W.over; k++) {
          const hp = S.hp; try { simStep(1 / 60); } catch (e) { an('EXC', e.message + ' ' + (e.stack || '').split('\n')[1]); }
          if (S.hp < hp) dmgIn += hp - S.hp; minHp = Math.min(minHp, S.hp);
          if (k % 30 === 0) {
            for (const q of W.p) if (!isFinite(q.x) || !isFinite(q.y) || !isFinite(q.hp)) an('NaNp', q.i);
            for (const z of W.zs) if (!isFinite(z.x) || !isFinite(z.y) || !isFinite(z.hp)) { an('NaNz', z.k); }
            const mine = W.zs.filter(q => q.kmin && q.hp > 0).length; if (mine > zkCap() + 20) an('capOver', mine + '>' + zkCap());
            const z = zkKing(); if (z && K && !W.obj.lat && Math.hypot(z.x - K.x, z.y - K.y) > 3) an('kingDesync', Math.hypot(z.x - K.x, z.y - K.y).toFixed(1));
            if (S.L > 0 && !W.slab[ci(Math.floor(S.x), Math.floor(S.y), S.L)] && !(S.jz > 0) && !S.ride && inAirZ(S) == null) an('floatS', S.L);
            if ((W.cz || []).length > 40) an('czGrow', W.cz.length); if ((W.tq || []).length > 10) an('tqGrow', W.tq.length); if ((W.zkb || []).length > 30) an('zkbGrow', W.zkb.length);
          }
        }
        const z = zkKing(), O = W.obj;
        const mv = Math.hypot(S.x - s0.x, S.y - s0.y), kmv = Math.hypot(K.x - k0.x, K.y - k0.y);
        const rec = { t: Math.round(W.t), ph: W.phase[0] + W.night, ck: Math.round(W.clock || 0), lv: +zkLv().toFixed(1), downs: O.downs, kills: O.kills || 0, kh: z ? Math.round(z.hp / z.max * 100) : -1, f: O.kf | 0, lat: O.lat && !(O.suT > W.t) ? 1 : 0, sv: Math.round(S.hp), min: Math.round(minHp), dIn: Math.round(dmgIn), sk: S.kills | 0, srch: W.srch.size, ride: S.ride ? S.veh : 0, mv: Math.round(mv), kmv: Math.round(kmv), zs: W.zs.length, kmin: W.zs.filter(q => q.kmin && q.hp > 0).length, sq: W.zs.filter(q => q.sq && q.hp > 0).length, cast: (O.ce || []).filter(t => t > W.t - 20).length, traps: (O.traps || []).length, dS: O.dS | 0, dSu: O.dSu | 0, st: JSON.stringify(O.st), over: W.over };
        window.__L.push(rec); return W.over;
      });
    }
    const out = await p.evaluate(() => ({ L: window.__L, A: window.__A, ex: window.__ex, res: W.over, msg: (W.overMsg || '') }));
    console.log('=== ' + r + ' => ' + out.res + ' at ' + out.L[out.L.length - 1].t + 's ' + JSON.stringify(out.A));
    for (const e of out.ex) console.log('  ! ' + e);
    for (const s of out.L) console.log('  ' + JSON.stringify(s));
  }
  console.log('errs', JSON.stringify(errs.slice(0, 10)));
  await b.close();
})();
