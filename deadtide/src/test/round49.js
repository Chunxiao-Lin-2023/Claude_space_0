// Round 49: ground vehicles roll over rocks / fences / rubble / bins / scrap / logs (a jolt + 80 % speed while on it) and glance round tree trunks instead of getting stuck
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5);
  const r = await p.evaluate(() => { window.requestAnimationFrame = () => 0; const me = W.p[ME], out = {}; W.zs.length = 0;
    let bx = 0, by = 0; outer: for (let y = 20; y < MH - 20; y++) for (let x = 20; x < MW - 30; x++) { let ok = true; for (let dx = -2; dx <= 14 && ok; dx++) for (let dy = -3; dy <= 3 && ok; dy++) { if (W.blk[ci(x + dx, y + dy, 0)] || !support(x + dx, y + dy, 0) || W.blk[ci(x + dx, y + dy, 1)] || skyTop(x + dx, y + dy)) ok = false; } if (ok) { bx = x; by = y; break outer; } }
    const clear = () => { for (let dx = -1; dx <= 13; dx++) for (let dy = -2; dy <= 2; dy++) W.blk[ci(bx + dx, by + dy, 0)] = 0; };
    const drive = (v, setup, off = 0, ang = 0) => { clear(); setup(); me.ride = true; me.veh = v; me.mform = 0; me.vehs |= 1 << v; me.L = 0; me.x = bx + 0.5; me.y = by + 0.5 + off; me.vx = me.vy = 0; me.kbx = me.kby = 0; me.jmp = null; me.dash = null; me.fuel = 60; me.bumpT = 0; me.jz = 0;
      me.inp.mx = Math.cos(ang); me.inp.my = Math.sin(ang); let t = 0, pass = null, maxJz = 0, slowSeen = 0, jmp = false;
      for (let i = 0; i < 200; i++) { stepMove(me, 1 / 60); t += 1 / 60; maxJz = Math.max(maxJz, me.jz || 0); if (me.bumpT > 0) slowSeen = 1; if (me.jmp) jmp = true; if (pass == null && me.x > bx + 8.5) pass = t; }
      me.inp.mx = me.inp.my = 0; return { pass, maxJz, slowSeen, jmp, endJz: me.jz, y: me.y - by }; };
    const base = {}, clut = {}, trees = {};
    for (const v of [1, 2, 3, 4, 6]) { base[v] = drive(v, () => 0).pass;
      for (const bk of [21, 27, 29, 32, 39, 40]) { const d = drive(v, () => { W.blk[ci(bx + 5, by, 0)] = bk; W.blk[ci(bx + 6, by, 0)] = bk; }); clut[VEH[v].k + ' ' + B[bk].key] = d; }
      trees[VEH[v].k] = [drive(v, () => { W.blk[ci(bx + 5, by, 0)] = 22; }), drive(v, () => { W.blk[ci(bx + 5, by, 0)] = 22; }, 0.2), drive(v, () => { W.blk[ci(bx + 5, by, 0)] = 22; }, -0.15),
        drive(v, () => { for (const [x, y] of [[4, -1], [5, 0], [6, 1], [7, 0], [5, 2], [7, -2]]) W.blk[ci(bx + x, by + y, 0)] = 22; }, 0, 0.08)]; }
    out.clutterSlow = Object.entries(clut).map(([k, d]) => { const v = [1, 2, 3, 4, 6].find(v => k.startsWith(VEH[v].k + ' ')); return d.pass == null ? k + ':STUCK' : d.pass > base[v] * 1.15 ? k + ':' + (d.pass / base[v]).toFixed(2) : null; }).filter(Boolean);
    out.jolt = Object.values(clut).every(d => d.maxJz > 0.15 && d.slowSeen && !d.jmp && d.endJz === 0);
    out.trees = Object.entries(trees).map(([k, a]) => a.map((d, i) => d.pass == null ? k + i + ':STUCK' : d.pass > base[[1, 2, 3, 4, 6].find(v => VEH[v].k === k)] * (i === 3 ? 1.2 : 1.08) ? k + i + ':' + d.pass.toFixed(2) : null)).flat().filter(Boolean);
    // walls, terrace edges and water still stop a vehicle; on foot a rock is still a rock
    const wall = drive(4, () => { for (let dy = -2; dy <= 2; dy++) { W.blk[ci(bx + 5, by + dy, 0)] = 24; W.blk[ci(bx + 5, by + dy, 1)] = 24; } }); for (let dy = -2; dy <= 2; dy++) W.blk[ci(bx + 5, by + dy, 1)] = 0; /* two high: can't be vaulted */ out.wallStops = wall.pass == null; out.wallD = JSON.stringify(wall);
    out.footSolid = solidFor(21, 'p') && !solidFor(21, 'v') && solidFor(24, 'v') && solidFor(25, 'v');
    // getting off on top of a rock: stepped off straight away, no "stuck in a wall" message
    clear(); W.blk[ci(bx + 3, by, 0)] = 21; me.ride = true; me.veh = 2; me.x = bx + 3.5; me.y = by + 0.5; me.L = 0; me.vx = me.vy = 0; const toasts = []; const t0 = window.toast; window.toast = (m, c) => { toasts.push(m); return t0(m, c); };
    me.ride = false; stepMove(me, 1 / 60); window.toast = t0; out.offRock = [Math.floor(me.x) !== bx + 3 || Math.floor(me.y) !== by, toasts.some(m => /卡进墙/.test(m)), me.bumpT || 0, me.jz || 0];
    // a teammate rolling over a rock: drawn lifted on your screen too
    const q = mkPlayer(1, 'B'); q.ride = true; q.veh = 2; q.vehs = 4; q.x = bx + 3.5; q.y = by + 0.5; q.L = 0; q.rjz = 0; for (let i = 0; i < 8; i++) { q.rjz = q.jz || 0; vehJoltVis(q, 1 / 60); } out.mateLift = q.rjz;
    // the mech form still crushes as before (not rolled over)
    out.mechNotV = (() => { me.ride = true; me.veh = 2; me.mform = 1; const g = groundVeh(me); me.mform = 0; return !g; })();
    return out; });
  check('every ground vehicle (bike, moto, cargo, armour, tank) rolls over two rocks / fences / rubble / bins / scrap / logs within 15 % of a clear run, never stuck', r.clutterSlow.length === 0, JSON.stringify(r.clutterSlow));
  check('rolling over: the body rides up (jz > 0.15), 80 % speed while on it, no vault jump, back to 0 after', r.jolt);
  check('tree trunks: head-on, off-centre either side, and a scatter of six trunks — nobody stuck, at most 8 % (scatter 20 %) slower', r.trees.length === 0, JSON.stringify(r.trees));
  check('building walls still stop a vehicle; rocks are still solid on foot; cars / ruins solid for vehicles', r.wallStops && r.footSolid, r.wallD + ' ' + r.footSolid);
  check('getting off on a rock: stepped off at once, no "卡进墙里" message, no jolt left', r.offRock[0] && !r.offRock[1] && r.offRock[2] === 0 && r.offRock[3] === 0, JSON.stringify(r.offRock));
  check('a teammate on a rock is drawn lifted', r.mateLift > 0.15, r.mateLift);
  check('the mech form is not a ground vehicle (it still flattens clutter as before)', r.mechNotV);
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
