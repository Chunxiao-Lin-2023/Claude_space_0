// Round 90: two chase tiers for the 尸王 at night. Tier 1: while a night squad's zombie lives, the gap-closers reach farther (R1).
// Tier 2 (猎印, 4 s): a squad hit marks the survivor; the king runs ×1.25 and reaches farthest, but only one attack: it uses the mark up and the king rests 0.6 s.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const R = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'desert', 0, 5); STATE.paused = true; window.__ai0 = window.aiTick; window.aiTick = () => {}; window.zEvRoll = () => 0;
    const K = W.p[0], S = W.p[1], O = W.obj, out = {}; W.ai = 0; K.inp = { mx: 0, my: 0, fire: 0 }; S.inp = { mx: 0, my: 0 };
    const step = n => { for (let k = 0; k < n; k++) simStep(1 / 60); };
    startNight(); step(2);
    let at = null; for (let r = 10; r < 230 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.2) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy += 2) for (let dx = -12; dx <= 26 && good; dx += 2) { if (!inMap(x + dx, y + dy) || gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    const z = zkKing(); let sqz = null;
    const place = (dx, squad) => { W.zs = W.zs.filter(q => q === z); W.cz = []; S.x = at.x - 10 + dx; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.vx = S.vy = 0; S.hp = S.maxHp; S.invT = 0; S.ride = false; S._kMk = 0; S._grabT = 0; S.ccImm = 0;
      K.x = z.x = at.x - 10; K.y = z.y = at.y; K.L = z.L = 0; K.z = z.z = surfZ(z.x, z.y, 0); z.face = 0; K.aim = 0; O.ce = []; O.lsC = 0; O.pj = null; O.kc = 0; O.stg = 0; O.kr = 0; O.wu = null; O.dv = null; O.mkT = 0; O.mkR = 0; O.sqU = 0;
      if (squad) { sqz = spawnZombie('walker', 0); sqz.x = at.x - 10; sqz.y = at.y + 5; sqz.sq = 8; sqz.kmin = 1; sqz.sleep = true; sqz.spd = 0; } simStep(1 / 60); };
    out.cfg = VS.zk.mark;
    const pounce = (f, dx, squad, mark) => { place(dx, squad); O.kf = f; K.kf = f; if (mark) zkMark(S); K.aimPt = { x: S.x, y: S.y, z: S.z }; const sqU = O.sqU, mkT = +((O.mkT || 0) - W.t).toFixed(1); const ok = zkPounce(K, z, O, true, f); const J = O.pj; return { ok, sqU, mkT, land: J ? +Math.hypot(J.x - S.x, J.y - S.y).toFixed(1) : null, kMk: S._kMk > W.t, used: O.mkR | 0 }; };
    out.leap = { plain: pounce(0, 22, 0), squad: pounce(0, 22, 1), mark: pounce(0, 22, 1, 1) };
    out.wolf = { plain: pounce(1, 12, 0), squad: pounce(1, 12, 1) };
    out.snake = { plain: pounce(2, 15, 0), squad: pounce(2, 15, 1) };
    // after the marked leap lands: the rest (a stagger), and the mark's gone
    pounce(0, 22, 1, 1); for (let k = 0; k < 70; k++) { K.inp = { mx: 0, my: 0, fire: 0 }; simStep(1 / 60); } out.after = { stg: +((O.stg || 0) - W.t).toFixed(2), mkR: O.mkR | 0, mkT: O.mkT | 0, hp: Math.round(S.maxHp - S.hp) };
    // the dive 15 away: base 10, squad 12
    const dive = (squad) => { place(15, squad); O.kf = 4; K.kf = 4; K.aimPt = { x: S.x, y: S.y, z: S.z }; zkLmb(K, z, O, 20, true, 1); return O.dv ? +Math.hypot(O.dv.x - S.x, O.dv.y - S.y).toFixed(1) : null; };
    out.dive = [dive(0), dive(1)];
    // the speed: marked ×1.25
    const run = (mark) => { place(26, 0); O.kf = 0; K.kf = 0; if (mark) { zkMark(S); S.x = at.x + 40; } K.vx = K.vy = 0; let x0 = K.x; for (let k = 0; k < 75; k++) { if (k === 15) x0 = K.x; K.inp = { mx: 1, my: 0, fire: 0 }; if (mark) S._kMk = W.t + 3; simStep(1 / 60); } K.inp = { mx: 0, my: 0, fire: 0 }; return K.x - x0; };
    const d0 = run(0), d1 = run(1); out.spd = +(d1 / d0).toFixed(2);
    // the HUD
    place(20, 1); out.hud1 = MODES.zk.hud().s; zkMark(S); out.hud2 = MODES.zk.hud().s;
    // a claw hit on a marked survivor uses it up too
    place(1.5, 0); O.kf = 0; K.kf = 0; zkMark(S); zkClawSwing(K, z, O, VS.zk.claw, 10, true); out.claw = { kMk: S._kMk > W.t, mkR: O.mkR | 0 }; step(2); out.claw.stg = +((O.stg || 0) - W.t).toFixed(2);
    // the AI reach
    place(20, 1); out.ai = [zkReach(0, O), zkReach(0, O, S), (zkMark(S), zkReach(0, O, S))];
    window.aiTick = window.__ai0; return out; });
  const M = R.cfg;
  check('猎印 4 s, reach 24/14/17/16, tier 1 18/10/13/12, ×1.25, rest 0.6', M.T === 4 && M.R.join() === '24,14,17,0,16' && M.R1.join() === '18,10,13,0,12' && M.spd === 1.25 && M.rest === 0.6, JSON.stringify(M));
  check('跃斩 22 away: plain stops at 15, a live squad → 18, marked → onto them', R.leap.plain.land > 6 && R.leap.squad.sqU === 1 && Math.abs(R.leap.squad.land - 4) < 0.6 && R.leap.mark.land < 1, JSON.stringify(R.leap));
  check('the marked leap uses the mark up', !R.leap.mark.kMk && R.leap.mark.used === 1 && R.leap.mark.mkT === 4, JSON.stringify(R.leap.mark));
  check('恶狼 扑咬 12 away: 8 → 10 with the squad', Math.abs(R.wolf.plain.land - 4) < 0.6 && Math.abs(R.wolf.squad.land - 2) < 0.6, JSON.stringify(R.wolf));
  check('毒蛇 窜咬 15 away: 11 → 13 with the squad', Math.abs(R.snake.plain.land - 4) < 0.6 && Math.abs(R.snake.squad.land - 2) < 0.6, JSON.stringify(R.snake));
  check('俯冲 15 away: 10 → 12 with the squad', Math.abs(R.dive[0] - 5) < 0.6 && Math.abs(R.dive[1] - 3) < 0.6, JSON.stringify(R.dive));
  check('after the marked leap: it hit, the king rests, no mark left', R.after.hp > 0 && R.after.mkR === 0 && R.after.mkT === 0 && R.after.stg > -0.6, JSON.stringify(R.after));
  check('marked: the king runs ×1.25', Math.abs(R.spd - 1.25) < 0.06, R.spd);
  check('HUD: squad tier, then the 猎印 tier', /小队在场/.test(R.hud1) && /猎印 4s/.test(R.hud2), JSON.stringify([R.hud1.slice(0, 40), R.hud2.slice(0, 50)]));
  check('a claw hit on a marked survivor is the one attack too (rest 0.6)', !R.claw.kMk && R.claw.stg > 0.5, JSON.stringify(R.claw));
  check('the computer king\'s reach follows the tiers', R.ai.join() === '18,18,24', JSON.stringify(R.ai));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
