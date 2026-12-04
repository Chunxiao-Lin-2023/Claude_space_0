// Round 68: 尸气 is gone (skills only have cooldowns); fewer, stronger summoned zombies; new 尸潮狂化 (skill 8 / G) buffs every zombie on the king's screen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; VS.zk.sqOff = 1; /* (round 88) the old night skills */ }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const r = await p.evaluate(() => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(6868, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5);
    const K = W.p[0], S = W.p[1], O = W.obj; W.phase = 'night'; W.night = 2;
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 40 + Math.floor(rand() * (MW - 80)), y = 40 + Math.floor(rand() * (MH - 80)), L = gAt(x, y); let g = true; for (let dx = -3; dx <= 20 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    const zk = zkKing(), put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; };
    W.zs = W.zs.filter(z => z === zk); put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 20.5, P[1] + 0.5); S.invT = 99; simStep(1 / 60);
    const out = { P, zq: O.zq, ce: O.ce.length, nsk: VS.zk.sk.length, costs: VS.zk.sk.filter(s => s.c != null).length };
    // every skill straight after another: none refused for lack of a resource
    O.ce = []; K.aimPt = { x: P[0] + 14.5, y: P[1] + 0.5, z: 0 }; zkSkill(0, 'down'); simStep(1 / 60);
    zkSkill(7, 'down'); simStep(1 / 60); zkSkill(6, 'down'); simStep(1 / 60); zkSkill(5, 'down'); simStep(1 / 60);
    out.cast = [0, 7, 6, 5].map(n => +((O.ce[n] || 0) - W.t).toFixed(1));
    out.sumCd = +(O.ce[0] - W.t + 3 / 60).toFixed(1);
    // 狂化: a sleeper 12 away wakes and is buffed; one 40 away isn't
    O.ce = []; O.kbT = 0; for (const z of W.zs) z.kbT = 0;
    const near = zAround('walker', zk.x, zk.y, 11, 13), far = zAround('walker', zk.x, zk.y, 38, 42); near.sleep = 0; near.rage = 0; far.rage = 0; const slp = zAround('walker', zk.x, zk.y, 6, 9); slp.sleep = 1; /* (round 69) a sleeper isn't buffed */
    zkSkill(7, 'down'); simStep(1 / 60);
    out.buf = { near: near.kbT > W.t, wake: !!slp.sleep && !(slp.kbT > W.t), rage: near.rage > 0, far: far.kbT > W.t, T: +(near.kbT - W.t).toFixed(1), kingT: +(O.kbT - W.t).toFixed(1), cd: +(O.ce[7] - W.t).toFixed(1) };
    // takes 60%
    near.hp = near.max = 1000; hurtZombie(near, 100, S); out.taken = Math.round(1000 - near.hp);
    far.hp = far.max = 1000; hurtZombie(far, 100, S); out.takenFar = Math.round(1000 - far.hp);
    // deals ×1.5 (same kind, same phase; neither is the king's own)
    S.invT = 0; S.hp = 1000; S.maxHp = 1000; hurtPlayer(S, 20, far); const d0 = 1000 - S.hp; S.hp = 1000; S.invT = 0; hurtPlayer(S, 20, near); const d1 = 1000 - S.hp; out.dmg = +(d1 / d0).toFixed(2);
    // speed: walk both toward the survivor for 1 s
    near.sleep = 0; far.sleep = 0; near.stun = 0; far.stun = 0; near.rage = far.rage = 5; S.invT = 99; S.hp = S.maxHp = 100;
    const run = (m, o) => { W.zs = W.zs.filter(z => z !== o); put(m, S.x - 8, P[1] + 0.5); m.vx = m.vy = 0; const x0 = m.x; for (let k = 0; k < 40; k++) { put(S, P[0] + 20.5, P[1] + 0.5); simStep(1 / 60); } const d = m.x - x0; W.zs.push(o); return d; };
    const A = spawnZombie('walker', 0), B = spawnZombie('walker', 0); for (const m of [A, B]) { m.rage = 30; m.sleep = 0; m.mz = 1; m.spd = ZT.walker.spd; } /* same base speed: only the buff differs */ W.zs = W.zs.filter(z => z === zk || z === A || z === B); const fd = run(A, B); B.kbT = W.t + 5; const nd = run(B, A); out.spd = +(nd / Math.max(0.01, fd)).toFixed(2); out.sd = [+fd.toFixed(2), +nd.toFixed(2)];
    // nothing on screen: refused, no cooldown
    W.zs = W.zs.filter(z => z === zk); O.ce = []; zkSkill(7, 'down'); simStep(1 / 60); out.empty = (O.ce[7] || 0) - W.t;
    out.btn = !!document.getElementById('zkR') && !!document.getElementById('zf4'); out.lbl = document.querySelector('#zf0 small') ? 1 : 0; /* (round 72) form buttons + the skill button */
    return out;
  });
  check('no 尸气: O.zq gone, no skill has a cost, 12 skills (8 + 4 night squads)', r.zq == null && r.costs === 0 && r.nsk === 12 /* (round 88) + 4 night squads */ && r.ce === 8 && r.btn, JSON.stringify(r));
  check('召唤, 狂化, 护盾, 隐身 back to back: all cast (cooldowns only); summon cd 9 × 0.6 at night (round 79: was 14)', r.cast.every(c => c > 0) && Math.abs(r.sumCd - 5.4) < 0.1, JSON.stringify(r.cast) + ' ' + r.sumCd);
  check('狂化 at night: one 12 away rages, buffed 10 s; a sleeper stays asleep, unbuffed (round 69); one 40 away not; cd 22 × 0.6', r.buf.near && r.buf.wake && r.buf.rage && !r.buf.far && r.buf.T === 10 && r.buf.kingT === 10 && Math.abs(r.buf.cd - 13.2) < 0.1, JSON.stringify(r.buf));
  check('a buffed zombie takes 60 of 100 × 强化 +1 0.9 = 54 (an unbuffed one 100) (round 79)', r.taken === 54 && r.takenFar === 100, r.taken + ' / ' + r.takenFar);
  check('a buffed zombie bites ×1.5 × 强化 +1 1.25 = 1.875 (round 79)', Math.abs(r.dmg - 1.875) < 0.02, r.dmg);
  check('a buffed zombie runs ~×1.3', r.spd > 1.2 && r.spd < 1.45, r.spd);
  check('咆哮 with no zombie on screen still casts: the shield (round 72)', r.empty > 0, r.empty);
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
