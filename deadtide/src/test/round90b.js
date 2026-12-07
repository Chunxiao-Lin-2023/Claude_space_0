// Round 90b: a 尸王夜袭 save loaded at night left the king hidden under the ground (the new game's first day hid it); by day it stays under.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { window.__dbg.skipDraw = true; const out = {}; startSoloVs('zk', 'town', 0, 5); STATE.paused = true; for (let k = 0; k < 120; k++) simStep(1 / 60); STATE.mode = 'play'; W.demo = false; SLOT = 1; saveGame(true); continueGame(1); STATE.paused = true; for (let k = 0; k < 120; k++) simStep(1 / 60); out.day = { ph: W.phase, lat: W.obj.lat, hid: zkKing() && zkKing().hidden };
    for (const kp of [0, 1]) { startSoloVs('zk', 'town', kp, 5); STATE.paused = true; for (let k = 0; k < 120; k++) simStep(1 / 60); startNight(); for (let k = 0; k < 120; k++) simStep(1 / 60);
      const z0 = zkKing(); out['before' + kp] = { ph: W.phase, lat: W.obj.lat, hid: z0 && z0.hidden };
      STATE.mode = 'play'; W.demo = false; SLOT = 1; const ok = saveGame(true); continueGame(1); STATE.paused = true; for (let k = 0; k < 120; k++) simStep(1 / 60);
      const z = zkKing(); out['after' + kp] = { ok, ph: W.phase, lat: W.obj.lat, hid: z && z.hidden, dg: !!W.obj.dg }; }
    return out; });
  const ok = r.day.ph === 'day' && r.day.hid === 1 && [0, 1].every(k => r['after' + k].ph === 'night' && r['after' + k].hid === 0);
  console.log(JSON.stringify(r), errs.slice(0, 2)); console.log(ok && !errs.length ? 'ALL PASS' : 'FAIL a 尸王 save loaded at night: the king is up (by day still under)'); await b.close(); process.exit(ok ? 0 : 1);
})();
