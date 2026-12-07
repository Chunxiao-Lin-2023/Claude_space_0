// Round 90e: the night squads have no distance limit (aimed far from everyone: out of the ground behind the nearest survivor, a pincer);
// 强化 II / III zombies grasp at whoever passes (slowed, and hurt each half second); an old save made at night still brings the king up.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const R = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'desert', 0, 5); STATE.paused = true; window.__ai0 = window.aiTick; window.aiTick = () => {}; window.zEvRoll = () => 0;
    const K = W.p[0], S = W.p[1], O = W.obj, out = {}; W.ai = 0; K.inp = { mx: 0, my: 0, fire: 0 }; S.inp = { mx: 0, my: 0 };
    const step = n => { for (let k = 0; k < n; k++) simStep(1 / 60); }; startNight(); step(2);
    let at = null; for (let r = 10; r < 230 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.2) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -8; dy <= 8 && good; dy += 2) for (let dx = -10; dx <= 10 && good; dx += 2) { if (!inMap(x + dx, y + dy) || gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    const z = zkKing(); const sq = n => W.zs.filter(q => q.sq === n && q.hp > 0);
    const place = (kdx) => { W.zs = W.zs.filter(q => q === z); W.cz = []; S.x = at.x; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.vx = S.vy = 0; S.hp = S.maxHp; S.invT = 0; S.ride = false; S._kMk = 0; S._grabT = 0;
      K.x = z.x = at.x - kdx; K.y = z.y = at.y; K.L = z.L = gAt(Math.floor(K.x), Math.floor(K.y)); K.z = z.z = surfZ(z.x, z.y, z.L); O.ce = []; };
    // a squad 60 cells from the king, aimed 3 behind the survivor (from the king's side: the far side)
    place(60); zkAct(K, { s: 8, x: S.x + 7, y: S.y }); out.far = sq(8).map(q => +(q.x - S.x).toFixed(1));
    // aimed nowhere near anyone: out of the ground behind the nearest survivor
    place(60); O.ce = []; zkAct(K, { s: 10, x: S.x - 120, y: S.y + 80 }); out.none = sq(10).map(q => +(q.x - S.x).toFixed(1));
    // dogs flanking from the far side, 60 away
    place(60); O.ce = []; zkAct(K, { s: 9, x: S.x, y: S.y }); out.dogs = sq(9).length;
    // the grasp
    const zz = (ev, dx, dy) => { const q = spawnZombie('walker', 0); q.x = S.x + dx; q.y = S.y + (dy || 0); q.L = 0; q.z = surfZ(q.x, q.y, 0); q.evB = ev; q.ev = 0; zEvSet(q, ev); q.sleep = false; q.spd = 0.001; q.cd = 99; q.atk = 0; return q; };
    place(60); zz(1, 1); out.c1 = zkClutch(S).n; W.zs = W.zs.filter(q => q === z);
    zz(2, 1); W.t += 0.001; out.c2 = zkClutch(S); W.zs = W.zs.filter(q => q === z); zz(3, 1.2); W.t += 0.001; out.c3 = zkClutch(S).m; W.zs = W.zs.filter(q => q === z);
    const sl = zz(3, 1); sl.sleep = true; W.t += 0.001; out.cSleep = zkClutch(S).n; W.zs = W.zs.filter(q => q === z);
    zz(2, 1); S.vehs |= 2; S.veh = 1; S.ride = true; W.t += 0.001; out.cVeh = zkClutch(S).m; S.ride = false; W.zs = W.zs.filter(q => q === z);
    // hurt: two II beside you for 2 s (they can't bite: cooldown held)
    S.ai = 0; zz(2, 1); zz(2, -1); const h0 = S.hp; out.calls = []; const oh = hurtPlayer; window.hurtPlayer = function (q, d, src) { const a = q.hp; const r = oh.apply(this, arguments); if (q === S) out.calls.push([+d.toFixed(1), +(a - q.hp).toFixed(1), src && src.dot ? 'dot' : src ? src.k : 'none']); return r; }; for (let k = 0; k < 120; k++) { for (const q of W.zs) if (q !== z) { q.cd = 99; q.atk = 0; q.x = S.x + (q.x > S.x ? 1 : -1); q.y = S.y; } simStep(1 / 60); } out.hurt = Math.round(h0 - S.hp); window.hurtPlayer = oh; S.ai = 1; out.calls = out.calls.slice(0, 8);
    // the walk: through a gap between two III vs in the open
    const walk = (with3) => { place(60); if (with3) { zz(3, 2, 0.6); zz(3, 2, -0.6); } S.inp = { mx: 1, my: 0 }; S.hp = S.maxHp; S.vx = 0; const x0 = S.x; for (let k = 0; k < 90; k++) { for (const q of W.zs) if (q !== z) { q.cd = 99; q.atk = 0; } simStep(1 / 60); } S.inp = { mx: 0, my: 0 }; return S.x - x0; };
    out.open = +walk(0).toFixed(2); out.thru = +walk(1).toFixed(2);
    window.aiTick = window.__ai0; return out; });
  check('a squad 60 cells from the king: out of the ground on the far side of the survivor (where aimed)', R.far.length >= 3 && R.far.every(x => x > 2), JSON.stringify(R.far));
  check('aimed far from everyone: behind the nearest survivor, the side away from the king', R.none.length >= 3 && R.none.every(x => x > 2), JSON.stringify(R.none));
  check('狼群 60 cells away too', R.dogs >= 3, R.dogs);
  check('grasp: none from a stage I, ×0.8 from II, ×0.7 from III, none from a sleeper, half on a vehicle', R.c1 === 0 && R.c2.n === 1 && R.c2.m === 0.8 && R.c3 === 0.7 && R.cSleep === 0 && Math.abs(R.cVeh - 0.9) < 1e-6, JSON.stringify(R));
  check('two II beside you for 2 s hurt a player\'s survivor (about 2 × (2.5 + 0.25 × level) a second)', R.hurt >= 6 && R.hurt <= 25, R.hurt);
  check('pushing through a gap between two III is slower than the open ground', R.thru < R.open * 0.8, JSON.stringify([R.open, R.thru]));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
