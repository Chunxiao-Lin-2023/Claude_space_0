// Round 78: versus matches are saved (尸王夜袭 either side, 废城决斗) and continue against the computer; whose kit is whose goes by a device id,
// then the name (a new name keeps your kit; swapping who hosts works); the king hits softer and takes more from survivors, with a number + flash;
// the 毒蛇 is bigger to hit and cloaks only after 3 s without biting + 1.5 s standing still; switching out of a flying vehicle into a ground one is instant.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = []; const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  await p.evaluate(() => { window.__dbg.skipDraw = true; for (let n = 1; n <= 5; n++) clearSave(n); SET.name = '小明'; });
  // 1. 尸王夜袭 as the survivor against the computer king: save, then continue
  const z1 = await p.evaluate(() => { startSoloVs('zk', 'desert', 1, 5); STATE.paused = true; const S = W.p[0], O = W.obj, z = zkKing(); W.night = 2; O.downs = 1; S.owned[3] = 1; S.ammo[3] = 77; S.meds = 4; z.hp = 1234; const kx = z.x; const ok = saveGame(true); const slot = SLOT;
    return { ok, slot, kx, uid: SET.uid }; });
  const z1b = await p.evaluate(slot => { continueGame(slot); STATE.paused = true; const S = W.p[0], K = W.p[1], kings = W.zs.filter(z => z.k === 'zking'); return { mode: W.mode, vs: W.vs, kp: W.kp, ai: !!K.ai, kzk: !!K.zk, kings: kings.length, khp: kings[0] && kings[0].hp, kx: kings[0] && kings[0].x, kctl: kings[0] && kings[0].ctl, night: W.night, downs: W.obj.downs, own: S.owned[3], ammo: S.ammo[3], meds: S.meds, me: ME, slot: SLOT }; }, z1.slot);
  check('尸王夜袭 (you the survivor) saves', z1.ok && z1.slot > 0, JSON.stringify(z1));
  check('…and continues against the computer king: your kit, its health and place, the night, the knock-downs', z1b.mode === 'zk' && z1b.kp === 1 && z1b.ai && z1b.kzk && z1b.kings === 1 && z1b.khp === 1234 && Math.abs(z1b.kx - z1.kx) < 0.01 && z1b.kctl === 1 && z1b.night === 2 && z1b.downs === 1 && z1b.own === 1 && z1b.ammo === 77 && z1b.meds === 4 && z1b.slot === z1.slot, JSON.stringify(z1b));
  // 2. as the king
  const z2 = await p.evaluate(() => { startSoloVs('zk', 'desert', 0, 5); STATE.paused = true; W.obj.kf = 3; W.obj.downs = 2; const s = W.p[1]; s.meds = 6; zkKing().hp = 2222; saveGame(true); const slot = SLOT; continueGame(slot); STATE.paused = true;
    return { kp: W.kp, meK: !!W.p[0].zk, ai: !!W.p[1].ai, kf: W.obj.kf, downs: W.obj.downs, meds: W.p[1].meds, khp: zkKing() && zkKing().hp, kings: W.zs.filter(z => z.k === 'zking').length }; });
  check('尸王夜袭 as the king: saved and continued as the king, the computer survivor keeps its kit', z2.kp === 0 && z2.meK && z2.ai && z2.kf === 3 && z2.downs === 2 && z2.meds === 6 && z2.khp === 2222 && z2.kings === 1, JSON.stringify(z2));
  // 3. 废城决斗
  const d1 = await p.evaluate(() => { startSoloVs('duel', 'desert', 0, 5); STATE.paused = true; for (let k = 0; k < 30; k++) simStep(1 / 60); W.obj.sc = [2, 1]; const S = W.p[0]; S.owned[2] = 1; S.ammo[2] = 55; S.arm = 3; const t = W.t; saveGame(true); const slot = SLOT; const lab = saveLabel(loadSlot(slot));
    continueGame(slot); STATE.paused = true; for (let k = 0; k < 30; k++) simStep(1 / 60); return { sc: W.obj.sc.join(':'), own: W.p[0].owned[2], ammo: W.p[0].ammo[2], arm: W.p[0].arm, ai: !!W.p[1].ai, t: W.t > t, pv: W.zs.filter(z => z.pv != null).length, lab, maxHp: W.p[0].maxHp }; });
  check('废城决斗 saves (label shows the score) and continues: score, kit, the computer opponent, no extra stand-ins', d1.sc === '2:1' && d1.own === 1 && d1.ammo === 55 && d1.arm === 3 && d1.ai && d1.t && d1.pv <= 2 && /比分 2 : 1/.test(d1.lab) && d1.maxHp === 300, JSON.stringify(d1));
  // 4. whose kit: device id, then name, then what's left
  const sm = await p.evaluate(() => { const S = { p: [{ uid: 'A', name: '甲' }, { uid: 'B', name: '乙' }] };
    return { newNames: seatMap(S, [{ uid: 'A', name: '新甲' }, { uid: 'B', name: '新乙' }]).join(), swapped: seatMap(S, [{ uid: 'B', name: '乙' }, { uid: 'A', name: '甲' }]).join(), guestNewDevice: seatMap(S, [{ uid: 'A', name: '甲' }, { uid: 'Z', name: '全新' }]).join(), byName: seatMap(S, [{ uid: 'X', name: '乙' }, { uid: 'Y', name: '丙' }]).join(), oldSave: seatMap({ p: [{ name: '甲' }, { name: '乙' }] }, [{ uid: 'Q', name: '乙' }, { uid: 'R', name: '谁' }]).join() }; });
  check('kits follow the device id (new names, swapped hosts), then the name, then the leftover seat', sm.newNames === '0,1' && sm.swapped === '1,0' && sm.guestNewDevice === '0,1' && sm.byName === '1,0' && sm.oldSave === '1,0', JSON.stringify(sm));
  // 5. co-op from a save: the second player came back under another name and gets their own things back
  const co = await p.evaluate(() => { NETROLE = 'solo'; startGame(4242, ['房主', '队友'], 'normal', 0, 'siege', 'desert'); STATE.paused = true; W.p[0].uid = 'H'; W.p[1].uid = 'G'; W.p[1].owned[4] = 1; W.p[1].ammo[4] = 44; W.p[1].arm = 5; W.p[0].meds = 1; W.p[1].meds = 7;
    SLOT = 0; saveGame(true); const S = loadSlot(SLOT); startGame(4242, ['房主', '改了名字'], 'normal', 0, 'siege', 'desert'); STATE.paused = true; W.p[0].uid = 'H'; W.p[1].uid = 'G'; applySave(S, seatMap(S, [{ uid: 'H', name: '房主' }, { uid: 'G', name: '改了名字' }]));
    const g = W.p[1]; return { own: g.owned[4], ammo: g.ammo[4], arm: g.arm, meds: g.meds, hostMeds: W.p[0].meds }; });
  check('co-op: the teammate under a new name gets their own weapons, armour and medkits back', co.own === 1 && co.ammo === 44 && co.arm === 5 && co.meds === 7 && co.hostMeds === 1, JSON.stringify(co));
  // 6. the king's damage, the survivors' damage on it, the hit feedback
  const kd = await p.evaluate(() => { startSoloVs('zk', 'desert', 1, 5); STATE.paused = true; window.aiTick = () => {}; W.phase = 'day'; W.night = 1; const S = W.p[0], z = zkKing(), O = W.obj; W.zs = W.zs.filter(q => q === z); O.kf = 0;
    const ev = []; const e0 = emit; window.emit = e => { ev.push(e); return e0(e); };
    const h0 = z.hp; hurtZombie(z, 100, S); const took = Math.round(h0 - z.hp); const kh = ev.find(e => e.k === 'khit');
    window.emit = e0; return { took, kh: kh && { o: kh.o, d: kh.d }, claw: VS.zk.claw.dmg, clawN: VS.zk.claw.dmgN, night: VS.zk.nightClaw, mech: VS.zk.mechClaw, hp: zkKingHp(), blade: VS.zk.blade.k }; });
  check('the king hits softer: claw 36 + 4n → 26 + 3n, night ×1.4 → ×1.2, on mechs ×2.5 → ×1.6, 尸气刃 0.7 → 0.5; its health 3500 + 500n → 3000 + 400n', kd.claw === 26 && kd.clawN === 3 && kd.night <= 1.2 /* (round 79) 1.0 */ && kd.mech === 1.6 && kd.blade === 0.5 && kd.hp >= 3000 && kd.hp < 3500, JSON.stringify(kd));
  check('a survivor\'s 100 on the 尸王 form by day: 102 → 133 (×1.3), and the shooter gets a number', kd.took === 133 && kd.kh && kd.kh.o === 0 && kd.kh.d === 133, JSON.stringify(kd));
  // 7. the 毒蛇: bigger target, slower to cloak, shot while cloaked
  const sn = await p.evaluate(() => { const S = W.p[0], K = W.p[1], z = zkKing(), O = W.obj; O.kf = 2; K.kf = 2; O.hitT = -99; O.atkT = -99; O.ck = 0; O.ckOn = 0; z.ck = 0; z._sx = z.x; z._sy = z.y; O.mvT = W.t; K.inp = { mx: 0, my: 0, fire: 0 };
    const step = n => { for (let k = 0; k < n; k++) { K.inp = { mx: 0, my: 0, fire: 0 }; simStep(1 / 60); } };
    step(2); const r = z.r, h = z.h; O.hitT = W.t; O.atkT = W.t; step(60 * 2.5); const at25 = !!z.ck; step(60 * 1); const at35 = !!z.ck;
    // shoot it with a real bullet from 4 away
    S.x = z.x - 4; S.y = z.y; S.L = z.L; S.z = surfZ(S.x, S.y, S.L); S.ride = false; S.wpn = 0; S.mag[0] = 10; S.reloadT = 0; S.cdW[0] = 0; S.aim = 0; S.aimPt = { x: z.x, y: z.y, z: z.z + 0.5 }; const h0 = z.hp; S.invT = 0; S.inp = { mx: 0, my: 0, fire: 1 }; for (let k = 0; k < 3; k++) { K.inp = { mx: 0, my: 0, fire: 0 }; simStep(1 / 60); } S.inp.fire = 0; for (let k = 0; k < 10; k++) simStep(1 / 60);
    return { r, h, at25, at35, shot: Math.round(h0 - z.hp), shown: !z.ck }; });
  check('毒蛇: hitbox r 0.4 → 0.6, h 0.8 → 1.3', sn.r === 0.6 && sn.h === 1.3, JSON.stringify(sn));
  check('毒蛇: not cloaked 2.5 s after its last bite; cloaked by 3.5 s', !sn.at25 && sn.at35, JSON.stringify(sn));
  check('a pistol shot at the cloaked 毒蛇 hurts it and shows it', sn.shot > 0 && sn.shown, JSON.stringify(sn));
  // 8. out of a flying gyrocopter into the motorbike: at once, on the ground
  const air = await p.evaluate(() => { NETROLE = 'solo'; startGame(7878, ['飞'], 'normal', 0, 'siege', 'desert'); STATE.paused = true; const P = W.p[0]; P.vehs = 255; P.veh = 5; P.ride = true; P.fuel = 60; P.alt = 1; P.z = surfZ(P.x, P.y, skyTop(P.x, P.y)) + 4; const was = airborne(P);
    doAct(P, 'ride', 2); return { was, now: airborne(P), ride: P.ride, veh: P.veh, onGround: Math.abs(P.z - surfZ(P.x, P.y, P.L)) < 0.05, land: !!P.land }; });
  check('in the air, picking the motorbike puts you on the ground already riding it (no waiting to land)', air.was && !air.now && air.ride && air.veh === 2 && air.onGround && !air.land, JSON.stringify(air));
  await p.evaluate(() => { for (let n = 1; n <= 5; n++) clearSave(n); });
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
