// Round 87: while the king is under the ground the survivor gets no mark of it (no map / edge arrow, its last-known spot stops refreshing);
// now and then an evil eye opens over the survivor (first 6-14 s after it goes down, then every 20-42 s) — never at night, never on the king's screen,
// and it shuts as soon as the king comes up.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const R = await p.evaluate(() => { window.__dbg.skipDraw = true; window.__dbg.god = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 1, 5); STATE.paused = true; W.clock = 200; W.night = 2; VS.zk.day.eye.pair = 0;
    const K = W.p[W.kp], S = W.p[ME], O = W.obj, out = {}, kMark = () => MODES.zk.marks().filter(m => /尸王/.test(m.n)).length;
    const tick = (s, f) => { for (let k = 0; k < s * 20; k++) { simStep(1 / 20); stgEyeTick(1 / 20); if (f) f(k); } };
    // under the ground, the king sweeping round the survivor near and far
    const lk0 = JSON.stringify(O.lk[W.kp] || null); let seen = 0, n = 0; window.aiKing = window.aiKing || null;
    tick(30, k => { const a = k * 0.05, r = 2 + (k % 200) / 4; K.x = S.x + Math.cos(a) * r; K.y = S.y + Math.sin(a) * r; seen += kMark(); n++; });
    out.under = { lat: zkLat(), seen, lkSame: JSON.stringify(O.lk[W.kp] || null) === lk0, rv: O.rv[W.kp] || 0 };
    // the eye's timing
    for (const e of RND.eyes || []) SCN.remove(e.sp); RND.eyes = []; RND.eyeOn = 0; const sp = []; let last = 0;
    for (let k = 0; k < 20 * 120; k++) { const n0 = RND.eyes.length; stgEyeTick(1 / 20); if (RND.eyes.length > n0) sp.push(+(k / 20).toFixed(2)); }
    out.eyes = { at: sp, gaps: sp.slice(1).map((t, i) => +(t - sp[i]).toFixed(2)) };
    // the king comes up mid-stare: it shuts
    RND.eyeT = 0.01; stgEyeTick(1 / 20); for (let k = 0; k < 40; k++) stgEyeTick(1 / 20); const had = RND.eyes.length;
    O.suT = W.t + 20; K.x = S.x + 6; K.y = S.y; tick(1.6); out.up = { had, left: RND.eyes.length, lat: zkLat(), kMark: kMark() };
    // at night: none
    O.suT = 0; W.phase = 'night'; RND.eyeOn = 0; let nN = 0; for (let k = 0; k < 20 * 60; k++) { const n0 = RND.eyes.length; stgEyeTick(1 / 20); if (RND.eyes.length > n0) nN++; } out.night = nN;
    return out; });
  check('under the ground the survivor never gets a mark for the king, near or far', R.under.lat && R.under.seen === 0, JSON.stringify(R.under));
  check('...and its last-known spot does not refresh', R.under.lkSame && !R.under.rv, JSON.stringify(R.under));
  check('the first eye opens 6-14 s after, then every 20-42 s', R.eyes.at.length >= 3 && R.eyes.at[0] >= 6 && R.eyes.at[0] <= 14.1 && R.eyes.gaps.every(g => g >= 20 && g <= 42.1), JSON.stringify(R.eyes));
  check('when the king comes up the eye shuts (gone in 1.6 s)', R.up.had === 1 && R.up.left === 0 && !R.up.lat, JSON.stringify(R.up));
  check('no eye at night', R.night === 0, R.night);
  const Kg = await p.evaluate(() => { startSoloVs('zk', 'town', 0, 5); STATE.paused = true; W.clock = 200; W.night = 2; RND.eyes = []; RND.eyeOn = 0; let n = 0; for (let k = 0; k < 20 * 60; k++) { const n0 = RND.eyes.length; stgEyeTick(1 / 20); if (RND.eyes.length > n0) n++; } return { me: zkMe(), lat: zkLat(), n }; });
  check('no eye on the king\'s own screen', Kg.me && Kg.lat && Kg.n === 0, JSON.stringify(Kg));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
