// (round 89) screenshots of every objective mode: the HUD near the objective, the big map, the end screen (DEV=pc|ipad|phone)
const { chromium, devices } = require('playwright'); const OUT = '/tmp/dt/mshots'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const dev = process.env.DEV || 'pc';
  const ctx = dev === 'ipad' ? await b.newContext({ ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 }) : dev === 'phone' ? await b.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }) : await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(150000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const modes = (process.env.MODES || 'classic,escape,nests,towers,airdrop,boss,siege').split(',');
  for (const m of modes) {
    await p.evaluate(m => { SET.diff = 'normal'; startGame(31, ['测试'], 'normal', 0, m, MODES[m].map); document.body.classList.remove('guide'); }, m);
    await p.waitForTimeout(1500);
    await p.evaluate(m => { window.__dbg.skipDraw = true; window.__dbg.god = true; const S = W.p[0], O = W.obj; const tp = (x, y) => { S.x = x + 0.5; S.y = y + 0.5; S.L = gAt(x, y); S.z = surfZ(S.x, S.y, S.L); };
      const step = s => { for (let k = 0; k < s * 60 && !W.over; k++) simStep(1 / 60); };
      if (m === 'escape') { tp(O.parts[0].x + 3, O.parts[0].y); step(2); }
      if (m === 'nests') { tp(O.nests[0].x + 4, O.nests[0].y); step(4); modeHit(O.nests[0].ci, O.nests[0].max * 0.4); step(0.5); }
      if (m === 'towers') { const q = O.towers[0]; tp(q.x + 2, q.y); const t = modeUse(S, q.ci, W.blk[q.ci]); modeDone(S, t); step(30); }
      if (m === 'airdrop') { O.next = 0; step(11); const q = O.drops[0]; if (q) tp(q.x + 3, q.y); step(1); }
      if (m === 'boss') { W.night = 1; startNight(); step(21); const z = W.zs.find(z => ZT[z.k].boss); if (z) tp(Math.floor(z.x) + 5, Math.floor(z.y)); step(1); }
      if (m === 'siege') { const q = W.obj.occ.find(q => q.boss) || W.obj.occ[0]; tp(Math.floor(q.x) + 8, Math.floor(q.y)); step(1); }
      if (m === 'classic') { step(5); }
      window.__dbg.skipDraw = false; }, m);
    await p.waitForTimeout(1800); await p.screenshot({ path: `${OUT}/${dev}_${m}_1.png` });
    await p.evaluate(() => toggleBigMap(true)); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${dev}_${m}_2map.png` }); await p.evaluate(() => toggleBigMap(false));
    await p.evaluate(() => { endGame('win', '测试胜利'); }); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${dev}_${m}_3end.png` });
    await p.evaluate(() => { $('over').classList.add('hidden'); window.__dbg.god = false; });
  }
  console.log('errs', JSON.stringify(errs.slice(0, 6))); await b.close();
})();
