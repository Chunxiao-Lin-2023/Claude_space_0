// Round 58: armour pressure — the armour you own makes the nights harder (more zombies, more specials, tougher, harder hits, faster skills)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready); await p.evaluate(() => { window.zEvRoll = () => 0; }); /* (round 79) no 强化 stages here: this measures the armour pressure alone */
  await p.evaluate(() => { SET.mode = 'classic'; SET.map = 'desert'; $('soloBtn').click(); }); await p.waitForFunction(() => W && W.t > 0.5);
  await p.evaluate(() => { window.__dbg.god = false; W.zs.length = 0; W.spawnQ = []; W.phase = 'day'; W.clock = 9999; const me = W.p[ME];
    let bx = 0, by = 0, bg = 0; outer: for (let y = 20; y < MH - 20; y += 2) for (let x = 20; x < MW - 40; x += 2) { const g = gAt(x, y); let ok = true; for (let dx = -4; dx <= 12 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) { const X = x + dx, Y = y + dy; if (gAt(X, Y) !== g || !support(X, Y, g) || (W.blk[ci(X, Y, g)] && B[W.blk[ci(X, Y, g)]].top) || ttAt(X, Y) === TT.water) ok = false; } if (ok) { bx = x; by = y; bg = g; break outer; } }
    for (let dx = -4; dx <= 12; dx++) for (let dy = -4; dy <= 4; dy++) for (let l = bg; l < Math.min(ML, bg + 4); l++) W.blk[ci(bx + dx, by + dy, l)] = 0; W.ver++; W.navDirty = true;
    window.__B = [bx, by, bg]; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.z = surfZ(me.x, me.y, bg); me.ride = false; });


  const r = await p.evaluate(() => { const me = W.p[ME], out = {}; W.zs.length = 0; W.spawnQ = [];
    const G = a => { me.arm = a; W._gGt = -1; return +gearG().toFixed(2); };
    out.g = [G(0), G(1 | 2 | 8), G(7), G(511), G(7 | 8 | 16)];
    // two players: the average
    const q = mkPlayer(1, 'B'); W.p.push(q); q.arm = 0; me.arm = 511; W._gGt = -1; out.duo = +gearG().toFixed(2); W.p.pop();
    // a night's queue with and without (same seed state is not reproducible, so average several nights)
    const night = a => { me.arm = a; W._gGt = -1; let n = 0, sp = 0, el = 0, fl = 0, cnt = 0; for (let t = 0; t < 6; t++) { W.night = 7; W.phase = 'day'; const ev = []; const o = fxEvent; window.fxEvent = e => { ev.push(e); return o(e); }; startNight(); window.fxEvent = o; const Q = W.spawnQ; n += Q.length; sp += Q.filter(x => !['walker', 'crawler'].includes(x.k) && ZT[x.k] && !ZT[x.k].fly && !ZT[x.k].elite && !ZT[x.k].kaiju && x.k !== 'boss').length; el += Q.filter(x => ZT[x.k] && ZT[x.k].elite).length; fl += Q.filter(x => ZT[x.k] && ZT[x.k].fly).length; cnt = (ev.find(e => e.k === 'night') || {}).gp; W.spawnQ = []; W.phase = 'day'; } return { n: n / 6, sp: sp / 6, el: el / 6, fl: fl / 6, gp: cnt }; };
    out.n0 = night(0); out.n1 = night(511);
    out.cap = [(me.arm = 0, W._gGt = -1, BAL.zCap()), (me.arm = 511, W._gGt = -1, BAL.zCap())];
    // spawn stats
    const sp = a => { me.arm = a; W._gGt = -1; let hp = 0, v = 0; for (let i = 0; i < 40; i++) { const z = spawnZombie('walker', 0, 0, 1); hp += z.max; v += z.spd; } W.zs.length = 0; return [hp / 40, v / 40]; };
    const s0 = sp(0), s1 = sp(511); out.hp = +(s1[0] / s0[0]).toFixed(2); out.spd = +(s1[1] / s0[1]).toFixed(2);
    // hits on a walking player (no 疾光 dodge worn) and on a mech
    const hit = (a, mech) => { me.arm = a; W._gGt = -1; me.armW = [-1, -1, -1]; me.invT = 0; me.ride = !!mech; me.veh = 4; me.vehs = 254; me.mform = mech ? 1 : 0; me.mtr = 0; me.mh = []; me.mh[4] = 2400; me.hp = me.maxHp = 1000; const z = spawnZombie('walker', 0, 0, 1); const h0 = mech ? me.mh[4] : me.hp; hurtPlayer(me, 10, z); W.zs.length = 0; const d = mech ? h0 - me.mh[4] : h0 - me.hp; me.ride = false; me.mform = 0; me.hp = me.maxHp = 100; return +d.toFixed(2); };
    out.hit = [hit(0), hit(511), hit(0, 1), hit(511, 1)];
    // skill cooldowns tick faster
    const cd = a => { me.arm = a; W._gGt = -1; const z = spawnZombie('runner', 0, 0, 1); z.lgCD = 5; z.spCD = 5; z.rgCD = 5; W.phase = 'day'; zSkill(z, ZT[z.k], 0.1); const v = 5 - z.lgCD; W.zs.length = 0; return +v.toFixed(3); };
    out.cd = [cd(0), cd(511)];
    me.arm = 0; W._gGt = -1; W.night = 1; return out; });
  check('pressure: none 0 · 3 loose pieces 0.35 · one full set 0.8 · all three sets 1 · a full set + 2 pieces 0.8; two players average (0.5)', r.g.join() === '0,0.35,0.8,1,0.8' && r.duo === 0.5, JSON.stringify([r.g, r.duo]));
  check('a night at full pressure: about twice the zombies, ~2.5× the specials (twice as many, and a bigger share), +1 能力者 and more flyers; the banner says 100%', r.n1.n / r.n0.n > 1.75 && r.n1.n / r.n0.n < 2.4 && r.n1.sp / r.n0.sp > 2.2 && r.n1.el >= r.n0.el + 0.9 && r.n1.fl > r.n0.fl && r.n1.gp === 100 && !r.n0.gp, JSON.stringify([r.n0, r.n1]));
  check('more on the field at once (PC 140 → 179); zombies ×1.3 HP, ×1.1 speed', r.cap.join() === '140,179' && r.hp === 1.3 && r.spd === 1.1, JSON.stringify([r.cap, r.hp, r.spd]));
  check('zombie hits on people ×1.6; mechs unchanged; skill cooldowns run 1.5× faster', r.hit[1] / r.hit[0] > 1.55 && r.hit[1] / r.hit[0] < 1.65 && r.hit[2] === r.hit[3] && r.cd[1] / r.cd[0] > 1.45 && r.cd[1] / r.cd[0] < 1.55, JSON.stringify([r.hit, r.cd]));
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
