// Round 81b / 81c (10 charges, one back every 30 s, live at once, pick again to take back, snapping for traps and 附身): the 尸王's day traps — placing one with the mouse (right click on the thing under the cursor), on touch (the thing nearest the soul),
// the king is told when one goes down / goes off / is wasted, and one opened before it is armed is given back.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const c = await b.newContext({ viewport: { width: 1200, height: 760 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const r0 = await p.evaluate(() => { window.__dbg.skipDraw = false; startSoloVs('zk', 'desert', 0, 5); window.aiTick = () => {}; const K = W.p[0], S = W.p[1]; S.ai = 0; S.inp = { mx: 0, my: 0, fire: 0 };
    window.__KT = []; const e0 = emit; emit = e => { if (e.k === 'ktip' || e.k === 'khand') __KT.push(e.k + ':' + (e.why || '')); return e0(e); };
    const near = (x0, y0, skip) => { let best = -1, bd = 1e9; for (let y = Math.floor(y0) - 60; y <= y0 + 60; y++) for (let x = Math.floor(x0) - 60; x <= x0 + 60; x++) { if (!inMap(x, y)) continue; for (let L = 0; L < 2; L++) { const i = ci(x, y, L), bb = W.blk[i]; if (bb && B[bb].spot && !W.srch.has(i) && i !== skip) { const d = Math.hypot(x - x0, y - y0); if (d < bd) { bd = d; best = i; } } } } return best; };
    window.near = near; const i = near(S.x, S.y); window.__ti = i; K.x = cx_(i) + 4; K.y = cy_(i) + 3; return { lat: W.obj.lat, i }; });
  await p.waitForTimeout(2500);
  const scr = await p.evaluate(() => w2s(cx_(__ti) + 0.5, cy_(__ti) + 0.5, cl_(__ti) * FH + 0.6));
  await p.mouse.move(scr[0], scr[1]); await p.waitForTimeout(800); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(80); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(1200);
  const a = await p.evaluate(() => ({ traps: W.obj.traps.map(t => t.i), trC: W.obj.trC, tips: __KT.slice() }));
  check('a right click puts a trap in the thing under the cursor, and the king is told', a.traps[0] === r0.i && a.tips.some(t => t.includes('陷阱布下了')), JSON.stringify(a));
  const b2 = await p.evaluate(() => { STATE.paused = true; const K = W.p[0], S = W.p[1], O = W.obj, i = __ti, out = { c0: O.trC };
    zkAct(K, { s: 'dtrap', i }); out.cancel = { left: O.traps.length, c: O.trC, tip: __KT.slice(-1)[0] };       // picked again: taken back
    zkAct(K, { s: 'dtrap', i }); out.fired = zkTrapFire(S, i); out.grab = S._grabT > W.t; out.tip = __KT.slice(-2).join(' | ');   // live at once
    out.c1 = O.trC; out.trR = +(O.trR - W.t).toFixed(1); for (let k = 0; k < 60 * 31; k++) simStep(1 / 60); out.c2 = O.trC;
    // 附身: the cursor 6 cells from a 强化 zombie still takes it
    const z = spawnZombie('walker', 0); z.x = K.x + 6; z.y = K.y; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.evB = 1; zEvSet(z, 1); K.aimPt = { x: K.x, y: K.y }; INP.mouseT = performance.now(); out.pos = zkPosAt(K) === z;
    return out; });
  check('10 charges; picking a trapped thing again takes the trap back (charge returned)', b2.c0 === 9 && b2.cancel.left === 0 && b2.cancel.c === 10 && String(b2.cancel.tip).includes('收回'), JSON.stringify(b2));
  check('a trap is live at once: opening it straight away grabs the survivor', b2.fired && b2.grab && b2.tip.includes('抓住了'), JSON.stringify(b2));
  check('a used charge comes back after 30 s', b2.c1 === 9 && b2.trR > 29 && b2.c2 === 10, JSON.stringify(b2));
  check('附身 snaps to a 强化 zombie 6 cells from the cursor', b2.pos, JSON.stringify(b2));
  const c2 = await p.evaluate(() => { const K = W.p[0], S = W.p[1], i = near(S.x, S.y, __ti); W.srch.add(__ti); INP.touch = true; INP.mouseT = 0; K.x = cx_(i) + 4.5; K.y = cy_(i) + 0.5; K.aimPt = { x: K.x + 30, y: K.y }; const pick = zkTrapAt(K); INP.touch = false; return { pick, i }; });
  check('on touch the trap goes into the thing nearest the soul (within 6, not where the aim points)', c2.pick === c2.i, JSON.stringify(c2));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
