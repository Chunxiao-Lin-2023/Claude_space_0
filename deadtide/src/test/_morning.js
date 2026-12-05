// (round 89) morning events: 经典守夜's supply crate, 尸城求生's bounty and 尸王楼
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { window.__dbg.skipDraw = true; window.__dbg.god = true; const out = [];
    for (const m of ['classic', 'siege']) { startGame(9, ['测试'], 'normal', 0, m, 'town'); STATE.paused = true; const says = [], os = say; window.say = function (t) { says.push(t); return os.apply(this, arguments); };
      if (m === 'siege') { const bq = W.obj.occ.find(q => q.boss); out.push('boss building ' + (bq ? bq.name + ' n' + bq.n : 'none') + ' bosses ' + W.zs.filter(z => z.k === 'boss').length); }
      for (let n = 1; n <= 3; n++) { W.night = n; W.phase = 'night'; dawn(); }
      window.say = os; out.push(m + ': ' + says.join(' / ')); out.push('marks ' + JSON.stringify(modeMarks().filter(q => q.a).slice(0, 3).map(q => q.n)));
      if (m === 'siege') { const k = W.obj.bty; const bp0 = W.obj.bp.length, p0 = W.res.parts; for (const z of W.zs) if (z.occ === k) z.hp = 0; for (let i = 0; i < 30; i++) simStep(1 / 60); out.push('bounty done ' + (W.obj.bty == null) + ' parts +' + (W.res.parts - p0));
        const bk = W.obj.occ.findIndex(q => q.boss); for (const z of W.zs) if (z.occ === bk) z.hp = 0; for (let i = 0; i < 30; i++) simStep(1 / 60); out.push('boss bp ' + bp0 + ' -> ' + W.obj.bp.length); } }
    return out; });
  console.log(r.join('\n')); console.log('errs', JSON.stringify(errs)); await b.close();
})();
