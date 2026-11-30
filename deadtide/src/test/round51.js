// Round 51: start with cargo + moto + gyro (pick 3; 尸城求生 too); losing keeps the last save and offers 读取存档; no saving while down / dead
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { localStorage.clear(); SET.vstart = null; SET.mode = 'classic'; SET.map = 'town'; $('soloBtn').click(); }); await p.waitForFunction(() => W && W.t > 0.5);
  const r1 = await p.evaluate(() => { const me = W.p[ME]; syncBP(); return { vbp: W.vbp.join(), own: [1, 2, 3, 4, 5, 6].filter(v => ownsVeh(me, v)).map(v => VEH[v].k).join(), def: VEH[me.veh] && VEH[me.veh].k, gam: me.gam, siegeHas: (() => { const m = W.mode; W.mode = 'siege'; const o = W.obj; W.obj = { bp: [] }; const h = ['cargo', 'moto', 'gyro', 'bike', 'tank'].map(k => hasBP(k) ? 1 : 0).join(''); W.mode = m; W.obj = o; return h; })(), list: BP_LIST.filter(k => typeof k === 'string').join() }; });
  check('a new run starts with 货运三轮 + 摩托 + 旋翼机 (default ride: the moto; gyro rounds included)', r1.vbp === 'cargo,moto,gyro' && r1.own === 'moto,cargo,gyro' && r1.def === 'moto' && r1.gam > 0, JSON.stringify(r1));
  check('尸城求生 also starts with those three; its vehicle blueprints are the other three + the jet (round 52)', r1.siegeHas === '11100' && r1.list === 'bike,armor,tank,jet', r1.siegeHas + ' ' + r1.list);
  const r2 = await p.evaluate(() => { openModeSel(); const sel = () => [...$('vsGrid').querySelectorAll('button.sel')].map(b => b.dataset.vk).join(); const a = sel(); $('vsGrid').querySelector('[data-vk="tank"]').click(); const b2 = sel(); closeModeSel(); return { a, b: b2, head: $('vsHead').textContent }; });
  check('the start-vehicle picker takes 3 (picking a 4th drops the oldest)', r2.a === 'moto,cargo,gyro' && r2.b.split(',').length === 3 && r2.b.includes('tank') && !r2.b.includes('cargo') && /选 3/.test(r2.head), JSON.stringify(r2));
  const r3 = await p.evaluate(() => { const me = W.p[ME], out = {}; W.ph = 'day'; out.saved = saveGame(true); const n = SLOT, at0 = loadSlot(n).at; me.hp = 5; me.down = true; const toasts = []; const t0 = window.toast; window.toast = (m) => { toasts.push(m); return t0(m); };
    out.downSave = saveGame(false); out.downMsg = toasts.join('|'); window.toast = t0; out.keptOld = loadSlot(n).at === at0;
    me.down = false; me.dead = true; me.lives = 0; endGame('lose', '你倒下了'); out.saveKept = !!loadSlot(n); out.btn = !$('oLoad').classList.contains('hidden') && /读取存档/.test($('oLoad').textContent);
    $('oLoad').click(); out.after = { over: W.over || null, dead: W.p[ME].dead, hp: W.p[ME].hp, slot: SLOT === n }; return out; });
  check('down / dead: saving is skipped with a message and the old save stays', r3.saved && r3.downSave === false && /上一次的存档/.test(r3.downMsg) && r3.keptOld, JSON.stringify(r3));
  check('lost: the save is kept and the result screen offers 读取存档, which puts you back where it was', r3.saveKept && r3.btn && !r3.after.over && !r3.after.dead && r3.after.hp > 50 && r3.after.slot, JSON.stringify(r3.after));
  const r4 = await p.evaluate(() => { togglePause(true); const b = $('pLoad'), vis = !b.classList.contains('hidden'), txt = b.textContent; b.click(); b.click(); return { vis, txt, closed: $('pause').classList.contains('hidden'), over: W.over || null }; });
  check('solo pause menu: 读取存档（存档信息）, two clicks to confirm', r4.vis && /读取存档（/.test(r4.txt) && r4.closed && !r4.over, JSON.stringify(r4));
  const r5 = await p.evaluate(() => { W.p[ME].dead = false; W.p[ME].down = false; endGame('win', '获救'); return !loadSlot(SLOT); });
  check('won: the run\'s save is cleared as before', r5);
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
