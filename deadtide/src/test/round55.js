// Round 55: 疾光 blinks; 蜘蛛 four legs + wall crawl; 千臂 guns mounted on the armour; full sets on a vehicle (web / chain lightning / guns keep firing)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { SET.mode = 'classic'; SET.map = 'desert'; $('soloBtn').click(); }); await p.waitForFunction(() => W && W.t > 0.5);
  await p.evaluate(() => { window.__dbg.god = false; W.zs.length = 0; W.spawnQ = []; W.phase = 'day'; W.clock = 9999; const me = W.p[ME];
    let bx = 0, by = 0, bg = 0; outer: for (let y = 20; y < MH - 20; y += 2) for (let x = 20; x < MW - 40; x += 2) { const g = gAt(x, y); let ok = true; for (let dx = -4; dx <= 12 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) { const X = x + dx, Y = y + dy; if (gAt(X, Y) !== g || !support(X, Y, g) || (W.blk[ci(X, Y, g)] && B[W.blk[ci(X, Y, g)]].top) || ttAt(X, Y) === TT.water) ok = false; } if (ok) { bx = x; by = y; bg = g; break outer; } }
    for (let dx = -4; dx <= 12; dx++) for (let dy = -4; dy <= 4; dy++) for (let l = bg; l < Math.min(ML, bg + 4); l++) W.blk[ci(bx + dx, by + dy, l)] = 0; W.ver++; W.navDirty = true;
    window.__B = [bx, by, bg]; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.z = surfZ(me.x, me.y, bg); me.ride = false; });

  const r1 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.arm = 511;
    const walk = (w, n) => { me.armW = w; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.vx = me.vy = 0; me.blT = 0; me.inp.mx = 1; me.inp.my = 0; const x0 = me.x; let jumps = 0, px = me.x; for (let i = 0; i < n; i++) { simStep(1 / 60); if (me.x - px > 0.5) jumps++; px = me.x; } me.inp.mx = 0; return [me.x - x0, jumps]; };
    const d0 = walk([-1, -1, -1], 60), d1 = walk([-1, -1, 1], 60), d2 = walk([1, 1, 1], 60); out.flash = [+(d1[0] / d0[0]).toFixed(2), d1[1], +(d2[0] / d0[0]).toFixed(2), d2[1], d0[1], +armSpd(me).toFixed(2)];
    // a wall 1.5 tiles ahead: blinking never goes through it
    for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 3; l++) W.blk[ci(bx + 2, by + dy, bg + l)] = 2; W.ver++; const dw = walk([1, 1, 1], 90); out.wall = +(me.x).toFixed(2) < bx + 2; for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 3; l++) W.blk[ci(bx + 2, by + dy, bg + l)] = 0; W.ver++;
    // spider wall crawl
    const wall = h => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < h; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 2; W.ver++; W.navDirty = true; };
    const clr = () => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 9; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 0; W.ver++; };
    const push = (n) => { me.x = bx + 2.5; me.y = by + 0.5; me.L = bg; me.jmp = null; me.inp.mx = 1; me.inp.my = 0; let mx = 0, k6 = 0, mid = -1, T = 0; for (let i = 0; i < n; i++) { simStep(1 / 60); if (me.jmp && me.jmp.k === 6) { k6 = 1; T = me.jmp.T; if (mid < 0 && me.jmp.t > me.jmp.T * 0.4) mid = +me.jz.toFixed(2); } mx = Math.max(mx, me.L - bg); } me.inp.mx = 0; return { L: mx, k6, mid, T: +T.toFixed(2) }; };
    me.armW = [-1, 0, -1]; wall(2); out.b2 = push(80); clr(); wall(3); out.b3 = push(80); clr(); me.armW = [0, 0, 0]; wall(5); out.f5 = push(160); clr();
    return out; });
  check('疾光 boots: walking blinks forward (several instant jumps a second), ≈1.4× the distance; the full set ≈1.85×; no plain speed-up from the boots', r1.flash[1] >= 1 && r1.flash[0] > 1.25 && r1.flash[0] < 1.65 && r1.flash[3] >= 2 && r1.flash[2] > 1.6 && r1.flash[2] < 2.15 && r1.flash[4] === 0, JSON.stringify(r1.flash));
  check('blinks stop at walls', r1.wall, JSON.stringify(r1.wall));
  check('蜘蛛 body: crawls up a 2-high wall in one go (not 3-high); full set: up a 5-high wall; the climb goes up the face (half-way height in between)', r1.b2.L === 2 && r1.b2.k6 && r1.b3.L === 0 && r1.f5.L === 5 && r1.f5.mid > 0.5 && r1.f5.mid < 6.5 && r1.f5.T > 1, JSON.stringify([r1.b2, r1.b3, r1.f5]));
  const r2 = await p.evaluate(async () => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.jmp = null; me.arm = 511; me.wpn = 0;
    for (const k of [1, 2, 3, 6]) { me.owned[k] = 1; me.mag[k] = magCap(k); me.ammo[k] = 200; } me.armW = [-1, 2, -1]; await new Promise(r => setTimeout(r, 300)); const m = OBJ.pl[ME], vis = () => Object.keys(m.auxM).filter(k => m.auxM[k][0].visible).sort().join();
    out.a2 = [auxList(me, 0).join(), vis()]; me.armW = [2, 2, 2]; await new Promise(r => setTimeout(r, 300)); out.a3 = [auxList(me, 0).join(), vis()]; me.wpn = 2; await new Promise(r => setTimeout(r, 300)); out.a3b = vis();
    me.armW = [-1, -1, 0]; await new Promise(r => setTimeout(r, 300)); out.hip = [m.hLegs.length, m.hLegs.every(L => L.a1.parent.visible), m.sLegs.length]; me.wpn = 0; me.armW = [-1, -1, -1];
    return out; });
  check('千臂: the frame shows exactly the guns it fires, each in its own spot (rifle + launcher; full set + sniper; switching your gun swaps them)', r2.a2[0] === '2,6' && r2.a2[1] === '2,6' && r2.a3[0] === '2,6,3' && r2.a3[1] === '2,3,6' && r2.a3b === '1,3,6', JSON.stringify(r2));
  check('蜘蛛 legs piece: two extra chitin legs at the hips (four on the ground); four on the back', r2.hip[0] === 2 && r2.hip[1] && r2.hip[2] === 4, JSON.stringify(r2.hip));
  const r3 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.arm = 511; W.zs.length = 0;
    const zb = (dx, dy) => { spawnZombie('walker', 0); const z = W.zs[W.zs.length - 1]; z.x = me.x + dx; z.y = me.y + dy; z.L = bg; z.z = surfZ(z.x, z.y, bg); z.hp = z.maxHp = 9999; z.sleep = false; return z; };
    const ride = w => { me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.armW = w; me.veh = 1; me.vehs |= 2; me.ride = true; me.vx = 0.01; me.vy = 0; me.aim = 0; me.webCD = 0; me.zapCD = 0; };
    ride([0, 0, 0]); let z = zb(4, 0); const ev = []; const o = fxEvent; window.fxEvent = e => { ev.push(e.k); return o(e); };
    for (let i = 0; i < 6; i++) simStep(1 / 60); out.web = [z.stun > 1, 9999 - z.hp]; W.zs.length = 0;
    ride([1, 1, 1]); const zs = [zb(2, 0), zb(3.5, 1), zb(4.5, -1)]; for (let i = 0; i < 6; i++) simStep(1 / 60); out.zap = zs.map(q => 9999 - q.hp > 0 ? 1 : 0).join(''); W.zs.length = 0;
    ride([2, 2, 2]); me.wpn = 0; for (const k of [1, 2, 3, 6]) { me.owned[k] = 1; me.mag[k] = magCap(k); me.ammo[k] = 200; } const m0 = [2, 6, 3].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 60; i++) simStep(1 / 60); me.inp.fire = false; out.aux = [2, 6, 3].filter((k, i) => me.mag[k] < m0[i] || me.ammo[k] < 200).length;
    ride([-1, 2, -1]); for (const k of [2, 6]) me.mag[k] = magCap(k); const m1 = [2, 6].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 40; i++) simStep(1 / 60); me.inp.fire = false; out.auxPart = [2, 6].filter((k, i) => me.mag[k] < m1[i]).length;
    window.fxEvent = o; me.ride = false; me.armW = [-1, -1, -1]; out.ev = [ev.includes('web'), ev.includes('zap')]; return out; });
  check('full sets on a vehicle: 蜘蛛 webs the zombie ahead (stuck); 疾光 chain lightning hits 3; 千臂 guns keep firing while driving (only with the full set)', r3.web[0] && r3.web[1] > 0 && r3.zap === '111' && r3.aux === 3 && r3.auxPart === 0, JSON.stringify(r3));
  for (const s of [0, 1, 2]) { await p.evaluate(s => { const me = W.p[ME]; me.armW = [s, s, s]; me.inp.mx = 0.6; }, s); await p.waitForTimeout(600); }
  await p.evaluate(() => { const me = W.p[ME]; me.armW = [0, 0, 0]; me.veh = 1; me.ride = true; me.inp.mx = 0.6; }); await p.waitForTimeout(500); await p.evaluate(() => { const me = W.p[ME]; me.ride = false; me.inp.mx = 0; });
  check('no errors (blinking, climbing, mounts, riding all drawn)', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
