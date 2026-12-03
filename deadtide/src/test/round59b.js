// Round 59b: the host plays the king; screenshots of both screens (PC) and the king on an iPad-size touch screen
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/r59';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name, vp) => { const c = await b.newContext({ viewport: vp || { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */ await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青', { width: 1180, height: 820 });
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await H.evaluate(() => { SET.mode = 'zk'; SET.map = 'town'; SET.kp = 0; });
  await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
  const code = await H.evaluate(() => NET.code);
  await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
  await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });
  await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
  await H.evaluate(i => document.querySelector(i).click(), '#lStart');
  await G.waitForFunction(() => STATE.mode === 'play' && W && W.p.length === 2, null, { timeout: 30000 });
  await H.waitForFunction(() => W.t > 1, null, { timeout: 90000 }); await simWait(H, 1);
  const s0 = await H.evaluate(() => ({ me: zkMe(), kp: W.kp, gone: W.p[0].gone, g: W.p[1].gone })), g0 = await G.evaluate(() => ({ me: zkMe(), kp: W.kp, gone: W.p[ME].gone }));
  check('房主当尸王: the host is the king, the guest the survivor', s0.me && s0.kp === 0 && s0.gone && !s0.g && !g0.me && g0.kp === 0 && !g0.gone, JSON.stringify({ s0, g0 }));
  const k0 = await H.evaluate(() => [W.p[0].x, W.p[0].y]); await H.bringToFront(); await H.keyboard.down('a'); await simWait(H, 1.0); await H.keyboard.up('a'); await simWait(H, 0.3);
  const k1 = await H.evaluate(() => { const z = zkKing(); return [z.x, z.y, W.p[0].x, W.p[0].y]; }), gk = await G.evaluate(() => { const z = zkKing(); return z ? [z.x, z.y] : null; });
  check('the host-king walks and the guest sees it move', Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) > 1.5 && gk && Math.hypot(gk[0] - k1[0], gk[1] - k1[1]) < 1.5, JSON.stringify({ k0, k1, gk }));
  await H.evaluate(() => zkSkill(0, 'down')); await simWait(H, 0.5); const n1 = await H.evaluate(() => W.zs.filter(z => z.kmin).length);
  check('the host-king summons', n1 >= 3, n1);
  // the survivor walks up and the king is in sight: both screens drawn
  await G.evaluate(() => { const me = W.p[ME], z = zkKing(); me.x = z.x + 4; me.y = z.y + 1; me.L = z.L; me.z = surfZ(me.x, me.y, me.L); me.invT = 99; });
  await simWait(H, 1.0);
  for (const pg of [H, G]) await pg.evaluate(() => { window.__dbg.skipDraw = false; });
  await H.bringToFront(); await H.waitForTimeout(1500); await H.screenshot({ path: OUT + '/b_king_pc.png' });
  await G.evaluate(() => { window.__dbg.aimAt = () => { const z = zkKing(); return { x: z.x, y: z.y, z: z.z + 1.2 }; }; }); await G.bringToFront(); await G.waitForTimeout(1500); await G.screenshot({ path: OUT + '/b_surv_ipad.png' });
  const seen = await G.evaluate(() => { const z = zkKing(); return z && zSeen(z); }); check('the survivor sees the king close up', seen);
  // the king on a touch screen (iPad size)
  await H.setViewportSize({ width: 1180, height: 820 }); await H.evaluate(() => { setTouch(true); window.dispatchEvent(new Event('resize')); }); await H.bringToFront(); await H.waitForTimeout(1500);
  const tb = await H.evaluate(() => { const r = $('zkBar').getBoundingClientRect(), f = $('tFire').getBoundingClientRect(), hid = ['tWpn', 'tNade', 'tUse', 'tMed', 'tBuild', 'tKit'].filter(id => $(id) && $(id).offsetParent !== null); return { bar: [r.left, r.top, r.right, r.bottom].map(Math.round), fire: [f.left, f.top, f.right, f.bottom].map(Math.round), shown: hid, lbl: getComputedStyle($('tFire').querySelector('span'), '::after').content }; });
  check('iPad king: four skill keys above the attack key (inside the screen, not on it), the survivor keys hidden, the attack key reads the form\'s attack (round 72: 重爪)', tb.bar[3] <= tb.fire[1] && tb.bar[2] <= 1180 && tb.bar[0] > 600 && !tb.shown.length && /重爪|撕咬|毒牙|毒舌|俯冲/.test(tb.lbl), JSON.stringify(tb));
  await H.screenshot({ path: OUT + '/b_king_ipad.png' });
  const errs = (H.errs || []).concat(G.errs || []); check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
