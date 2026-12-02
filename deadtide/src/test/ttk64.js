// Round 64 (from ttk63): time-to-kill matrix (no damage cap; more health and damage reduction) for 废城决斗 — every attacker (guns, guns + 千臂, vehicles, mechs' attack and skill) against every kind of defender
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
    const setup = (p, c) => { p.dead = false; p.down = false; p.ride = false; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.armW = [-1, -1, -1]; p.jmp = null; p.dash = null; p.owned = WPN.map(() => 1); p.ammo = WPN.map((w) => w.mag * 20); p.vehs = VMASK; p.arm = 511; W.obj.mc = [1, 1]; duelKit(p, false); p.invT = 0; p.hitAt = -99; p.burnT = 0; p.kbx = p.kby = 0; p.mh = []; p.bat = BAL.mechBat; p.reloadT = 0; p.alt = 0;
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
    const atks = [
      ...WPN.map((w, k) => ({ n: w.name, gun: k, d: w.range && w.range < 8 ? 3.5 : 7 })),
      ...WPN.map((w, k) => ({ n: w.name + '+千臂', gun: k, arm: 2, d: w.range && w.range < 8 ? 3.5 : 7 })),
      { n: '旋翼机机枪', veh: 5 }, { n: '旋翼机+千臂', veh: 5, arm: 2, gun: 2 }, { n: '摩托+千臂步枪', veh: 2, arm: 2, gun: 2 }, { n: '战斗机+千臂', veh: 7, arm: 2, gun: 2 }, { n: '坦克炮', veh: 6 }, { n: '战斗机机炮', veh: 7 }, { n: '战斗机导弹', veh: 7, skill: 1 },
      ...Object.keys(mechV).map(m => ({ n: '机甲 ' + MECHS[mechV[m]].name, mech: m, d: 3 })),
      ...Object.keys(mechV).map(m => ({ n: '机甲 ' + MECHS[mechV[m]].name + ' 技能', mech: m, skill: 1, d: 4 })),
    ];
    const defs = [{ n: '步行', gun: 0 }, { n: '疾光整套', gun: 0, arm: 1 }, { n: '蜘蛛整套', gun: 0, arm: 0 }, { n: '千臂整套', gun: 0, arm: 2 }, { n: '旋翼机', veh: 5 }, { n: '装甲车', veh: 4 }, { n: '坦克', veh: 6 }, { n: '疾风机甲', mech: 'gale' }, { n: '雷霆机甲', mech: 'thunder' }, { n: '铁卫机甲', mech: 'bastion' }];
    const out = []; for (const a of atks) { const row = { a: a.n }; for (const d of defs) { const r = run(a, d); row[d.n] = r.t != null ? r.from0 : '×' + r.dealt; } out.push(row); }
    return out;
  }, { T: +(process.env.T || 10) });
  const cols = Object.keys(res[0]); console.log(cols.join('\t')); for (const r of res) console.log(cols.map(c => r[c]).join('\t'));
  console.log('errors:', errs.slice(0, 3).join(' | ')); await b.close();
})();
