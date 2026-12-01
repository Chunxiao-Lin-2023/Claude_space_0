// Round 57: two real clients — each sees the other's armour (owned + worn sets, full-set parts, 千臂 mounts)
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/dt';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 900, height: 560 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青'); for (const [nm, pg] of [['H', H], ['G', G]]) pg.on('pageerror', e => console.log('ERR', nm, e.message));
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
  const code = await H.evaluate(() => NET.code); console.log('code', code);
  await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
  await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });

  await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
  await H.evaluate(i => document.querySelector(i).click(), '#lStart');
  await G.waitForFunction(() => STATE.mode === 'play' && W && W.p.length === 2, null, { timeout: 30000 });
  await H.waitForFunction(() => W.t > 1, null, { timeout: 90000 });
  for (const pg of [H, G]) await pg.evaluate(() => { window.__dbg.skipDraw = false; });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  // host wears the full spider set and owns guns for 千臂 later; host gives the guest every piece too
  await H.evaluate(() => { const h = W.p[0], g = W.p[1]; h.arm = 511; h.armW = [0, 0, 0]; g.arm = 511; g.armW = [-1, -1, -1]; for (const k of [1, 2, 3, 6]) { h.owned[k] = 1; h.mag[k] = 5; h.ammo[k] = 50; } });
  await simWait(H, 1.0);
  const look = async (p, i, s) => { await p.bringToFront(); await p.waitForTimeout(700); return p.evaluate(([i, s]) => { const q = W.p[i], m = OBJ.pl[i]; if (!m || !m.ARMG) return { noModel: 1 }; const on = L => L.length && L.every(o => o.visible);
    return { armW: (q.armW || []).join(), arm: q.arm, pieces: [0, 1, 2].map(sl => on(m.ARMG[s * 3 + sl]) ? 1 : 0).join(''), full: on(m.AFULL[s]) ? 1 : 0, aux: Object.keys(m.auxM).filter(k => m.auxM[k][0].visible).sort().join() }; }, [i, s]); };
  await G.bringToFront(); await G.waitForTimeout(700); console.log('dbgH', await H.evaluate(async () => { const t = await Promise.race([new Promise(r => requestAnimationFrame(() => r('raf'))), new Promise(r => setTimeout(() => r('noraf'), 1500))]); return JSON.stringify({ t, plN: OBJ.pl.length, wp: W.p.length, skip: !!(window.__dbg && window.__dbg.skipDraw), vis: document.visibilityState, me: ME, plVis: OBJ.pl.map(m => m.g.visible) }); })); console.log('dbg', await G.evaluate(() => { const p = W.p[0], m = OBJ.pl[0]; const wb = ARM.reduce((a2, q, k) => a2 | (armOn(p, q.set, q.slot) ? 1 << k : 0), 0); return JSON.stringify({ wb, key: m._arm, vis: m.g.visible, plN: OBJ.pl.length, wpn: p.wpn, err: (window.__E || []).slice(0, 3) }); }));
  const g1 = await look(G, 0, 0); check('guest sees the host in the full spider set (owned + worn, all three pieces and the full-set parts)', g1.armW === '0,0,0' && g1.arm === 511 && g1.pieces === '111' && g1.full === 1, JSON.stringify(g1));
  // the guest puts on the 疾光 set through the kit button (a real act to the host)
  await G.evaluate(() => { openKit(); const b2 = $('karm').querySelector('button[data-aset="1"]'); b2 && b2.click(); closeKit(); }); await simWait(H, 1.0);
  const h1 = await look(H, 1, 1), g2 = await look(G, 1, 1); check('the guest picks 疾光 整套: the host sees it on the guest, and the guest sees it on itself', h1.armW === '1,1,1' && h1.pieces === '111' && h1.full === 1 && g2.armW === '1,1,1' && g2.pieces === '111', JSON.stringify([h1, g2]));
  // host switches to 千臂: the guest sees the guns on the host's frame
  await H.evaluate(() => { const h = W.p[0]; h.armW = [2, 2, 2]; h.wpn = 0; }); await simWait(H, 1.0);
  const g3 = await look(G, 0, 2); check('guest sees the host in 千臂 with its three guns mounted (rifle, launcher, sniper)', g3.armW === '2,2,2' && g3.full === 1 && g3.aux === '2,3,6', JSON.stringify(g3));
  // the guest walks with 疾光 boots: it blinks, and the host's screen shows it
  const b0 = await H.evaluate(() => W.p[1].blN || 0); await G.keyboard.down('d'); await simWait(H, 1.6); await G.keyboard.up('d'); await simWait(H, 0.3);
  const bl = await G.evaluate(() => W.p[ME].blN || 0); check('the guest blinks while walking (own screen)', bl > 0, JSON.stringify({ bl, hostCount: b0 }));
  const hb = await H.evaluate(() => W.p[1].blN || 0); check('the host gets the guest\'s blinks (its screen draws the jump and the streak)', hb > b0, JSON.stringify({ hb, b0 }));
  // the host blinks: the guest's copy of the host jumps instead of sliding
  const gb0 = await G.evaluate(() => W.p[0]._bn || 0); await H.evaluate(() => { W.p[0].armW = [-1, -1, 1]; }); await H.bringToFront(); await H.keyboard.down('d'); await simWait(H, 1.6); await H.keyboard.up('d'); await simWait(H, 0.4);
  const gb1 = await G.evaluate(() => W.p[0]._bn || 0); check('the guest gets the host\'s blinks', gb1 > gb0, JSON.stringify({ gb0, gb1 }));
  // the host wall-crawls (spider set, a 4-high wall): the guest sees the climb (crawl flag + rising height), not a pop
  await H.evaluate(() => { const me = W.p[0]; me.armW = [0, 0, 0]; me.jmp = null; let bx = 0, by = 0, L = 0; outer: for (let r = 2; r < 60; r++) for (let k = 0; k < 32; k++) { const x = Math.floor(me.x + Math.cos(k / 32 * 6.28) * r), y = Math.floor(me.y + Math.sin(k / 32 * 6.28) * r); if (!inMap(x - 3, y - 3) || !inMap(x + 5, y + 3)) continue; const g = gAt(x, y); let ok = true; for (let dx = -1; dx <= 4 && ok; dx++) for (let dy = -2; dy <= 2 && ok; dy++) { const X = x + dx, Y = y + dy; if (gAt(X, Y) !== g || skyTop(X, Y) > g || !support(X, Y, g) || W.blk[ci(X, Y, g)]) ok = false; } if (ok) { bx = x; by = y; L = g; break outer; } } me.L = L; for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 4; l++) W.blk[ci(bx + 2, by + dy, L + l)] = 2; for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 5; l++) W.blk[ci(bx + 1, by + dy, L + l)] = 0; W.ver++; me.x = bx + 1.5; me.y = by + 0.5; window.__sj = startJump(me, 1, 0); window.__sjT = me.jmp && me.jmp.T; }); console.log('host climb started', await H.evaluate(() => [window.__sj, window.__sjT])); await G.bringToFront();
  const seen = await G.evaluate(() => new Promise(r => { const out = []; const t0 = performance.now(); const f = () => { const q = W.p[0]; out.push([q.c6 ? 1 : 0, +(q.jz || 0).toFixed(2)]); if (performance.now() - t0 > 4000) r(out); else setTimeout(f, 40); }; f(); }));
  const mx = Math.max(...seen.map(s2 => s2[1])), crawl = seen.some(s2 => s2[0] === 1), mids = seen.filter(s2 => s2[1] > 0.3 && s2[1] < 4).length;
  check('the guest sees the host wall-crawl (crawl flag on, height rising through the climb)', crawl && mx > 3 && mids >= 2, JSON.stringify({ crawl, mx, mids, n: seen.length }));
  const errsH = await H.evaluate(() => (window.__errs || []).length);
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
