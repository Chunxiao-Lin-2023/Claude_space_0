// Round 53: four armour sets (战甲 / 蜘蛛 / 疾光 / 千臂) × head / body / legs; set abilities; old saves migrate; faster blueprints with guns, armour, vehicles first; 尸城求生 buildings unlocked
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { SET.mode = 'classic'; SET.map = 'desert'; $('soloBtn').click(); }); await p.waitForFunction(() => W && W.t > 0.5);
  await p.evaluate(() => { window.__dbg.god = false; W.zs.length = 0; W.spawnQ = []; W.phase = 'day'; W.clock = 9999; const me = W.p[ME];
    let bx = 0, by = 0, bg = 0; outer: for (let y = 20; y < MH - 20; y += 2) for (let x = 20; x < MW - 40; x += 2) { const g = gAt(x, y); let ok = true; for (let dx = -4; dx <= 12 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) { const X = x + dx, Y = y + dy; if (gAt(X, Y) !== g || !support(X, Y, g) || (W.blk[ci(X, Y, g)] && B[W.blk[ci(X, Y, g)]].top) || ttAt(X, Y) === TT.water) ok = false; } if (ok) { bx = x; by = y; bg = g; break outer; } }
    for (let dx = -4; dx <= 12; dx++) for (let dy = -4; dy <= 4; dy++) for (let l = bg; l < Math.min(ML, bg + 4); l++) W.blk[ci(bx + dx, by + dy, l)] = 0; W.ver++; W.navDirty = true;
    window.__B = [bx, by, bg]; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.z = surfZ(me.x, me.y, bg); me.ride = false; });
  const r1 = await p.evaluate(() => { const out = {}; const q = { arm: 63 }; armMigrate(q); out.mig = [q.arm, q.armW.join()]; const q2 = { arm: 1 | 16 }; armMigrate(q2); out.mig2 = [q2.arm, q2.armW.join()];
    out.n = [ASETS.length, ARM.length]; const me = W.p[ME]; me.arm = 0; me.armW = [-1, -1, -1]; W.res.steel = 999; W.res.parts = 999;
    W.bps = ['a4']; doAct(me, 'bpinst', 0); out.inst = [armHas(me, 4), me.armW.join()];
    me.arm = (1 << 12) - 1; doAct(me, 'armw', { s: 0, set: 0 }); doAct(me, 'armw', { s: 1, set: 0 }); doAct(me, 'armw', { s: 2, set: 0 }); out.guard = [armFullS(me, 0), me.maxHp, +armDmgMul(me).toFixed(3)];
    doAct(me, 'armw', { s: 1, set: 2 }); out.swap = [armFullS(me, 0), me.maxHp, me.armW.join()];
    doAct(me, 'armw', { s: 2, set: 2 }); doAct(me, 'armw', { s: 0, set: 2 }); out.flash = [armFullS(me, 2), +armSpd(me).toFixed(2), armDodge(me)]; me.armW = [-1, -1, 2]; out.flashLegs = +armSpd(me).toFixed(2); return out; });
  check('old saves: six 战甲 pieces → head / body / legs of the new 战甲, worn', r1.mig.join('|') === '7|0,0,0' && r1.mig2.join('|') === '5|0,-1,0', JSON.stringify([r1.mig, r1.mig2]));
  check('4 sets × 3 pieces; installing a found piece owns it and puts it on (蛛腿背甲 → body = 蜘蛛)', r1.n.join() === '4,12' && r1.inst[0] && r1.inst[1] === '-1,1,-1', JSON.stringify([r1.n, r1.inst]));
  check('战甲 full set: +40 HP, damage ×0.684; swapping the body piece breaks the set and drops the HP bonus', r1.guard[0] && r1.guard[1] === 140 && r1.guard[2] === 0.684 && !r1.swap[0] && r1.swap[1] === 100, JSON.stringify([r1.guard, r1.swap]));
  check('疾光: boots ×1.25, full set ×1.6 walking + 25% dodge', r1.flashLegs === 1.25 && r1.flash[0] && r1.flash[1] === 1.6 && r1.flash[2] === 0.25, JSON.stringify([r1.flash, r1.flashLegs]));
  const r2 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B;
    // measured walking speed with the full 疾光 set vs none
    const walk = () => { me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.vx = me.vy = 0; me.inp.mx = 1; me.inp.my = 0; const x0 = me.x; for (let i = 0; i < 60; i++) simStep(1 / 60); me.inp.mx = 0; return me.x - x0; };
    me.armW = [-1, -1, -1]; const d0 = walk(); me.armW = [2, 2, 2]; const d1 = walk(); out.speedRatio = +(d1 / d0).toFixed(2);
    // dodge
    me.armW = [2, 2, 2]; let dodged = 0; for (let i = 0; i < 400; i++) { const h = me.hp = 100; hurtPlayer(me, 1, null); if (me.hp === h) dodged++; } out.dodge = dodged / 400; me.hp = me.maxHp;
    // spider: a crate (one high) in the way: body piece climbs it almost at once; without it, a crate just stops you (vault takes longer); full set: a two-high wall
    const wall = (h) => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < h; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 2; W.ver++; W.navDirty = true; };
    const clr = () => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 3; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 0; };
    const push = (n) => { me.x = bx + 2.5; me.y = by + 0.5; me.L = bg; me.jmp = null; me.inp.mx = 1; me.inp.my = 0; let up = -1, mx = 0; for (let i = 0; i < n; i++) { simStep(1 / 60); if (up < 0 && me.L > bg) up = i; mx = Math.max(mx, me.L - bg); } me.inp.mx = 0; return { up, L: mx }; };
    wall(1); me.armW = [-1, 1, -1]; out.spB = push(60); clr(); wall(2); out.spB2 = push(60); me.armW = [1, 1, 1]; out.spF2 = push(90); clr();
    me.armW = [-1, -1, -1]; out.mud = [inMud ? 1 : 0];
    return out; });
  check('疾光 full set: measured walking ≈1.6× faster; ≈25% of hits dodged', r2.speedRatio > 1.45 && r2.speedRatio < 1.75 && r2.dodge > 0.18 && r2.dodge < 0.32, JSON.stringify(r2));
  check('蜘蛛 body: climbs onto a one-high brick wall right away (instead of vaulting over); a two-high wall needs the full set (then it goes up two at once)', r2.spB.L === 1 && r2.spB.up >= 0 && r2.spB.up < 40 && r2.spB2.L === 0 && r2.spF2.L === 2, JSON.stringify([r2.spB, r2.spB2, r2.spF2]));
  const r3 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.jmp = null;
    for (const k of [1, 2, 3, 6]) { me.owned[k] = 1; me.mag[k] = magCap(k); me.ammo[k] = 200; } me.wpn = 0; me.armW = [-1, 3, -1];
    const m0 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; me.aim = 0; for (let i = 0; i < 90; i++) simStep(1 / 60); me.inp.fire = false; out.aux2 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m0[i] || me.ammo[k] < 200).length; out.auxK = (me.auxK || []).join();
    for (const k of [1, 2, 3, 6]) { me.mag[k] = magCap(k); me.ammo[k] = 200; } me.armW = [3, 3, 3]; const m1 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 90; i++) simStep(1 / 60); me.inp.fire = false; out.aux3 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m1[i] || me.ammo[k] < 200).length;
    me.armW = [-1, -1, -1]; for (const k of [1, 2, 3, 6]) { me.mag[k] = magCap(k); } const m2 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 60; i++) simStep(1 / 60); me.inp.fire = false; out.aux0 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m2[i]).length;
    return out; });
  check('千臂: the back frame fires 2 of your other guns with you (best first: rifle, launcher); the full set 3; none without it', r3.aux2 === 2 && r3.auxK === '2,6' && r3.aux3 === 3 && r3.aux0 === 0, JSON.stringify(r3));
  const r4 = await p.evaluate(() => { const me = W.p[ME], out = {}; out.odds = [BAL.bpOdds, BAL.bpPity, BAL.gbpOdds, BAL.gbpPity];
    out.siege = { base: [8, 9, 51, 52, 57, 59].every(k => BP_BASE.includes(k)), list: BP_LIST.join() };
    // priority: with vehicles + armour still out there, rolls are mostly those
    const saved = { vbp: W.vbp.slice(), bps: (W.bps || []).slice(), arm: me.arm }; me.arm = 0; W.vbp = ['cargo', 'moto', 'gyro']; const cnt = { v: 0, a: 0, m: 0, g: 0 };
    for (let i = 0; i < 300; i++) { W.bps = []; const vb = W.vbp.slice(); const r = bpRoll(me); const t = W.vbp.length > vb.length ? 'v' : (W.bps[0] || '?')[0]; cnt[t] = (cnt[t] || 0) + 1; W.vbp = vb; }
    out.first = cnt; me.arm = (1 << 12) - 1; W.vbp = VEH.filter(Boolean).map(q => q.k); const cnt2 = { v: 0, a: 0, m: 0, g: 0 }; for (let i = 0; i < 200; i++) { W.bps = []; bpRoll(me); const t = (W.bps[0] || '?')[0]; cnt2[t] = (cnt2[t] || 0) + 1; } out.after = cnt2;
    W.vbp = saved.vbp; W.bps = saved.bps; me.arm = saved.arm;
    // UI
    me.arm = (1 << 12) - 1; me.armW = [1, 1, 1]; openKit(); out.kit = $('karm').querySelectorAll('button[data-as]').length; out.kitSet = $('karmSet').textContent; closeKit();
    SET.shopTab = 'bp'; renderCraft(); out.book = ['战甲', '蜘蛛装甲', '疾光装甲', '千臂装甲'].every(n => $('clist').textContent.includes(n)); SET.shopTab = 'shop'; renderCraft(); $('craft').classList.add('hidden');
    return out; });
  check('blueprints much faster: 10% (pity 10), guns 15% (pity 7)', r4.odds.join() === '0.1,10,0.15,7', r4.odds.join());
  check('while vehicles / armour are left, ≈80% of rolls are those; once all found, upgrades take over', (r4.first.v + r4.first.a) / 300 > 0.7 && (r4.after.m + r4.after.g) === 200, JSON.stringify([r4.first, r4.after]));
  check('尸城求生: every building piece from the start, only vehicles need blueprints', r4.siege.base && r4.siege.list === 'bike,armor,tank,jet', JSON.stringify(r4.siege));
  check('装备 panel: 12 pieces to pick (+ 不穿) with the full-set line; the blueprint book shows all four sets', r4.kit === 15 && /蜘蛛装甲套装/.test(r4.kitSet) && r4.book, JSON.stringify([r4.kit, r4.kitSet, r4.book]));
  // draw every set for a moment
  for (const s of [0, 1, 2, 3]) { await p.evaluate(s => { const me = W.p[ME]; me.armW = [s, s, s]; me.inp.mx = 0.5; }, s); await p.waitForTimeout(500); }
  await p.evaluate(() => { W.p[ME].inp.mx = 0; });
  check('no errors (all four sets drawn and animated)', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
