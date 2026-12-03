// Round 83 probe: how the computer survivor does against the computer king in 尸王夜袭 (DIFF, ZT seconds, MAP)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const NL = !!process.env.NL, DIFF = process.env.DIFF || 'normal', ZT = +(process.env.ZT || 900), MAP = process.env.MAP || 'town';
  await p.evaluate(([d, m]) => { window.__dbg.skipDraw = true; SET.diff = d; startSoloVs('zk', m, 0, 5); W.p[0].ai = 1; STATE.paused = true;
    window.__P = { n: 0, fire: 0, see: 0, seeZ: 0, seeK: 0, ride: 0, near3: 0, use: 0, flee: 0, kills0: 0, dmgK: 0, bitten: 0, hp0: 0, spots: 0, lastSr: 0, idle: 0 };
    const S = W.p[1]; window.__P.kills0 = S.kills || 0; window.__P.src = {}; const H = window.hurtPlayer; window.hurtPlayer = function (q, d, s) { if (q === W.p[1] && W.phase === 'night' && !q.dead && !(q.invT > 0)) { const k = s ? (s.k || (s.dot ? 'dot' : '?')) + (s.kmin ? '*' : '') + (s.ev ? s.ev : '') : 'none'; __P.src[k] = Math.round((__P.src[k] || 0) + d); } return H(q, d, s); };
  }, [DIFF, MAP]);
  const chunk = sec => p.evaluate(sec => { const P = __P, S = W.p[1]; for (let k = 0; k < sec * 60 && !W.over; k++) { const hp = S.hp, z = zkKing(), kh = z ? z.hp : 0; simStep(1 / 60); const A = S._ai || {};
      P.n++; if (S.inp.fire) P.fire++; if (A.see) P.see++; if (S.ride) P.ride++; if (S.inp.use) P.use++; if (A.flee && W.t < A.flee.t) P.flee++;
      if (Math.hypot(S.inp.mx || 0, S.inp.my || 0) < 0.1 && !S.inp.use && !S.inp.fire && !S.dead && !S.down) P.idle++;
      let n3 = 0; for (const q of W.zs) if (q.hp > 0 && !q.zking && Math.hypot(q.x - S.x, q.y - S.y) < 3) n3++; if (n3) P.near3++;
      if (S.hp < hp && !S.dead) P.bitten += hp - S.hp; const z2 = zkKing(); if (z && z2 === z && z2.hp < kh) P.dmgK += kh - z2.hp; }
    return { t: Math.round(W.t), ph: W.phase[0] + W.night, downs: W.obj.downs, kills: (S.kills || 0) - P.kills0, hp: Math.round(S.hp), score: +zkScore().toFixed(1), lv: W.obj.lv, srch: W.srch.size, wpn: S.wpn, owned: S.owned.map(x => x ? 1 : 0).join(''), veh: S.veh, ride: S.ride ? 1 : 0, zs: W.zs.filter(q => q.hp > 0).length, sum: W.obj.st.sum, over: W.over,
      pct: { fire: +(P.fire / P.n * 100).toFixed(1), see: +(P.see / P.n * 100).toFixed(1), ride: +(P.ride / P.n * 100).toFixed(1), use: +(P.use / P.n * 100).toFixed(1), flee: +(P.flee / P.n * 100).toFixed(1), idle: +(P.idle / P.n * 100).toFixed(1), near3: +(P.near3 / P.n * 100).toFixed(1) }, bitten: Math.round(P.bitten), dmgK: Math.round(P.dmgK) }; }, sec);
  for (let t = 0; t < ZT; ) { const night = await p.evaluate(() => W.phase === 'night'), st = night && NL ? 5 : 60; t += st; const s = await chunk(st); if (night && NL) { const x = await p.evaluate(() => { const S = W.p[1], A = S._ai || {}, k = zkKing(), K = W.p[W.kp]; return { kd: k ? Math.round(Math.hypot(k.x - S.x, k.y - S.y)) : -1, kf: K && K.zf, th: A.th ? [+A.th.n.toFixed(1), Math.round(A.th.nd), A.th.n12] : 0, esc: A.esc ? 1 : 0, fl: A.flee && W.t < A.flee.t ? 1 : 0, cd: Math.round(Math.hypot(W.radio.x - S.x, W.radio.y - S.y)), veh: S.ride ? S.veh : 0, inv: +(S.invT || 0).toFixed(1), dead: S.dead ? 1 : 0, down: S.down ? 1 : 0, meds: S.meds, src: JSON.stringify(__P.src) }; });  await p.evaluate(() => { __P.src = {}; }); console.log('  N', s.t, 'hp', s.hp, 'downs', s.downs, JSON.stringify(x)); } else console.log(JSON.stringify(s)); if (s.over) break; }
  console.log('errors', errs.slice(0, 3).join(' | ')); await b.close();
})();
