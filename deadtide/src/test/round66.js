// Round 66: the king's keys on a computer — Q 召唤, E 腐沼, right mouse 尸链, Space 冲锋, R 尸遁, F 隐身, Shift 护盾 (1–7 still work); F no longer means "use"
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 620 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await p.evaluate(() => { NETROLE = 'solo'; startGame(6161, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5); window.__dbg.skipDraw = false; });
  await p.waitForFunction(() => STATE.mode === 'play' && zkKing(), null, { timeout: 60000 });
  const press = async (key, n, mouse) => {
    await p.evaluate(() => { W.obj.zq = 200; W.obj.ce = []; W.phase = 'day'; const z = zkKing(), s = W.p[1]; s.x = z.x + 6; s.y = z.y; s.L = z.L; s.z = surfZ(s.x, s.y, s.L); W.p[0].kChg = null; W.p[0].kDig = null; zAround('walker', z.x, z.y, 2, 5); /* (round 68) something for 狂化 */ window.__dbg.aimAt = () => ({ x: s.x, y: s.y, z: s.z + 1 }); });
    if (mouse) { await p.mouse.move(500, 310); await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); } else await p.keyboard.press(key);
    await p.evaluate(() => new Promise(r => setTimeout(r, 400)));
    return p.evaluate(n => ({ cd: +(((W.obj.ce || [])[n] || 0) - W.t).toFixed(1), use: W.p[0].inp.use }), n);
  };
  const keys = [['q', 0], ['e', 1], [null, 2, 1], [' ', 3], ['r', 4], ['f', 5], ['Shift', 6], ['7', 6], ['g', 7], ['8', 7]], res = {};
  for (const [k, n, m] of keys) res[(m ? 'RMB' : k === ' ' ? 'Space' : k) + '→' + n] = await press(k, n, m);
  for (const [nm, r] of Object.entries(res)) check('king key ' + nm + ' casts the skill (cooldown charged)', r.cd > 0, JSON.stringify(r));
  check('F does not set "use" for the king', res['f→5'].use === 0, JSON.stringify(res['f→5']));
  const lab = await p.evaluate(() => [...document.querySelectorAll('#zkBar .kbd')].map(e => e.textContent).join(','));
  check('the desktop skill bar shows the new keys', lab === 'Q,E,右键,空格,R,F,Shift,G', lab);
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
