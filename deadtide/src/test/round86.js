// Round 86: a trap cracks a ring open first (1 s) with gaps; the middle and the cracked ring hold you 1.2 s when it bursts; the zombies climb out on the ring
// (0.6 s: no bite, ×1.5 damage). Standing still / running into the cracks / reacting late → held; out through a gap → free.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const run = (mode, veh) => p.evaluate(([mode, veh]) => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 0, 5); STATE.paused = true; W.clock = 200; W.night = 2; window.zEvRoll = () => 0;
    const S = W.p[1]; let at = null; for (let r = 10; r < 230 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy++) for (let dx = -6; dx <= 6 && good; dx++) { if (gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    S.x = at.x; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.ride = false; S.hp = S.maxHp; S.invT = 0; for (const z of W.zs) if (Math.hypot(z.x - S.x, z.y - S.y) < 40 && z.k !== 'zking') z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0);
    window.__AF = window.__AF || aiFighter; window.aiFighter = mode === 'ai' ? __AF : (q, A, dt) => { q.inp = Object.assign({}, window.__MV || {}); }; window.__MV = { mx: 0, my: 0 }; if (veh) { doAct(S, 'ride', 3); S.mtr = 0; }
    const O = W.obj; O.traps = [{ i: 4242, at: 0 }]; const fired = zkTrapFire(S, 4242), Q = W.tq[W.tq.length - 1], C = VS.zk.day.trap, x0 = S.x, y0 = S.y;
    const ga = Q.gaps[0] / 8 * Math.PI * 2, wa = [0, 1, 2, 3, 4, 5, 6, 7].filter(s => !Q.gaps.includes(s) && !Q.gaps.includes((s + 1) % 8) && !Q.gaps.includes((s + 7) % 8))[0] / 8 * Math.PI * 2;
    let held = false, firstBite = -1, t0 = W.t, sp = 0, hp0 = S.hp, riseBite = 0, ids = null, rodeD = 0;
    for (let k = 0; k < 60 * 6; k++) { const t = W.t - t0;
      window.__MV = mode === 'gap' || ((mode === 'late' || mode === 'heldgap') && t > (mode === 'late' ? 0.8 : 2.2)) ? { mx: Math.cos(ga), my: Math.sin(ga) } : mode === 'wrong' ? { mx: Math.cos(wa), my: Math.sin(wa) } : { mx: 0, my: 0 };
      const xb = S.x, yb = S.y, hb = S.hp; simStep(1 / 60); if (t < C.warn) sp = Math.max(sp, Math.hypot(S.x - xb, S.y - yb) * 60);
      if (S._grabT > W.t) held = true; if (S.hp < hb && firstBite < 0) firstBite = +(W.t - t0).toFixed(2);
      if (!ids && W.t >= Q.tE) ids = W.zs.filter(z => z.riseT > W.t).map(z => z.id); }
    const ev = W.zs.filter(z => ids && ids.includes(z.id));
    window.aiFighter = __AF;
    return { fired, gaps: Q.gaps, mounds: Q.mounds.length, held, firstBite, maxSpd: +sp.toFixed(1), lost: Math.round(hp0 - S.hp), zs: ids ? ids.length : 0, d: +Math.hypot(S.x - x0, S.y - y0).toFixed(1) }; }, [mode, !!veh]);
  const st = JSON.parse(JSON.stringify(await run('still')));
  check('standing still: held when it bursts, 4 zombies come up on the ring', st.fired && st.held && st.zs === 4 && st.gaps.length >= 1, JSON.stringify(st));
  check('...and nobody bites before the hold and the 0.6 s climb are over (burst at 1 s)', st.firstBite < 0 || st.firstBite > 1.55, JSON.stringify(st));
  const gp = await run('gap'); check('running straight out through a gap: not held', !gp.held, JSON.stringify(gp));
  const wr = await run('wrong'); check('running out across the cracks: held', wr.held, JSON.stringify(wr));
  const lt = await run('late'); check('starting for the gap too late (0.8 s): still in the middle, held', lt.held, JSON.stringify(lt));
  const hg = []; for (let k = 0; k < 3; k++) hg.push(await run('heldgap'));
  check('held in the middle, then out through the gap: the zombies that came up flanking it get bites in', hg.filter(r => r.lost > 0).length >= 2, JSON.stringify(hg.map(r => r.lost)));
  const vh = await run('still', 1); check('on a vehicle the cracking ground holds the wheels (slow) and the burst pulls you off', vh.held, JSON.stringify(vh));
  const A = []; for (let k = 0; k < 4; k++) A.push(await run('ai'));
  check('the computer survivor (normal) gets out through a gap most times', A.filter(r => !r.held).length >= 3, JSON.stringify(A.map(r => [r.held, r.lost])));
  // rising zombies take ×1.5
  const r2 = await p.evaluate(() => { const z = spawnZombie('walker', 0); z.hp = z.max = 1000; z.riseT = W.t + 1; hurtZombie(z, 100, null); const a = 1000 - z.hp; z.riseT = 0; z.hp = 1000; hurtZombie(z, 100, null); return { rising: Math.round(a), normal: Math.round(1000 - z.hp) }; });
  check('a zombie still climbing out takes ×1.5', Math.abs(r2.rising / r2.normal - 1.5) < 0.01, JSON.stringify(r2));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
