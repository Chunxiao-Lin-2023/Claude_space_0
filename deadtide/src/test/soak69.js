// Round 69: the computer against the computer — a whole 废城决斗 and a whole 尸王夜袭 run by the AI on both sides (DIFF=easy|normal|hard, GT=duel seconds)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const DIFF = process.env.DIFF || 'normal', GT = +(process.env.GT || 600);
  const chunk = sec => p.evaluate(sec => { const t0 = performance.now(); let bad = ''; for (let k = 0; k < sec * 60 && !W.over; k++) { simStep(1 / 60); if (k % 60 === 0) for (const q of W.p) if (!isFinite(q.x) || !isFinite(q.y) || !isFinite(q.hp)) bad = 'NaN ' + q.i; } return { ms: Math.round(performance.now() - t0), bad }; }, sec);

  // ---- 废城决斗 ----
  await p.evaluate(d => { window.__dbg.skipDraw = true; SET.diff = d; startSoloVs('duel', 'town', 0, 5); W.p[0].ai = 1; STATE.paused = true; }, DIFF);
  let ms = 0, bad = ''; const log = [];
  for (let t = 0; t < GT; t += 30) { const r = await chunk(30); ms += r.ms; bad = bad || r.bad; const s = await p.evaluate(() => ({ t: Math.round(W.t), sc: W.obj.sc.join(':'), dm: W.obj.dm.map(Math.round).join('/'), gs: W.p.map(duelGs).join('/'), hp: W.p.map(q => Math.round(q.hp)).join('/'), over: W.over })); log.push(s); if (s.over) break; }
  for (const s of log.filter((s, k) => k % 2 === 1 || s.over)) console.log('  duel', JSON.stringify(s));
  const D = log[log.length - 1];
  check('duel, computer vs computer (' + DIFF + '): both fight (damage both ways) and there are kills', D.dm.split('/').every(v => +v > 50) && D.sc !== '0:0', JSON.stringify(D) + ' sim ' + ms + 'ms');
  check('duel: no NaN', !bad, bad);

  // ---- 尸王夜袭 ----
  await p.evaluate(d => { SET.diff = d; startSoloVs('zk', 'town', 1, 5); W.p[0].ai = 1; STATE.paused = true; }, DIFF);
  ms = 0; bad = ''; const zl = [];
  for (let t = 0; t < (+process.env.ZT || 2400); t += 30) { const r = await chunk(30); ms += r.ms; bad = bad || r.bad; const s = await p.evaluate(() => { const z = zkKing(), O = W.obj; return { t: Math.round(W.t), ph: W.phase[0] + W.night, downs: O.downs, kk: O.kills || 0, kh: z ? Math.round(z.hp / z.max * 100) : -1, sv: Math.round(W.p[0].hp), sk: W.p[0].kills | 0, cast: (O.ce || []).filter(t => t > 0).length, hits: O.st.hits, zs: W.zs.length, srch: W.srch.size, over: W.over }; }); zl.push(s); if (s.over) break; }
  for (const s of zl.filter((s, k) => k % 3 === 2 || s.over)) console.log('  zk', JSON.stringify(s));
  const Z = zl[zl.length - 1];
  check('尸王夜袭, computer vs computer (' + DIFF + '): the king hunts (hits or knock-downs) and casts; the survivor searches and shoots back', (Z.hits > 0 || Z.downs > 0) && Z.cast > 0 && zl.some(s => s.srch > 3) /* (round 89) W.srch starts over each morning: the game now reaches day 2 */ && zl.some(s => s.kh < 100 && s.kh >= 0 || s.kk > 0 || s.sk >= 10) /* (round 83) shooting back counts the zombies it kills too (by day the king is underground) */, JSON.stringify(Z) + ' sim ' + ms + 'ms');
  check('zk: no NaN', !bad, bad);
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
