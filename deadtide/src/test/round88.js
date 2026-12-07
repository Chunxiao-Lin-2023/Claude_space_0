// Round 88: at night each 尸王 form's right button is its own squad of 强化 zombies (尸卫扑抱 / 狼群包抄 / 蛇窟 / 尸潭; the 尸蝠 still summons);
// a squad zombie's hit marks the survivor (猎印 3 s): the form's gap-closer then reaches farther and lands on them; the 恶狼 gets a 扑咬 at night.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const R = await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'desert', 0, 5); STATE.paused = true; window.__ai0 = window.aiTick; window.aiTick = () => {}; window.zEvRoll = () => 0;
    const K = W.p[0], S = W.p[1], O = W.obj, out = {}; W.ai = 0; K.inp = { mx: 0, my: 0, fire: 0 }; S.inp = { mx: 0, my: 0 };
    const step = n => { for (let k = 0; k < n; k++) simStep(1 / 60); };
    out.day = [0, 1, 2, 3, 4].map(f => zkRmbSk(f));
    startNight(); step(2); out.night = [0, 1, 2, 3, 4].map(f => zkRmbSk(f)); out.names = [0, 1, 2, 3, 4].map(f => zkRmbName(f));
    // an open spot
    let at = null; for (let r = 10; r < 230 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.2) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy += 2) for (let dx = -12; dx <= 22 && good; dx += 2) { if (!inMap(x + dx, y + dy) || gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    const z = zkKing(); const place = (dx) => { W.zs = W.zs.filter(q => q === z); W.cz = []; S.x = at.x - 10 + dx; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.vx = S.vy = 0; S.hp = S.maxHp; S.invT = 0; S.ride = false; S._kMk = 0; S._grabT = 0; S.ccImm = 0; O.sqU = 0; O.mkT = 0; O.mkR = 0; /* (round 90) no chase tier */
      K.x = z.x = at.x - 10; K.y = z.y = at.y; K.L = z.L = 0; K.z = z.z = surfZ(z.x, z.y, 0); z.face = 0; K.aim = 0; O.ce = []; O.lsC = 0; O.pj = null; O.kc = 0; O.stg = 0; O.kr = 0; O.wu = null; };
    const sq = n => W.zs.filter(q => q.sq === n && q.hp > 0);
    // each squad
    out.sq = {};
    for (const f of [0, 1, 2, 3]) { place(8); O.kf = f; K.kf = f; O.kfT = 0; K.aimPt = { x: S.x, y: S.y, z: S.z }; zkAct(K, { s: 'r', x: S.x, y: S.y }); const n = zkRmbSk(f), L = sq(n);
      out.sq[f] = { n: L.length, kinds: [...new Set(L.map(q => q.k))], ev: L.map(q => q.evB), dS: L.map(q => +Math.hypot(q.x - S.x, q.y - S.y).toFixed(1)), side: L.map(q => +(q.x - S.x).toFixed(1)), cd: +((O.ce[n] || 0) - W.t).toFixed(1), swamp: (W.cz || []).filter(c => c.k === 6).length, rise: L.filter(q => q.riseT > W.t).length };
      if (f === 2) { step(60); out.sq[f].dig = sq(n).filter(q => q.sk && q.sk.k === 'dig' || q.bur).length; } }
    // the mark: a squad zombie's hit
    place(8); O.kf = 0; K.kf = 0; const m = spawnZombie('walker', 0); m.x = S.x + 0.8; m.y = S.y; m.sq = 8; m.kmin = 1; hurtPlayer(S, 1, m); out.mark = +((S._kMk || 0) - W.t).toFixed(1); m.hp = 0;
    // 跃斩 with / without the mark at 20 cells
    const pounce = (f, dx, mark) => { place(dx); O.kf = f; K.kf = f; S._kMk = mark ? W.t + 3 : 0; K.aimPt = { x: S.x, y: S.y, z: S.z }; const ok = zkPounce(K, z, O, true, f); const J = O.pj; const r = { ok, land: J ? +Math.hypot(J.x - S.x, J.y - S.y).toFixed(1) : null, crouch: J ? +(J.t1 - W.t).toFixed(2) : null }; return r; };
    out.leap = { marked: pounce(0, 20, 1), plain: pounce(0, 20, 0) };
    out.wolf = { night: pounce(1, 6, 0), marked: pounce(1, 11, 1), far: pounce(1, 11, 0) };
    out.snake = { marked: pounce(2, 14, 1), plain: pounce(2, 14, 0) };
    // the wolf's 扑咬 lands: damage + off the bike
    place(6); O.kf = 1; K.kf = 1; doAct(S, 'ride', 1); S.mtr = 0; const hp0 = S.hp; K.aimPt = { x: S.x, y: S.y, z: S.z }; zkPounce(K, z, O, true, 1); for (let k = 0; k < 60; k++) { K.inp = { mx: 0, my: 0, fire: 0 }; simStep(1 / 60); } out.wolfHit = { lost: Math.round(hp0 - S.hp), ride: !!S.ride };
    // by day: no 扑咬, old skills on the right button
    W.phase = 'day'; place(6); O.kf = 1; out.wolfDay = zkPounce(K, z, O, false, 1); W.phase = 'night';
    // the tongue: a marked survivor off to the side gets hooked
    place(12); O.kf = 3; K.kf = 3; z.face = 0.9; S._kMk = W.t + 3; zkLmb(K, z, O, 20, true, 1); out.tongue = { a: O.hk ? +O.hk.a.toFixed(2) : null, cd: +((O.tgC || 0) - W.t).toFixed(1) };
    // the dive onto a marked survivor 13 away
    place(13); O.kf = 4; K.kf = 4; S._kMk = W.t + 3; K.aimPt = { x: S.x, y: S.y, z: S.z }; zkLmb(K, z, O, 20, true, 1); out.dive = O.dv ? +Math.hypot(O.dv.x - S.x, O.dv.y - S.y).toFixed(1) : null;
    S._kMk = 0; place(13); O.kf = 4; K.kf = 4; O.dv = null; K.aimPt = { x: S.x, y: S.y, z: S.z }; zkLmb(K, z, O, 20, true, 1); out.dive0 = O.dv ? +Math.hypot(O.dv.x - S.x, O.dv.y - S.y).toFixed(1) : null;
    window.aiTick = window.__ai0; return out; });
  check('right button: by day the old skills, at night the squads (8 / 9 / 10 / 11, the bat still 0)', JSON.stringify(R.day) === '[7,3,4,1,0]' && JSON.stringify(R.night) === '[8,9,10,11,0]', JSON.stringify([R.day, R.night, R.names]));
  const s = R.sq;
  check('尸卫扑抱: 3 walkers II, at least ~3 cells off the survivor', s[0].n === 3 && s[0].kinds.join() === 'walker' && s[0].ev.every(e => e === 2) && s[0].dS.every(d => d > 1.8), JSON.stringify(s[0]));
  check('狼群包抄: 3 dogs II, round the far side / flanks of the survivor', s[1].n === 3 && s[1].kinds.join() === 'dog' && s[1].ev.every(e => e === 2) && s[1].side.filter(x => x > -2).length >= 2, JSON.stringify(s[1]));
  check('蛇窟: 3 crawlers III, burrowing within a second', s[2].n === 3 && s[2].kinds.join() === 'crawler' && s[2].ev.every(e => e === 3) && s[2].dig >= 2, JSON.stringify(s[2]));
  check('尸潭: a swamp with 3 walkers II climbing out', s[3].n === 3 && s[3].swamp >= 1 && s[3].rise === 3, JSON.stringify(s[3]));
  check('squad cooldown 12 s × 0.6 at night', Math.abs(s[0].cd - 7.2) < 0.2, s[0].cd);
  check('a squad zombie\'s hit marks the survivor for 4 s (round 90: 3 → 4)', R.mark === 4, R.mark);
  check('跃斩: marked → reaches 20 cells and lands on them, a shorter crouch; unmarked → stops at 15', R.leap.marked.ok && R.leap.marked.land < 1 && R.leap.marked.crouch < 0.3 && R.leap.plain.ok && R.leap.plain.land > 4, JSON.stringify(R.leap));
  check('恶狼 扑咬 at night: 6 cells yes; 11 only when marked (onto them)', R.wolf.night.ok && R.wolf.night.land < 1 && R.wolf.marked.ok && R.wolf.marked.land < 1 && R.wolf.far.ok && R.wolf.far.land > 2, JSON.stringify(R.wolf));
  check('...it bites and throws a rider off', R.wolfHit.lost > 0 && !R.wolfHit.ride, JSON.stringify(R.wolfHit));
  check('...not by day', R.wolfDay === false, R.wolfDay);
  check('窜咬 marked → 14 cells onto them; unmarked → 11', R.snake.marked.land < 1 && R.snake.plain.land > 2, JSON.stringify(R.snake));
  check('毒舌: a marked survivor 0.9 rad off the aim gets hooked, cooldown halved', R.tongue.a != null && Math.abs(R.tongue.a) < 0.1 && R.tongue.cd < 2, JSON.stringify(R.tongue));
  check('俯冲 onto a marked survivor 13 away; unmarked stops at 10', R.dive != null && R.dive < 1 && R.dive0 > 2, JSON.stringify([R.dive, R.dive0]));
  // the computer king at night uses the squads
  const ai = await p.evaluate(() => { startSoloVs('zk', 'desert', 1, 5); STATE.paused = true; startNight(); simStep(1 / 60); { const S = W.p[0], K = W.p[1], z = zkKing(), q = freeSpot(S.x + 12, S.y, S.L) || freeSpot(S.x - 12, S.y, S.L); if (q && z) { K.x = z.x = q.x; K.y = z.y = q.y; K.L = z.L = q.L; K.z = z.z = surfZ(q.x, q.y, q.L); } } const ids = new Set(); for (let k = 0; k < 60 * 60; k++) { simStep(1 / 60); for (const q of W.zs) if (q.sq) ids.add(q.sq); } return [...ids]; });
  check('the computer king sends squads at night', ai.length >= 1, JSON.stringify(ai));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
