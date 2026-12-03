// Round 76: the survivors get counterplay against a king that can catch them.
// Wind-ups (direction locked) before the claw / bite / fang; a hit gives the survivor a burst (×1.8 on foot, ×1.3 in a vehicle, 2 s) and the king 1.2 s of recovery;
// only gap-closers throw riders off, then 4 s of protection; 跃斩 / 窜咬 crouch first, show the landing ring, land on the aim point (no homing), hit an area,
// and a miss staggers the king (it takes ×1.5); 俯冲 lands 0.4 s after the click behind a red ring; the 尸蝠 is shot down by 4% of its health in 2 s;
// 尸毒 slows a vehicle half as much and a medkit clears it; a cooldown tag floats over the king on the survivor's screen; the computer survivor dodges the rings.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = [];
  const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  await p.evaluate(() => { window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(7676, ['王', '人'], 'normal', 0, 'zk', 'desert', 0, 5); });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  const R = await p.evaluate(() => {
    STATE.paused = true; window.aiTick = () => {}; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.phase = 'day'; W.night = 1; W.ai = 0; S.ai = 1; const out = {};
    let P = null; for (let k = 0; k < 80000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), Lq = gAt(x, y); let g = true; for (let dx = -3; dx <= 18 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== Lq || !openCell(x + dx, y + dy, 0) || W.blk[ci(x + dx, y + dy, Lq)] || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > Lq) g = false; if (g) P = [x, y, Lq]; }
    out.P = P; if (!P) return out;
    const ev = []; const e0 = emit; window.emit = e => { ev.push(e); return e0(e); };
    const step = n => { for (let k = 0; k < n; k++) simStep(1 / 60); };
    const put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; q.jz = 0; q.kbx = q.kby = 0; };
    const reset = (f, dist) => { W.zs = W.zs.filter(q => q === z); W.cz = []; O.kf = f || 0; K.kf = O.kf; O.kfT = 0; O.kc = 0; O.lsC = 0; O.pj = null; O.wu = null; O.dv = null; O.stg = 0; O.kr = 0; O.tgC = 0; O.dvC = 0; O.ck = 0; z.ck = 0; O.bc = W.t + 99; O.bdw = 0;
      put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 0.5 + dist, P[1] + 0.5); z.x = K.x; z.y = K.y; z.z = K.z; z.face = 0; z.hp = z.max; O.lastHp = z.hp; if (f === 4) { K.jz = VS.zk.flyH; }
      S.hp = S.maxHp = 1000; S.invT = 0; S.ride = false; S.down = false; S.dead = false; S._hbT = 0; S._offT = -99; S._psT = 0; S._psN = 0; S.medT = 0; S.inp = { mx: 0, my: 0, fire: 0 };
      K.aim = 0; K.aimPt = { x: S.x, y: S.y, z: S.z }; K.inp = { mx: 0, my: 0, fire: 0 }; ev.length = 0; };
    // 1. wind-up, then the claw; the survivor's burst; the king's recovery
    reset(0, 2.0); K.inp.fire = 1; step(2); out.wu = { set: !!O.wu, hurt: 1000 - S.hp }; step(20); K.inp.fire = 1;
    out.hit = { hurt: Math.round(1000 - S.hp), burst: +(S._hbT - W.t).toFixed(2), kr: +(O.kr - W.t).toFixed(2), khb: ev.some(e => e.k === 'khb') }; const h1 = S.hp; step(30); out.hit.again = Math.round(h1 - S.hp); K.inp.fire = 0;
    // 2. burst speed on foot and in a vehicle
    const speed = (ride, hb) => { reset(0, 9); S.ride = ride; if (ride) { S.vehs = 255; S.veh = 2; S.mform = 0; } S._hbT = hb ? W.t + 5 : 0; K.x -= 50; z.x = K.x; S.inp = { mx: 1, my: 0, fire: 0 }; step(60); const x0 = S.x; step(30); return +((S.x - x0) * 2).toFixed(2); };
    out.spd = { foot: speed(false, false), footB: speed(false, true), veh: speed(true, false), vehB: speed(true, true) };
    // 3. 跃斩 at someone 8 ahead who steps aside: the ring, the crouch, it lands on the aim point and staggers
    reset(0, 8); K.inp.fire = 1; step(1); K.inp.fire = 0; const J = O.pj && { x: O.pj.x, y: O.pj.y, t: +(O.pj.t1 - W.t).toFixed(2) };
    const ring = ev.find(e => e.k === 'ktell'); step(10); out.crouchMoved = +(K.x - (P[0] + 0.5)).toFixed(2); put(S, S.x, S.y + 3.5); step(40);
    out.miss = { J, ring: ring && { r: ring.r, x: ring.x }, landed: +(K.x - (P[0] + 0.5)).toFixed(2), hurt: 1000 - S.hp, stg: +(O.stg - W.t).toFixed(2), kstg: ev.some(e => e.k === 'kstg') };
    const tS = zkTaken(z, S); O.stg = 0; const tN = zkTaken(z, S); out.taken = +(tS / tN).toFixed(2);
    // 4. 跃斩 on a rider: thrown off; again within 4 s: hit, but stays on
    reset(0, 8); S.ride = true; S.vehs = 255; S.veh = 2; S.mform = 0; K.inp.fire = 1; step(1); K.inp.fire = 0; step(48); out.off1 = { ride: S.ride, hurt: 1000 - S.hp };
    O.lsC = 0; O.kr = 0; O.kc = 0; O.stg = 0; S.ride = true; put(S, K.x + 8, K.y); K.aimPt = { x: S.x, y: S.y, z: S.z }; const hp2 = S.hp; K.inp.fire = 1; step(1); K.inp.fire = 0; step(48); out.off2 = { ride: S.ride, hurt: hp2 - S.hp };
    // 5. 窜咬: the snake's ring is green, it lands where it aimed
    reset(2, 7); K.inp.fire = 1; step(1); K.inp.fire = 0; const rs = ev.find(e => e.k === 'ktell'); step(45); out.fang = { ring: rs && rs.c, landed: +(K.x - (P[0] + 0.5)).toFixed(2), hurt: 1000 - S.hp, psn: S._psN || 0 };
    // 6. 俯冲: red ring, nothing for 0.4 s, then the hit
    reset(4, 5); S._psT = 0; S._psN = 0; dotClear(S); /* (round 80) 尸毒 from the fang test now ticks damage */ K.aimPt = { x: S.x, y: S.y, z: S.z }; K.inp.fire = 1; step(1); K.inp.fire = 0; const rd = ev.find(e => e.k === 'ktell'); step(12); const dv0 = 1000 - S.hp; step(20);
    out.dive = { ring: rd && rd.c, early: dv0, hurt: 1000 - S.hp };
    // 7. the 尸蝠 shot down: 5% of its health in a moment
    reset(4, 9); step(2); z.hp -= z.max * 0.05; step(2); out.bat = { stg: +(O.stg - W.t).toFixed(2), down: ev.some(e => e.k === 'kstg' && e.down) }; step(30); out.bat.low = +(K.jz || 0).toFixed(2); step(65); out.bat.after = O.stg > W.t; step(60); out.bat.jz = +(K.jz || 0).toFixed(2);
    // 8. 尸毒 on a vehicle, and a medkit
    reset(0, 9); S._psN = 4; S._psT = W.t + 5; out.psnFoot = +zkSlowP(S).toFixed(2); S.ride = true; out.psnVeh = +zkSlowP(S).toFixed(2); S.ride = false;
    S.medT = 0.02; S.selfRev = false; S.hp = 500; step(3); out.med = { psn: S._psN, psT: S._psT > W.t };
    // 9. the computer survivor steers out of a ring that's landing on it
    reset(0, 6); O.pj = { t1: W.t + 0.2, t2: W.t + 0.5, x: S.x, y: S.y, a: 0, f: 0, go: 0 }; const A = { tellT: W.t - 5 }; S.inp = { mx: 1, my: 0, fire: 0 }; aiDodgeTell(S, A);
    const m = Math.hypot(S.inp.mx, S.inp.my) || 1; out.aiDodge = { mx: +(S.inp.mx / m).toFixed(2), my: +(S.inp.my / m).toFixed(2) }; O.pj = null;
    window.emit = e0; STATE.paused = false; return out; });
  console.log(JSON.stringify(R));
  check('found an open test field', !!R.P);
  if (R.P) {
    check('the claw winds up first (nothing lands on the first frames)', R.wu.set && R.wu.hurt === 0, JSON.stringify(R.wu));
    check('then it lands; the survivor gets a 2 s burst and the king 1.2 s of recovery (no second hit for 0.5 s)', R.hit.hurt > 0 && R.hit.burst > 1.5 && R.hit.kr > 0.8 && R.hit.khb && R.hit.again === 0, JSON.stringify(R.hit));
    check('the burst: ×1.8 on foot, ×1.3 in a vehicle', Math.abs(R.spd.footB / R.spd.foot - 1.8) < 0.1 && Math.abs(R.spd.vehB / R.spd.veh - 1.3) < 0.1, JSON.stringify(R.spd));
    check('跃斩: a ring at the aim point, a 0.35 s crouch (it stays put)', R.miss.J && Math.abs(R.miss.J.t - 0.35) < 0.03 && R.miss.ring && R.miss.ring.r === 2.2 && Math.abs(R.crouchMoved) < 0.05, JSON.stringify([R.miss, R.crouchMoved]));
    check('it lands where it aimed even though the target stepped aside; the miss staggers it 0.8 s, taking ×1.5', R.miss.landed > 7.5 && R.miss.landed < 8.5 && R.miss.hurt === 0 && R.miss.stg > 0.1 && R.miss.kstg && R.taken === 1.5, JSON.stringify([R.miss, R.taken]));
    check('a 跃斩 hit throws a rider off; another within 4 s hurts but leaves them on', !R.off1.ride && R.off1.hurt > 0 && R.off2.ride && R.off2.hurt > 0, JSON.stringify([R.off1, R.off2]));
    check('窜咬: green ring, lands on the aim point, bites and poisons', R.fang.ring === '#9dff4a' && R.fang.landed > 6.3 && R.fang.landed < 7.5 && R.fang.hurt > 0 && R.fang.psn >= 2, JSON.stringify(R.fang));
    check('俯冲: red ring, nothing for 0.2 s, then it lands', R.dive.ring === '#ff6a5a' && R.dive.early === 0 && R.dive.hurt > 0, JSON.stringify(R.dive));
    check('the 尸蝠 is knocked down by 5% of its health in a moment, drops, and climbs back after 1.5 s', R.bat.stg > 1.3 && R.bat.down && R.bat.low < 1 && !R.bat.after && R.bat.jz > 1, JSON.stringify(R.bat));
    check('尸毒 (round 80): no longer slows, on foot or in a vehicle (it ticks damage instead)', R.psnFoot === 1 && R.psnVeh === 1, JSON.stringify([R.psnFoot, R.psnVeh]));
    check('a medkit clears 尸毒', R.med.psn === 0 && !R.med.psT, JSON.stringify(R.med));
    check('the computer survivor swerves out of a ring landing on it', Math.abs(R.aiDodge.my) > 0.6, JSON.stringify(R.aiDodge));
  }
  // the cooldown tag over the king, seen from the survivor's side
  const q = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8766/test.html'); await q.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await q.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  await q.evaluate(() => { NETROLE = 'solo'; startGame(7677, ['王', '人'], 'normal', 1, 'zk', 'town', 0, 5); window.__dbg.skipDraw = false; });
  await q.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  const put = async () => q.evaluate(() => { window.aiTick = () => {}; W.ai = 0; const K = W.p[0], S = W.p[1], z = zkKing(); K.x = S.x + 4; K.y = S.y; K.L = S.L; z.x = K.x; z.y = K.y; z.L = K.L; z.z = surfZ(z.x, z.y, z.L); K.inp = { mx: 0, my: 0, fire: 0 }; });
  await put(); await q.evaluate(() => { W.obj.lsC = W.t + 1.6; W.obj.stg = 0; }); await q.waitForTimeout(500); await put();
  const t1 = await q.evaluate(() => { const e = document.getElementById('kCdTag'); return e ? { d: e.style.display, t: e.textContent } : null; });
  await q.evaluate(() => { W.obj.stg = W.t + 5; }); await q.waitForTimeout(400);
  const t2 = await q.evaluate(() => { const e = document.getElementById('kCdTag'); return e ? { d: e.style.display, t: e.textContent } : null; });
  await q.evaluate(() => { W.obj.stg = 0; W.obj.lsC = 0; }); await q.waitForTimeout(400);
  const t3 = await q.evaluate(() => { const e = document.getElementById('kCdTag'); return e ? { d: e.style.display, t: e.textContent } : null; });
  check('the survivor sees the king\'s 跃斩 cooldown, its stagger and when it is ready', t1 && t1.d === 'block' && /跃斩 \d\.\ds/.test(t1.t) && t2 && /破绽/.test(t2.t) && t3 && /跃斩 就绪/.test(t3.t), JSON.stringify([t1, t2, t3]));
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
