// Round 83: the computer survivor in 尸王夜袭 (you are the king) — runs from a crowd on a vehicle, searches from the 货运三轮 / gets off to search,
// spends what it finds (blueprints, a full armour set, medkits and ammo), heads back to camp at dusk
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const setup = () => p.evaluate(() => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 0, 5); STATE.paused = true; W.clock = 200;
    const S = W.p[1]; let at = null; /* an open outdoor spot */
    for (let r = 10; r < 120 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy++) for (let dx = -6; dx <= 6 && good; dx++) { const L = gAt(x + dx, y + dy); if (L !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    S.x = at.x; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.ride = false; S.hp = S.maxHp; for (const z of W.zs) if (Math.hypot(z.x - S.x, z.y - S.y) < 30 && z.k !== 'zking') z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0); return at; });
  // 1. a crowd: it gets on a vehicle and gets away
  await setup();
  const r1 = await p.evaluate(() => { const S = W.p[1]; const x0 = S.x, y0 = S.y; window.zEvRoll = () => 0;
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, z = spawnZombie('walker', 0); z.x = S.x + Math.cos(a) * 3.5; z.y = S.y + Math.sin(a) * 3.5; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.sleep = false; z.aware = 1; }
    const hp0 = S.hp; let rode = 0, n = 0, far = 0; for (let k = 0; k < 60 * 10; k++) { simStep(1 / 60); if (S.ride) rode++; n++; far = Math.max(far, Math.hypot(S.x - x0, S.y - y0)); }
    let near = 0; for (const z of W.zs) if (z.hp > 0 && z.k === 'walker' && Math.hypot(z.x - S.x, z.y - S.y) < 4) near++;
    return { far: Math.round(far), moved: +Math.hypot(S.x - x0, S.y - y0).toFixed(1), rode: +(rode / n).toFixed(2), veh: S.veh, hpLost: Math.round(hp0 - S.hp), near, esc: !!(S._ai && S._ai.escN), owns: [1, 2, 3, 4].filter(v => ownsVeh(S, v)) }; });
  check('a crowd of 9 round it: it runs (gets well away, mostly riding) instead of standing in it', r1.esc && r1.far > 10 && r1.rode > 0.4 && r1.near <= 2 && r1.hpLost < 30, JSON.stringify(r1));
  // 2. spending: blueprints installed, a full set worn, medkits and ammo bought — at the camp, with nobody close
  const r2 = await p.evaluate(() => { const S = W.p[1], A = S._ai; S.x = W.radio.x + 0.5; S.y = W.radio.y + 0.5; S.L = gAt(W.radio.x, W.radio.y); S.z = surfZ(S.x, S.y, S.L); S.ride = false;
    for (const z of W.zs) if (Math.hypot(z.x - S.x, z.y - S.y) < 15 && z.k !== 'zking') z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0);
    Object.assign(W.res, { wood: 400, steel: 400, parts: 400, chem: 400, cloth: 400 }); W.bps = ['g0', 'g1']; S.meds = 0; S.arm = (1 << 0) | (1 << 1) | (1 << 2); S.armW = [-1, -1, -1]; const wl0 = [wlvOf(0), wlvOf(1)]; A.shT = 0; A.th = aiThreat(S, 8);
    aiShop(S, A); return { can: canCraft(S), wl0, wl: [wlvOf(0), wlvOf(1)], bps: W.bps.length, meds: S.meds, armW: S.armW.join(',') }; });
  check('in camp with nobody close it installs blueprints, wears the full set and restocks medkits', r2.can && r2.wl[0] > r2.wl0[0] && r2.wl[1] > r2.wl0[1] && r2.bps === 0 && r2.meds > 0 && r2.armW === '0,0,0', JSON.stringify(r2));
  // 3. a search with the 货运三轮: it searches from the seat (no getting off)
  await setup();
  const r3 = await p.evaluate(() => { const S = W.p[1]; const own3 = ownsVeh(S, 3), seen = new Map(); let rodeAtUse = 0, uses = 0;
    for (let k = 0; k < 60 * 40; k++) { simStep(1 / 60); const sp = S._ai && S._ai.spot; if (sp && !seen.has(sp.i)) seen.set(sp.i, sp.b); if (S.inp.use) { uses++; if (S.ride && S.veh === 3) rodeAtUse++; } }
    let found = 0; for (const [i, bb] of seen) if (W.blk[i] !== bb || W.srch.has(i)) found++; /* some containers vanish once searched */
    return { own3, found, tried: seen.size, uses, cargoShare: uses ? +(rodeAtUse / uses).toFixed(2) : 0 }; });
  check('it keeps searching (from the 货运三轮 when it has one)', r3.found >= 2 && (!r3.own3 || r3.cargoShare > 0.5), JSON.stringify(r3));
  // 4. dusk: back to the camp
  await setup();
  const r4 = await p.evaluate(() => { const S = W.p[1]; W.clock = 45; const d0 = Math.hypot(W.radio.x - S.x, W.radio.y - S.y); for (let k = 0; k < 60 * 30 && W.phase === 'day'; k++) simStep(1 / 60); return { d0: Math.round(d0), d: Math.round(Math.hypot(W.radio.x - S.x, W.radio.y - S.y)) }; });
  check('at dusk it heads back to the camp', r4.d < 9 || r4.d < r4.d0 - 15, JSON.stringify(r4));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
