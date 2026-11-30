// Round 54 (from round 53): three armour sets (蜘蛛 / 疾光 / 千臂) × head / body / legs — the 战甲 set is gone; set abilities; old saves migrate (and their armour blueprints);
// full-set looks; faster blueprints with guns, armour, vehicles first; 尸城求生 buildings unlocked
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
  const r1 = await p.evaluate(() => { const out = {}; const q = { arm: 63 }; armMigrate(q); out.mig0 = [q.arm, q.armW.join(), q.armV];
    const q2 = { arm: (1 << 12) - 1 - 8, armW: [0, 3, 2], armV: 2 }; armMigrate(q2); out.mig2 = [q2.arm, q2.armW.join(), q2.armV]; const q3 = { arm: 5, armW: [1, -1, 0], armV: 3 }; armMigrate(q3); out.mig3 = [q3.arm, q3.armW.join()];
    out.bpm = [armBpMigrate(['a0', 'g2', 'a3', 'a11', 'c1'], 2).join(), armBpMigrate(['a0', 'a5', 'm1'], undefined).join(), armBpMigrate(['a0', 'a8'], 3).join()];
    out.n = [ASETS.length, ARM.length, ASETS.map(S => S.k).join()]; const me = W.p[ME]; me.arm = 0; me.armW = [-1, -1, -1]; W.res.steel = 999; W.res.parts = 999;
    out.inst = [armGive(me, 1), armHas(me, 1), me.armW.join()]; armGive(me, 0); out.inst2 = me.armW.join(); armGive(me, 2); out.inst3 = [me.armW.join(), armFullS(me, 0)]; armGive(me, 3); out.inst4 = me.armW.join(); me.arm = 0; me.armW = [-1, -1, -1];
    me.arm = (1 << 9) - 1; for (let s = 0; s < 3; s++) { me.armW = [s, s, s]; doAct(me, 'armw', { s: 0, set: s }); out['hp' + s] = [me.maxHp, armDmgMul(me)]; }
    doAct(me, 'armw', { s: 2, set: 1 }); doAct(me, 'armw', { s: 1, set: 1 }); doAct(me, 'armw', { s: 0, set: 1 }); out.flash = [armFullS(me, 1), +armSpd(me).toFixed(2), armDodge(me)]; me.armW = [-1, -1, 1]; out.flashLegs = +armSpd(me).toFixed(2); return out; });
  check('old saves: pre-53 战甲 pieces dropped; round-53 saves drop the 战甲 bits and shift the rest down one set (worn sets too); round-54 saves untouched', r1.mig0.join('|') === '0|-1,-1,-1|3' && r1.mig2.join('|') === '510|-1,2,1|3' && r1.mig3.join('|') === '5|1,-1,0', JSON.stringify([r1.mig0, r1.mig2, r1.mig3]));
  check('found-but-unused armour blueprints: round-53 a3..a11 → a0..a8, 战甲 ones dropped, others kept', r1.bpm[0] === 'g2,a0,a8,c1' && r1.bpm[1] === 'm1' && r1.bpm[2] === 'a0,a8', JSON.stringify(r1.bpm));
  check('3 sets × 3 pieces; a found piece is yours at once and goes on if the slot is free; completing a set puts the whole set on; a new piece never breaks a worn full set', r1.n.join() === '3,9,spider,flash,multi' && r1.inst[0] === 1 && r1.inst[1] && r1.inst[2] === '-1,0,-1' && r1.inst2 === '0,0,-1' && r1.inst3[0] === '0,0,0' && r1.inst3[1] && r1.inst4 === '0,0,0', JSON.stringify([r1.n, r1.inst, r1.inst2, r1.inst3, r1.inst4]));
  check('no armour changes HP or damage taken any more (战甲 gone)', [0, 1, 2].every(s => r1['hp' + s][0] === 100 && r1['hp' + s][1] === 1), JSON.stringify([r1.hp0, r1.hp1, r1.hp2]));
  check('疾光: boots ×1.25, full set ×1.6 walking + 25% dodge', r1.flashLegs === 1.25 && r1.flash[0] && r1.flash[1] === 1.6 && r1.flash[2] === 0.25, JSON.stringify([r1.flash, r1.flashLegs]));
  const r2 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B;
    // measured walking speed with the full 疾光 set vs none
    const walk = () => { me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.vx = me.vy = 0; me.inp.mx = 1; me.inp.my = 0; const x0 = me.x; for (let i = 0; i < 60; i++) simStep(1 / 60); me.inp.mx = 0; return me.x - x0; };
    me.armW = [-1, -1, -1]; const d0 = walk(); me.armW = [1, 1, 1]; const d1 = walk(); out.speedRatio = +(d1 / d0).toFixed(2);
    // dodge
    me.armW = [1, 1, 1]; let dodged = 0; for (let i = 0; i < 400; i++) { const h = me.hp = 100; hurtPlayer(me, 1, null); if (me.hp === h) dodged++; } out.dodge = dodged / 400; me.hp = me.maxHp;
    // spider: a crate (one high) in the way: body piece climbs it almost at once; without it, a crate just stops you (vault takes longer); full set: a two-high wall
    const wall = (h) => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < h; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 2; W.ver++; W.navDirty = true; };
    const clr = () => { for (let dy = -2; dy <= 2; dy++) for (let l = 0; l < 3; l++) W.blk[ci(bx + 3, by + dy, bg + l)] = 0; };
    const push = (n) => { me.x = bx + 2.5; me.y = by + 0.5; me.L = bg; me.jmp = null; me.inp.mx = 1; me.inp.my = 0; let up = -1, mx = 0; for (let i = 0; i < n; i++) { simStep(1 / 60); if (up < 0 && me.L > bg) up = i; mx = Math.max(mx, me.L - bg); } me.inp.mx = 0; return { up, L: mx }; };
    wall(1); me.armW = [-1, 0, -1]; out.spB = push(60); clr(); wall(2); out.spB2 = push(60); me.armW = [0, 0, 0]; out.spF2 = push(90); clr();
    me.armW = [-1, -1, -1]; out.mud = [inMud ? 1 : 0];
    return out; });
  check('疾光 full set: measured walking ≈1.6× faster; ≈25% of hits dodged', r2.speedRatio > 1.45 && r2.speedRatio < 1.75 && r2.dodge > 0.18 && r2.dodge < 0.32, JSON.stringify(r2));
  check('蜘蛛 body: climbs onto a one-high brick wall right away (instead of vaulting over); a two-high wall needs the full set (then it goes up two at once)', r2.spB.L === 1 && r2.spB.up >= 0 && r2.spB.up < 40 && r2.spB2.L === 0 && r2.spF2.L === 2, JSON.stringify([r2.spB, r2.spB2, r2.spF2]));
  const r3 = await p.evaluate(() => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.jmp = null;
    for (const k of [1, 2, 3, 6]) { me.owned[k] = 1; me.mag[k] = magCap(k); me.ammo[k] = 200; } me.wpn = 0; me.armW = [-1, 2, -1];
    const m0 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; me.aim = 0; for (let i = 0; i < 90; i++) simStep(1 / 60); me.inp.fire = false; out.aux2 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m0[i] || me.ammo[k] < 200).length; out.auxK = (me.auxK || []).join();
    for (const k of [1, 2, 3, 6]) { me.mag[k] = magCap(k); me.ammo[k] = 200; } me.armW = [2, 2, 2]; const m1 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 90; i++) simStep(1 / 60); me.inp.fire = false; out.aux3 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m1[i] || me.ammo[k] < 200).length;
    me.armW = [-1, -1, -1]; for (const k of [1, 2, 3, 6]) { me.mag[k] = magCap(k); } const m2 = [1, 2, 3, 6].map(k => me.mag[k]); me.inp.fire = true; for (let i = 0; i < 60; i++) simStep(1 / 60); me.inp.fire = false; out.aux0 = [1, 2, 3, 6].filter((k, i) => me.mag[k] < m2[i]).length;
    return out; });
  check('千臂: the back frame fires 2 of your other guns with you (best first: rifle, launcher); the full set 3; none without it', r3.aux2 === 2 && r3.auxK === '2,6' && r3.aux3 === 3 && r3.aux0 === 0, JSON.stringify(r3));
  const r4 = await p.evaluate(() => { const me = W.p[ME], out = {}; out.odds = [BAL.bpOdds, BAL.bpPity, BAL.gbpOdds, BAL.gbpPity];
    out.siege = { base: [8, 9, 51, 52, 57, 59].every(k => BP_BASE.includes(k)), list: BP_LIST.join() };
    // priority: with vehicles + armour still out there, rolls are mostly those
    const saved = { vbp: W.vbp.slice(), bps: (W.bps || []).slice(), arm: me.arm }; me.arm = 0; W.vbp = ['cargo', 'moto', 'gyro']; const cnt = { v: 0, a: 0, m: 0, g: 0 };
    for (let i = 0; i < 300; i++) { W.bps = []; const vb = W.vbp.slice(), a0 = me.arm; const r = bpRoll(me); const t = W.vbp.length > vb.length ? 'v' : me.arm !== a0 ? 'a' : (W.bps[0] || '?')[0]; cnt[t] = (cnt[t] || 0) + 1; if (W.bps.some(b => b[0] === 'a')) cnt.inShop = 1; W.vbp = vb; me.arm = 0; me.armW = [-1, -1, -1]; }
    out.first = cnt; me.arm = (1 << 9) - 1; W.vbp = VEH.filter(Boolean).map(q => q.k); const cnt2 = { v: 0, a: 0, m: 0, g: 0 }; for (let i = 0; i < 200; i++) { W.bps = []; bpRoll(me); const t = (W.bps[0] || '?')[0]; cnt2[t] = (cnt2[t] || 0) + 1; } out.after = cnt2;
    W.vbp = saved.vbp; W.bps = saved.bps; me.arm = saved.arm;
    // UI
    me.arm = (1 << 9) - 1; me.armW = [0, 0, 0]; openKit(); out.kit = [$('karm').querySelectorAll('button[data-aset]').length, $('karm').querySelectorAll('button[data-as]').length]; out.kitSet = $('karmSet').textContent;
    $('karm').querySelector('button[data-aset="1"]').click(); out.kitPick = me.armW.join(); renderKit(); out.kitSel = $('karm').querySelector('button.sel') && $('karm').querySelector('button.sel').dataset.aset;
    const rows = [...$('karm').children].map(el => el.getBoundingClientRect()); out.kitRows = [...$('karm').querySelectorAll('.kfull, .ar')].map(r => { const bs = [...r.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top)); return new Set(bs).size; });
    me.arm = (1 << 9) - 1 - (1 << 8); me.armW = [2, 2, -1]; renderKit(); out.kit2 = [$('karm').querySelectorAll('button[data-aset]').length, $('karm').querySelectorAll('button[data-as]').length, [...$('karm').querySelectorAll('.ar')].length];
    $('karm').querySelector('button[data-aset="-1"]').click(); out.off = me.armW.join(); closeKit();
    SET.shopTab = 'bp'; renderCraft(); out.book = ['蜘蛛装甲', '疾光装甲', '千臂装甲'].every(n => $('clist').textContent.includes(n)) && !/战甲/.test($('clist').textContent); SET.shopTab = 'shop'; renderCraft(); $('craft').classList.add('hidden');
    return out; });
  check('blueprints much faster: 10% (pity 10), guns 15% (pity 7)', r4.odds.join() === '0.1,10,0.15,7', r4.odds.join());
  check('while vehicles / armour are left, ≈80% of rolls are those (armour goes straight to the finder, never to the shop); once all found, upgrades take over', !r4.first.inShop && (r4.first.v + r4.first.a) / 300 > 0.7 && (r4.after.m + r4.after.g) === 200, JSON.stringify([r4.first, r4.after]));
  check('尸城求生: every building piece from the start, only vehicles need blueprints', r4.siege.base && r4.siege.list === 'bike,armor,tank,jet', JSON.stringify(r4.siege));
  check('装备 panel: each complete set is one 整套 button (+ 全部卸下), no per-slot picks for it; the set button wears all three; each row sits on one line', r4.kit.join() === '4,0' && /蜘蛛装甲整套/.test(r4.kitSet) && r4.kitPick === '1,1,1' && r4.kitSel === '1' && r4.kitRows.every(n => n === 1), JSON.stringify([r4.kit, r4.kitSet, r4.kitPick, r4.kitSel, r4.kitRows]));
  check('装备 panel: an unfinished set (千臂 without legs) is picked per slot (head + body rows); 全部卸下 takes everything off; the blueprint book shows the three sets, no 战甲', r4.kit2.join() === '3,4,2' && r4.off === '-1,-1,-1' && r4.book, JSON.stringify([r4.kit2, r4.off, r4.book]));
  // draw every set for a moment
  for (const s of [0, 1, 2]) { await p.evaluate(s => { const me = W.p[ME]; me.armW = [s, s, s]; me.inp.mx = 0.5; }, s); await p.waitForTimeout(500); }
  const r6 = await p.evaluate(async () => { const me = W.p[ME], out = {}; const [bx, by, bg] = window.__B; me.armW = [-1, -1, -1]; me.vehs |= 1 << 7; me.jfuel = 45; me.veh = 7; me.x = bx + 0.5; me.y = by + 0.5; me.L = bg; me.ride = true; me.land = false; me.alt = 1; me.mform = 0; me.inp.mx = 1; me.inp.my = 0;
    for (let i = 0; i < 90; i++) simStep(1 / 60); const h0 = Math.atan2(me.vy, me.vx); me.inp.mx = 0; me.inp.my = 1; let t90 = -1; for (let i = 0; i < 120; i++) { simStep(1 / 60); if (t90 < 0 && Math.abs(angDiff(me._jh, Math.PI / 2)) < 0.05) t90 = i; }
    out.h = [+h0.toFixed(2), +me._jh.toFixed(2), +Math.atan2(me.vy, me.vx).toFixed(2), t90]; me.inp.mx = -1; me.inp.my = 0; for (let i = 0; i < 120; i++) simStep(1 / 60); out.back = +me._jh.toFixed(2);
    me.inp.mx = 0; me.inp.my = 0; const hk = me._jh; for (let i = 0; i < 60; i++) simStep(1 / 60); out.coast = [+me._jh.toFixed(2) === +hk.toFixed(2), +Math.hypot(me.vx, me.vy).toFixed(1)];
    const touch0 = INP.touch; INP.touch = true; me.gt = 0; me.nades = 0; if (me.gn) me.gn = me.gn.map(() => 0); me.jmcd = 0; await new Promise(r => setTimeout(r, 400)); out.tNade = $('tNade').textContent; out.tRide = $('tRide').textContent;
    W.zs.length = 0; spawnZombie('walker', 0); const z = W.zs[W.zs.length - 1]; z.x = me.x + 4; z.y = me.y; z.L = bg; z.z = surfZ(z.x, z.y, bg); INP.nadeAim = { id: 1, ox: 0, oy: 0, dx: 0, dy: 0, drag: false }; nadeRelease(); for (let i = 0; i < 3; i++) simStep(1 / 60); out.mis = me.jmcd > 0;
    INP.touch = touch0; me.ride = false; me.alt = 0; me.land = true; W.zs.length = 0; return out; });
  check('fighter steering: hold north while flying east → it turns left toward north (≈0.6 s at 2.6 rad/s) and flies there; hold west → it comes round to west; let go → it keeps its heading', Math.abs(r6.h[0]) < 0.1 && Math.abs(r6.h[1] - 1.57) < 0.05 && Math.abs(r6.h[2] - 1.57) < 0.3 && r6.h[3] > 25 && r6.h[3] < 50 && Math.abs(Math.abs(r6.back) - 3.14) < 0.05 && r6.coast[0] && r6.coast[1] > 3, JSON.stringify(r6));
  check('touch on the fighter: the grenade key reads 导弹 and fires the missiles even with no grenades; the vehicle key reads 降落 in the air', /导弹/.test(r6.tNade) && r6.mis && r6.tRide === '降落', JSON.stringify([r6.tNade, r6.tRide, r6.mis]));
  const vis = [];
  for (const s of [0, 1, 2]) { await p.evaluate(s => { W.p[ME].arm = 511; W.p[ME].armW = [s, s, s]; W.p[ME].inp.mx = 0; }, s); await p.waitForTimeout(300);
    vis.push(await p.evaluate(s => { const m = OBJ.pl[ME]; const on = L => L.every(o => o.visible), off = L => L.every(o => !o.visible);
      return { mine: [0, 1, 2].every(sl => on(m.ARMG[s * 3 + sl])), others: m.ARMG.every((L, k) => Math.floor(k / 3) === s || off(L)), full: on(m.AFULL[s]) && m.AFULL.every((L, s2) => s2 === s || off(L)),
        n: m.AFULL[s].length, legs: m.sLegs.filter(L => L.a1.parent.visible).length, pack: m.packRef.visible, face: m.head.children.filter(o => !m._armAll.has(o) && o !== m.head.userData.tail).some(o => o.visible) }; }, s)); }
  await p.evaluate(() => { W.p[ME].armW = [0, 0, -1]; }); await p.waitForTimeout(200); vis.push(await p.evaluate(() => { const m = OBJ.pl[ME]; return { full: m.AFULL.every(L => L.every(o => !o.visible)), legs: m.sLegs.filter(L => L.a1.parent.visible).length }; }));
  check('full sets: each set — its three pieces + its own full-set parts show, nothing of the others; 蜘蛛 6 legs, closed helmets (蜘蛛 / 疾光) hide the face, the backpack is hidden', vis.slice(0, 3).every(v => v.mine && v.others && v.full && v.n > 10 && !v.pack) && vis[0].legs === 6 && !vis[0].face && !vis[1].face && vis[2].face && vis[3].full && vis[3].legs === 4, JSON.stringify(vis));
  await p.evaluate(() => { W.p[ME].inp.mx = 0; });
  check('no errors (all three sets drawn and animated)', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
