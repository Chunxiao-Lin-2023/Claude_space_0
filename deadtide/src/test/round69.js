// Round 69: solo versus — the other side is the computer (废城决斗 opponent, 尸王夜袭 king, 尸王夜袭 survivor)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const run = (sec) => p.evaluate(sec => { const t0 = performance.now(); for (let k = 0; k < sec * 60 && !W.over; k++) simStep(1 / 60); return Math.round(performance.now() - t0); }, sec);
  const GT = +(process.env.GT || 60);

  // ---- 废城决斗 against the computer ----
  await p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('duel', 'town', 0, 5); STATE.paused = false; });
  const d0 = await p.evaluate(() => ({ ai: W.ai, n: W.p.length, name: W.p[1].name, gs: duelGs(W.p[1]), x: W.p[1].x, y: W.p[1].y, slot: SLOT }));
  check('solo duel: two players, the second is the computer, a save slot (round 78: versus is saved)', d0.ai === 1 && d0.n === 2 && d0.slot > 0, JSON.stringify(d0));
  const ms1 = await run(GT);
  const d1 = await p.evaluate(() => { const q = W.p[1]; return { gs: duelGs(q), moved: 0, x: q.x, y: q.y, srch: W.srch.size, owned: q.owned.join(''), arm: q.armW, meds: q.meds }; });
  d1.moved = Math.hypot(d1.x - d0.x, d1.y - d0.y);
  check('the computer walks off and searches (moved, gear or ammo picked up) in ' + GT + ' s', d1.moved > 15 && (d1.gs > d0.gs || d1.srch > 3), JSON.stringify(d1) + ' ' + ms1 + 'ms');
  // put the human 10 cells in front of it in the open: it should shoot
  const f = await p.evaluate(() => { const a = W.p[1], h = W.p[0]; let P = null;
    for (let k = 0; k < 40000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), L = gAt(x, y); let g = true; for (let dx = -2; dx <= 14 && g; dx++) for (let dy = -2; dy <= 2 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || ttAt(x + dx, y + dy) === TT.water || ttAt(x + dx, y + dy) === TT.forest || ttAt(x + dx, y + dy) === TT.meadow || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    if (!P) return null; for (const [q, o] of [[a, 0], [h, 11]]) { q.x = P[0] + o + 0.5; q.y = P[1] + 0.5; q.L = P[2]; q.z = surfZ(q.x, q.y, q.L); q.ride = false; q.vx = q.vy = 0; q.dead = false; q.down = false; q.downT = 0; q.hp = q.maxHp; } h.invT = 0; h.hp = h.maxHp; /* (the computer may have knocked the idle human down while it hunted) */ W.obj.go = 0; W.aiS.path = null; W.aiS.spot = null; return { hp: h.hp }; });
  if (f) { await run(4); const f1 = await p.evaluate(() => ({ hp: W.p[0].hp, max: W.p[0].maxHp, dm: W.obj.dm[1], dead: W.p[0].dead, wpn: W.p[1].wpn, mag: W.p[1].mag.join(','), ammo: W.p[1].ammo.join(','), see: W.aiS.see, seen: W.aiS.seen, fire: W.p[1].inp.fire, d: Math.hypot(W.p[0].x - W.p[1].x, W.p[0].y - W.p[1].y), rl: W.p[1].reloadT, med: W.p[1].medT, ride: W.p[1].ride, inv: W.p[0].invT, go: W.obj.go, t: W.t }));
    check('in sight 8–14 away, the computer shoots the human', f1.dm > 0 || f1.hp < f1.max || f1.dead, JSON.stringify(f1)); }
  else check('found an open spot for the shooting check', false);

  // ---- 尸王夜袭: you are the survivor, the computer is the king ----
  await p.evaluate(() => { startSoloVs('zk', 'town', 1, 5); STATE.paused = false; W.phase = 'night'; W.night = 1; });
  const k0 = await p.evaluate(() => { const z = zkKing(), s = W.p[0]; return { kp: W.kp, ai: W.ai, d: Math.hypot(z.x - s.x, z.y - s.y) }; });
  check('solo 尸王夜袭 as the survivor: the computer is the king (player 1)', k0.kp === 1 && k0.ai === 1, JSON.stringify(k0));
  await p.evaluate(() => { const s = W.p[0], z = zkKing(), kp = W.p[1]; s.invT = 9999; /* bring the king 30 away (it knows where you are at night) */ const sp = vsSpot([[s.x, s.y]], 26, 32); kp.x = sp[0] + 0.5; kp.y = sp[1] + 0.5; kp.L = sp[2]; kp.z = surfZ(kp.x, kp.y, kp.L); simStep(1 / 60); window.__k0 = Math.hypot(kp.x - s.x, kp.y - s.y); });
  await run(12);
  const k1 = await p.evaluate(() => { const z = zkKing(), s = W.p[0], O = W.obj; return { d0: +window.__k0.toFixed(1), d: z ? +Math.hypot(z.x - s.x, z.y - s.y).toFixed(1) : -1, cast: (O.ce || []).map(t => t > 0 ? 1 : 0).join(''), hits: O.st.hits, sum: O.st.sum, mine: W.zs.filter(q => q.kmin).length }; });
  check('the computer king closes in on the survivor and uses skills', k1.d < k1.d0 - 8 && k1.cast.includes('1'), JSON.stringify(k1));
  await p.evaluate(() => { W.p[0].invT = 0; W.p[0].hp = W.p[0].maxHp; }); await run(15);
  const k2 = await p.evaluate(() => ({ hits: W.obj.st.hits, hp: W.p[0].hp, downs: W.obj.downs, max: W.p[0].maxHp }));
  check('…and hurts it (claws / blades / skills)', k2.hits > 0 || k2.hp < k2.max || k2.downs > 0, JSON.stringify(k2));

  // ---- 尸王夜袭: you are the king, the computer survives ----
  await p.evaluate(() => { startSoloVs('zk', 'town', 0, 5); STATE.paused = false; });
  const s0 = await p.evaluate(() => { const s = W.p[1]; return { kp: W.kp, me: zkMe(), x: s.x, y: s.y, srch: W.srch.size }; });
  check('solo 尸王夜袭 as the king: you are the king, the computer is the survivor', s0.kp === 0 && s0.me, JSON.stringify(s0));
  await run(GT);
  const s1 = await p.evaluate(() => { const s = W.p[1]; return { x: s.x, y: s.y, srch: W.srch.size, res: JSON.stringify(W.res) }; });
  check('the computer survivor goes searching by day', Math.hypot(s1.x - s0.x, s1.y - s0.y) > 4 && s1.srch > s0.srch, JSON.stringify(s1));
  // the king walks up to it: it shoots
  await p.evaluate(() => { const s = W.p[1], kp = W.p[0], z = zkKing(); s.invT = 9999; s.dead = false; s.down = false; s.downT = 0; s.hp = s.maxHp; s._zkDead = 0; if (s._ai) s._ai.flee = null; let spot = null; for (let r = 9; r < 15 && !spot; r++) for (let k = 0; k < 16 && !spot; k++) { const an = k / 16 * 6.28, x = s.x + Math.cos(an) * r, y = s.y + Math.sin(an) * r; if (inMap(Math.floor(x), Math.floor(y)) && standable(Math.floor(x), Math.floor(y), s.L, 'z') && los(s.x, s.y, aiZ(s) + 1.35, x, y, s.L * FH + 1.4)) spot = [x, y]; }
    kp.x = spot[0]; kp.y = spot[1]; kp.L = s.L; kp.z = surfZ(kp.x, kp.y, kp.L); kp.inp.mx = kp.inp.my = 0; simStep(1 / 60); window.__kh = zkKing().hp; });
  await run(4);
  const s2 = await p.evaluate(() => ({ kh0: Math.round(window.__kh), kh: Math.round(zkKing() ? zkKing().hp : 0), fired: W.t - (W.p[1]._fT || -99) }));
  check('the computer survivor shoots the king when it shows up', s2.kh < s2.kh0 || s2.fired < 2, JSON.stringify(s2));
  await p.evaluate(() => { W.phase = 'night'; W.night = 1; const s = W.p[1], kp = W.p[0]; s.invT = 9999; const sp = vsSpot([[s.x, s.y]], 90, 120); kp.x = sp[0] + 0.5; kp.y = sp[1] + 0.5; kp.L = sp[2]; window.__c0 = Math.hypot(s.x - W.radio.x, s.y - W.radio.y); }); await run(20);
  const s3 = await p.evaluate(() => { const s = W.p[1]; return { d0: +window.__c0.toFixed(1), d: +Math.hypot(s.x - W.radio.x, s.y - W.radio.y).toFixed(1), dead: s.dead }; });
  check('at night it heads back to the camp', s3.d < 9 || s3.d < s3.d0 - 10 || s3.dead, JSON.stringify(s3));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
