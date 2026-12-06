// Round 90d: a status bar under your health (held, slowed, 尸毒, burning / bleeding, 腐蚀, 猎印 … with seconds left); the long explanations only the
// first 2 times on a device and one at a time; the 强化 stage as an outline round the body (I / II / III), no ring on the ground.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  await p.evaluate(() => { SET.tipN = {}; startGame(31, ['测试'], 'normal', 0, 'classic', 'town'); document.body.classList.remove('guide'); });
  await p.waitForTimeout(1200);
  const R = await p.evaluate(async () => { window.__dbg.god = true; const S = W.p[0], out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
    W.zs = []; W.spawnQ = []; const chips = () => [...document.querySelectorAll('#stbar .stc')].map(e => e.textContent.trim());
    out.none = chips();
    S._grabT = W.t + 2; S._psT = W.t + 5; S._psN = 2; S.dotV = [W.t + 4, W.t + 3, 0]; S._vulV = W.t + 4; S._kMkV = W.t + 4; UI.hudT = 0; await wait(250); out.all = chips();
    S._grabT = 0; (W.goo = W.goo || []).push({ x: S.x, y: S.y, z: S.z, r: 2, t: 9, k: 1, g: 0 }); UI.hudT = 0; await wait(250); out.slow = chips().filter(t => /减速/.test(t));
    S._psT = 0; S.dotV = null; S._vulV = 0; S._kMkV = 0; W.goo = []; UI.hudT = 0; await wait(250); out.gone = chips();
    // the long tips: twice per device, one at a time
    const log = () => $('log').children.length; $('log').innerHTML = ''; SET.tipN = {}; UI.tipAt = 0; sfxThr['tip_rootTip'] = 0;
    fxEvent({ k: 'proot', p: 0, t: 1, x: S.x, y: S.y, z: S.z }); fxEvent({ k: 'pvul', p: 0, t: 4, x: S.x, y: S.y, z: S.z }); out.tips1 = log();
    for (let k = 0; k < 4; k++) { UI.tipAt = 0; delete sfxThr['tip_rootTip']; fxEvent({ k: 'proot', p: 0, t: 1, x: S.x, y: S.y, z: S.z }); } out.rootN = SET.tipN.rootTip;
    // the outline: staged zombies near you
    const put = (ev, dx) => { const z = spawnZombie('walker', 0); z.x = S.x + dx; z.y = S.y - dx; z.L = S.L; z.z = S.z; z.evB = ev; z.ev = 0; zEvSet(z, ev); z.sleep = false; z.spd = 0.001; return z; };
    W.zs = []; put(0, 2); await wait(300); out.ol0 = ZPOOL.o_torso.m.count;
    put(1, 3); put(2, 4); put(3, 5); await wait(300); out.ol3 = ZPOOL.o_torso.m.count; out.limbs = ZPOOL.o_limb.m.count;
    const z = W.zs[1]; z.ck = 1; await wait(300); out.olCk = ZPOOL.o_torso.m.count; z.ck = 0;
    out.ring = typeof SD !== 'undefined' && SD.auraR ? SD.auraR.count : 0;
    return out; });
  check('no status: no bar', R.none.length === 0, JSON.stringify(R.none));
  check('held, 尸毒 ×2, 中毒, 着火, 腐蚀, 猎印 each a chip with its seconds', ['被抓住', '尸毒 ×2', '中毒', '着火', '腐蚀', '猎印'].every(s => R.all.some(t => t.includes(s))) && R.all.every(t => /\ds$/.test(t)), JSON.stringify(R.all));
  check('standing in a slowing puddle: 减速 with how much', R.slow.length === 1 && /−\d+%/.test(R.slow[0]), JSON.stringify(R.slow));
  check('everything over: the bar empties', R.gone.length === 0, JSON.stringify(R.gone));
  check('two statuses at once: one long explanation, not two', R.tips1 === 1, R.tips1);
  check('the long explanation of a status only twice on a device', R.rootN === 2, R.rootN);
  check('the 强化 stage: an outline round I / II / III zombies, none on a plain one or a cloaked one', R.ol0 === 0 && R.ol3 === 3 && R.limbs >= 12 && R.olCk === 2, JSON.stringify(R));
  check('no ring on the ground any more', R.ring === 0, R.ring);
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
