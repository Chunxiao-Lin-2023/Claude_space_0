// Round 77: by day the king no longer tracks the survivor. A hidden survivor's last-known spot stops refreshing by day;
// searching / gunfire / a loud engine only drop a rough 20-cell ping (off by up to 14, at most every 8 s, shown 20 s, no screen-edge arrow);
// the survivor is seen exactly only within 22 cells. At night nothing changes (the king knows where the survivor is).
// The first day: not even a ping, and the king can't knock the survivor down (it stops at 30% and is untouchable for 1.5 s).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = []; const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(7777, ['王', '人'], 'normal', 0, 'zk', 'desert', 0, 5); });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  const R = await p.evaluate(() => {
    STATE.paused = true; window.aiTick = () => {}; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.ai = 0; S.ai = 1; const out = {};
    const step = n => { for (let k = 0; k < n; k++) { S.inp = { mx: 0, my: 0, fire: 0 }; K.inp = { mx: 0, my: 0, fire: 0 }; simStep(1 / 60); } };
    const place = d => { S.x = z.x + d; S.y = z.y; S.L = z.L; S.z = surfZ(S.x, S.y, S.L); S.vx = S.vy = 0; S.ride = false; S.dead = false; S.hp = S.maxHp; };
    const mine = () => modeMarks().filter(m => !/尸王/.test(m.n));
    W.phase = 'day'; W.night = 1; place(90); S._srT = -99; S._fT = -99; O.lk = []; O.ns = []; O.rv = []; O.rvT = 0; step(40);
    out.quiet = { rv: O.rv[S.i] || 0, ns: !!(O.ns && O.ns[S.i]), lk: !!(O.lk && O.lk[S.i]), marks: mine().length };
    // searching far away: a rough ping only
    S._srT = W.t; O.rvT = 0; step(3); const N = O.ns && O.ns[S.i];
    out.search = { rv: O.rv[S.i] || 0, ping: N && +Math.hypot(N[0] - S.x, N[1] - S.y).toFixed(1), marks: mine().map(m => ({ n: m.n, a: m.a, r: m.r })) };
    // keeps searching for 5 s: the ping does not follow (every 8 s at most)
    const t0 = N && N[2]; for (let k = 0; k < 5; k++) { S._srT = W.t; step(60); } out.pingT = { same: O.ns[S.i][2] === t0 };
    // walks away quietly for 8 s: no update of where it is
    S._srT = -99; const x0 = S.x; S.x += 30; step(480); const lk = O.lk[S.i]; out.walk = { lkNear: lk ? +Math.hypot(lk[0] - S.x, lk[1] - S.y).toFixed(1) : -1, rv: O.rv[S.i] || 0 };
    // ping fades after 20 s
    step(60 * 14); out.fade = mine().length;
    // gunfire by day: still just a ping
    S._fT = W.t; O.rvT = 0; step(3); out.fire = { rv: O.rv[S.i] || 0, ping: W.t - O.ns[S.i][2] < 0.2 };
    // within 22: seen exactly, with an arrow
    S._fT = -99; place(18); O.rvT = 0; step(3); out.close = { rv: O.rv[S.i] || 0, arrow: mine().some(m => m.a) };
    // night: far and quiet, the king still knows
    W.phase = 'night'; place(90); O.rvT = 0; step(60 * 6); const L2 = O.lk[S.i]; out.night = { lkNear: L2 ? +Math.hypot(L2[0] - S.x, L2[1] - S.y).toFixed(1) : -1, arrow: mine().some(m => m.a) };
    // the first day: no ping, and no knock-down
    W.phase = 'day'; W.night = 0; place(90); O.ns = []; O.lk = []; S._srT = W.t; O.rvT = 0; step(3); out.d0 = { ping: !!(O.ns && O.ns[S.i]), marks: mine().length };
    place(2); const dn = O.downs || 0; S.hp = 10; S.invT = 0; zkHit(S, 80, z, 0, 0, false); out.d0.hp = S.hp; out.d0.dead = !!S.dead; out.d0.downs = (O.downs || 0) - dn; out.d0.inv = +(S.invT || 0).toFixed(2);
    W.night = 1; S.hp = 10; S.invT = 0; zkHit(S, 80, z, 0, 0, false); out.d1 = { dead: !!S.dead, downs: (O.downs || 0) - dn };
    STATE.paused = false; return out; });
  console.log(JSON.stringify(R));
  check('by day, quiet and far: nothing on the king\'s map', R.quiet.rv === 0 && !R.quiet.ns && R.quiet.marks === 0, JSON.stringify(R.quiet));
  check('searching far away: a 20-cell ping around it (within 14), no exact spot, no arrow', R.search.rv === 0 && R.search.ping != null && R.search.ping <= 14.01 && R.search.marks.length === 1 && R.search.marks[0].r === 20 && !R.search.marks[0].a && /有动静/.test(R.search.marks[0].n), JSON.stringify(R.search));
  check('the ping refreshes at most every 8 s', R.pingT.same, JSON.stringify(R.pingT));
  check('walking off quietly: the king does not learn the new spot', R.walk.rv === 0 && (R.walk.lkNear === -1 || R.walk.lkNear > 20), JSON.stringify(R.walk));
  check('the ping fades after 20 s', R.fade === 0, R.fade);
  check('gunfire by day: just a ping too', R.fire.rv === 0 && R.fire.ping, JSON.stringify(R.fire));
  check('within 22 cells by day: seen exactly, with an arrow', R.close.rv === 1 && R.close.arrow, JSON.stringify(R.close));
  check('at night the king still knows where the survivor is (refreshed, with an arrow)', R.night.lkNear >= 0 && R.night.lkNear < 1 && R.night.arrow, JSON.stringify(R.night));
  check('first day: searching leaves no ping on the king\'s map', !R.d0.ping && R.d0.marks === 0, JSON.stringify(R.d0));
  check('first day: the king can\'t knock the survivor down (stops at 30%, 1.5 s untouchable)', !R.d0.dead && R.d0.downs === 0 && R.d0.hp === 30 && R.d0.inv >= 1.4, JSON.stringify(R.d0));
  check('from the second day a knock-down counts again', R.d1.dead && R.d1.downs === 1, JSON.stringify(R.d1));
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
