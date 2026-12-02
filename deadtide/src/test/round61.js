// Round 61: versus bug fixes — 尸王对战 (the guest plays the king) and 角色对战 (a duel), two real clients
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/r59';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青'); for (const [nm, pg] of [['H', H], ['G', G]]) pg.on('pageerror', e => console.log('ERR', nm, e.message));
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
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
  /* ---------- round 61 fixes ---------- */
  await room('duel', { goal: 5 });
  await H.waitForFunction(() => W.t > W.obj.go + 0.2, null, { timeout: 60000 });
  await G.evaluate(() => { const me = W.p[ME], h = W.p[0]; me.x = h.x + 3; me.y = h.y; me.L = h.L; me.z = surfZ(me.x, me.y, me.L); }); await simWait(H, 0.5);
  const bl = await H.evaluate(() => { const g = W.p[1], h = W.p[0]; g.hp = 100; g.invT = 0; h.hp = 100; gSpecial(3, g.x, g.y, g.z + 0.3, h); return { g: g.hp, h: h.hp }; });
  check('the 爆破 grenade hurts the other player (not the thrower)', bl.g < 100 && bl.h === 100, JSON.stringify(bl));
  await H.evaluate(() => { window.__ev = 0; const f0 = fxEvent; window.fxEvent = e => { if (e.k === 'phurt' && e.p === 1) window.__ev++; return f0(e); }; const g = W.p[1]; g.hp = 100; g.invT = 0; g.burnT = 2; g.burnBy = 0; }); await simWait(H, 2.2);
  const br = await H.evaluate(() => ({ hp: W.p[1].hp, ev: window.__ev }));
  check('burning hurts in 0.25 s chunks (about 8 hurt events for 2 s, not 120)', br.hp < 90 && br.ev <= 10, JSON.stringify(br));
  // shot down in a gyrocopter: the body is on the ground; the camera stays on yourself while dead
  await H.evaluate(() => { const g = W.p[1]; g.veh = 5; g.ride = true; g.alt = 1; g.z = surfZ(g.x, g.y, g.L) + 5; g.L = Math.min(ML - 1, g.L + 2); g.invT = 0; g.hp = 1; hurtPlayer(g, 50, W.p[0]); });
  const dn = await H.evaluate(() => { const g = W.p[1]; return { dead: g.dead, L: g.L, ground: skyTop(g.x, g.y), dz: +(g.z - surfZ(g.x, g.y, g.L)).toFixed(2) }; });
  await simWait(H, 0.6); const cam = await G.evaluate(() => { const me = W.p[ME]; return { dead: me.dead, d: Math.hypot(CAM.tx - me.x, CAM.ty - me.y) }; });
  check('shot down in the air: the body lands; while dead the camera stays on you (no peeking at the other player)', dn.dead && dn.L === dn.ground && dn.dz === 0 && cam.dead && cam.d < 6, JSON.stringify({ dn, cam }));
  const errs = (H.errs || []).concat(G.errs || []); check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
