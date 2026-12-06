const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const N = +(process.env.N || 6), D = process.env.DIFF || 'normal', maps = ['town', 'desert', 'forest', 'snow', 'islands', 'ruins'];
  const res = [];
  for (let r = 0; r < N; r++) {
    const o = await p.evaluate(([D, map, kp]) => { window.__dbg.skipDraw = true; SET.diff = D; startSoloVs('zk', map, kp, 5); for (const q of W.p) q.ai = 1; STATE.paused = true;
      const mark = []; let ph = W.phase + W.night;
      for (let k = 0; k < 3000 * 60 && !W.over; k++) { simStep(1 / 60); const nph = W.phase + W.night; if (nph !== ph) { mark.push(ph + ':' + (W.obj.downs | 0)); ph = nph; } }
      return { mark: mark.join(' '), end: W.over + '@' + W.phase[0] + W.night + ' t' + Math.round(W.t), kk: W.obj.kills | 0 }; }, [D, maps[r % maps.length], r % 2]);
    console.log(JSON.stringify(o)); res.push(o);
  }
  await b.close();
})();
