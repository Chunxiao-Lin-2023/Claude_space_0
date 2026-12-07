// Round 90c: a save puts the run back exactly. Every mode (day / night, one or two players): every zombie field (强化 stage, speed, squads, ids),
// riding, 尸毒 / 猎印 / burning, smoke and swamps, the 尸王's traps, the duel's shield; and a room opened from a save shows the teammate the host's state.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 600, height: 400 } }); await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const errs = []; const mk = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); return p; };
  const A = await mk(), B = await mk();
  const RT = await A.evaluate(() => { window.__dbg.skipDraw = true; const out = [];
    const zcmp = (a) => { const bad = []; let n = 0; for (const z of W.zs) { const o = a[z.id]; if (!o || o.k !== z.k) continue; n++; for (const k in o) if (k[0] !== '_' && k !== 'z' && typeof o[k] !== 'object' && o[k] !== z[k] && !(typeof o[k] === 'number' && Math.abs(o[k] - z[k]) < 1e-3)) bad.push(z.k + '.' + k + ' ' + o[k] + '→' + z[k]); } return { n, bad: bad.slice(0, 4), nb: bad.length }; };
    for (const [md, np, ph] of [['classic', 1, 'night'], ['escape', 2, 'night'], ['nests', 1, 'night'], ['towers', 2, 'day'], ['airdrop', 1, 'night'], ['boss', 2, 'night'], ['siege', 1, 'night'], ['zk', 0, 'night'], ['zk', 1, 'day'], ['duel', 0, 'day']]) {
      localStorage.clear(); SLOT = 0; NETROLE = 'solo';
      if (md === 'zk' || md === 'duel') startSoloVs(md, MODES[md].map || 'town', np, 3); else startGame(777, np > 1 ? ['甲', '乙'] : ['甲'], 'normal', 0, md, MODES[md].map);
      STATE.mode = 'play'; W.demo = false; STATE.paused = true; for (const q of W.p) q.ai = 1; W.p[0].uid = SET.uid;
      for (let k = 0; k < 70 * 60 && !W.over; k++) simStep(1 / 60); if (ph === 'night' && md !== 'duel' && W.phase !== 'night') startNight(); if (ph === 'night') for (let k = 0; k < 25 * 60 && !W.over; k++) simStep(1 / 60);
      for (const q of W.p) if (q.down || q.dead) { q.down = false; q.dead = false; q.hp = q.maxHp; }
      // effects on the survivor that must come back
      const S0 = W.p.find(q => !q.zk), sv = W.p.indexOf(S0); S0._psT = W.t + 5; S0._psN = 2; S0._kMk = W.t + 3; S0.dot = [W.t + 4, 0, W.t + 2]; S0.invT = 1.5; (W.cz = W.cz || []).push({ k: 1, x: S0.x, y: S0.y, z: 0, r: 2, t: 4 }); (W.goo = W.goo || []).push({ x: S0.x + 1, y: S0.y, z: 0, r: 0.5, t: 6, k: 1, g: 0 });
      if (S0.veh || md === 'duel') { if (!S0.veh) { S0.vehs |= 2; S0.veh = 1; } S0.ride = true; }
      const a = {}; for (const z of W.zs) if (z.k !== 'zking') a[z.id] = Object.assign({}, z); const n0 = Object.keys(a).length, evs = W.zs.filter(z => z.ev > 0).length;
      const was = { t: W.t, night: W.night, phase: W.phase, clock: W.clock, res: JSON.stringify(W.res), obj: JSON.stringify(W.obj), stray: W.strayT, cz: W.cz.length, goo: W.goo.length, sh: S0.shield ? 1 : 0, hp: Math.round(S0.hp), x: S0.x.toFixed(2), ride: !!S0.ride, king: W.vs === 'zk' && zkKing() ? zkKing().hidden | 0 : -1 };
      const saved = saveGame(true); const S = loadSlot(SLOT);
      if (np === 2) { startGame(S.seed, ['甲', '乙'], S.diff, 0, S.mode, S.map); W.p[0].uid = SET.uid; applySave(S, seatMap(S, [{ uid: SET.uid, name: '甲' }, { uid: '', name: '乙' }])); } else continueGame(SLOT);
      STATE.paused = true; const S1 = W.p[sv];
      const now = { t: W.t, night: W.night, phase: W.phase, clock: W.clock, res: JSON.stringify(W.res), obj: JSON.stringify(W.obj), stray: W.strayT, cz: (W.cz || []).length, goo: (W.goo || []).length, sh: S1.shield ? 1 : 0, hp: Math.round(S1.hp), x: S1.x.toFixed(2), ride: !!S1.ride, king: W.vs === 'zk' && zkKing() ? zkKing().hidden | 0 : -1 };
      const fx = { ps: S1._psT === S0._psT && S1._psN === 2, mk: S1._kMk === S0._kMk, dot: JSON.stringify(S1.dot) === JSON.stringify(S0.dot.map(r2)), inv: S1.invT === 1.5 };
      const zc = zcmp(a); let err = ''; try { for (let k = 0; k < 600 && !W.over; k++) simStep(1 / 60); } catch (e) { err = e.message; }
      const diff = Object.keys(was).filter(k => k !== 'obj' && was[k] !== now[k] && !(typeof was[k] === 'number' && Math.abs(was[k] - now[k]) < 0.01));
      if (was.obj !== now.obj) { const o1 = JSON.parse(was.obj), o2 = JSON.parse(now.obj); for (const k of new Set([...Object.keys(o1), ...Object.keys(o2)])) { const u = JSON.stringify(o1[k]), v = JSON.stringify(o2[k]); if (u !== v && !(k === 'lastHp')) diff.push('obj.' + k); } }
      out.push({ md: md + np + ph, saved, n0, evs, zn: zc.n, zbad: zc.nb, zex: zc.bad, diff, fx, err, sz: JSON.stringify(S).length, was: [was.ride, was.king, was.sh], now: [now.ride, now.king, now.sh] });
    }
    return out; });
  for (const r of RT) {
    check(r.md + ': saved, every zombie back with every field (' + r.n0 + ' zombies, ' + r.evs + ' 强化)', r.saved && r.zn === r.n0 && r.zbad === 0, JSON.stringify({ zn: r.zn, bad: r.zbad, ex: r.zex, size: r.sz }));
    check(r.md + ': clock, resources, objective, smoke / puddles, the survivor (hp, place, riding, shield), the king', r.diff.length === 0 && !r.err, JSON.stringify({ diff: r.diff, err: r.err, was: r.was, now: r.now }));
    check(r.md + ': 尸毒, 猎印, burning / bleeding, i-frames back', r.fx.ps && r.fx.mk && r.fx.dot && r.fx.inv, JSON.stringify(r.fx));
  }
  // a room opened from a save: what the teammate sees matches the host
  for (const md of ['siege', 'zk']) {
    const H = await A.evaluate((md) => { localStorage.clear(); SLOT = 0; NETROLE = 'solo'; window.__dbg.skipDraw = true;
      if (md === 'zk') { startSoloVs('zk', 'town', 1, 3); } else startGame(4242, ['房主', '小青'], 'normal', 0, md, MODES[md].map); W.p[0].uid = SET.uid; W.p[1].uid = 'g1'; STATE.mode = 'play'; W.demo = false; STATE.paused = true; for (const q of W.p) q.ai = 1;
      for (let k = 0; k < 60 * 60; k++) simStep(1 / 60); if (W.phase !== 'night') startNight(); for (let k = 0; k < 20 * 60; k++) simStep(1 / 60); for (const q of W.p) if (q.down || q.dead) { q.down = false; q.dead = false; q.hp = q.maxHp; }
      saveGame(true); const S = loadSlot(SLOT);
      const msgs = []; NETROLE = 'host'; NET.guestName = '小青'; NET.guestUid = 'g1'; NET.seen = performance.now(); NET.gctl = { open: true, label: 'ctl', send: s => msgs.push(s) }; NET.gsnap = { open: true, label: 'snap', send: s => msgs.push(s) };
      hostFromSave(S, SLOT); for (const q of W.p) q.ai = 0; W.p[1].ai = 0; NET.sT = 0; hostNetTick(1 / 60); NET.seen = performance.now();
      const z = zkKing(); const d = { t: +W.t.toFixed(1), ph: W.phase, n: W.night, res: JSON.stringify(RES.map(r => W.res[r.k])), zn: W.zs.length, ev: W.zs.filter(q => q.ev > 0).length, ids: W.zs.map(q => q.id).sort((a, b) => a - b).join(), p: W.p.map(q => [Math.round(q.x), Math.round(q.y), Math.ceil(q.hp), q.wpn, q.owned.join(''), q.vehs || 0]), king: z ? z.hidden | 0 : -1, obj: Object.keys(W.obj).length };
      NETROLE = 'solo'; NET.gctl = null; NET.gsnap = null; return { msgs, d }; }, md);
    const G = await B.evaluate((msgs) => { window.__dbg.skipDraw = true; NETROLE = 'guest'; for (const s of msgs) guestRecv(JSON.parse(s)); STATE.mode = 'play'; for (const s of msgs) { const m = JSON.parse(s); if (m.t === 's') guestRecv(m); }
      const z = W.vs === 'zk' ? W.zs.find(q => q.k === 'zking') : null; const d = { t: +W.t.toFixed(1), ph: W.phase, n: W.night, res: JSON.stringify(RES.map(r => W.res[r.k])), zn: W.zs.length, ev: W.zs.filter(q => q.ev > 0).length, ids: W.zs.map(q => q.id).sort((a, b) => a - b).join(), p: W.p.map(q => [Math.round(q.x), Math.round(q.y), Math.ceil(q.hp), q.wpn, q.owned.join(''), q.vehs || 0]), king: z ? z.hidden | 0 : -1, obj: Object.keys(W.obj || {}).length };
      NETROLE = 'solo'; return d; }, H.msgs);
    const bad = Object.keys(H.d).filter(k => JSON.stringify(H.d[k]) !== JSON.stringify(G[k]));
    check(md + ' room from a save: the teammate sees the host\'s night, clock, resources, zombies (ids, 强化), players, king, objective', bad.length === 0, JSON.stringify(bad.map(k => [k, String(JSON.stringify(H.d[k])).slice(0, 80), String(JSON.stringify(G[k])).slice(0, 80)])));
  }
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
