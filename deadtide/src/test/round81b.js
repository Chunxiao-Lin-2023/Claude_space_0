// Round 81b / 81c (10 charges, one back every 30 s, live at once, pick again to take back, snapping for traps and 附身): the 尸王's day traps — placing one with the mouse (right click on the thing under the cursor), on touch (round 82: only the spot you tapped, never the soul),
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
    zkAct(K, { s: 'dtrap', i }); out.fired = zkTrapFire(S, i); out.crack = !!(W.tq && W.tq.length); window.__AF0 = aiFighter; window.aiFighter = q => { q.inp = { mx: 0, my: 0 }; }; for (let k = 0; k < 66; k++) simStep(1 / 60); window.aiFighter = __AF0; out.grab = S._grabT > W.t; out.tip = __KT.slice(-3).join(' | ');   // live at once (round 86: it cracks for 1 s, then holds whoever stood still)
    out.c1 = O.trC; out.trR = +(O.trR - W.t).toFixed(1); for (let k = 0; k < 60 * 31; k++) simStep(1 / 60); out.c2 = O.trC;
    // 附身: the cursor 6 cells from a 强化 zombie still takes it
    const z = spawnZombie('walker', 0); z.x = K.x + 6; z.y = K.y; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.evB = 1; zEvSet(z, 1); K.aimPt = { x: K.x, y: K.y }; INP.mouseT = performance.now(); out.pos = zkPosAt(K) === z;
    return out; });
  check('10 charges; picking a trapped thing again takes the trap back (charge returned)', b2.c0 === 9 && b2.cancel.left === 0 && b2.cancel.c === 10 && String(b2.cancel.tip).includes('收回'), JSON.stringify(b2));
  check('a trap is live at once: opening it straight away cracks the ground, and 1 s later holds a survivor who stood still', b2.fired && b2.crack && b2.grab && b2.tip.includes('抓住了'), JSON.stringify(b2));
  check('a used charge comes back after 30 s (1 s of it spent on the crack)', b2.c1 === 9 && b2.trR > 28 && b2.c2 === 10, JSON.stringify(b2));
  check('附身 snaps to a 强化 zombie 6 cells from the cursor', b2.pos, JSON.stringify(b2));
  const c2 = await p.evaluate(() => { const K = W.p[0], S = W.p[1], i = near(S.x, S.y, __ti); W.srch.add(__ti); INP.touch = true; INP.mouseT = 0; INP.kTap = null; K.x = cx_(i) + 1.5; K.y = cy_(i) + 0.5; K.aimPt = { x: K.x + 30, y: K.y };
    const none = zkTrapAt(K); INP.kTap = { x: cx_(i) + 1.2, y: cy_(i) + 0.4, zb: null }; K.x = cx_(i) + 10; const tapped = zkTrapAt(K);
    const z = spawnZombie('walker', 0); z.x = K.x + 1; z.y = K.y; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.evB = 1; zEvSet(z, 1); INP.kTap = null; const posSoul = zkPosAt(K); INP.kTap = { x: 0, y: 0, zb: z }; z.x += 12; const posTap = zkPosAt(K) === z;
    INP.touch = false; INP.kTap = null; return { none, tapped, i, posSoul: posSoul ? posSoul.id : null, posTap }; });
  check('on touch nothing is picked near the soul until you tap', c2.none === -1 && c2.posSoul === null, JSON.stringify(c2));
  check('on touch the trap goes where you tapped, wherever the soul is', c2.tapped === c2.i, JSON.stringify(c2));
  check('on touch a tapped zombie stays the 附身 target as it walks', c2.posTap, JSON.stringify(c2));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
