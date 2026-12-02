// Round 63: no one-shots in 废城决斗 — a few time-to-kill checks (ttk63.js prints the full matrix) for 废城决斗 — every attacker (guns, guns + 千臂, vehicles, mechs' attack and skill) against every kind of defender
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const res = await p.evaluate(({ T }) => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(4242, ['甲', '乙'], 'normal', 0, 'duel', 'desert', 1, 5);
    const A = W.p[0], D = W.p[1];
    // a flat open spot with room
    let S = null; for (let k = 0; k < 40000 && !S; k++) { const x = 20 + Math.floor(Math.random() * (MW - 40)), y = 20 + Math.floor(Math.random() * (MH - 40)), L = gAt(x, y); let okk = true; for (let dx = -2; dx <= 9 && okk; dx++) for (let dy = -1; dy <= 1 && okk; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 2) || skyTop(x + dx + 0.5, y + dy + 0.5) !== L) okk = false; if (okk) S = [x, y, L]; }
    const mechV = { gale: 1, edge: 2, worker: 3, bastion: 4, falcon: 5, howitzer: 6, thunder: 7 };
    const setup = (p, c) => { p.dead = false; p.down = false; p.ride = false; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.armW = [-1, -1, -1]; p.jmp = null; p.dash = null; p.owned = WPN.map(() => 1); p.ammo = WPN.map((w) => w.mag * 20); p.vehs = VMASK; p.arm = 511; W.obj.mc = [1, 1]; /* (round 64) everything is looted now */ duelKit(p, false); p.invT = 0; p.hitAt = -99; p.burnT = 0; p.kbx = p.kby = 0; p.mh = []; p.bat = BAL.mechBat; p.reloadT = 0; p.alt = 0;
      if (c.arm != null) doAct(p, 'armset', c.arm);
      if (c.gun != null) { p.wpn = c.gun; p.mag[c.gun] = magCap(c.gun); }
      if (c.veh) { p.veh = c.veh; p.ride = true; if (VEH[c.veh].fly) { p.alt = 1; } }
      if (c.mech) { p.veh = mechV[c.mech]; p.ride = true; p.mform = 1; p.mtr = 0; }
      p.maxHp = pMaxHpOf(p); p.hp = p.maxHp; };
    const pin = (p, x, y) => { p.x = x; p.y = y; p.L = S[2]; p.vx = p.vy = 0; p.kbx = p.kby = 0; const az = inAirZ(p); p.z = az != null ? az : surfZ(x, y, S[2]); };
    const life = p => Math.max(0, p.hp) + (inMech(p) ? mhpOf(p) : 0);
    const run = (atk, def) => {
      W.zs = []; W.dly = []; W.proj = []; W.cz = []; W.drones = []; const O = W.obj; O.go = -1; O.end = 1e9; O.zone.t0 = 1e9; O.zone.x = S[0]; O.zone.y = S[1]; O.sc = [0, 0]; O.drops = [];
      setup(A, atk); setup(D, def); const dist = atk.d || 7;
      const ax = S[0] + 0.5, ay = S[1] + 0.5, dx = ax + dist, dy = ay; pin(A, ax, ay); pin(D, dx, dy);
      const L0 = life(D); let t = 0, first = -1, skT = 0; const dt = 1 / 60;
      while (t < T) {
        pin(A, ax, ay); pin(D, dx, dy); A.aim = Math.atan2(D.y - A.y, D.x - A.x); A.aimPt = { x: D.x, y: D.y, z: (D.z || 0) + (inMech(D) ? 2 : 1), zb: pvpProxy(D) }; A.inp = { mx: 0, my: 0, fire: 1, use: 0 }; D.inp = { mx: 0, my: 0, fire: 0, use: 0 };
        if (atk.skill && (skT -= dt) <= 0) { skT = 0.5; doAct(A, 'nade', { x: D.x, y: D.y, z: D.z || 0 }); }
        simStep(dt); t += dt;
        if (first < 0 && life(D) < L0) first = t;
        if (D.dead || (!inMech(D) && D.ride === false && def.mech) ) { if (D.dead) break; }
      }
      return { t: D.dead ? +(t - Math.max(0, first)).toFixed(2) : null, from0: D.dead ? +t.toFixed(2) : null, dealt: Math.round(L0 - life(D)), L0 };
    };
    const C = [
      ['步枪+千臂 → 步行', { gun: 2, arm: 2 }, { gun: 0 }], ['弩+千臂 → 千臂整套', { gun: 4, arm: 2 }, { gun: 0, arm: 2 }], ['疾风技能 → 步行', { mech: 'gale', skill: 1, d: 4 }, { gun: 0 }],
      ['旋翼机+千臂 → 步行', { veh: 5, arm: 2, gun: 2 }, { gun: 0 }], ['步枪+千臂 → 坦克', { gun: 2, arm: 2 }, { veh: 6 }], ['坦克炮 → 坦克', { veh: 6 }, { veh: 6 }],
      ['疾风 → 疾风机甲', { mech: 'gale', d: 3 }, { mech: 'gale' }], ['步枪+千臂 → 铁卫机甲', { gun: 2, arm: 2 }, { mech: 'bastion' }]];
    const out = {}; for (const [n, a, d] of C) { const r = run(a, d); out[n] = r.t != null ? r.from0 : null; }
    return out;
  }, { T: 20 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v == null ? '' : v); if (!c) ok = false; };
  console.log(JSON.stringify(res));
  check('no one-shots: 千臂 rifle on foot, 千臂 crossbow on a 千臂 player, 疾风 drones, a 千臂 gyro all take ≥ 2 s (round 64: no cap, more health)', ['步枪+千臂 → 步行', '弩+千臂 → 千臂整套', '疾风技能 → 步行', '旋翼机+千臂 → 步行'].every(k => res[k] != null && res[k] >= 2), '');
  check('a tank can be beaten (by a 千臂 rifle within 8 s, by another tank within 18 s)', res['步枪+千臂 → 坦克'] != null && res['步枪+千臂 → 坦克'] <= 8 && res['坦克炮 → 坦克'] != null && res['坦克炮 → 坦克'] <= 18, '');
  check('mech against mech takes 10–16 s; 铁卫 can be beaten within 20 s', res['疾风 → 疾风机甲'] >= 10 && res['疾风 → 疾风机甲'] <= 16 && res['步枪+千臂 → 铁卫机甲'] != null && res['步枪+千臂 → 铁卫机甲'] <= 20, '');
  check('no page errors', !errs.length, errs.slice(0, 2).join(' | ')); console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  await b.close();
})();
