// Round 71: 废城决斗 — hiding against cover / in smoke, half cover and high ground, sound cues, a visible ring
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const r = await p.evaluate(() => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(7171, ['我', '他'], 'normal', 0, 'duel', 'desert', 0, 5); STATE.paused = true;
    const A = W.p[0], V = W.p[1], O = W.obj; O.go = 0; W.t = 100; /* (a time of 0 reads as never in the _fT checks) */
    let P = null; for (let k = 0; k < 60000 && !P; k++) { const x = 30 + Math.floor(rand() * (MW - 60)), y = 30 + Math.floor(rand() * (MH - 60)), L = gAt(x, y); let g = true; for (let dx = -3; dx <= 16 && g; dx++) for (let dy = -3; dy <= 3 && g; dy++) if (gAt(x + dx, y + dy) !== L || !openCell(x + dx, y + dy, 0) || W.blk[ci(x + dx, y + dy, L)] || [TT.water, TT.forest, TT.meadow].includes(ttAt(x + dx, y + dy)) || skyTop(x + dx + 0.5, y + dy + 0.5) > L) g = false; if (g) P = [x, y, L]; }
    const put = (q, x, y) => { q.x = x; q.y = y; q.L = P[2]; q.z = surfZ(x, y, P[2]); q.vx = q.vy = 0; q.ride = false; }, out = { P };
    put(A, P[0] + 0.5, P[1] + 0.5); A._mvT = W.t; out.open = vsHidden(A, (put(V, P[0] + 10.5, P[1] + 0.5), V));
    // a rock beside A; still for 1.5 s → hidden at 10, seen at 8
    W.blk[ci(P[0] + 1, P[1], P[2])] = 21; A._mvT = W.t - 1.5;
    out.lurk10 = vsHidden(A, V); put(V, P[0] + 8.5, P[1] + 0.5); out.lurk8 = vsHidden(A, V); put(V, P[0] + 10.5, P[1] + 0.5);
    A._mvT = W.t - 0.5; out.moving = vsHidden(A, V); A._mvT = W.t - 1.5; A._fT = W.t; out.shot = vsHidden(A, V); A._fT = -99;
    V.z = A.z + 1.5; out.fromAbove = vsHidden(A, V); V.z = A.z; /* 9 + 5 > 10 */
    // smoke
    W.blk[ci(P[0] + 1, P[1], P[2])] = 0; A._mvT = W.t; (W.cz = W.cz || []).push({ k: 2, x: A.x, y: A.y, z: A.z, r: 3, t: 10 }); put(V, P[0] + 5.5, P[1] + 0.5); out.smoke5 = vsHidden(A, V); put(V, P[0] + 2.5, P[1] + 0.5); out.smoke2 = vsHidden(A, V); W.cz = [];
    // half cover: a rock right in front of A, the shot from V 10 away; and from a floor up
    put(V, P[0] + 10.5, P[1] + 0.5); const hit = () => { A.hp = A.maxHp; A.invT = 0; const px = pvpProxy(A); PVP_WPN = 2; try { pvpHurt(px, 100, V); } finally { PVP_WPN = -1; } return +(A.maxHp - A.hp).toFixed(2); };
    out.plain = hit(); W.blk[ci(P[0] + 1, P[1], P[2])] = 21; out.cover = hit(); W.blk[ci(P[0] + 1, P[1], P[2])] = 0; V.z = A.z + 1.5; out.high = hit(); V.z = A.z;
    // sound: hidden behind cover, it fires → an arrow; it runs 10 away → footsteps; standing still in the open far away → nothing
    W.blk[ci(P[0] + 11, P[1], P[2])] = 21; V._mvT = W.t - 2; V._fT = W.t; out.cueShot = vsCueHtml(A).includes('枪声'); V._fT = -99; V._mvT = W.t; V.vx = 4.4; W.cz = [{ k: 2, x: V.x, y: V.y, z: V.z, r: 3, t: 10 }]; out.cueStep = vsCueHtml(A).includes('脚步'); W.cz = []; V.vx = 0; /* running through smoke: unseen but heard */ put(V, P[0] + 16.5, P[1] + 0.5); out.cueNone = vsCueHtml(A) === '' || vsSeeP(V);
    out.cover0 = vsCover(A); out.zoneTxt = vsZoneTxt();
    return out;
  });
  check('in the open on a map spot with no woods: seen at 10', r.open === false, JSON.stringify(r));
  check('keeping still against a rock for 1.5 s: hidden at 10, seen at 8; moving or shooting gives you away', r.lurk10 && !r.lurk8 && !r.moving && !r.shot, JSON.stringify(r));
  check('someone a floor up sees you behind cover at 10 (9 + 5)', r.fromAbove === false, JSON.stringify(r));
  check('in smoke: hidden at 5, seen at 2', r.smoke5 && !r.smoke2, JSON.stringify(r));
  check('a rock right in front of you: the shot does ×0.6; from a floor up ×1.15', Math.abs(r.cover / r.plain - 0.6) < 0.01 && Math.abs(r.high / r.plain - 1.15) < 0.01, JSON.stringify(r));
  check('sound: a shot / running you can\'t see shows an arrow', r.cueShot && r.cueStep && r.cueNone, JSON.stringify(r));
  // the ring: a wall in the world, blue screen edges outside, an arrow back
  await p.evaluate(() => { window.__dbg.skipDraw = false; const A = W.p[0], Z = vsZone(); const s = vsSpot([[Z.x, Z.y]], Z.r + 6, Z.r + 12); A.x = s[0] + 0.5; A.y = s[1] + 0.5; A.L = s[2]; A.z = surfZ(A.x, A.y, A.L); W.obj.go = 0; STATE.paused = false; CAM.zoom = 14; });
  await p.waitForTimeout(2500);
  const z = await p.evaluate(() => ({ wall: !!(OBJ.zoneWall && OBJ.zoneWall.visible), out: document.body.classList.contains('outzone'), arrow: document.getElementById('ov').innerHTML.includes('回安全圈') }));
  await p.screenshot({ path: '/tmp/r71_zone.png' });
  check('outside the ring: the wall is drawn, the screen edges go blue, an arrow says 回安全圈', z.wall && z.out && z.arrow, JSON.stringify(z));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
