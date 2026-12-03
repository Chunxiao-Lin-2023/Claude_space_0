// Round 84: the computer survivor hits short zombies (a crawler is 0.46 tall, a dog 0.66) and doesn't shoot at a burrowed one
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const one = (k, bur) => p.evaluate(([k, bur]) => { window.__dbg.skipDraw = true; SET.diff = 'normal'; startSoloVs('zk', 'town', 0, 5); STATE.paused = true; W.clock = 200; window.zEvRoll = () => 0;
    const S = W.p[1]; let at = null; for (let r = 10; r < 140 && !at; r += 3) for (let a = 0; a < 6.28 && !at; a += 0.3) { const x = Math.floor(W.radio.x + Math.cos(a) * r), y = Math.floor(W.radio.y + Math.sin(a) * r); if (!inMap(x, y)) continue; let good = true; for (let dy = -4; dy <= 4 && good; dy++) for (let dx = -4; dx <= 12 && good; dx++) { if (gAt(x + dx, y + dy) !== 0 || skyTop(x + dx, y + dy) > 0 || !standable(x + dx, y + dy, 0, 'p')) good = false; } if (good) at = { x: x + 0.5, y: y + 0.5 }; }
    S.x = at.x; S.y = at.y; S.L = 0; S.z = surfZ(S.x, S.y, 0); S.ride = false; for (const z of W.zs) if (Math.hypot(z.x - S.x, z.y - S.y) < 40 && z.k !== 'zking') z.hp = 0; W.zs = W.zs.filter(z => z.hp > 0); for (let w = 0; w < 7; w++) S.owned[w] = w === 0; S.wpn = 0;
    const z = spawnZombie(k, 0); z.x = S.x + 9; z.y = S.y; z.L = 0; z.z = surfZ(z.x, z.y, 0); z.sleep = false; z.aware = 1; if (bur) { z.bur = 1; for (let t = 0; t < 60; t++) { simStep(1 / 60); z.x = S.x + 9; z.y = S.y; } return JSON.stringify({ aimed: !!(S._ai && S._ai.see), fire: S.inp.fire }); } const h0 = z.hp; let t = 0, shots = 0, m0 = S.mag[0];
    for (; t < 60 * 30 && z.hp > 0; t++) { simStep(1 / 60); if (S.mag[0] < m0) shots += m0 - S.mag[0]; m0 = S.mag[0]; }
    return JSON.stringify({ killed: z.hp <= 0, sec: +(t / 60).toFixed(1), shots, hp0: Math.round(h0), hpLeft: Math.round(Math.max(0, z.hp)), svHp: Math.round(S.hp) }); }, [k, bur]);
  for (const k of ['crawler', 'dog', 'climber', 'walker']) { const r = JSON.parse(await one(k)); check('it kills a lone ' + k + ' 9 cells off within 8 s', r.killed && r.sec < 8, JSON.stringify(r)); }
  { const r = JSON.parse(await one('crawler', 1)); check('a burrowed crawler is not a target', !r.aimed && !r.fire, JSON.stringify(r)); }
  console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  await b.close(); })();
