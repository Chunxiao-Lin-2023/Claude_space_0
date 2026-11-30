// Round 47: a slower fusion cut-in (held still + invulnerable for BAL.fusAsm, parts fly to their slots, shock wave at the end);
// a compact shop without guns / vehicles (their blueprints build them for everyone); gun blueprints from searches; capsules in co-op (15 s), up to 10 of each kind
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } }); await ctx.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5);
  const r = await p.evaluate(() => { window.requestAnimationFrame = () => 0; window.__T = performance.now(); const fr = n => { for (let i = 0; i < n; i++) { window.__T += 16.7; frame(window.__T); } };
    W.phase = 'day'; W.strayT = 1e9; W.spawnQ = []; W.zs.length = 0; const me = W.p[ME]; const out = {};
    const q = mkPlayer(1, '小青'); W.p.push(q); for (const [P, v] of [[me, 4], [q, 5]]) Object.assign(P, { vehs: 126, veh: v, ride: true, mform: 1, mtr: 0, mh: [], bat: 120, evoOn: false, mfly: false, invT: 0 }); Object.assign(q, { x: me.x + 1, y: me.y, L: me.L, z: me.z });
    const zs = []; for (let k = 0; k < 6; k++) { const z = spawnZombie('walker', 0); z.x = me.x + 3 * Math.cos(k); z.y = me.y + 3 * Math.sin(k); z.L = me.L; z.z = me.z; z.hp = z.maxHp = 1000; z.stun = 99; zs.push(z); } visTick();
    fuseStart(me, q); const F = W.fus; out.hold = { lock: +(F.lockT - W.t).toFixed(2), ult: +(F.ultT - W.t).toFixed(2), inv: [me.invT, q.invT].map(x => +x.toFixed(2)) };
    // a hit during the cut-in does nothing; a punch is refused
    const hp0 = F.hp; hurtPlayer(me, 50, zs[0]); out.hitDuring = hp0 - F.hp; const pz0 = zs.map(z => [z.x, z.y, z.hp]); mechPunch(me); out.punchDuring = zs.some((z, k) => z.hp < pz0[k][2]);
    // the snapshot carries the hold for a guest
    const s = makeSnap(); out.snapLock = s.fu && s.fu[15];
    // render: the parts fly (somewhere off their slot halfway) and are put back at the end
    fr(Math.round((FUSA.hit + FUSA.hang + 0.15) * 60)); const mm = OBJ.pl[me.i].mech, md = mm.userData.fmods[F.kp], parts = md.userData.parts || [];
    out.midOff = parts.filter(qq => qq.o.position.distanceTo(qq.p0) > 0.05).length + '/' + parts.length; out.tEnd = RND.fusA && RND.fusA.tEnd;
    fr(Math.round((BAL.fusAsm - FUSA.hit - FUSA.hang - 0.15 + 0.7) * 60)); out.endOff = parts.filter(qq => qq.o.position.distanceTo(qq.p0) > 0.001 || Math.abs(qq.o.scale.x - 1) > 0.001).length; out.animOver = !RND.fusA;
    out.burst = zs.map((z, k) => +(Math.hypot(z.x - me.x, z.y - me.y) - Math.hypot(pz0[k][0] - me.x, pz0[k][1] - me.y)).toFixed(1)); out.burstDmg = zs.filter((z, k) => z.hp < pz0[k][2]).length;
    out.afterLock = W.fus && W.fus.lockT <= W.t; fuseSplit(W.fus, 'test');
    return out; });
  check('fusing holds the mech still and safe for 3 s (lock, no attacks, both invulnerable)', r.hold.lock === 3 && r.hold.ult === 3 && r.hold.inv.every(x => x >= 3), JSON.stringify(r.hold));
  check('during the cut-in: a hit does no damage and a punch does nothing', r.hitDuring === 0 && !r.punchDuring, JSON.stringify([r.hitDuring, r.punchDuring]));
  check('the snapshot carries the hold to a guest', r.snapLock > 2.5, String(r.snapLock));
  check('render: halfway through, the pieces are in flight (off their slots); the cut-in ends at BAL.fusAsm', +r.midOff.split('/')[0] >= 2 && r.tEnd === 3, r.midOff + ' tEnd ' + r.tEnd);
  check('render: after the cut-in every piece is back in its slot at full size', r.animOver && r.endOff === 0, 'off ' + r.endOff);
  check('the final shock wave throws the nearby crowd back and hurts it', r.burst.every(d => d > 1) && r.burst.reduce((x, y) => x + y, 0) / r.burst.length > 1.6 && r.burstDmg === 6, JSON.stringify(r.burst) + ' hurt ' + r.burstDmg);
  // the shop: sections, no gun / vehicle builds; blueprints build for everyone
  const s = await p.evaluate(() => { const me = W.p[ME], q = W.p[1], out = {};
    W.gbp = []; for (const P of [me, q]) { P.owned[2] = 0; P.owned[3] = 0; P.vehs = 0; P.veh = 0; } W.vbp = ['bike']; W.sbT = 0; simStep(1 / 60);
    out.vehStart = [me.vehs >> 1 & 1, q.vehs >> 1 & 1, me.veh];
    W.gbN = BAL.gbpPity; const ev = []; const e0 = window.fxEvent; window.fxEvent = e => { if (e.k === 'bpget') ev.push(e.t + e.v); return e0(e); }; const got = gunBpRoll(me); window.fxEvent = e0;
    const k = W.gbp[0]; out.gun = { got, k, both: [me.owned[k], q.owned[k]], ammo: me.ammo[k] > 0, ev };
    W.vbp.push('tank'); for (let i = 0; i < 70; i++) simStep(1 / 60); out.tank = [ownsVeh(me, 6), ownsVeh(q, 6), me.shl >= BAL.tankStart];
    SET.shopTab = 'shop'; me.ride = false; me.mform = 0; renderCraft(); $('craft').classList.remove('hidden');
    out.secs = [...document.querySelectorAll('#clist .ssec')].map(e => e.id).join(',');
    out.builds = [...document.querySelectorAll('#clist button[data-c]')].map(b2 => b2.dataset.c).filter(id => { const c = CRAFT.find(x => x.id === id); return c && (c.wpn || c.veh); });
    out.jump = [...document.querySelectorAll('#clist button[data-j]')].map(b2 => b2.textContent).join('/');
    // a save keeps the gun blueprints
    SLOT = 3; NETROLE = 'solo'; saveGame(true); const S = loadSlot(3); out.saved = S.bp.gbp.join();
    return out; });
  check('a vehicle blueprint builds it for both players at once (and makes it the default when you had none)', s.vehStart.join() === '1,1,1', JSON.stringify(s.vehStart));
  check('a gun blueprint from a search: both players get the gun with ammo, with a 蓝图 toast', s.gun.got && s.gun.both.join() === '1,1' && s.gun.ammo && s.gun.ev[0] === 'w' + s.gun.k, JSON.stringify(s.gun));
  check('a newly found vehicle blueprint (tank) is built for everyone within a second, with its starting shells', s.tank.every(Boolean), JSON.stringify(s.tank));
  check('the shop: sections 补给 / 载具 / 合体胶囊 / 改装图纸 with a jump bar; no gun or vehicle to build', s.secs.split(',').sort().join() === 'sx-ammo,sx-cap,sx-sup,sx-upg,sx-veh' && s.builds.length === 0 && s.jump === '医疗 · 手雷/弹药/载具/合体胶囊/改装图纸' /* (round 50) supplies split; sections spread over columns */, JSON.stringify(s));
  check('saves keep the gun blueprints', s.saved === String(s.gun.k), s.saved);
  // capsules: co-op too (15 s), only one fusion at a time, up to 10 of each kind; a teammate joining doesn't end a capsule fusion
  const c = await p.evaluate(() => { const me = W.p[ME], q = W.p[1], out = {}; W.fus = null; for (const P of [me, q]) Object.assign(P, { vehs: 126, veh: P === me ? 4 : 5, ride: true, mform: 1, mtr: 0, mh: [], bat: 120, gone: false, evoOn: false, mfly: false });
    q.x = me.x + 12; q.y = me.y; Object.assign(W.res, { steel: 999, parts: 999 }); W.bps = []; const deny = []; const e0 = window.fxEvent; window.fxEvent = e => { if (e.k === 'deny') deny.push(e.why); return e0(e); };
    for (let i = 0; i < 11; i++) doAct(me, 'capmake', 4); doAct(me, 'capmake', 1); out.made = [capCount(4), capCount(1)];
    doAct(me, 'fuse'); out.f1 = W.fus ? { v: W.fus.v, left: W.fus.left, a: W.fus.a } : null; doAct(q, 'capmake', 5); doAct(q, 'fuse'); out.f2 = W.fus && W.fus.a; window.fxEvent = e0; out.deny = [...new Set(deny)];
    q.gone = true; for (let i = 0; i < 30; i++) simStep(1 / 60); q.gone = false; for (let i = 0; i < 30; i++) simStep(1 / 60); out.stillOn = !!(W.fus && W.fus.v);
    return out; });
  check('capsules: 10 of a kind at most (the 11th refused), other kinds still fine', c.made.join() === '10,1' && c.deny.some(d => /铁卫胶囊最多带 10 个/.test(d)), JSON.stringify(c.made) + ' ' + JSON.stringify(c.deny));
  check('co-op: a capsule fusion works with two players and lasts 15 s', c.f1 && c.f1.v === 1 && c.f1.left === 15 && c.f1.a === 0, JSON.stringify(c.f1));
  check('co-op: only one fusion at a time — the teammate is told to wait', c.f2 === 0 && c.deny.some(d => /队友正在合体/.test(d)), JSON.stringify(c.deny));
  check('a teammate coming and going does not end a capsule fusion', c.stillOn);
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
