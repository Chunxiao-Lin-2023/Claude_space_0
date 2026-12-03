// Round 72: the king's five forms — keys (1–5, Q / E, right button / Space), each form's attack and skill, moving over clutter, into buildings, flying
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 620 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await p.evaluate(() => { NETROLE = 'solo'; startGame(7272, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5); window.__dbg.skipDraw = false; });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  // keys
  const key = async (k, mouse) => { await p.evaluate(() => { W.obj.kfT = 0; W.obj.ce = []; W.phase = 'day'; const z = zkKing(), s = W.p[1]; s.x = z.x + 6; s.y = z.y; s.L = z.L; s.z = surfZ(s.x, s.y, s.L); s.invT = 99; W.p[0].kChg = null; W.p[0].kDig = null; W.obj.dg = null; zkKing().hidden = 0; window.__dbg.aimAt = () => ({ x: s.x, y: s.y, z: s.z + 1 }); });
    if (mouse) { await p.mouse.move(500, 310); await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); } else await p.keyboard.press(k); await p.evaluate(() => new Promise(r => setTimeout(r, 450)));
    return p.evaluate(() => ({ f: W.obj.kf | 0, me: zkFormOf(W.p[0]), ce: (W.obj.ce || []).map((t, i) => t > W.t ? i : -1).filter(i => i >= 0).join(',') })); };
  const r = {}; for (const k of ['2', '3', '4', '5', '1']) r[k] = await key(k);
  check('keys 1–5 switch form (host and own screen agree)', ['2', '3', '4', '5', '1'].every((k, i) => r[k].f === [1, 2, 3, 4, 0][i] && r[k].me === r[k].f), JSON.stringify(r));
  const qe = [await key('e'), await key('e'), await key('q')];
  check('E next form, Q previous', qe[0].f === 1 && qe[1].f === 2 && qe[2].f === 1, JSON.stringify(qe));
  const sp = await key(' '); const rm = await (async () => { await key('4'); return key(null, true); })();
  check('Space casts the 恶狼\'s 冲锋 (skill 3); the right button casts the 毒蛙\'s 腐沼 (skill 1)', sp.ce.split(',').includes('3') && rm.ce.split(',').includes('1'), JSON.stringify({ sp, rm }));
  const lab = await p.evaluate(() => [...document.querySelectorAll('#zkBar button b')].map(e => e.textContent).join(','));
  check('the bar: five forms and the skill', /尸王/.test(lab) && /尸蝠/.test(lab) && /腐沼/.test(lab), lab);
  // each form's attack (host-side), against a survivor right in front
  const at = await p.evaluate(() => { window.__dbg.skipDraw = true; STATE.paused = true; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.phase = 'night'; W.night = 2; const out = {};
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), L = gAt(x, y); let g = true; for (let dx = -3; dx <= 12 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || W.blk[ci(x + dx, y + dy, L)] || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    const put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; q.jz = 0; };
    W.zs = W.zs.filter(q => q === z);
    const hitW = (f, dist) => { O.kf = f; K.kf = f; O.kc = 0; O.ck = 0; O.kr = 0; O.stg = 0; O.wu = null; O.pj = null; O.dv = null; O.lsC = 0; /* (round 76) no recovery / wind-up left over from the last one */ z.ck = 0; put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 0.5 + dist, P[1] + 0.5); S.hp = S.maxHp = 1000; S.invT = 0; S.ride = false; S._psN = 0; S._psT = 0; K.aim = 0; K.aimPt = { x: S.x, y: S.y, z: S.z }; K.inp = { mx: 0, my: 0, fire: 1 }; for (let k = 0; k < 3; k++) simStep(1 / 60); K.inp.fire = 0; for (let k = 0; k < 40; k++) { put(K, P[0] + 0.5, P[1] + 0.5); simStep(1 / 60); } return { hurt: Math.round(1000 - S.hp), d: +Math.hypot(S.x - K.x, S.y - K.y).toFixed(1), psn: S._psN || 0 }; };
    out.claw = hitW(0, 2.8); out.bite = hitW(1, 2.0); out.fang = hitW(2, 2.2); out.tongue = hitW(3, 12); out.dive = (() => { O.kf = 4; K.kf = 4; return hitW(4, 4); })();
    // moving: the giant walks over a rock; a wolf goes through a door; the bat flies over a wall
    const mv = (f, setup) => { O.kf = f; K.kf = f; put(K, P[0] + 0.5, P[1] + 0.5); setup && setup(); K.inp = { mx: 1, my: 0, fire: 0 }; K.kLeap = null; for (let k = 0; k < 90; k++) { kingMove(K, 1 / 60); } K.inp.mx = 0; return +(K.x - P[0] - 0.5).toFixed(1); };
    out.rock = mv(0, () => { W.blk[ci(P[0] + 2, P[1], P[2])] = 21; W.blk[ci(P[0] + 2, P[1] - 1, P[2])] = 21; W.blk[ci(P[0] + 2, P[1] + 1, P[2])] = 21; });
    out.door = mv(1, () => { for (let dy = -3; dy <= 3; dy++) W.blk[ci(P[0] + 2, P[1] + dy, P[2])] = dy ? 1 : 7; });
    out.doorKing = mv(0);
    out.wall = mv(4, () => { for (let dy = -3; dy <= 3; dy++) W.blk[ci(P[0] + 2, P[1] + dy, P[2])] = 1; });
    out.wallWolf = mv(1, () => { for (let dy = -3; dy <= 3; dy++) W.blk[ci(P[0] + 2, P[1] + dy, P[2])] = 1; });
    for (let dy = -3; dy <= 3; dy++) W.blk[ci(P[0] + 2, P[1] + dy, P[2])] = 0;
    // a one-floor ledge: pushing into it hops up
    for (let dx = 2; dx <= 12; dx++) for (let dy = -1; dy <= 1; dy++) W.blk[ci(P[0] + dx, P[1] + dy, P[2])] = 20; const L0 = P[2]; /* a raised strip of ground */ O.kf = 0; K.kf = 0; put(K, P[0] + 0.5, P[1] + 0.5); K.inp = { mx: 1, my: 0, fire: 0 }; for (let k = 0; k < 90; k++) kingMove(K, 1 / 60); out.hop = K.L - L0; for (let dx = 2; dx <= 12; dx++) for (let dy = -1; dy <= 1; dy++) W.blk[ci(P[0] + dx, P[1] + dy, P[2])] = 0;
    // the snake melts in after 1.5 s; the form's damage taken
    O.kf = 2; K.kf = 2; K.vx = K.vy = K.kbx = K.kby = 0; K.inp = { mx: 0, my: 0, fire: 0 }; for (let k = 0; k < 20; k++) simStep(1 / 60); O.hitT = -99; O.atkT = -99; O.mvT = -99; z._sx = z.x; z._sy = z.y; for (let k = 0; k < 10; k++) simStep(1 / 60); out.snakeCk = !!z.ck; /* (round 78) 3 s without biting + 1.5 s still: both long past here */
    O.kf = 4; O.shd = 0; z.hp = z.max; hurtZombie(z, 100, S); out.batTaken = Math.round(z.max - z.hp); O.kf = 0; z.hp = z.max; hurtZombie(z, 100, S); out.kingTaken = Math.round(z.max - z.hp);
    return out; });
  check('尸王 重爪 hits at 2.8 (reach 3); 恶狼 撕咬; 毒蛇 毒牙 poisons ×2', at.claw.hurt > 0 && at.bite.hurt > 0 && at.fang.hurt > 0 && at.fang.psn >= 2, JSON.stringify(at));
  check('毒蛙 毒舌 pulls someone 12 away to it; 尸蝠 俯冲 hits 4 away', at.tongue.d < 3.5 && at.dive.hurt > 0, JSON.stringify(at));
  check('the giant walks over rocks; a wolf goes through a door, the giant doesn\'t; the bat flies over a wall, the wolf can\'t', at.rock > 2.5 && at.door > 2.5 && at.doorKing < 2 && at.wall > 2.5 && at.wallWolf < 2, JSON.stringify(at));
  check('pushing into a one-floor ledge hops up onto it', at.hop === 1, JSON.stringify(at));
  check('the snake goes invisible when still; the bat takes ×1.25 / the giant ×0.85 (night, no shield; round 78: survivors ×1.3 → 163 / 111)', at.snakeCk && at.batTaken === 163 && at.kingTaken === 111, JSON.stringify(at));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
