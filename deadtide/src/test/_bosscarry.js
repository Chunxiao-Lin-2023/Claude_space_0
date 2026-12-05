// (round 89) a boss that lives through its night still counts when killed later; one that got away comes back from night 6
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { window.__dbg.skipDraw = true; window.__dbg.god = true; startGame(5, ['测试'], 'normal', 0, 'boss', 'snow'); STATE.paused = true; const O = W.obj, out = [];
    const step = s => { for (let k = 0; k < s * 60 && !W.over; k++) simStep(1 / 60); };
    W.night = 1; startNight(); step(21); const a = O.order[0]; W.night = 2; startNight(); step(21); out.push('live ' + O.bs.map(b => b.k).join(',') + ' hud ' + modeHud().t);
    const za = W.zs.find(z => z.k === a); hurtZombie(za, 1e7, W.p[0]); step(1); out.push('dead ' + O.dead.join(','));
    const zb = W.zs.find(z => z.k === O.order[1]); zb.hp = 0; W.zs = W.zs.filter(z => z !== zb); step(1); out.push('dead2 ' + O.dead.join(','));
    /* a boss that just vanished counts as gone (old behaviour); now skip nights 4,5 without killing, remove them, night 6 brings one back */
    W.night = 3; startNight(); step(21); W.night = 4; startNight(); step(21); out.push('live ' + O.bs.map(b => b.k).join(','));
    for (const b of O.bs) { const z = W.zs.find(q => q.id === b.id); if (z) z.hp = 1e9; }
    W.night = 5; startNight(); step(21); out.push('n6 live ' + O.bs.map(b => b.k).join(',') + ' | ' + modeHud().t);
    return out; });
  console.log(r.join('\n')); console.log('errs', JSON.stringify(errs)); await b.close();
})();
