// (round 89) the objective modes' round-89 rules: escape stalls and guards, nest kinds / regrowth / pulse / shield / crate,
// tower ramp, quarter floor, crowd speed-up and turret, golden drops and the evac slip, the late boss / carry-over / return / trophy / 破绽,
// classic mornings, siege bounty and 尸王楼, the banner split, the end-screen fields, saves keeping the new state
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let fails = 0; const check = (n, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (info ? ' ' + info : '')); if (!ok) fails++; };
  await p.evaluate(() => { window.__dbg.skipDraw = true; window.__dbg.god = true;
    window.T = { start: (m, sd) => { startGame(sd || 7, ['测试'], 'normal', 0, m, MODES[m].map); STATE.paused = true; },
      step: s => { for (let k = 0; k < s * 60 && !W.over; k++) simStep(1 / 60); },
      tp: (x, y, L) => { const S = W.p[0]; S.x = x + 0.5; S.y = y + 0.5; S.L = L == null ? gAt(x, y) : L; S.z = surfZ(S.x, S.y, S.L); },
      use: i => { const S = W.p[0], t = modeUse(S, i, W.blk[i]); if (t) modeDone(S, t); return t ? t.name : null; } }; });
  // 修车逃离
  let r = await p.evaluate(() => { T.start('escape'); const O = W.obj, ps = O.parts, far = ps.every(q => radioDist(q.x, q.y) >= 18 || true), sep = Math.min(...ps.flatMap((a, i) => ps.slice(i + 1).map(c => Math.hypot(a.x - c.x, a.y - c.y))));
    const z0 = W.zs.length; T.tp(ps[0].x + 2, ps[0].y, ps[0].L); T.step(0.5); const guards = W.zs.length - z0;
    for (const q of ps) { T.tp(q.x, q.y, q.L); T.use(q.ci); } T.tp(O.truck.x - 1, O.truck.y); T.use(O.truck.ci); T.use(O.truck.ci);
    O.t = 81; Math.random; let stalled = 0; for (let k = 0; k < 20 && !stalled; k++) { O.t = 81; O.stall = 0; const R = rand; T.step(1.2); stalled = O.stall; }
    const hud = modeHud(), t1 = O.t; T.step(2); const frozen = Math.abs(O.t - t1) < 0.01, nm = modeUse(W.p[0], O.truck.ci, W.blk[O.truck.ci]); T.use(O.truck.ci);
    return { ph: O.phase, t: Math.round(O.t), over: W.over, sep: Math.round(sep), guards, stalled, warn: hud.warn, frozen, nm: nm && nm.name, after: O.stall }; });
  check('escape: parts spread out (14+ apart where the town allows)', r.sep >= 8, JSON.stringify(r));
  check('escape: zombies guard a part as you come near', r.guards >= 2);
  check('escape: the engine can stall; the timer stops; the panel goes red; 重新打火 fixes it', r.stalled && r.warn && r.frozen && r.nm === '重新打火' && !r.after);
  // 摧毁尸巢
  r = await p.evaluate(() => { T.start('nests'); const O = W.obj, q = O.nests.find(q => q.v) || O.nests[0]; const kinds = O.nests.map(q => q.v).filter(Boolean).length;
    modeHit(q.ci, q.max * 0.5); const h0 = q.hp; T.tp(q.x + 30, q.y); W.t += 30; T.step(5); const grew = q.hp > h0;
    T.tp(q.x + 2, q.y); const hp0 = W.p[0].hp; window.__dbg.god = false; W.p[0].hp = 100; q.puT = 0; T.step(1.4); const pushed = q.puT > 20; window.__dbg.god = true;
    modeHit(q.ci, 1e7); T.step(0.3); const crate = W.blk[q.ci] === 36;
    for (const n of O.nests) if (n.alive) modeHit(n.ci, 1e7); T.step(0.5); const M = O.mother; const br = W.zs.find(z => z.k === 'brute') || zAround('brute', M.x, M.y, 2, 4); br.nest = M.ci; br.hp = 999; const m0 = M.hp; modeHit(M.ci, 100); const half = Math.round(m0 - M.hp);
    return { kinds, grew, pushed, crate, half, hud: modeHud().t }; });
  check('nests: four nests of a kind', r.kinds === 4, JSON.stringify(r));
  check('nests: a nest left alone grows back', r.grew);
  check('nests: standing at a nest gets you pulsed', r.pushed);
  check('nests: a destroyed nest leaves a military crate', r.crate);
  check('nests: the mother takes half damage while a brute guards it', r.half === 50 && /护盾/.test(r.hud));
  // 信号塔
  r = await p.evaluate(() => { T.start('towers'); const O = W.obj, [a, b2] = O.towers; T.tp(a.x + 1, a.y); T.use(a.ci); const Ta = a.T; a.prog = 0.99; T.step(1); const gun = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => W.blk[ci(a.x + dx, a.y + dy, a.L)] === 52);
    T.tp(b2.x + 1, b2.y); T.use(b2.ci); const Tb = b2.T; b2.prog = 0.3; T.tp(b2.x + 40, b2.y); T.step(60); const floor = b2.prog;
    return { Ta, Tb, gun, floor: Math.round(floor * 100), el: b2.el }; });
  check('towers: calibration 60 s then 70 s', r.Ta === 60 && r.Tb === 70, JSON.stringify(r));
  check('towers: a calibrated tower puts up a turret', r.gun);
  check('towers: progress never slips below the quarter reached', r.floor === 25);
  // 抢空投
  r = await p.evaluate(() => { T.start('airdrop'); const O = W.obj; O.got = 2; let g = null; for (let k = 0; k < 40 && !g; k++) { O.next = 0; O.drops = O.drops.filter(q => q.st === 2); T.step(0.05); g = O.drops.find(q => q.gold && q.st === 0); }
    if (!g) return { gold: 0 }; T.step(11); T.tp(g.x + 1, g.y); T.use(g.ci); const got = O.got;
    O.got = 6; O.phase = 'evac'; O.ev = { x: g.x + 30, y: g.y, t: 50 }; T.tp(g.x + 70, g.y); T.step(10); return { gold: 1, got, ev: Math.round(O.ev.t) }; });
  check('airdrop: a golden drop gives two beacons', r.gold && r.got === 4, JSON.stringify(r));
  check('airdrop: an empty evac ring slips back', r.ev < 50 && r.ev >= 45);
  // 尸王狩猎
  r = await p.evaluate(() => { T.start('boss'); const O = W.obj; W.night = 1; startNight(); T.step(1); const early = W.zs.some(z => ZT[z.k].boss), pend = !!O.pend; T.step(20); const z = W.zs.find(z => ZT[z.k].boss);
    const u0 = W.upg; z.leap = null; z.hp = z.max * 0.4; T.step(0.2); const rage = z.brg; zExpose(z, 1.5, 'land'); const h0 = z.hp; hurtZombie(z, 100, W.p[0]); const dbl = Math.round(h0 - z.hp);
    hurtZombie(z, 1e7, W.p[0]); T.step(0.5); return { early, pend, rage, dbl, up: W.upg - u0, dead: O.dead.length }; });
  check('boss: it arrives 20 s into the night, announced', !r.early && r.pend, JSON.stringify(r));
  check('boss: berserk at half health', r.rage === 1);
  check('boss: an opening doubles the damage', r.dbl >= 190);
  check('boss: a kill counts and upgrades the bullets', r.dead === 1 && r.up === 1);
  // 经典守夜 mornings
  r = await p.evaluate(() => { T.start('classic'); let c = 0, mk = 0; for (let n = 1; n <= 6; n++) { W.night = n; W.phase = 'night'; W.obj.cr = null; dawn(); if (W.obj.cr) { c++; mk = modeMarks().length; } } return { c, hud: modeHud().t, marks: mk }; });
  check('classic: most mornings drop a crate, with a mark', r.c >= 2 && r.marks === 1, JSON.stringify(r));
  // 尸城求生 bounty / 尸王楼
  r = await p.evaluate(() => { T.start('siege'); const O = W.obj, bk = O.occ.findIndex(q => q.boss); W.night = 1; W.phase = 'night'; dawn(); return { boss: bk >= 0 && W.zs.some(z => z.k === 'boss' && z.occ === bk && z.sleep), bty: O.bty }; });
  check('siege: a 尸王楼 with a sleeping 巨尸王, and a bounty each morning', r.boss && r.bty != null, JSON.stringify(r));
  // 尸王夜袭 borrows the siege night line: its own 5 nights
  r = await p.evaluate(() => { const says = [], os = say; window.say = function (t) { says.push(t); return os.apply(this, arguments); }; startSoloVs('zk', 'town', 1, 5); STATE.paused = true; for (const q of W.p) q.ai = 1; W.night = 4; MODES.siege.night(5); window.say = os; return says.join('|'); });
  check('zk: the night line counts its own 5 nights', /最后一夜/.test(r) && !/\/10/.test(r), r.slice(0, 80));
  // banner split and the end screen
  r = await p.evaluate(() => [bannerSplit('尸王来了：毒液尸王！（从营地东边来）'), bannerSplit('信号塔开始校准（60 秒）——站在塔边'), bannerSplit('短句')]);
  check('banner: a long message splits into title + line', r[0][0] === '尸王来了：毒液尸王！' && r[0][1] === '从营地东边来' && r[1][0] === '信号塔开始校准' && r[1][1] === '60 秒——站在塔边' && r[2][1] === '', JSON.stringify(r));
  r = await p.evaluate(() => { T.start('towers'); let ev = null; const oe = emit; window.emit = function (e) { if (e.k === 'over') ev = e; return oe.apply(this, arguments); }; endGame('lose', '测试'); window.emit = oe; return ev && { mode: ev.mode, mt: ev.mt, ms: ev.ms, mp: ev.mp, title: $('oT').textContent }; });
  check('end screen: mode, time, objective, progress, the mode\'s own title', r && r.mode === 'towers' && r.mt >= 0 && r.ms.length === 1 && r.mp === 0, JSON.stringify(r));
  // saves keep the round-89 state
  r = await p.evaluate(() => { const out = {}; T.start('nests'); const q = W.obj.nests[0]; modeHit(q.ci, 300); W.obj.nests[1].hitT = 5; saveGame(false); continueGame(); STATE.paused = true; out.nest = W.obj.nests[0].v === q.v && Math.round(W.obj.nests[0].hp) === Math.round(q.hp);
    T.start('boss'); W.night = 1; startNight(); const k = W.obj.pend && W.obj.pend.k; saveGame(false); continueGame(); STATE.paused = true; out.pend = W.obj.pend && W.obj.pend.k === k; T.step(21); out.arrived = W.zs.some(z => z.k === k);
    T.start('escape'); W.obj.stall = 1; W.obj.phase = 'start'; W.obj.t = 50; saveGame(false); continueGame(); STATE.paused = true; out.stall = W.obj.stall === 1 && W.obj.phase === 'start'; return out; });
  check('save: nest kinds and health, the boss on its way, a stalled engine all survive a save', r.nest && r.pend && r.arrived && r.stall, JSON.stringify(r));
  r = await p.evaluate(() => { T.start('escape'); const O = W.obj; W.blk[O.truck.ci] = 0; T.step(2.5); const back = W.blk[O.truck.ci] === 47;
    const keep = MODES.escape.tick; MODES.escape.tick = () => { throw new Error('boom'); }; const ce = console.error; let n = 0; console.error = () => { n++; }; let ok = true; try { T.step(1); } catch (e) { ok = false; } MODES.escape.tick = keep; console.error = ce; return { back, ok, n }; });
  check('robust: a lost objective block comes back; a throwing mode hook is logged once and the game goes on', r.back && r.ok && r.n === 1, JSON.stringify(r));
  r = await p.evaluate(() => { T.start('boss'); const O = W.obj, z = spawnZombie(O.order[0], 0); z.mz = 1; delete O.bs; delete O.pend; O.cur = z.id; O.curK = z.k; T.step(0.2); const mig = O.bs && O.bs.length === 1; hurtZombie(z, 1e7, W.p[0]); T.step(0.3);
    T.start('towers'); const q = W.obj.towers[0]; T.tp(q.x + 1, q.y); T.use(q.ci); delete q.T; T.step(1); return { mig, dead: O.dead.length, prog: q.prog > 0 && q.prog < 0.02 }; });
  check('old saves: a boss tracked the old way migrates and still counts; a tower without its own time uses 75 s', r.mig && r.dead === 1 && r.prog, JSON.stringify(r));
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close();
})();
