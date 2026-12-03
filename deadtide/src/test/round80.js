// Round 80: what a 强化 stage gives each ground zombie, under rules every zombie keeps:
// slows only from ground zones (strongest counts, no stacking), holds ≤ 0.5 s then 3 s immune and only token holders may hold (2 / 3 at once),
// knocking riders off unarmoured vehicles (4 s protection), short-lived walls, poison / fire / bleed (cap 6 / s), and a capped heal on kills.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = []; const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => {
    window.__dbg.skipDraw = true;
    window.R80 = {
      arena(seed) { NETROLE = 'solo'; startGame(8080, ['甲'], 'normal', 0, 'siege', 'city'); STATE.paused = true; W.phase = 'night'; W.night = 10; W.zs = []; W.goo = []; W.proj = [];
        const P = W.p[0]; let best = null;
        for (let y = 20; y < MH - 20 && !best; y += 3) for (let x = 20; x < MW - 20 && !best; x += 3) { const L = gAt(x, y); let okc = true; for (let dy = -8; dy <= 8 && okc; dy++) for (let dx = -8; dx <= 8 && okc; dx++) if (gAt(x + dx, y + dy) !== L || !standable(x + dx, y + dy, L, 'p') || W.blk[ci(x + dx, y + dy, L)] || (L + 1 < ML && W.slab[ci(x + dx, y + dy, L + 1)])) okc = false; if (okc) best = [x, y, L]; }
        P.x = best[0] + 0.5; P.y = best[1] + 0.5; P.L = best[2]; P.z = surfZ(P.x, P.y, P.L); P.inp = { mx: 0, my: 0, fire: 0 }; P.ride = false; P.hp = P.maxHp; P.invT = 0; P.dead = P.down = false; P.vx = P.vy = P.kbx = P.kby = 0; return P; },
      z(k, ev, dx, dy) { const P = W.p[0], z = spawnZombie(k, 0); z.x = P.x + dx; z.y = P.y + dy; z.L = P.L; z.z = surfZ(z.x, z.y, z.L); z.evB = ev; zEvSet(z, ev); z.ev = ev; z.cd = 0; z.scd = 0; z.scd2 = 0; z.lgCD = 99; z.spCD = 99; z.rgCD = 99; z.chgCD = 99; z.slamCD = 99; return z; },
      step(n) { for (let k = 0; k < n; k++) simStep(1 / 60); },
    };
  });
  // 1. ground zones: no stacking, no slow put straight on a person
  const zn = await p.evaluate(() => { const P = R80.arena(); const out = {};
    const run = () => { P.inp = { mx: 1, my: 0, fire: 0 }; const x0 = P.x; R80.step(30); const v = (P.x - x0) * 2; P.x -= (P.x - x0); P.inp = { mx: 0, my: 0, fire: 0 }; R80.step(10); return +v.toFixed(2); };
    out.free = run(); zoneAdd(P.x + 1, P.y, P.z, 1, 4, 20); out.slime = run(); zoneAdd(P.x + 1, P.y, P.z, 0, 4, 20); out.both = run(); out.mul = zoneMul(P);
    W.goo = []; W.proj.push({ k: 'goo', x: P.x, y: P.y, z: P.z + 0.5, vx: 0, vy: 0, vz: -1 }); R80.step(5); out.gooT = P.gooT || 0; out.puddle = W.goo.length; W.goo = []; out.after = run();
    return out; });
  check('ground zones: a slime trail ×0.7, goo ×0.5, both at once still ×0.5 (no stacking)', Math.abs(zn.slime / zn.free - 0.7) < 0.06 && Math.abs(zn.both / zn.free - 0.5) < 0.06 && zn.mul === 0.5, JSON.stringify(zn));
  check('a jelly glob hitting you puts no slow on you, only a puddle on the ground', !zn.gooT && zn.puddle === 1 && Math.abs(zn.after / zn.free - 1) < 0.05, JSON.stringify(zn));
  // 2. damage over time
  const dt = await p.evaluate(() => { const P = R80.arena(); const out = {}; DBG.god = 0;
    const z = R80.z('walker', 1, 0.6, 0); z.wu = 1; R80.step(2); out.psn = P.dot && P.dot[0] > W.t; z.hp = 0; W.zs = [];
    P.hp = 100; P.dot = null; dotClear(P); dotAdd(P, 0, 3); R80.step(240); out.dps1 = +(100 - P.hp).toFixed(1);
    P.hp = 100; dotAdd(P, 0, 3); dotAdd(P, 1, 3); dotAdd(P, 2, 3); R80.step(240); out.dpsAll = +(100 - P.hp).toFixed(1);
    P.hp = 100; dotAdd(P, 1, 3); P.meds = 3; P.medT = 0.01; R80.step(2); out.cleared = !P.dot; out.k = W.D.dmg;
    P._psN = 4; P._psT = W.t + 4; out.kslow = zkSlowP(P); P.hp = 100; R80.step(300); out.kps = +(100 - P.hp).toFixed(1); P._psT = 0;
    return out; });
  check('a walker I bite poisons; poison 3 / s (9 over 3 s); all three at once capped at 6 / s (18); a medkit clears it', dt.psn && Math.abs(dt.dps1 - 9 * dt.k) < 0.8 && Math.abs(dt.dpsAll - 18 * dt.k) < 1 && dt.cleared, JSON.stringify(dt));
  check('the king\'s 尸毒 no longer slows: 4 stacks tick 6 / s (24 over 4 s)', dt.kslow === 1 && Math.abs(dt.kps - 24 * dt.k) < 1.5, JSON.stringify(dt));
  // 3. holds: tokens, length, immunity
  const cc = await p.evaluate(() => { const P = R80.arena(); const out = {};
    for (let k = 0; k < 6; k++) R80.z('walker', 2, 2 + k * 0.6, 3);
    W.tokT = 0; stgTok(0.01); out.tok1 = W.zs.filter(z => z.tok).length;
    for (let k = 0; k < 6; k++) R80.z('crawler', 2, -2 - k * 0.6, 3);
    W.tokT = 0; stgTok(0.01); out.tok1b = W.zs.filter(z => z.tok).length;
    W.p[1] = Object.assign({}, W.p[0], { i: 1, gone: false, dead: false }); W.tokT = 0; stgTok(0.01); out.tok2 = W.zs.filter(z => z.tok).length; W.p.length = 1;
    P.ccImm = 0; P._grabT = 0; out.r1 = ccTry(P, 2, null); out.t1 = +(P._grabT - W.t).toFixed(2); out.r2 = ccTry(P, 0.4, null);
    W.zs = []; R80.z('walker', 0, 3, 0); W.t += 4; P.ccImm = 0; P._grabT = 0; ccTry(P, 0.4, null); out.tFew = +(P._grabT - W.t).toFixed(2);
    return out; });
  check('only 2 zombies may hold at once (3 with two survivors)', cc.tok1 === 2 && cc.tok1b === 2 && cc.tok2 === 3, JSON.stringify(cc));
  check('a hold lasts at most 0.5 s, then 3 s immune; with ≤ 4 zombies near it is ×1.5', cc.r1 && cc.t1 === 0.5 && !cc.r2 && cc.tFew === 0.6, JSON.stringify(cc));
  // 4. surrounded by 强化 III holders + biters for 30 s: how long are you held? (measurement)
  const sur = await p.evaluate(() => { const P = R80.arena(8181); DBG.god = 1; const kinds = ['walker', 'crawler', 'walker', 'crawler', 'brute', 'screamer', 'walker', 'walker', 'crawler', 'runner', 'dog', 'walker'];
    kinds.forEach((k, n) => { const a = n / kinds.length * 6.283; R80.z(k, 3, Math.cos(a) * 3, Math.sin(a) * 3).scd = Math.random() * 2; });
    let held = 0, N = 60 * 30, holds0 = W.ccN || 0, mov = 0; const x0 = P.x;
    for (let k = 0; k < N; k++) { if (P._grabT > W.t) held++; P.inp = { mx: Math.sin(k / 50), my: Math.cos(k / 70), fire: 0 }; const ox = P.x, oy = P.y; simStep(1 / 60); mov += Math.hypot(P.x - ox, P.y - oy); for (const z of W.zs) if (Math.hypot(z.x - P.x, z.y - P.y) > 8) { z.x = P.x + (z.x - P.x) * 0.5; z.y = P.y + (z.y - P.y) * 0.5; } }
    DBG.god = 0; return { heldPct: +(held / N * 100).toFixed(1), holds: (W.ccN || 0) - holds0, tok: W.zs.filter(z => z.tok).length, moved: +mov.toFixed(1), n: W.zs.length }; });
  console.log('MEASURE surrounded 30 s:', JSON.stringify(sur));
  check('surrounded by 12 强化 III for 30 s: held under 15% of the time, still moving', sur.heldPct < 15 && sur.holds >= 1 && sur.moved > 30, JSON.stringify(sur));
  // 5. skills one by one
  const sk = await p.evaluate(() => { const out = {}; let P;
    // walker II hug (with a token): a hold; without: a shove
    P = R80.arena(); let z = R80.z('walker', 2, 1.0, 0); z.tok = 1; R80.step(1); out.hugStart = z.tk; R80.step(40); out.hugHeld = P._grabT > W.t - 0.1 || P.ccImm > W.t;
    // runner II on a motorbike: rams it over; again within 4 s: no
    P = R80.arena(); P.vehs = 255; P.veh = 2; P.ride = true; P.mform = 0; z = R80.z('runner', 2, 1.5, 0); z.spr = 1; R80.step(20); out.ram = { ride: P.ride, offs: W.offN }; P.ride = true; z._ram = 0; z.spr = 1; z.x = P.x + 0.8; R80.step(10); out.ram.again = P.ride;
    // every vehicle can be knocked over, the heavier ones take more (bike 1, cargo 2, armoured car 3; a heavy hit is 2)
    const tier = (veh, hits) => { const P = R80.arena(); P.vehs = 255; P.veh = veh; P.ride = true; P.mform = 0; P._offT = -99; P._offP = 0; const r = []; for (const h of hits) { zOff(P, null, h); r.push(P.ride ? 1 : 0); } return r.join(''); };
    out.tier = { bike: tier(1, [1]), cargo: tier(3, [1, 1]), cargoH: tier(3, [2]), armor: tier(4, [1, 1, 1]), armorH: tier(4, [2, 1]), tank: tier(6, [2]) };
    { const P = R80.arena(); P.vehs = 255; P.veh = 4; P.ride = true; P.mform = 0; P._offT = -99; zOff(P, null, 1); W.t += 3.5; zOff(P, null, 1); zOff(P, null, 1); out.tier.decay = P.ride; }
    // dog III howls up two more
    P = R80.arena(); z = R80.z('dog', 3, 3, 0); R80.step(60); out.dogs = W.zs.filter(q => q.k === 'dog').length;
    // armored III plants a 3-cell wall; zombies walk through it, people don't
    P = R80.arena(); z = R80.z('armored', 3, 6, 0); P.vx = P.vy = 0; R80.step(70); out.wall = (W.tw || []).filter(q => q.id === 61).length; const wc = (W.tw || [])[0]; out.wallZ = wc ? solidFor(W.blk[wc.i], 'z') : null; out.wallP = wc ? solidFor(W.blk[wc.i], 'p') : null; R80.step(60 * 11); out.wallGone = (W.tw || []).length;
    // brute III slam: a ring of bone walls with gaps you can get out through
    P = R80.arena(); z = R80.z('brute', 3, 1.4, 0); z.slamCD = 0; z.tok = 0; z.scd = 99; R80.step(80); const ring = (W.tw || []).filter(q => q.id === 60);
    const sx = Math.floor(P.x), sy = Math.floor(P.y), seen = new Set([sx + ',' + sy]), Q = [[sx, sy]]; let out_ = false; while (Q.length) { const [x, y] = Q.shift(); if (Math.hypot(x - z.x, y - z.y) > 5.5) { out_ = true; break; } for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay, k = nx + ',' + ny; if (seen.has(k) || !standable(nx, ny, P.L, 'p')) continue; seen.add(k); Q.push([nx, ny]); } }
    out.ring = { n: ring.length, escape: out_ };
    // crawler III burrows and comes up under you
    P = R80.arena(); z = R80.z('crawler', 3, 7, 0); z.tok = 0; z.scd = 99; R80.step(40); out.dig = { hidden: !!z.hidden, bur: z.bur }; const h0 = P.hp; R80.step(60 * 4); out.dig.hit = h0 - P.hp; out.dig.near = +Math.hypot(z.x - P.x, z.y - P.y).toFixed(1); out.dig.up = !z.hidden;
    // bloater III swells and rushes: a fire patch, and it's dead
    P = R80.arena(); z = R80.z('bloater', 3, 5, 0); R80.step(60 * 3); out.swell = { dead: z.hp <= 0, fire: W.goo.filter(q => q.k === 4).length, gas: W.goo.filter(q => q.k === 3).length };
    // screamer III: a fan, then a blast (token: a hold)
    P = R80.arena(); z = R80.z('screamer', 3, 4, 0); z.tok = 1; R80.step(30); out.sonic = { tk: z.tk }; R80.step(30); out.sonic.held = P.ccImm > W.t;
    // spitter II: three acid pools in a line
    P = R80.arena(); z = R80.z('spitter', 2, 6, 0); z.spitT = 0; R80.step(80); out.spit = W.goo.filter(q => q.k === 2).length;
    // boss II: a boulder, a lump of bone rubble where it lands
    P = R80.arena(); z = R80.z('boss', 2, 8, 0); z.scd2 = 99; R80.step(60 * 2.2); out.rock = (W.tw || []).filter(q => q.id === 60).length;
    return out; });
  check('walker II: arms up (a wind-up), then a hold with a token', sk.hugStart === 1 && sk.hugHeld, JSON.stringify(sk));
  check('runner II rams a motorbike rider off; not again within 4 s', sk.ram.ride === false && sk.ram.offs >= 1 && sk.ram.again === true, JSON.stringify(sk.ram));
  check('every vehicle can be knocked over: bike at once, cargo by 2 light / 1 heavy, armoured car by 3 points (heavy 2), tank not by one heavy; points fade after 3 s', sk.tier.bike === '0' && sk.tier.cargo === '10' && sk.tier.cargoH === '0' && sk.tier.armor === '110' && sk.tier.armorH === '10' && sk.tier.tank === '1' && sk.tier.decay === true, JSON.stringify(sk.tier));
  check('dog III howls up two more dogs', sk.dogs === 3, sk.dogs);
  check('armored III: a 5-cell shield wall bent round you; people can\'t pass, zombies can; gone after 10 s', sk.wall >= 4 && sk.wallZ === false && sk.wallP === true && sk.wallGone === 0, JSON.stringify(sk));
  check('brute III: a ring of bone walls (two one-cell gaps) with a way out', sk.ring.n >= 12 && sk.ring.escape, JSON.stringify(sk.ring));
  check('crawler III burrows (hidden) and comes up by you', sk.dig.hidden && sk.dig.bur && sk.dig.up && sk.dig.near < 2 && sk.dig.hit > 0, JSON.stringify(sk.dig));
  check('bloater III swells, rushes and bursts: a fire patch (and its poison cloud, II)', sk.swell.dead && sk.swell.fire === 1 && sk.swell.gas === 1, JSON.stringify(sk.swell));
  check('screamer III: a wind-up, then the blast holds (token)', sk.sonic.tk === 3 && sk.sonic.held, JSON.stringify(sk.sonic));
  check('spitter II: three acid pools in a line', sk.spit === 3, sk.spit);
  check('巨尸 II: a boulder leaves a 3-cell lump of rubble', sk.rock >= 2, sk.rock);
  // 6. lifesteal: capped; never outruns being bitten
  const ls = await p.evaluate(() => { const P = R80.arena(); const out = {};
    P.hp = 50; let z = R80.z('walker', 0, 3, 0); hurtZombie(z, 1e6, P); out.one = +(P.hp - 50).toFixed(1); z = R80.z('brute', 0, 3, 0); hurtZombie(z, 1e6, P); out.brute = +(P.hp - 52).toFixed(1);
    for (let k = 0; k < 10; k++) hurtZombie(R80.z('walker', 0, 3, 0), 1e6, P); out.cap = +(P.hp - 50).toFixed(1); W.t += 10.5; P.hp = 50; hurtZombie(R80.z('walker', 0, 3, 0), 1e6, P); out.after = +(P.hp - 50).toFixed(1);
    // a fight: three biting walkers I while you kill a walker every 0.5 s for 20 s
    P.hp = 100; W.zs = []; P.lsT = -99; const bit = []; for (let k = 0; k < 3; k++) { const q = R80.z('walker', 1, 0.5 * Math.cos(k * 2), 0.5 * Math.sin(k * 2)); q.hp = q.max = 1e9; bit.push(q); }
    let healed = 0, lost = 0, last = P.hp; for (let f = 0; f < 60 * 20; f++) { if (f % 30 === 0) { const q = R80.z('walker', 0, 4, 4); const h = P.hp; hurtZombie(q, 1e6, P); healed += P.hp - h; } const h2 = P.hp; simStep(1 / 60); if (P.hp < h2) lost += h2 - P.hp; if (P.down) { P.down = false; P.hp = 100; } for (const q of bit) { q.x = P.x + 0.5; q.y = P.y; } }
    out.fight = { healed: +healed.toFixed(0), lost: +lost.toFixed(0) };
    W.vs = 'zk'; P.hp = 50; P.lsT = -99; hurtZombie(R80.z('walker', 0, 3, 0), 1e6, P); out.vs = +(P.hp - 50).toFixed(1); W.vs = null;
    return out; });
  console.log('MEASURE lifesteal fight 20 s:', JSON.stringify(ls.fight));
  check('kills heal: small +2, brute +8; at most 15 per 10 s; then again', ls.one === 2 && ls.brute === 8 && ls.cap === 15 && ls.after === 2, JSON.stringify(ls));
  check('healing never outruns being bitten (3 walkers biting, a kill every 0.5 s)', ls.fight.healed < ls.fight.lost * 0.4, JSON.stringify(ls.fight));
  check('versus modes: half', ls.vs === 1, ls.vs);
  // 7. the network carries the wind-up, the ring, the burrow, the zone kind
  const nt = await p.evaluate(() => { const P = R80.arena(); const z = R80.z('walker', 2, 3, 0); z.tk = 5; z.tok = 1; z.bur = 1; zoneAdd(P.x, P.y, P.z, 3, 2, 5); const s = makeSnap(); const zs = s.z, b = zs[8]; return { tk: (b >> 21) & 7, tok: (b >> 24) & 1, bur: (b >> 25) & 1, ev: (b >> 18) & 3, gk: s.go[0][5] }; });
  check('snapshot: wind-up, hold ring, burrow, stage, zone kind', nt.tk === 5 && nt.tok === 1 && nt.bur === 1 && nt.ev === 2 && nt.gk === 3, JSON.stringify(nt));
  // 8. drawn without errors (a frame with everything on screen)
  await p.evaluate(() => { const P = R80.arena(); window.__dbg.skipDraw = false; for (const k of ['walker', 'crawler', 'runner', 'spitter', 'bloater', 'screamer', 'armored', 'brute', 'boss', 'climber']) for (let e = 1; e <= 3; e++) { const z = R80.z(k, e, (e - 2) * 2, ['walker', 'crawler', 'runner', 'spitter', 'bloater', 'screamer', 'armored', 'brute', 'boss', 'climber'].indexOf(k) - 5); z.tk = e === 3 ? 4 : e; z.tok = e === 2 ? 1 : 0; }
    zoneAdd(P.x + 2, P.y, P.z, 2, 1, 5); zoneAdd(P.x - 2, P.y, P.z, 3, 2, 5); zoneAdd(P.x, P.y + 2, P.z, 4, 1.5, 5); tWall([[Math.floor(P.x) + 3, Math.floor(P.y) + 3, P.L]], 60, 5); tWall([[Math.floor(P.x) - 3, Math.floor(P.y) + 3, P.L]], 61, 5); dotAdd(P, 1, 3); P._grabT = W.t + 1;
    STATE.paused = false; });
  await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/r80.png' });
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
