const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const CL = process.env.CL || '', N = +(process.env.N || 4), T = +(process.env.T || 150), PRE = +(process.env.PRE || 0);
  const tot = {};
  for (let r = 0; r < N; r++) {
    const o = await p.evaluate(([T, PRE, r, CL]) => { window.__dbg.skipDraw = true; if (CL) { const [d, s2, s3] = CL.split(',').map(Number); VS.zk.clutch.dps = d; VS.zk.clutch.dpsN = d / 10; VS.zk.clutch.slow[2] = s2; VS.zk.clutch.slow[3] = s3; }
      startSoloVs('zk', 'town', 1, 5 + r); for (const q of W.p) q.ai = 1; STATE.paused = true;
      for (let k = 0; k < PRE * 60; k++) simStep(1 / 60);
      if (W.phase !== 'night') startNight();
      const c = { sq: 0, used: 0, mark: 0, mkAtk: 0, mkHit: 0, sqAliveT: 0, mkT: 0, downs0: W.obj.downs || 0, kHits: 0 };
      const oS = zkSquad; window.zkSquad = function () { const r = oS.apply(this, arguments); if (r === true) c.sq++; return r; };
      const oM = zkMark; window.zkMark = function (q) { if (q && !q.zk && !q.dead) c.mark++; return oM.apply(this, arguments); };
      const S = W.p.find(q => !q.zk); let pj = null, dv = null, h0 = 0;
      for (let k = 0; k < T * 60 && !W.over && W.phase === 'night'; k++) { const O = W.obj; const pj0 = O.pj, dv0 = O.dv; h0 = O.st ? O.st.hits : 0;
        const r0 = O.mkR; simStep(1 / 60); if (!r0 && O.mkR) c.used++;
        if (O.pj && O.pj !== pj0 && O.pj.mk) c.mkAtk++; if (O.dv && O.dv !== dv0 && O.dv.mk) c.mkAtk++;
        if (W.zs.some(q => q.sq && q.hp > 0)) c.sqAliveT += 1 / 60; if (W.p.some(q => !q.zk && q._kMk > W.t)) c.mkT += 1 / 60; }
      window.zkSquad = oS; window.zkMark = oM; c.downs = (W.obj.downs || 0) - c.downs0; c.kHits = W.obj.st ? W.obj.st.hits : 0; c.t = 0;
      for (const k in c) c[k] = Math.round(c[k] * 10) / 10; return c;
    }, [T, PRE, r, CL]);
    console.log('run', r, JSON.stringify(o)); for (const k in o) tot[k] = (tot[k] || 0) + o[k];
  }
  console.log('TOTAL', JSON.stringify(tot));
  await b.close();
})();
