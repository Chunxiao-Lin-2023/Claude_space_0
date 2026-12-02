// Round 61: soak — both versus modes played at random by two real clients for a few in-game minutes; looks for page errors, NaN, desync, stuck states, big snapshots
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/r59'; const GT = +(process.env.GT || 150);
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text().slice(0, 200)); }); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青');
  let ok = true; const issues = []; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const room = async (mode, extra) => {
    await H.evaluate(([m, e]) => { Object.assign(SET, { mode: m, map: 'town', diff: 'normal' }, e); }, [mode, extra || {}]);
    if (await H.evaluate(() => !NET.peer)) {
      await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
      const code = await H.evaluate(() => NET.code);
      await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
      await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });
    } else { await H.evaluate(() => $('oLobby').click()); await G.waitForFunction(() => STATE.mode === 'lobby', null, { timeout: 10000 }); }
    await H.evaluate(() => sendLobby()); await G.waitForFunction(m => NET.mode === m, mode, { timeout: 10000 });
    await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
    await H.evaluate(i => document.querySelector(i).click(), '#lStart');
    await G.waitForFunction(m => STATE.mode === 'play' && W && W.mode === m, mode, { timeout: 30000 }); await H.waitForFunction(() => W.t > 1.5, null, { timeout: 90000 });
  };
  // in-page random driver: every call presses / releases things at random
  const driver = () => { window.__rnd = window.__rnd || { keys: {} };
    window.__drive = (role) => { const me = W.p[ME], R = Math.random; const K = (k, on) => { INP.keys[k] = on; };
      for (const k of ['w', 'a', 's', 'd']) K(k, R() < 0.3);
      const foe = W.p.find(q => q !== me && !q.gone) || null, kz = typeof zkKing === 'function' ? zkKing() : null, tgt = role === 'king' ? (foe && !foe.dead ? foe : null) : role === 'surv' ? kz : foe;
      window.__dbg.aimAt = () => tgt && R() < 0.8 ? { x: tgt.x + (R() - 0.5) * 2, y: tgt.y + (R() - 0.5) * 2, z: (tgt.z || 0) + 1 } : { x: me.x + (R() - 0.5) * 16, y: me.y + (R() - 0.5) * 16, z: 1 };
      INP.mL = R() < 0.55;
      if (role === 'king') { const n = Math.floor(R() * 12); if (n < 5) { zkSkill(n, 'down'); if (n === 3) setTimeout(() => zkSkill(3, 'up'), 250); } return; }
      const r = R();
      if (r < 0.08) act('wpn', Math.floor(R() * NW)); else if (r < 0.12) { const t = tgt || me; act('nade', { x: t.x, y: t.y, z: t.z || 0, gt: Math.floor(R() * 4) }); }
      else if (r < 0.16) act('ride', [0, 1, 2, 4, 5, 6, 7][Math.floor(R() * 7)]); else if (r < 0.2 && me.ride) act('xform'); else if (r < 0.22) act('med'); else if (r < 0.25 && inMech(me)) act('nade', null);
      else if (r < 0.27) act('knife', -1); else if (r < 0.29 && role === 'duel') act('armset', Math.floor(R() * 3)); else if (r < 0.3) act('reload');
    }; };
  for (const pg of [H, G]) await pg.evaluate(driver);
  const finite = v => typeof v === 'number' && isFinite(v);
  const audit = (pg, who) => pg.evaluate(() => { const bad = []; const f = v => typeof v === 'number' && isFinite(v);
    for (const p of W.p) { for (const k of ['x', 'y', 'z', 'hp']) if (!f(p[k])) bad.push('p' + p.i + '.' + k + '=' + p[k]); if (p.hp > (p.maxHp || 100) + 0.5) bad.push('p' + p.i + ' hp>max ' + p.hp); if (!(p.L >= 0 && p.L < ML)) bad.push('p' + p.i + '.L=' + p.L); }
    for (const z of W.zs) { if (!f(z.x) || !f(z.y) || !f(z.z) || !f(z.hp)) { bad.push('z ' + z.k + ' ' + [z.x, z.y, z.z, z.hp].join()); break; } if (z.pv != null) bad.push('stand-in left in W.zs'); }
    if (W.obj && W.obj.zq != null && !f(W.obj.zq)) bad.push('zq ' + W.obj.zq);
    return { bad, t: W.t, n: W.night, ph: W.phase, over: W.over, obj: JSON.stringify(W.obj).length, zs: W.zs.length }; });
  const run = async (role, gameT, every) => {
    const t0 = await H.evaluate(() => W.t); let k = 0, maxObj = 0, maxZs = 0;
    while ((await H.evaluate(() => W.t)) - t0 < gameT) {
      await H.evaluate(r => window.__drive(r), role === 'zk' ? 'surv' : 'duel'); await G.evaluate(r => window.__drive(r), role === 'zk' ? 'king' : 'duel');
      await H.waitForTimeout(350);
      if (++k % 6 === 0) { const a = await audit(H), g = await audit(G); maxObj = Math.max(maxObj, a.obj); maxZs = Math.max(maxZs, a.zs);
        for (const x of a.bad) issues.push('H ' + role + ' t' + a.t.toFixed(0) + ': ' + x); for (const x of g.bad) issues.push('G ' + role + ' t' + g.t.toFixed(0) + ': ' + x);
        if (every) await every(a); if (a.over) break; }
    }
    return { maxObj, maxZs };
  };
  /* ---------- 尸王对战 ---------- */
  await room('zk', { kp: 1 });
  let lastPh = '', phT = 0;
  const zr = await run('zk', GT, async a => {
    await H.evaluate(() => { const O = W.obj; if (O.downs >= 2) { O.downs = 0; objChanged(); } O.zq = Math.max(O.zq, 80); });
    if (a.ph !== lastPh) { lastPh = a.ph; phT = a.t; }
    if (a.t - phT > 25) await H.evaluate(() => { if (W.phase === 'day') W.clock = 0.2; else W.nightT = BAL.nightMin(W.night) + 1; }); // hop day ↔ night
    if (Math.random() < 0.12) await H.evaluate(() => { const z = W.zs.find(z => z.ctl != null && z.hp > 0); if (z) hurtZombie(z, 1e6, W.p[0]); });
    if (Math.random() < 0.5) await G.evaluate(() => { const me = W.p[ME], s = W.p[0]; if (s.dead || me.kLeap || me.kDig || !zkKing()) return; for (let k = 0; k < 12; k++) { const a = Math.random() * 6.28, x = s.x + Math.cos(a) * 1.6, y = s.y + Math.sin(a) * 1.6, L = s.L; if (inMap(Math.floor(x), Math.floor(y)) && standable(Math.floor(x), Math.floor(y), L, 'z')) { me.x = x; me.y = y; me.L = L; break; } } });
  });
  const zs = await H.evaluate(() => ({ night: W.night, downs: W.obj.downs, kills: W.obj.kills, over: W.over, sum: W.obj.st.sum, hits: W.obj.st.hits })), zg = await G.evaluate(() => ({ downs: W.obj.downs, kills: W.obj.kills }));
  console.log('zk', JSON.stringify({ zs, zg, zr }));
  check('尸王对战 soak: nights passed, the king died and came back, skills were used', zs.night >= 2 && zs.kills >= 1 && zs.sum > 0, JSON.stringify(zs));
  await H.waitForTimeout(1500); const zg2 = await G.evaluate(() => ({ downs: W.obj.downs, kills: W.obj.kills })), zh2 = await H.evaluate(() => ({ downs: W.obj.downs, kills: W.obj.kills }));
  check('尸王对战: both screens agree on knock-downs and king deaths', JSON.stringify(zg2) === JSON.stringify(zh2), JSON.stringify({ zg2, zh2 }));
  check('尸王对战: W.obj stays small enough to resend (< 12 KB)', zr.maxObj < 12000, zr.maxObj);
  /* ---------- 角色对战 ---------- */
  await H.evaluate(() => { if (!W.over) endGame('win', 'soak'); }); await H.waitForTimeout(500);
  await room('duel', { goal: 10 });
  let zoneHop = false;
  // (round 64) a duel starts bare and 90 apart: hand out everything and keep them in reach of each other, so the random play fights
  await H.evaluate(() => { for (const p of W.p) { p.owned = WPN.map(() => 1); p.ammo = WPN.map(w => w.mag * 10); p.vehs = VMASK; p.arm = 511; } W.obj.mc = W.p.map(() => 1); objChanged(); });
  const pull = async () => { const h = await H.evaluate(() => [W.p[0].x, W.p[0].y, W.p[0].L, Math.hypot(W.p[0].x - W.p[1].x, W.p[0].y - W.p[1].y), W.p[1].dead]); if (h[3] > 25 && !h[4]) await G.evaluate(h => { const me = W.p[ME]; me.x = h[0] + 6; me.y = h[1]; me.L = h[2]; me.z = surfZ(me.x, me.y, me.L); }, h); };
  await pull();
  const dr = await run('duel', GT, async a => {
    await pull();
    await H.evaluate(() => { const O = W.obj; if (Math.max(...O.sc) >= O.goal - 1) { O.sc = O.sc.map(() => 0); objChanged(); } O.end = W.t + 300; });
    if (!zoneHop && a.t > 70) { zoneHop = true; await H.evaluate(() => { W.obj.zone.t0 = W.t - W.obj.zone.T * 0.8; objChanged(); }); }
    const stuck = await H.evaluate(() => W.p.filter(p => p.dead && p.downT < -2).map(p => p.i)); if (stuck.length) issues.push('duel: dead and not coming back: ' + stuck.join());
  });
  const ds = await H.evaluate(() => ({ dm: W.obj.dm.map(Math.round), drops: W.obj.drops.length, got: W.obj.drops.filter(q => q.got).length, kills: W.p.map(p => p.kills), Z: vsZone() }));
  console.log('duel', JSON.stringify({ ds, dr }));
  check('角色对战 soak: both did damage, there were kills, drops fell, the ring shrank', ds.dm.every(d => d > 0) && ds.kills.some(k => k > 0) && ds.drops > 0 && ds.Z.r < 46, JSON.stringify(ds));
  // the end by time: sudden death
  await H.evaluate(() => { const O = W.obj; O.sc = [2, 2]; O.end = W.t + 0.1; objChanged(); }); await H.waitForTimeout(1500);
  const sd = await H.evaluate(() => W.obj.sd); check('time up level → sudden death', sd === 1, sd);
  for (const pg of [H, G]) await pg.evaluate(() => { INP.mL = false; INP.keys = {}; });
  const errs = (H.errs || []).map(e => 'H ' + e).concat((G.errs || []).map(e => 'G ' + e));
  check('no NaN / bad state found', !issues.length, issues.slice(0, 8).join(' | '));
  check('no page errors', !errs.length, [...new Set(errs)].slice(0, 6).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
