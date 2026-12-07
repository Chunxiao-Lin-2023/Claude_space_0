const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const N = +(process.env.N || 2), T = +(process.env.T || 120), KP = +(process.env.KP || 1), PRE = +(process.env.PRE || 0);
  for (let r = 0; r < N; r++) {
    const o = await p.evaluate(([T, KP, PRE]) => { window.__dbg.skipDraw = true; SET.diff = process_diff(); function process_diff() { return 'normal'; }
      startSoloVs('zk', 'town', KP, 5); for (const q of W.p) q.ai = 1; STATE.paused = true;
      for (let k = 0; k < PRE * 60; k++) simStep(1 / 60);
      if (W.phase !== 'night') startNight();
      const S = W.p.find(q => !q.zk), K = W.p.find(q => q.zk), t0 = W.t, log = [], src = {};
      const oh = hurtPlayer; window.hurtPlayer = function (q, d, s) { const h0 = q.hp; const r = oh.apply(this, arguments); if (q === S && h0 > q.hp) { const k = !s ? 'none' : s.k === 'zking' ? 'king' : (s.sq ? 'sq_' : s.guard ? 'guard_' : s.kmin ? 'min_' : 'nat_') + s.k; src[k] = (src[k] || 0) + (h0 - q.hp); } return r; };
      let d0 = 0;
      for (let k = 0; k < T * 60 && !W.over; k++) { simStep(1 / 60);
        if (k % 60 === 0 || (W.obj.downs || 0) > d0) { const z = zkKing(); const near = W.zs.filter(q => q.hp > 0 && q !== z && Math.hypot(q.x - S.x, q.y - S.y) < 5).length; log.push([Math.round(W.t - t0), Math.round(S.hp), S.dead ? 'D' : S.down ? 'd' : '', Math.round(Math.hypot(S.x - W.radio.x, S.y - W.radio.y)), z ? Math.round(Math.hypot(z.x - S.x, z.y - S.y)) : -1, near, W.obj.downs | 0, S.ride ? S.veh : 0, Math.round(S.invT || 0), W.obj.kf | 0, z ? Math.round(z.hp / z.max * 100) : -1].join(' ')); d0 = W.obj.downs | 0; } }
      window.hurtPlayer = oh;
      return { log, src, lv: zkLv(), over: W.over, rep: W.zs.filter(q => q.kmin && q.hp > 0).length };
    }, [T, KP, PRE]);
    console.log('--- run', r, 'lv', o.lv.toFixed(1), o.over, 'kmin', o.rep, JSON.stringify(Object.fromEntries(Object.entries(o.src).map(([k, v]) => [k, Math.round(v)]))));
    console.log('t hp st dCamp dKing near5 downs veh inv form kh'); console.log(o.log.join('\n'));
  }
  await b.close();
})();
