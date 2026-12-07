// Round 70: the king's level comes from the survivors' blueprints and gear, not the night count
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const r = await p.evaluate(() => {
    window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(7070, ['王', '人'], 'normal', 0, 'zk', 'town', 0, 5); STATE.paused = true;
    const S = W.p[1], O = W.obj, out = {}, step = () => { for (let k = 0; k < 70; k++) simStep(1 / 60); };
    step(); out.l0 = zkLv(); out.hp0 = zkKing().max; out.cap0 = zkCap();
    // nights pass, nothing collected: the level stays
    W.night = 4; W.phase = 'night'; step(); out.lNight = zkLv(); out.capN = zkCap(); out.hpN = zkKing().max;
    // the survivor collects: a tank and an armoured car, two gun blueprints, a full set of armour, a mech upgrade
    O.bp.push('tank', 'armor'); W.gbp = (W.gbp || []).concat([2, 3]); S.arm = (S.arm || 0) | 7; W.mlv = W.mlv || []; W.mlv[4] = 2; W._zl = null; W._zlT = -1;
    step(); out.l1 = +zkLv().toFixed(2); out.want = +((1.6 + 1.2 + 2 + 0.6 * 3 + 0.8 + 0.5 * 2) / 3).toFixed(2); out.hp1 = zkKing().max; out.cap1 = zkCap(); out.said = O.zl;
    // summoned zombies at that level: health on the night curve at the king's level, not night 4
    W.zs = W.zs.filter(z => z.ctl != null); const K = W.p[0]; K.aimPt = { x: K.x + 3, y: K.y, z: 0 }; O.ce = []; STATE.paused = false; zkSkill(0, 'down'); STATE.paused = true; simStep(1 / 60);
    const g = W.zs.find(z => z.guard && z.k === 'walker'); out.gHp = g ? g.max : -1; out.gWant = Math.round(ZT.walker.hp * BAL.hpMul(BAL.lvN(Math.max(1, Math.round(zkLv())))) * W.D.hp * VS.zk.guard.hp * EVK.hp[g ? g.evB : 0] * 10) / 10; out.gHp = g ? Math.round(g.max * 10) / 10 : -1; /* (round 79) × its 强化 stage */
    out.gNight4 = Math.round(ZT.walker.hp * BAL.hpMul(BAL.lvN(4)) * W.D.hp * VS.zk.guard.hp * EVK.hp[g ? g.evB : 0] * 10) / 10;
    return out;
  });
  check('a fresh game: level 0, king 3000 (round 78: was 3500)', r.l0 === 0 && r.hp0 === 3000, JSON.stringify(r));
  check('night 4 with nothing collected: still level 0, same health and cap as before', r.lNight === 0 && r.hpN === 3000 && r.capN === VS_CAP(r), JSON.stringify(r));
  check('tank + armoured car + 2 gun blueprints + a full armour set + a mech upgrade ×2 → level ≈ ' + r.want + ', king health 3000 + 400 × level at once (round 78), a notice', Math.abs(r.l1 - r.want) < 0.02 && r.hp1 === Math.round(3000 + 400 * r.l1) && r.said === Math.floor(r.l1), JSON.stringify(r));
  check('the king\'s summons are as tough as the level says (not night 4)', Math.abs(r.gHp - r.gWant) < 1 && (r.gWant !== r.gNight4 || r.l1 >= 3.5), JSON.stringify(r));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
  function VS_CAP(r) { return 38; } /* (round 79) 30 → 45; (round 89) → 38 */
})();
