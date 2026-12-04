// Round 64b: 尸王夜袭 — the king catches up: faster than a survivor on foot, a longer claw that tears mech armour and throws people off light
// vehicles, summons where it aims (16 away). (round 65) 尸气刃, 尸链, 狂奔冲锋, 追猎尸犬, zombies that grab vehicles, night cooldowns. Solo: this screen plays the king.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; VS.zk.sqOff = 1; /* (round 88) the old night skills */ }); /* (round 79) the older rounds: the king stays up by day */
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
    const claw = () => { K.aim = Math.atan2(S.y - K.y, S.x - K.x); K.inp = { mx: 0, my: 0, fire: 1 }; O.kc = 0; O.kst = 0; O.kr = 0; O.wu = null; O.pj = null; O.stg = 0; O.bc = W.t + 99; simStep(1 / 60); K.inp.fire = 0; for (let k = 0; k < 18; k++) { put(K, P[0] + 0.5, P[1] + 0.5); simStep(1 / 60); } put(K, P[0] + 0.5, P[1] + 0.5); }; /* (round 76) the claw winds up 0.25 s first */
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
    // (round 65) 尸气刃: a claw swing at someone 8 cells off still hurts them
    O.kf = 0; K.kf = 0; /* (round 72) the claw and its 尸气刃 are the 尸王 form's */ W.zs = W.zs.filter(z => z === zk); put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 8.5, P[1] + 0.5); S.ride = false; S.hp = S.maxHp; O.bc = 0; O.kr = 0; O.wu = null; O.pj = null; O.stg = 0; O.lsC = W.t + 99; /* (round 76) no 跃斩 at someone 8 away: a plain swing */ K.aim = 0; K.inp = { mx: 0, my: 0, fire: 1 }; O.kc = 0; simStep(1 / 60); K.inp.fire = 0;
    for (let k = 0; k < 60; k++) { put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 8.5, P[1] + 0.5); simStep(1 / 60); } out.blade = Math.round(S.maxHp - S.hp);
    // 尸链: a motorbike rider 14 away is dragged to the king and off the bike
    S.hp = S.maxHp; S.veh = 2; S.ride = true; put(S, P[0] + 14.5, P[1] + 0.5); O.ce = [0, 0, 0, 0, 0]; K.aimPt = { x: S.x, y: S.y, z: P[2] * FH }; zkSkill(2, 'down');
    for (let k = 0; k < 40; k++) { put(K, P[0] + 0.5, P[1] + 0.5); simStep(1 / 60); } out.hook = { d: +Math.hypot(S.x - K.x, S.y - K.y).toFixed(1), off: !S.ride, hit: Math.round(S.maxHp - S.hp) };
    // 狂奔冲锋: much faster than a motorbike; runs into a rider 12 away, throws them off
    S.hp = S.maxHp; S.veh = 2; S.ride = true; S._offT = -99; /* (round 76) the tongue just threw them off: clear the 4 s protection */ put(S, P[0] + 12.5, P[1] + 0.5); O.ce = [0, 0, 0, 0, 0]; put(K, P[0] + 0.5, P[1] + 0.5); K.aimPt = { x: S.x, y: S.y, z: P[2] * FH }; K.inp = { mx: 0, my: 0, fire: 0 }; zkSkill(3, 'down'); const x0 = K.x; let tHit = -1;
    for (let k = 0; k < 150; k++) { kingMove(K, 1 / 60); simStep(1 / 60); put(S, P[0] + 12.5, P[1] + 0.5); if (tHit < 0 && S.hp < S.maxHp) tHit = k / 60; }
    out.chg = { tHit: +tHit.toFixed(2), off: !S.ride, hit: Math.round(S.maxHp - S.hp), spd: VS.zk.sk[3].spd, moto: +(BAL.pSpeed * VEH[2].spd).toFixed(1) };
    // 追猎尸犬: runs down a survivor 15 away by itself
    S.hp = S.maxHp; S.ride = false; put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 15.5, P[1] + 0.5); O.ce = [0, 0, 0, 0, 0]; O.chg = null; W.zkb = []; W.cz = []; simStep(1 / 60); put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 15.5, P[1] + 0.5); S.hp = S.maxHp; K.aimPt = { x: K.x, y: K.y, z: 0 }; zkSkill(0, 'down'); W.zs = W.zs.filter(z => z === zk || z.hound); { const h = W.zs.find(z => z.hound); window.__hd0 = h ? +Math.hypot(h.x - S.x, h.y - S.y).toFixed(1) : -1; } let hT = -1;
    for (let k = 0; k < 600 && hT < 0; k++) { put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 15.5, P[1] + 0.5); simStep(1 / 60); if (S.hp < S.maxHp) hT = k / 60; } out.hound = { t: +hT.toFixed(2), slow: (W.cz || []).length, d0: window.__hd0, chg: !!O.chg, zkb: (W.zkb || []).length };
    // the king's zombies grab a moving vehicle (it slows), and bite harder
    W.zs = W.zs.filter(z => z === zk); S.hp = S.maxHp; S.veh = 2; S.ride = true; put(S, P[0] + 6.5, P[1] + 0.5); S.vx = 6; const m = zAround('walker', S.x, S.y, 0.4, 0.6); m.kmin = 1; m.x = S.x + 0.5; m.y = S.y; m.cd = 0;
    for (let k = 0; k < 90; k++) { put(S, P[0] + 6.5, P[1] + 0.5); S.vx = 6; m.x = S.x + 0.5; m.y = S.y; simStep(1 / 60); } out.grab = { sw: S._swT > W.t, bit: Math.round(S.maxHp - S.hp) };
    // (round 65) 腐沼: a survivor in it is slowed and hurt
    W.zs = W.zs.filter(z => z === zk); W.cz = []; S.ride = false; S.hp = S.maxHp; put(S, P[0] + 10.5, P[1] + 0.5); O.ce = []; O.zq = 200; K.aimPt = { x: S.x, y: S.y, z: 0 }; zkSkill(1, 'down'); simStep(1 / 60);
    const inSw = zkSwampAt(S); for (let k = 0; k < 70; k++) { put(S, P[0] + 10.5, P[1] + 0.5); simStep(1 / 60); } out.swamp = { inSw, hurt: Math.round(S.maxHp - S.hp), slow: VS.zk.swampSlow };
    // 隐身: off the survivor's sight beyond 5, off the map, a claw from it ×1.6; a hit shows it. 护盾: ×0.2
    W.cz = []; S.hp = S.maxHp; O.ce = []; zkSkill(5, 'down'); simStep(1 / 60); const ckOn = zk.ck === 1 && O.ck > W.t; ME = 1; visTick(); const seenFar = zSeen(zk); ME = 0;
    const hp0 = zk.hp; hurtZombie(zk, 100, S); simStep(1 / 60); const shown = !zk.ck && !(O.ck > W.t); const plain = hp0 - zk.hp;
    O.ce = []; zkSkill(6, 'down'); simStep(1 / 60); const h1 = zk.hp; hurtZombie(zk, 100, S); out.cloak = { ckOn, seenFar, shown }; out.shield = +((h1 - zk.hp) / plain).toFixed(2);
    W.phase = 'night'; O.zq = 200; O.ce = [0, 0, 0, 0, 0]; S.ride = false; put(S, P[0] + 14.5, P[1] + 0.5); K.aimPt = { x: S.x, y: S.y, z: 0 }; zkSkill(2, 'down'); simStep(1 / 60); out.cdNight = +(O.ce[2] - W.t).toFixed(2);
    return out;
  });
  check('the king outruns a survivor on foot (4.4)', r.spd > 4.6, JSON.stringify(r));
  check('the claw reaches 2 cells on foot; a plain claw no longer throws a motorbike rider off (round 76: only the gap-closers do)', r.footHit > 20 && r.offAt === -1, JSON.stringify(r));
  check('the claw gets 60% through an armoured car; tears a mech hull ×1.6 (round 78: was ×2.5)', r.carHit >= 0.55 * r.footHit && r.mechHull >= 25 /* (round 79) night claws ×1.0 */, JSON.stringify(r));
  check('尸群 comes up where the king aims, 14 cells away', r.summon.n >= 6 && r.summon.far >= 4, JSON.stringify(r.summon));
  check('尸气刃: a claw swing hurts someone 8 cells away', r.blade > 10, JSON.stringify(r));
  check('尸链: a rider 14 away is dragged to the king and off the bike', r.hook.d < 3 && r.hook.off && r.hook.hit > 0, JSON.stringify(r.hook));
  check('狂奔冲锋 is faster than a motorbike, reaches a rider 12 away within a second and throws them off', r.chg.spd > r.chg.moto && r.chg.tHit > 0 && r.chg.tHit < 1.1 && r.chg.off, JSON.stringify(r.chg));
  check('追猎尸犬 runs down a survivor 15 away by itself and leaves a slowing pool', r.hound.t > 0 && r.hound.t < 6 && r.hound.slow > 0, JSON.stringify(r.hound));
  check('the king\'s zombies grab a moving motorbike (it slows) and bite', r.grab.sw && r.grab.bit > 0, JSON.stringify(r.grab));
  check('at night cooldowns ×0.6 (尸链 6 → 3.6 s, round 68)', Math.abs(r.cdNight - 3.58) < 0.05, r.cdNight);
  check('腐沼: the survivor in it is slowed and hurt', r.swamp.inSw && r.swamp.hurt > 0, JSON.stringify(r.swamp));
  check('隐身: not seen beyond 5 cells; a hit shows it; 护盾 takes 80% off', r.cloak.ckOn && !r.cloak.seenFar && r.cloak.shown && r.shield > 0.12 && r.shield < 0.26 /* (round 72) ×0.2, times the form's own taken */, JSON.stringify({ c: r.cloak, s: r.shield }));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
