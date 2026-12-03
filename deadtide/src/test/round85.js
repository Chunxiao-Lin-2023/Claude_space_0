// Round 85: a trap holds 1.5 s and its 4 zombies come from 4–7 cells off — a survivor who runs gets away, one who stands still is bitten after the hold
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const run = mode => p.evaluate(mode => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 0, 5); STATE.paused = true; W.clock = 200; W.night = 2;
    const S = W.p[1]; let at = null; for (let r = 10; r < 140 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -6; dy <= 6 && good; dy++) for (let dx = -6; dx <= 6 && good; dx++) { if (gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    S.x = at.x; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.ride = false; S.hp = S.maxHp; for (const z of W.zs) if (Math.hypot(z.x - S.x, z.y - S.y) < 40 && z.k !== 'zking') z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0);
     if (mode === 'stay') S.ai = 0; S.inp = {}; var hmin = 999; const O = W.obj; O.traps = [{ i: 12345, at: 0 }]; zkTrapFire(S, 12345); const hp0 = S.hp; let first = -1, dmin = 99; const svT0 = W.t;
    for (let k = 0; k < 60 * 10; k++) { if (mode === 'stay') { S.inp = {}; } hmin = Math.min(hmin, S.hp); simStep(1 / 60); if (first < 0 && S.hp < hp0) first = +(W.t - svT0).toFixed(2); for (const z of W.zs) if (z.kmin && z.hp > 0) dmin = Math.min(dmin, Math.hypot(z.x - S.x, z.y - S.y)); if (k === 30) { var spawnD = W.zs.filter(z => z.kmin && z.hp > 0).map(z => +Math.hypot(z.x - S.x, z.y - S.y).toFixed(1)); } }
    return JSON.stringify({ lost: Math.round(hp0 - S.hp), firstBite: first, spawnD, svT: VS.zk.ai ? 1 : 0, down: S.down ? 1 : 0, hmin: Math.round(hmin), hpEnd: Math.round(S.hp), gone: S.gone, dead: S.dead }); }, mode);
  const A = [], St = []; for (let k = 0; k < 4; k++) A.push(JSON.parse(await run('ai'))); for (let k = 0; k < 2; k++) St.push(JSON.parse(await run('stay')));
  check('the trap zombies come up 3+ cells away (not on top of you)', A.concat(St).every(r => r.spawnD.length === 4 && r.spawnD.every(d => d >= 2.9)), JSON.stringify(A.concat(St).map(r => r.spawnD)));
  check('nobody is bitten while still held (1.5 s)', A.concat(St).every(r => r.firstBite < 0 || r.firstBite > 1.6), JSON.stringify(A.concat(St).map(r => r.firstBite)));
  check('a survivor who runs mostly gets away (computer survivor, avg < 15 hp)', A.reduce((a, r) => a + r.lost, 0) / A.length < 15, JSON.stringify(A.map(r => r.lost)));
  check('one who just stands there is bitten hard', St.every(r => r.hmin < 60), JSON.stringify(St.map(r => r.hmin)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  await b.close(); })();
