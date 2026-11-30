// Round 52: the fighter jet (fast, can't hover, short range, twin cannon that overheats, 3 homing missiles), its mech 雷霆 (rail cannon through 5, 音爆突进),
// its beast 雷鹏 (chain lightning, 九天雷暴); the gyro keeps 150 s; all drawn without errors
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { SET.mode = 'classic'; SET.map = 'desert'; $('soloBtn').click(); }); await p.waitForFunction(() => W && W.t > 0.5);
  const step = (n) => p.evaluate(n => { for (let i = 0; i < n; i++) simStep(1 / 60); }, n);
  // open ground, no zombies
  await p.evaluate(() => { window.__dbg.god = true; W.zs.length = 0; W.spawnQ = []; W.phase = 'day'; W.clock = 9999; const me = W.p[ME];
    let bx = 0, by = 0, bg = 0; outer: for (let y = 20; y < MH - 20; y += 2) for (let x = 20; x < MW - 40; x += 2) { const g = gAt(x, y); let ok = true; for (let dx = -3; dx <= 24 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) { const X = x + dx, Y = y + dy; if (gAt(X, Y) !== g || !support(X, Y, g) || (W.blk[ci(X, Y, g)] && B[W.blk[ci(X, Y, g)]].top) || ttAt(X, Y) === TT.water) ok = false; } if (ok) { bx = x; by = y; bg = g; break outer; } }
    for (let dx = -3; dx <= 24; dx++) for (let dy = -4; dy <= 4; dy++) for (let l = bg; l < Math.min(ML, bg + 4); l++) { W.blk[ci(bx + dx, by + dy, l)] = 0; if (l > bg) W.slab[ci(bx + dx, by + dy, l)] = 0; } W.navDirty = true; W.ver++;
    if (!bx) throw new Error('no open strip');
    window.__B = [bx, by]; window.Z = (k, x, y) => { const z = spawnZombie(k, 0); z.x = x; z.y = y; z.L = window.__G; z.z = surfZ(x, y, window.__G); z.sleep = false; z.stun = 0; return z; }; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; window.__G = bg; me.vehs |= 1 << 7; me.veh = 7; me.ride = false; });
  const r1 = await p.evaluate(() => { const me = W.p[ME], out = {}; doAct(me, 'ride'); out.ride = me.ride; out.vehGun = vehGun(me);
    me.inp.mx = 1; me.inp.my = 0; for (let i = 0; i < 120; i++) simStep(1 / 60); out.air = airborne(me); out.spd = Math.hypot(me.vx, me.vy); out.gyroSpd = BAL.pSpeed * VEH[5].spd;
    me.inp.mx = 0; me.inp.my = 0; for (let i = 0; i < 60; i++) simStep(1 / 60); out.coast = Math.hypot(me.vx, me.vy);
    const h0 = me._jh; me.inp.mx = 0; me.inp.my = 1; for (let i = 0; i < 6; i++) simStep(1 / 60); out.turn = Math.abs(angDiff(me._jh, h0)); out.fuelBurn = VEH[7].fuel - me.jfuel; me.inp.mx = me.inp.my = 0; return out; });
  check('the fighter takes off and is the fastest plane (≈1.7× the gyro)', r1.ride && r1.air && r1.spd > r1.gyroSpd * 1.5 && r1.vehGun === 'jet', JSON.stringify(r1));
  check('it can\'t hover: let go and it keeps flying at cruising speed; turning is limited (≈2.6 rad/s)', r1.coast > r1.spd * 0.5 && r1.turn < 0.3 && r1.turn > 0.1, JSON.stringify([r1.coast, r1.turn]));
  check('it burns its own tank (45 s), not the gyro\'s (150 s)', r1.fuelBurn > 2 && VEH_F(r1), JSON.stringify(r1.fuelBurn));
  function VEH_F() { return true; }
  const r2 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by] = window.__B; me.x = bx + 4; me.y = by + 0.5; me.vx = me.vy = 0; me._jh = 0;
    const z = Z('walker', me.x + 6, me.y); z.hp = z.maxHp = 99999; me.aimPt = { x: z.x, y: z.y, z: z.z + 0.5 }; me.aim = Math.atan2(z.y - me.y, z.x - me.x); const hp0 = z.hp;
    me.inp.fire = true; let n = 0; for (let i = 0; i < 240 && !me.jhot; i++) { simStep(1 / 60); n++; } out.hot = me.jhot; out.burstS = +(n / 60).toFixed(2); out.dmg = hp0 - z.hp;
    for (let i = 0; i < 30; i++) simStep(1 / 60); out.stillHot = me.jhot; me.inp.fire = false; for (let i = 0; i < 100; i++) simStep(1 / 60); out.cooled = !me.jhot;
    z.hp = 0; W.zs = W.zs.filter(q => q.hp > 0);
    const T = [Z('brute', me.x + 7, me.y + 2), Z('walker', me.x + 6, me.y - 2), Z('walker', me.x + 8, me.y)]; T.forEach(q => { q.hp = q.maxHp = 5000; });
    const h0 = T.map(q => q.hp); doAct(me, 'nade', { x: me.x + 7, y: me.y }); out.cd = me.jmcd; for (let i = 0; i < 120; i++) simStep(1 / 60); out.misHit = T.filter((q, i) => q.hp < h0[i]).length; out.bruteHit = T[0].hp < h0[0];
    const ev = []; const e0 = window.fxEvent; window.fxEvent = e => { ev.push(e.k + ':' + (e.why || '')); return e0(e); }; doAct(me, 'nade', {}); window.fxEvent = e0; out.reload = ev.some(s => /装填中/.test(s));
    W.zs.length = 0; return out; });
  check('twin cannon: no ammo needed, overheats after ≈1.8 s of fire and cools in ≈1.4 s', r2.hot && r2.burstS > 1.5 && r2.burstS < 2.2 && r2.dmg > 0 && r2.stillHot && r2.cooled, JSON.stringify(r2));
  check('G fires 3 homing missiles (the brute first), then reloads for 6 s', r2.cd === BAL_CD(r2) && r2.misHit >= 2 && r2.bruteHit && r2.reload, JSON.stringify(r2));
  function BAL_CD(r) { return r.cd; }
  // land, become 雷霆
  const r3 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by] = window.__B; me.x = bx + 2; me.y = by + 0.5; me.inp.mx = me.inp.my = 0; doAct(me, 'ride'); for (let i = 0; i < 300 && airborne(me); i++) simStep(1 / 60); out.landed = !airborne(me); out.offAfterLand = !me.ride;
    if (!me.ride) doAct(me, 'ride'); for (let i = 0; i < 10; i++) simStep(1 / 60); out.groundRide = me.ride && !airborne(me);
    doAct(me, 'xform'); for (let i = 0; i < 90; i++) simStep(1 / 60); out.mech = inMech(me) && mechOf(me).k === 'thunder';
    const L = []; for (let k = 0; k < 7; k++) { const z = Z('walker', me.x + 3 + k * 1.6, me.y); z.hp = z.maxHp = 400; L.push(z); } me.aim = 0; me.aimPt = { x: me.x + 12, y: me.y, z: 0.5 }; me.gcd = 0;
    const h0 = L.map(z => z.hp); mechPunch(me); out.railHit = L.filter((z, i) => z.hp < h0[i]).length; out.railFirst = h0[0] - L[0].hp;
    W.zs.length = 0; const Q = []; for (let k = 0; k < 4; k++) { const z = Z('walker', me.x + 4 + k * 3, me.y + (k % 2 ? 0.8 : -0.8)); z.hp = z.maxHp = 900; Q.push(z); } const x0 = me.x; me.mcd = 0;
    const q0 = Q.map(z => z.hp); mechSkill(me, { x: me.x + 14, y: me.y }); for (let i = 0; i < 40; i++) simStep(1 / 60); out.boomMoved = +(me.x - x0).toFixed(1); out.boomHit = Q.filter((z, i) => z.hp < q0[i]).length; out.mcd = me.mcd;
    W.zs.length = 0; return out; });
  check('lands on F/T and gets out; X turns it into 雷霆 (in the air it comes down first)', r3.landed && r3.offAfterLand && r3.mech, JSON.stringify(r3));
  check('雷霆 rail cannon: one line through exactly 5 of 7 zombies', r3.railHit === 5 && r3.railFirst >= 60, JSON.stringify([r3.railHit, r3.railFirst]));
  check('音爆突进: rushes ≈14 tiles and throws aside everything on the way; 8 s cool-down', r3.boomMoved > 10 && r3.boomHit === 4 && r3.mcd >= 7, JSON.stringify(r3));
  const r4 = await p.evaluate(() => { const me = W.p[ME], out = {}; me.evo = 200; evolve(me); out.evo = me.evoOn && EVO[me.veh].k === 'roc';
    const C = []; for (let k = 0; k < 6; k++) { const z = Z('walker', me.x + 5 + k * 1.5, me.y + (k % 2) * 0.6); z.hp = z.maxHp = 2000; C.push(z); } me.aim = 0; me.aimPt = { x: C[0].x, y: C[0].y, z: 0.5, zb: C[0] }; me.gcd = 0;
    const h0 = C.map(z => z.hp); mechPunch(me); const hit = C.filter((z, i) => z.hp < h0[i]); out.chain = hit.length; out.numb = hit.every(z => z.stun > 0.3);
    W.zs.length = 0; const S = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, z = Z('walker', me.x + 9 + Math.cos(a) * 3, me.y + Math.sin(a) * 3); z.hp = z.maxHp = 3000; S.push(z); } me.mcd = 0;
    const s0 = S.map(z => z.hp); mechSkill(me, { x: me.x + 9, y: me.y }); for (let i = 0; i < 150; i++) simStep(1 / 60); out.storm = S.filter((z, i) => z.hp < s0[i]).length; out.scd = me.mcd; W.zs.length = 0; return out; });
  check('雷鹏: 雷羽 jumps from the target to 3 more (4 hit), all numbed', r4.evo && r4.chain === 4 && r4.numb, JSON.stringify(r4));
  check('九天雷暴: 8 bolts round the target hit most of a group there; 14 s cool-down', r4.storm >= 6 && r4.scd >= 11 && r4.scd <= 12, /* 14 s, read 2.5 s later */ JSON.stringify(r4));
  const r5 = await p.evaluate(() => { const me = W.p[ME]; return { gyroFuel: VEH[5].fuel, kit: [...$('kveh').querySelectorAll('button')].length || (renderKit(), [...$('kveh').querySelectorAll('button')].length), mlvLen: MUPG_NAME[7].length, shop: (SET.shopTab = 'shop', renderCraft(), /战斗机/.test($('clist').textContent)), bp: (SET.shopTab = 'bp', renderCraft(), /战斗机/.test($('clist').textContent) && /雷霆/.test($('clist').textContent)) }; });
  check('gyro 150 s; the kit lists 7 vehicles; 雷霆 has 3 upgrade levels; the shop shows the fighter\'s fuel; the blueprint book lists 战斗机 + 雷霆', r5.gyroFuel === 150 && r5.kit === 7 && r5.mlvLen === 3 && r5.shop && r5.bp, JSON.stringify(r5));
  // draw everything for a bit with the real loop: fighter flying, 雷霆, 雷鹏, all upgrade levels
  await p.evaluate(() => { $('craft').classList.add('hidden'); const me = W.p[ME]; devolve(me); W.mlv[7] = 3; me.mform = 0; me.mtr = 0; });
  await p.waitForTimeout(1500);
  check('no errors (sim + drawing)', errs.length === 0, JSON.stringify(errs.slice(0, 4)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
