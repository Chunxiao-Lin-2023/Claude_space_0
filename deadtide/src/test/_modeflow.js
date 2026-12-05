// (round 89) walk each mode's objective to the end (teleporting, god mode): the flow, the HUD texts, the end
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const modes = (process.env.MODES || 'escape,nests,towers,airdrop,boss').split(',');
  for (const m of modes) {
    const o = await p.evaluate((m) => { window.__dbg.skipDraw = true; window.__dbg.god = true; SET.diff = 'normal'; startGame(777, ['测试'], 'normal', 0, m, MODES[m].map); STATE.paused = true;
      const S = W.p[0], log = [], hud = () => { const h = modeHud(); return h ? h.t + ' | ' + (h.s || '') : '-'; }, says = [];
      const os = say; window.say = function (t) { says.push(Math.round(W.t) + ' ' + t); return os.apply(this, arguments); };
      const step = s => { for (let k = 0; k < s * 60 && !W.over; k++) simStep(1 / 60); };
      const tp = (x, y, L) => { S.x = x + 0.5; S.y = y + 0.5; S.L = L == null ? gAt(x, y) : L; S.z = surfZ(S.x, S.y, S.L); S.ride = false; };
      const use = (i) => { const b = W.blk[i]; const t = modeUse(S, i, b); if (!t) return 'no-target'; modeDone(S, t); return t.name; };
      const O = W.obj;
      try {
      if (m === 'escape') { for (const q of O.parts) { tp(q.x, q.y, q.L); step(0.2); log.push('pick ' + use(q.ci)); } tp(O.truck.x - 1, O.truck.y); log.push(use(O.truck.ci)); log.push(hud()); log.push(use(O.truck.ci)); log.push(hud()); step(60); log.push(hud() + ' zs=' + W.zs.length); step(65); }
      if (m === 'nests') { for (const q of O.nests) { tp(q.x + 2, q.y); step(3); modeHit(q.ci, 1e7); step(0.5); log.push(hud()); } const M = W.obj.mother; if (M) { tp(M.x + 2, M.y); step(3); log.push('mother ' + hud()); modeHit(M.ci, 1e7); step(0.5); } }
      if (m === 'towers') { for (const q of O.towers) { tp(q.x + 1, q.y); log.push(use(q.ci)); step(100); log.push(hud() + ' zs=' + W.zs.length); } tp(W.radio.x, W.radio.y); step(125); }
      if (m === 'airdrop') { for (let n = 0; n < 8 && !W.over; n++) { O.next = 0; step(12); const q = O.drops.find(q => q.st === 1); if (q) { tp(q.x + 1, q.y); log.push(use(q.ci)); } log.push(hud()); if (O.phase === 'evac') break; } if (O.ev) { tp(O.ev.x, O.ev.y); step(95); } }
      if (m === 'boss') { for (let n = 2; n <= 5 && !W.over; n++) { W.night = n - 1; startNight(); step(22); const z = W.zs.find(q => q.id === O.cur); log.push('night ' + W.night + ' ' + (z ? z.k + ' ' + Math.round(z.hp) : 'none') + ' | ' + hud()); if (z) hurtZombie(z, 1e7, S); step(1); log.push(hud()); } }
      } catch (e) { log.push('EXC ' + e.message); }
      window.say = os;
      return { log, over: W.over, end: hud(), says: says.slice(-14) };
    }, m);
    console.log('=== ' + m + ' over=' + o.over); for (const l of o.log) console.log('  ' + l); console.log('  says:'); for (const s of o.says) console.log('    ' + s);
  }
  console.log('errs', JSON.stringify(errs.slice(0, 8))); await b.close();
})();
