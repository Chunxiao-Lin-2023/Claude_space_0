// Round 74: the 尸王's 跃斩 (claw with nobody in reach pounces at someone 3–8 ahead); the five forms rebuilt like the 神兽 (sculpted, skinned);
// 赤刃 holds its 太刀 properly (the guard points the blade forward and up, both hands on the hilt) and slings the scabbard across its back
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 620 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await p.evaluate(() => { NETROLE = 'solo'; startGame(7474, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5); window.__dbg.skipDraw = false; });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  // 跃斩 (host-side, stepped by hand)
  const L = await p.evaluate(() => { window.__dbg.skipDraw = true; STATE.paused = true; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.phase = 'day'; W.night = 1; const out = {};
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), Lq = gAt(x, y); let g = true; for (let dx = -3; dx <= 12 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== Lq || !openCell(x + dx, y + dy, 0) || W.blk[ci(x + dx, y + dy, Lq)] || ttAt(x + dx, y + dy) === TT.water || skyTop(x + dx + 0.5, y + dy + 0.5) > Lq) g = false; if (g) P = [x, y, Lq]; }
    const put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; q.jz = 0; q.kbx = q.kby = 0; };
    W.zs = W.zs.filter(q => q === z);
    const run = (dist, fire) => { O.kf = 0; K.kf = 0; O.kc = 0; O.lsC = 0; O.pj = null; O.wu = null; O.stg = 0; O.kr = 0; O.ck = 0; z.ck = 0; put(K, P[0] + 0.5, P[1] + 0.5); put(S, P[0] + 0.5 + dist, P[1] + 0.5); z.x = K.x; z.y = K.y; z.z = K.z; z.face = 0;
      S.hp = S.maxHp = 1000; S.invT = 0; S.ride = false; S.down = false; K.aim = 0; K.aimPt = { x: S.x, y: S.y, z: S.z }; K.inp = { mx: 0, my: 0, fire: 1 }; const r = { x0: K.x };
      for (let k = 0; k < 3; k++) simStep(1 / 60); K.inp.fire = 0; r.leap = !!O.pj; for (let k = 0; k < 45; k++) simStep(1 / 60); r.moved = +(K.x - r.x0).toFixed(2); r.hurt = Math.round(1000 - S.hp); r.gap = +(S.x - K.x).toFixed(2); r.cd = +((O.lsC || 0) - W.t).toFixed(2); r.stg = O.stg > W.t; return r; };
    out.far = run(6.5);
    // again straight away: still cooling down, no second pounce
    O.kc = 0; put(S, K.x + 6, K.y); S.hp = 1000; K.inp = { mx: 0, my: 0, fire: 1 }; K.aimPt = { x: S.x, y: S.y, z: S.z }; const x1 = K.x; for (let k = 0; k < 3; k++) simStep(1 / 60); K.inp.fire = 0; for (let k = 0; k < 30; k++) simStep(1 / 60); out.again = +(K.x - x1).toFixed(2);
    out.near = run(2.2); out.tooFar = run(19); /* (round 76) aimed past its 15-cell reach: it jumps 15 toward it and misses */
    STATE.paused = false; window.__dbg.skipDraw = false; return out; });
  check('跃斩: someone 6.5 ahead, nobody in reach → it crouches, jumps to the aim point and the landing hits them', L.far.leap && L.far.moved > 5.5 && L.far.hurt > 0 && L.far.gap < 1.5 && !L.far.stg, JSON.stringify(L.far));
  check('someone already in reach → a plain claw, no pounce', !L.near.leap && Math.abs(L.near.moved) < 0.6 && L.near.hurt > 0, JSON.stringify(L.near));
  check('aimed beyond its reach (15 since round 76) → it jumps at most 15, lands short and staggers', L.tooFar.leap && L.tooFar.moved <= 15.1 && L.tooFar.moved > 2 && L.tooFar.hurt === 0 && L.tooFar.stg, JSON.stringify(L.tooFar));
  check('the pounce has a cooldown (no second one right away; 2 s since round 75)', L.far.cd > 1.0 && Math.abs(L.again) < 0.8, JSON.stringify({ cd: L.far.cd, again: L.again }));
  // the forms: built the 神兽 way
  const m = []; for (let f = 0; f < 5; f++) { await p.evaluate(() => { W.obj.kfT = 0; const me = W.p[0]; W.zs.forEach(z => { if (z.k !== 'zking') z.hp = 0; }); }); await p.keyboard.press(String(f + 1)); await p.waitForTimeout(900);
    m.push(await p.evaluate(f => { const R = KF.forms[f], U = R.userData.g.userData; let sk = 0, tubes = 0, n = 0; R.traverse(o => { if (o.isSkinnedMesh) sk++; if (o.isMesh) n++; if (o.isMesh && o.frustumCulled === false && !o.isSkinnedMesh) tubes++; });
      return { f, vis: KF.forms.map(g => g && g.visible ? 1 : 0).join(''), sk, tubes, n, heads: (U.heads || U.crests || []).length, coin: !!U.coin, mane: !!U.mane, pbr: R.userData.mats.some(q => q.type === 'MeshStandardMaterial'), bones: U.B ? Object.keys(U.B).length : 0 }; }, f)); }
  check('five forms, only the current one shown', m.every(r => r.vis.split('').map(Number).every((v, i) => v === (i === r.f ? 1 : 0))), m.map(r => r.vis).join(' '));
  check('sculpted, skinned bodies with PBR (饕餮 18 bones, 天狗 18, 金蟾 10, 鬼车 7) and the 相柳 laid as tubes', m[0].sk === 1 && m[0].bones === 18 && m[1].bones === 18 && m[3].bones === 10 && m[4].bones === 7 && m[2].tubes >= 4 && m.every(r => r.pbr), JSON.stringify(m));
  check('饕餮 and 天狗 burn (mane), 相柳 and 鬼车 have three heads, 金蟾 holds the coin', m[0].mane && m[1].mane && m[2].heads === 3 && m[4].heads === 3 && m[3].coin, JSON.stringify(m.map(r => [r.mane, r.heads, r.coin])));
  const ck = await p.evaluate(async () => { W.obj.kfT = 0; return 0; }); void ck; await p.keyboard.press('3'); await p.waitForTimeout(600);
  const fade = await p.evaluate(async () => { const z = zkKing(); z.ck = 1; await new Promise(r => setTimeout(r, 300)); { const t0 = W.t; await new Promise(r => { const f = () => W.t - t0 > 1.2 ? r() : setTimeout(f, 100); f(); }); } /* (round 78) it fades over ~0.9 s of game time */ const ms = KF.forms[2].userData.mats; const mx = Math.max(...ms.map(q => q.opacity)); z.ck = 0; W.obj.ck = 0; return mx; });
  check('cloaked: every material fades (no glowing eyes left behind)', fade < 0.5, fade);
  // the king's idle arms hang with the talons down (not held out like a brush)
  const arm = await p.evaluate(async () => { W.obj.kfT = 0; return 0; }); void arm; await p.keyboard.press('1'); await p.waitForTimeout(900);
  const tal = await p.evaluate(() => { const R = KF.forms[0], U = R.userData.g.userData, h = U.B.haL, e = U.B.elL; R.updateMatrixWorld(true); const a = new THREE.Vector3(), c = new THREE.Vector3(); e.getWorldPosition(a); h.getWorldPosition(c); return +(c.y - a.y).toFixed(2); });
  check('idle: the forearm hangs (the hand below the elbow)', tal < -0.3, tal);
  // 赤刃: guard between cuts
  const sw = await p.evaluate(async () => { const me = W.p[ME]; startGame(7475, ['A'], 'normal', 0, 'classic', 'desert', 0); await new Promise(r => setTimeout(r, 1500)); const q = W.p[ME]; W.zs.length = 0; W.phase = 'day';
    Object.assign(q, { vehs: 254, veh: 2, ride: true, mform: 1, mtr: 0, mh: [], bat: 120, mcd: 0, gcd: 0, evoOn: false, evo: 0 }); q.aim = 0; window.__dbg.aimAt = () => ({ x: q.x + 5, y: q.y, z: q.z + 1 });
    const iv = setInterval(() => { q._mpT = 0.85; q._mcombo = 0; q._ly = 0; }, 5); await new Promise(r => setTimeout(r, 5000)); clearInterval(iv); void me;
    const mm = OBJ.pl[ME].mech, J = mm.userData.J; mm.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mm.matrixWorld).invert();
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), pom = new THREE.Vector3(), lf = new THREE.Vector3(); J.kat.localToWorld(p0.set(0, 0, 0)); J.kat.localToWorld(p1.set(1, 0, 0)); J.kat.localToWorld(pom.set(-0.36, 0, 0)); J.arms[1].fist.getWorldPosition(lf);
    [p0, p1, pom, lf].forEach(v => v.applyMatrix4(inv)); const d = p1.clone().sub(p0).normalize(); const sb = J.katSheathed.parent; const s0 = new THREE.Vector3(), s1 = new THREE.Vector3(); sb.localToWorld(s0.set(0, 0, 0)); sb.localToWorld(s1.set(1.6, 0, 0)); s0.applyMatrix4(inv); s1.applyMatrix4(inv);
    return { vis: J.kat.visible, d: [d.x, d.y, d.z].map(v => +v.toFixed(2)), hand: +lf.distanceTo(pom).toFixed(2), sb0: [s0.x, s0.y, s0.z].map(v => +v.toFixed(2)), sb1: [s1.x, s1.y, s1.z].map(v => +v.toFixed(2)) }; });
  check('赤刃 guard: the blade points forward and up (it pointed backwards)', sw.vis && sw.d[0] > 0.4 && sw.d[1] > 0.3, JSON.stringify(sw));
  check('赤刃 guard: the left hand is on the hilt', sw.hand < 0.55, sw.hand);
  check('the scabbard rides across the back (behind the body, high right → low left)', sw.sb0[0] < -0.2 && sw.sb1[0] < 0 && sw.sb0[1] > sw.sb1[1] + 0.8 && sw.sb0[2] < sw.sb1[2], JSON.stringify([sw.sb0, sw.sb1]));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
