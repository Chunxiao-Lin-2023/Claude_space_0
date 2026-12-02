// Round 64b: 尸王夜袭 — the king catches up: faster than a survivor on foot, a longer claw that tears mech armour and throws people off light
// vehicles, summons where it aims (16 away), a 16-cell leap, a 60-cell 尸遁 that bursts out of the ground. Solo: this screen plays the king.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const r = await p.evaluate(() => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(5151, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5);
    const K = W.p[0], S = W.p[1], O = W.obj; W.phase = 'night'; W.night = 1;
    // an open flat spot
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), L = gAt(x, y); let g = true; for (let dx = -3; dx <= 20 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    const out = { P };
    const zk = zkKing(); const put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; q.kbx = q.kby = 0; };
    W.zs = W.zs.filter(z => z === zk); put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 2.5, P[1] + 0.5); S.invT = 0; S.dead = false;
    // speed: a survivor on foot can't outrun it
    K.inp = { mx: 1, my: 0, fire: 0 }; for (let k = 0; k < 60; k++) kingMove(K, 1 / 60); out.spd = +(K.vx).toFixed(2); K.inp = { mx: 0, my: 0, fire: 0 }; put(K, P[0] + 0.5, P[1] + 0.5);
    // claw reach 2.4 on foot
    const claw = () => { K.aim = Math.atan2(S.y - K.y, S.x - K.x); K.inp = { mx: 0, my: 0, fire: 1 }; O.kc = 0; O.kst = 0; simStep(1 / 60); K.inp.fire = 0; put(K, P[0] + 0.5, P[1] + 0.5); };
    S.hp = S.maxHp; claw(); out.footHit = +(S.maxHp - S.hp).toFixed(1); put(S, P[0] + 2.5, P[1] + 0.5);
    // a motorbike: every 3rd hit throws them off
    S.hp = S.maxHp; S.vehs = 0xfe; S.veh = 2; S.ride = true; S.mform = 0; O.kn = 0; let off = -1; for (let n = 1; n <= 3; n++) { claw(); put(S, P[0] + 2.5, P[1] + 0.5); if (!S.ride && off < 0) off = n; S.hp = S.maxHp; } out.offAt = off;
    // an armoured car: the claw still gets 60% through
    S.veh = 4; S.ride = true; S.hp = S.maxHp; O.kn = 1; claw(); out.carHit = +(S.maxHp - S.hp).toFixed(1); put(S, P[0] + 2.5, P[1] + 0.5); S.ride = false;
    // a mech: the hull is torn ×2.5
    S.veh = 1; S.ride = true; S.mform = 1; S.mtr = 0; S.mh = []; const h0 = mhpOf(S); O.kn = 1; claw(); out.mechHull = Math.round(h0 - mhpOf(S)); put(S, P[0] + 2.5, P[1] + 0.5); S.ride = false; S.mform = 0;
    // a summon where it aims
    O.zq = 200; O.ce = [0, 0, 0, 0, 0]; K.aimPt = { x: P[0] + 14.5, y: P[1] + 0.5, z: P[2] * FH }; K.aim = 0; zkSkill(0, 'down'); for (let k = 0; k < 5; k++) simStep(1 / 60);
    const mine = W.zs.filter(z => z.kmin); out.summon = { n: mine.length, far: mine.filter(z => Math.hypot(z.x - (P[0] + 14.5), z.y - (P[1] + 0.5)) < 4).length };
    // a 16-cell leap that throws a rider off
    W.zs = W.zs.filter(z => z === zk); put(S, P[0] + 15.5, P[1] + 0.5); S.veh = 2; S.ride = true; S.hp = S.maxHp; O.ce = [0, 0, 0, 0, 0]; K.aimPt = { x: P[0] + 15.5, y: P[1] + 0.5, z: P[2] * FH }; zkSkill(3, 'down'); zkSkill(3, 'up');
    for (let k = 0; k < 120; k++) { kingMove(K, 1 / 60); simStep(1 / 60); put(S, P[0] + 15.5, P[1] + 0.5); }
    out.leap = { d: +Math.hypot(K.x - P[0] - 0.5, K.y - P[1] - 0.5).toFixed(1), hit: Math.round(S.maxHp - S.hp), off: !S.ride };
    return out;
  });
  check('the king outruns a survivor on foot (4.4)', r.spd > 4.6, JSON.stringify(r));
  check('the claw reaches 2 cells on foot and throws a motorbike rider off on the 3rd hit', r.footHit > 20 && r.offAt === 3, JSON.stringify(r));
  check('the claw gets 60% through an armoured car; tears a mech hull ×2.5', r.carHit >= 0.55 * r.footHit && r.mechHull >= 50, JSON.stringify(r));
  check('尸群 comes up where the king aims, 14 cells away', r.summon.n >= 6 && r.summon.far >= 4, JSON.stringify(r.summon));
  check('跃击 covers 15 cells and throws the rider off', r.leap.d > 13 && r.leap.hit > 0 && r.leap.off, JSON.stringify(r.leap));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
