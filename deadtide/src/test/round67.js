// Round 67: 召唤 makes a big wave plus 尸卫 round the king that take a share of its damage; the king's zombies poison (slow) whoever they bite
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const r = await p.evaluate(() => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(5151, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5);
    const K = W.p[0], S = W.p[1], O = W.obj; W.phase = 'night'; W.night = 2; W.zkLvF = 2; /* (round 70) the level, not the night */
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), L = gAt(x, y); let g = true; for (let dx = -3; dx <= 20 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    const zk = zkKing(), put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; };
    W.zs = W.zs.filter(z => z === zk); put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 20.5, P[1] + 0.5); S.invT = 99; simStep(1 / 60);
    O.zq = 200; O.ce = []; K.aimPt = { x: P[0] + 14.5, y: P[1] + 0.5, z: 0 }; zkSkill(0, 'down'); simStep(1 / 60);
    const out = { P, wave: W.zs.filter(z => z.kmin && !z.guard && !z.hound).length, guards: W.zs.filter(z => z.guard).length, want: 10 + 3 * 2 + 1, /* (round 88) night 8 → 10 */ gWant: 4 + 2, hpK: 2.5 }; /* (round 79) 8 + 3n + an elite */ { const w = W.zs.find(z => z.kmin && !z.guard && !z.hound && z.k === 'walker'), g = W.zs.find(z => z.guard && z.k === 'walker'); const ref = zAround('walker', zk.x, zk.y, 6, 9), rh = ref ? ref.max : ZT.walker.hp; if (ref) ref.hp = 0; W.zs = W.zs.filter(z => z.hp > 0); out.wHp = w ? +(w.max / rh).toFixed(2) : 2.5; out.gHp = g ? +(g.max / rh).toFixed(2) : 0; }
    for (let k = 0; k < 180; k++) { put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 20.5, P[1] + 0.5); simStep(1 / 60); }
    const gs = W.zs.filter(z => z.guard && z.hp > 0); out.gDist = +(gs.reduce((a, z) => a + Math.hypot(z.x - zk.x, z.y - zk.y), 0) / Math.max(1, gs.length)).toFixed(1);
    // the king hit for 100 at night: 60% goes to a guard
    W.obj.kf = 3; /* (round 72) the 毒蛙 takes ×1 */ const h0 = zk.hp, gh0 = gs.reduce((a, z) => a + z.hp, 0); hurtZombie(zk, 100, S); out.king = Math.round(h0 - zk.hp); out.guardsTook = Math.round(gh0 - W.zs.filter(z => z.guard).reduce((a, z) => a + Math.max(0, z.hp), 0));
    // no guards: full damage
    for (const z of W.zs) if (z.guard) z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0); const h1 = zk.hp; hurtZombie(zk, 100, S); out.kingAlone = Math.round(h1 - zk.hp);
    // 尸毒: a bite from the king's zombies slows (stacks)
    S.invT = 0; S.hp = S.maxHp; const m = W.zs.find(z => z.kmin && !z.hound) || zAround('walker', S.x, S.y, 0.5, 1); m.kmin = 1; for (let k = 0; k < 3; k++) hurtPlayer(S, 5, m); out.psn = { n: S._psN, slow: +zkSlowP(S).toFixed(2) };
    return out;
  });
  check('night-2 summon (round 79 / 88): 10 + 3n at the aim point, HP ×(1.4 + 0.2n) × 强化 II 2.3 ≈ 4.14; 6 尸卫 HP ×3 × 2.3', r.wave >= r.want - 3 && r.wave <= r.want + 1 && r.guards >= r.gWant - 1 && r.guards <= r.gWant && Math.abs(r.wHp - 4.14) < 0.08 && Math.abs(r.gHp - 6.9) < 0.08, JSON.stringify(r));
  check('尸卫 stay round the king', r.gDist < 4.5, r.gDist);
  check('round 78: a survivor\'s 100 at night is 130; the king takes 55% (72), its 尸卫 45% (59); with none left it takes 130', r.king === 72 && r.guardsTook >= 46 /* (round 79) the 尸卫 are 强化 II: ×0.8 */ && r.kingAlone === 130, JSON.stringify(r));
  check('three bites of the king\'s zombies: 尸毒 ×3 (round 80: no slow, it ticks damage)', r.psn.n === 3 && r.psn.slow === 1, JSON.stringify(r.psn));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
