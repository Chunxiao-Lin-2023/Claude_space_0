// (round 89) the computer plays each solo mode for a while: errors, NaN, deaths, the objective's progress, sim cost
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const modes = (process.env.MODES || 'classic,escape,nests,towers,airdrop,boss,siege').split(','), T = +(process.env.T || 700), D = process.env.DIFF || 'normal';
  for (const m of modes) {
    await p.evaluate(([m, D]) => { window.__dbg.skipDraw = true; SET.diff = D; startGame(12345, ['测试'], D, 0, m, MODES[m].map); W.ai = 0; W.p[0].ai = 1; STATE.paused = true; window.__L = []; window.__X = {}; }, [m, D]);
    for (let t = 0; t < T; t += 30) {
      const r = await p.evaluate(() => { const S = W.p[0], X = window.__X, t0 = performance.now(); let dmg = 0;
        for (let k = 0; k < 30 * 60 && !W.over; k++) { const h = S.hp; try { simStep(1 / 60); } catch (e) { X.exc = (X.exc || 0) + 1; X.ex = e.message + ' ' + (e.stack || '').split('\n')[1]; } if (S.hp < h) dmg += h - S.hp; if (k % 60 === 0) { if (!isFinite(S.x) || !isFinite(S.hp)) X.nan = 1; for (const z of W.zs) if (!isFinite(z.x) || !isFinite(z.hp)) { X.znan = z.k; z.hp = 0; } } }
        const h = modeHud(); window.__L.push({ t: Math.round(W.t), ph: W.phase[0] + W.night, hp: Math.round(S.hp), dead: S.dead ? 1 : S.down ? 'd' : 0, lives: S.lives, dmg: Math.round(dmg), k: S.kills | 0, zs: W.zs.length, srch: W.srch.size, hud: h ? (h.t + ' | ' + (h.s || '')).slice(0, 90) : '', ms: Math.round(performance.now() - t0) });
        return W.over; });
      if (r) break;
    }
    const o = await p.evaluate(() => ({ L: window.__L, X: window.__X, over: W.over }));
    console.log('=== ' + m + ' over=' + o.over + ' ' + JSON.stringify(o.X));
    for (const s of o.L) console.log('  ' + JSON.stringify(s));
  }
  console.log('errs', JSON.stringify(errs.slice(0, 8))); await b.close();
})();
