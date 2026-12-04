// Round 88 probe: the computer king against the computer survivor from the start of night 1, old right-button skills (sqOff) vs the squads: when each knock-down comes
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const N = +(process.env.N || 3), T = +(process.env.T || 90);
  for (const off of [1, 0]) for (let r = 0; r < N; r++) {
    const o = await p.evaluate(([off, T]) => { window.__dbg.skipDraw = true; SET.diff = 'normal'; VS.zk.sqOff = off; startSoloVs('zk', 'town', 0, 5); W.p[0].ai = 1; STATE.paused = true; startNight(); const t0 = W.t, downs = [], S = W.p[1]; let d0 = 0, marks = 0, mk = 0, sq = new Set(), lost = 0;
      for (let k = 0; k < T * 60 && !W.over; k++) { const hp = S.hp; simStep(1 / 60); if ((W.obj.downs || 0) > d0) { d0 = W.obj.downs; downs.push(Math.round(W.t - t0)); } if (S._kMk > W.t && !mk) marks++; mk = S._kMk > W.t; for (const q of W.zs) if (q.sq) sq.add(q.id); if (S.hp < hp) lost += hp - S.hp; }
      return { off, downs, marks, sq: sq.size, lost: Math.round(lost) }; }, [off, T]);
    console.log(JSON.stringify(o)); }
  await b.close();
})();
