// Round 75 measurement: a survivor flees in a straight line (on foot / bike / motorbike), the king chases in each form spamming its left button
// (and, with RMB=1, its right-button skill whenever ready). Prints hits, damage, dismounts and the gap after T seconds. Env: FORMS=0,1,2,3,4 VEHS=0,1,2 NIGHT=0 T=12 RMB=0
const { chromium } = require('playwright');
(async () => {
  const FORMS = (process.env.FORMS || '0,1,2,3,4').split(',').map(Number), VEHS = (process.env.VEHS || '0,1,2').split(',').map(Number), NIGHT = +(process.env.NIGHT || 0), T = +(process.env.T || 12), RMB = +(process.env.RMB || 0);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { NETROLE = 'solo'; startGame(7575, ['王', '人'], 'normal', 0, 'zk', 'desert', 0, 5); });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  const res = await p.evaluate(({ FORMS, VEHS, NIGHT, T, RMB }) => {
    STATE.paused = true; window.aiTick = () => {}; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.ai = 0; S.ai = 1; K.ai = 0;
    // the longest open, level straight run along +x
    let best = null; for (let y = 40; y < MH - 40; y += 3) { let run = 0, x0 = 0, L0 = -1; for (let x = 20; x < MW - 20; x++) { const L = gAt(x, y); let ok = L === L0 || run === 0; for (let dy = -2; dy <= 2 && ok; dy++) { const Lq = gAt(x, y + dy); if (Lq !== L || !openCell(x, y + dy, 0) || W.blk[ci(x, y + dy, L)] || ttAt(x, y + dy) === TT.water || skyTop(x + 0.5, y + dy + 0.5) > L) ok = false; }
      if (ok) { if (!run) { x0 = x; L0 = L; } run++; if (!best || run > best[2]) best = [x0, y, run, L0]; } else { run = 0; L0 = -1; } } }
    const out = { strip: best }; W.zs = W.zs.filter(q => q === z);
    const step = n => { for (let k = 0; k < n; k++) simStep(1 / 60); };
    for (const f of FORMS) for (const v of VEHS) {
      W.phase = NIGHT ? 'night' : 'day'; W.zs = W.zs.filter(q => q === z); W.cz = []; O.kf = f; K.kf = f; O.kfT = 0; O.kc = 0; O.lsC = 0; O.ls = 0; O.bc = 0; O.ck = 0; z.ck = 0; O.hk = null; O.ce = O.ce || []; for (let i = 0; i < 8; i++) O.ce[i] = 0;
      const y = best[1] + 0.5, L = best[3]; K.x = best[0] + 2.5; K.y = y; K.L = f === 4 ? skyTop(K.x, K.y) : L; K.vx = K.vy = K.kbx = K.kby = 0; K.jz = f === 4 ? VS.zk.flyH : 0; K.kChg = null; K.kDig = null; K.kLeap = null;
      S.x = K.x + 6; S.y = y; S.L = L; S.z = surfZ(S.x, S.y, L); S.vx = S.vy = S.kbx = S.kby = 0; S.hp = S.maxHp = 100000; S.dead = false; S.down = false; S.invT = 0; S._psT = 0; S._psN = 0; S.medT = 0;
      if (v) { S.vehs = 255; S.veh = v; S.ride = true; S.mform = 0; } else S.ride = false;
      z.x = K.x; z.y = K.y; z.z = K.z = surfZ(K.x, K.y, K.L) + (f === 4 ? VS.zk.flyH : 0);
      const r = { f, v, hits: 0, dmg: 0, off: 0, gapMin: 99 }, h0 = O.st.hits; let rideWas = S.ride;
      for (let t = 0; t < T * 60; t++) {
        S.inp = { mx: 1, my: 0, fire: 0 }; if (S.x > best[0] + best[2] - 6 && K.x > best[0] + 4) { const sh = Math.min(S.x, K.x) - (best[0] + 3); S.x -= sh; K.x -= sh; z.x -= sh; z._px = (z._px || z.x) - sh; } /* an endless straight road: slide both back together */
        const dx = S.x - K.x, dy = S.y - K.y, d = Math.hypot(dx, dy); K.aim = Math.atan2(dy, dx); K.aimPt = { x: S.x, y: S.y, z: S.z != null ? S.z : surfZ(S.x, S.y, S.L) };
        K.inp = { mx: dx / (d || 1), my: dy / (d || 1), fire: 1 };
        if (RMB && t % 6 === 0) { const sk = VS.zk.forms[f].sk; if ((O.ce[sk] || 0) <= W.t) { try { zkAct(K, { s: 'r', x: S.x, y: S.y }); } catch (e) {} } }
        step(1); if (rideWas && !S.ride) { r.off++; S._offT = W.t; } rideWas = S.ride; if (v && !S.ride && W.t - S._offT > 0.8) { S.ride = true; S.veh = v; rideWas = true; } /* a player gets straight back on */ r.gapMin = Math.min(r.gapMin, Math.hypot(S.x - K.x, S.y - K.y));
        if (S.hp < 1000) S.hp = 100000; if (S.down || S.dead) { S.down = false; S.dead = false; } }
      r.hits = O.st.hits - h0; r.dmg = Math.round((100000 - S.hp) / aiK().svT); /* undo the computer survivor's damage discount */ r.gap = +Math.hypot(S.x - K.x, S.y - K.y).toFixed(1); r.gapMin = +r.gapMin.toFixed(1); out[f + '/' + v] = r; }
    return out; }, { FORMS, VEHS, NIGHT, T, RMB });
  console.log('strip', JSON.stringify(res.strip)); delete res.strip;
  const FN = ['尸王', '恶狼', '毒蛇', '毒蛙', '尸蝠'], VN = ['步行', '自行车', '摩托'];
  for (const k in res) { const r = res[k]; console.log(FN[r.f] + ' vs ' + VN[r.v] + ': hits ' + r.hits + ', dmg ' + r.dmg + ', off ' + r.off + ', gap ' + r.gap + ' (min ' + r.gapMin + ')'); }
  if (errs.length) console.log('ERR', errs.slice(0, 3).join(' | '));
  await b.close();
})();
