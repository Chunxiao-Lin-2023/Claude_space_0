// Round 48: everyone starts with pistol + shotgun + crossbow; 一键买满 fills every consumable (one of each per pass when materials run short)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5);
  const r = await p.evaluate(() => { window.requestAnimationFrame = () => 0; const me = W.p[ME], out = {};
    out.start = [me.owned[0], me.owned[1], me.owned[4], me.owned[2], me.mag[4], me.ammo[4]];
    out.gunBp = GUN_BP().join(',');
    const q = mkPlayer(1, 'B'); q.owned[4] = 0; q.mag[4] = 0; q.ammo[4] = 0; W.p.push(q); W.sbT = 0; simStep(1 / 60); out.oldSave = [q.owned[4], q.ammo[4] > 0]; W.p.pop();
    // fill everything with plenty of materials
    Object.assign(W.res, { wood: 999, stone: 999, steel: 999, parts: 999 }); me.meds = 0; me.nades = 0; me.gn = [0, 0, 0]; me.ammo[1] = 0; me.ammo[4] = 0; me.owned[2] = 1; me.ammo[2] = 0; me.vehs = (1 << 5) | (1 << 6); me.gam = 0; me.shl = 0; me.fuel = 0; me.bat = 10; me.mh = [0, 0, 0, 0, 0, 300, 300]; me.ride = false; me.mform = 0;
    const canC = canCraft; window.canCraft = () => true; const plan = buyAll(me, true), res0 = Object.assign({}, W.res), ev = []; const e0 = window.fxEvent; window.fxEvent = e => { if (e.k === 'buyall' || e.k === 'craft') ev.push(e.k); return e0(e); };
    doAct(me, 'buyall'); window.fxEvent = e0;
    out.full = { meds: me.meds === BAL.medCap, nades: me.nades === BAL.nadeCap, gn: me.gn.every(n => n === BAL.gnCap), ammo: [1, 2, 4].every(k => me.ammo[k] >= ammoCap(k)), gam: me.gam === BAL.gyroCap, shl: me.shl === BAL.tankCap, fuel: me.fuel >= VEH[5].fuel - 0.5, bat: me.bat === BAL.mechBat, armour: !(me.mh || []).length };
    out.planMatches = Object.keys(plan.spent).every(k => res0[k] - W.res[k] === plan.spent[k]); out.oneEvent = ev.join(',');
    // short of materials: spread around — a medkit and grenades, not all on one thing
    me.meds = 0; me.nades = 0; me.gn = [0, 0, 0]; me.ammo[1] = 0; W.res.parts = 12; W.res.wood = 999; W.res.steel = 999; doAct(me, 'buyall'); out.short = { meds: me.meds, nades: me.nades, gn: me.gn.join(), shells: me.ammo[1], parts: W.res.parts };
    window.canCraft = canC;
    // the button: shows the cost, buys on click
    me.meds = 0; Object.assign(W.res, { parts: 999 }); SET.shopTab = 'shop'; renderCraft(); $('craft').classList.remove('hidden'); out.btn = $('buyAll').textContent; out.btnShown = !$('buyAll').classList.contains('hidden');
    SET.shopTab = 'bp'; renderCraft(); out.btnHiddenOnBook = $('buyAll').classList.contains('hidden'); SET.shopTab = 'shop'; renderCraft();
    return out; });
  check('everyone starts with the pistol, the shotgun and the crossbow (with a full crossbow magazine + 12 bolts), not the rifle', r.start.join() === '1,1,1,0,6,12', JSON.stringify(r.start));
  check('gun blueprints no longer include the starting guns', !/(^|,)4(,|$)/.test(r.gunBp), r.gunBp);
  check('an older save\'s player without a crossbow gets one', r.oldSave[0] === 1 && r.oldSave[1], JSON.stringify(r.oldSave));
  check('一键买满: medkits, all grenades, ammo of every gun you own, gyro rounds + fuel, tank shells, mech battery + armour — all full', Object.values(r.full).every(Boolean), JSON.stringify(r.full));
  check('一键买满: costs exactly what the button\'s plan said, and reports once (no per-item spam)', r.planMatches && r.oneEvent === 'buyall', r.oneEvent);
  check('materials short (12 parts): spread over several things instead of all on one', [r.short.meds > 0, r.short.nades > 0, r.short.shells > 0].filter(Boolean).length >= 2, JSON.stringify(r.short));
  check('the button sits in the shop header with the cost; hidden on the blueprint book', r.btnShown && /一键买满/.test(r.btn) && /零件/.test(r.btn) && r.btnHiddenOnBook, r.btn);
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
