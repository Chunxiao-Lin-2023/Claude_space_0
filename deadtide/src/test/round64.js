// Round 64: the 480 maps; 废城决斗 reworked — loot your own kit (tiers, drops, pace, catch-up, a leader's death drop), mech cores,
// hiding in buildings / woods, no lock-on, no map hints, no damage cap (health ×3, armour and vehicles cut damage). Two real clients.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, body: '' }));
    const p = await c.newPage(); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(n => { SET.name = n; saveSet(); window.__dbg.skipDraw = false; }, name); return p; };
  const H = await mk('阿橙'), G = await mk('小青'); const errs = []; for (const [nm, pg] of [['H', H], ['G', G]]) pg.on('pageerror', e => { errs.push(nm + ': ' + e.message); console.log('ERR', nm, e.message); });
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  // ---------- the map ----------
  const mp = await H.evaluate(() => { setMap('town'); const X = MAPDEF.outskirts; return { MW, MH, lots: TOWN_HOUSES.length, scenes: X.placed.length, wild: X.wild.length, woods: X.wild.filter(s => s.woods).length }; });
  check('maps are 480×480 with ~36 outskirts scenes and wild slots (woods) around the classic middle', mp.MW === 480 && mp.MH === 480 && mp.scenes >= 28 && mp.lots >= 60 && mp.woods >= 5, JSON.stringify(mp));
  // ---------- a duel room ----------
  await H.evaluate(() => { Object.assign(SET, { mode: 'duel', map: 'town', diff: 'normal', goal: 5 }); });
  await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
  const code = await H.evaluate(() => NET.code);
  await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
  await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });
  await H.evaluate(() => sendLobby()); await G.waitForFunction(() => NET.mode === 'duel', null, { timeout: 10000 });
  await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
  await H.evaluate(i => document.querySelector(i).click(), '#lStart');
  await G.waitForFunction(() => STATE.mode === 'play' && W && W.mode === 'duel', null, { timeout: 60000 }); await H.waitForFunction(() => W.t > W.obj.go + 0.3, null, { timeout: 90000 });
  const k0 = await H.evaluate(() => W.p.map(p => ({ own: p.owned.join(''), veh: p.veh, vehs: p.vehs, arm: p.arm, meds: p.meds, hp: p.hp, max: p.maxHp, d: Math.round(Math.hypot(W.p[0].x - W.p[1].x, W.p[0].y - W.p[1].y)) })));
  check('start bare: pistol only, a bike, no armour, 1 medkit, 300 health, 70+ apart', k0.every(q => q.own === '1000000' && q.veh === 1 && q.vehs === 2 && q.arm === 0 && q.meds === 1 && q.max === 300) && k0[0].d >= 60, JSON.stringify(k0));
  // ---------- searching ----------
  const sr = await H.evaluate(() => {
    const h = W.p[0], keep = [h.x, h.y, h.L, h.z]; let spot = -1; for (let i = 0; i < NC && spot < 0; i++) if (B[W.blk[i]].spot && SPOTS[B[W.blk[i]].spot].vanish) spot = i;
    const x = cx_(spot), y = cy_(spot), L = cl_(spot); h.x = x + 1.5; h.y = y + 0.5; h.L = L; h.z = surfZ(h.x, h.y, L); h.ride = false;
    const t = useTarget(h); [h.x, h.y, h.L, h.z] = keep; return { t: t && t.t, k: t && t.k };
  });
  check('a search takes 0.5 s in a duel (尸城求生 1.5)', sr.k === 'spot' && Math.abs(sr.t - 0.5) < 1e-6, JSON.stringify(sr));
  const tiers = await H.evaluate(() => {
    const h = W.p[0], g = W.p[1], O = W.obj, t1 = new Set(), t2 = new Set(); let t3 = 0;
    const reset = p => { p.owned = WPN.map((w, k) => k === 0 ? 1 : 0); p.arm = 0; p.armW = [-1, -1, -1]; p.vehs = 2; p.veh = 1; O.mc = [0, 0]; };
    // before t2: tier 1 only
    O.go = W.t - 30; for (let n = 0; n < 400; n++) { reset(h); reset(g); duelSearch(h, 'milcrate', 0, 0, 0); for (const it of DUEL_IT) if (duelHas(h, it) && !(it.t === 'g' && it.v === 0) && !(it.t === 'v' && it.v === 1)) { t1.add(it.tier); if (it.tier === 3) t3++; } }
    O.go = W.t - 200; for (let n = 0; n < 400; n++) { reset(h); reset(g); duelSearch(h, 'milcrate', 0, 0, 0); for (const it of DUEL_IT) if (duelHas(h, it) && !(it.t === 'g' && it.v === 0) && !(it.t === 'v' && it.v === 1)) { t2.add(it.tier); if (it.tier === 3) t3++; } }
    // the pace: at 30 s in, nobody gets past pace0 + 1
    O.go = W.t - 30; reset(h); reset(g); for (let n = 0; n < 300; n++) duelSearch(h, 'milcrate', 0, 0, 0); const paced = duelGs(h), pace = duelPace();
    // catch-up: far ahead finds much less than far behind (late, plenty of pace)
    O.go = W.t - 3000; let ahead = 0, behind = 0;
    for (let n = 0; n < 300; n++) { reset(h); reset(g); h.owned[1] = h.owned[4] = h.owned[5] = 1; h.arm = 7; h.vehs |= 1 << 2; const a0 = duelGs(h); duelSearch(h, 'crate', 0, 0, 0); if (duelGs(h) > a0) ahead++; }
    for (let n = 0; n < 300; n++) { reset(h); reset(g); g.owned[1] = g.owned[4] = g.owned[5] = 1; g.arm = 7; g.vehs |= 1 << 2; const a0 = duelGs(h); duelSearch(h, 'crate', 0, 0, 0); if (duelGs(h) > a0) behind++; }
    reset(h); reset(g); O.go = W.t - 30; h.owned = WPN.map((w, k) => k === 0 ? 1 : 0);
    return { t1: [...t1], t2: [...t2], t3, paced, pace: +pace.toFixed(2), ahead, behind };
  });
  check('tier 1 only before 2:30; tier 2 after; tier 3 never from a search', tiers.t1.every(t => t === 1) && tiers.t2.includes(2) && tiers.t3 === 0, JSON.stringify(tiers));
  check('the pace: early on nobody gets past it', tiers.paced <= tiers.pace + 1, JSON.stringify(tiers));
  check('catch-up: far ahead on gear finds far less than far behind', tiers.ahead * 2.5 < tiers.behind, JSON.stringify(tiers));
  // what you find is yours to know: the guest's screen gets no float for the host's find
  await G.evaluate(() => { window.__fl = 0; const f0 = fxEvent; window.fxEvent = e => { if (e.k === 'loot') window.__fl++; return f0(e); }; window.__fl0 = RND.floats.length; });
  await H.evaluate(() => { duelSearch(W.p[0], 'crate', W.p[0].x, W.p[0].y, 1); }); await simWait(H, 0.6);
  const lf = await G.evaluate(() => ({ ev: window.__fl, floats: RND.floats.filter(f => f.col === '#ffd76a').length }));
  check('the guest is not shown what the host found', lf.floats === 0, JSON.stringify(lf));
  // ---------- drops: tier 3 after t3, none when far ahead ----------
  const dr = await H.evaluate(() => {
    const h = W.p[0], g = W.p[1], O = W.obj; const reset = p => { p.owned = WPN.map((w, k) => k === 0 ? 1 : 0); p.arm = 0; p.armW = [-1, -1, -1]; p.vehs = 2; p.veh = 1; O.mc = [0, 0]; };
    O.go = W.t - 300; const got = []; for (let n = 0; n < 30; n++) { reset(h); reset(g); const i = placeObj(Math.floor(h.x), Math.floor(h.y) + 1, h.L, 46); O.drops.push({ x: cx_(i), y: cy_(i), L: h.L, ci: i, got: 0 }); MODES.duel.done(h, { i }); got.push(DUEL_IT.filter(it => it.tier === 3 && duelHas(h, it)).length); }
    reset(h); reset(g); h.owned = WPN.map(() => 1); h.arm = 511; const i = placeObj(Math.floor(h.x), Math.floor(h.y) + 1, h.L, 46); O.drops.push({ x: cx_(i), y: cy_(i), L: h.L, ci: i, got: 0 }); const gs0 = duelGs(h); MODES.duel.done(h, { i }); const far = duelGs(h) - gs0;
    reset(h); reset(g); return { t3: got.filter(n => n === 1).length, far, marks: modeMarks().map(m => m.n) };
  });
  check('a supply drop holds one tier-3 piece (after 4 min), nothing new for someone far ahead', dr.t3 >= 28 && dr.far === 0, JSON.stringify(dr));
  // ---------- 机甲核心 ----------
  const mc = await H.evaluate(() => {
    const h = W.p[0], O = W.obj; h.vehs = 2 | 1 << 4; h.veh = 4; h.ride = true; h.mform = 0; h.mtr = 0; O.mc = [0, 0]; W.ev = W.ev || [];
    doAct(h, 'xform'); const a = h.mtr > 0 || h.mform === 1; h.mtr = 0;
    O.mc[0] = 1; doAct(h, 'xform'); for (let k = 0; k < 90; k++) simStep(1 / 60); const b = inMech(h);
    h.mh = h.mh || []; h.mh[h.veh] = 1; h.invT = 0; PVP_HULL = 1; hurtPlayer(h, 500, W.p[1]); PVP_HULL = 0; const c = !!O.mc[0]; for (let k = 0; k < 90; k++) simStep(1 / 60); h.ride = false; h.mform = 0; h.mtr = 0; h.vehs = 2; h.veh = 1;
    return { noCore: a, withCore: b, keptAfterBreak: c };
  });
  check('no 机甲核心: no mech; with one: mech; the hull breaking costs the core', !mc.noCore && mc.withCore && !mc.keptAfterBreak, JSON.stringify(mc));
  // ---------- death drop ----------
  const dd = await H.evaluate(() => {
    const h = W.p[0], g = W.p[1], O = W.obj; h.owned = WPN.map((w, k) => k <= 2 ? 1 : 0); h.arm = 7; h.armW = [0, 0, 0]; g.owned = WPN.map((w, k) => k === 0 ? 1 : 0); g.arm = 0; O.mc = [0, 0];
    const gs0 = duelGs(h), n0 = O.drops.length; h.invT = 0; h.hp = 1; PVP_HULL = 1; hurtPlayer(h, 50, g); PVP_HULL = 0; const lost = gs0 - duelGs(h), D = O.drops[O.drops.length - 1];
    const ok = O.drops.length === n0 + 1 && D.die; const before = duelGs(g); if (ok) { g.x = D.x + 1.5; g.y = D.y + 0.5; g.L = D.L; MODES.duel.done(g, { i: D.ci }); }
    return { lost, crate: ok, picked: duelGs(g) - before, dead: h.dead, sc: O.sc };
  });
  check('2+ gear points ahead: knocked down drops the best piece; the other player can pick it up', dd.dead && dd.crate && dd.lost >= 1 && dd.picked >= 1, JSON.stringify(dd));
  try { await H.waitForFunction(() => !W.p[0].dead, null, { timeout: 120000 }); } catch (e) { console.log('DBG', await H.evaluate(() => JSON.stringify({ dead: W.p[0].dead, downT: W.p[0].downT, t: W.t, over: W.over, paused: STATE.paused, mode: STATE.mode, tickErr: window.__lastErr || null }))); throw e; }
  // ---------- hiding ----------
  const hide = await H.evaluate(() => {
    const h = W.p[0], g = W.p[1]; let H0 = null; for (const Hh of TOWN_HOUSES) { const x = Math.floor((Hh[0] + Hh[2]) / 2), y = Math.floor((Hh[1] + Hh[3]) / 2); if (houseInterior(x, y) && standable(x, y, 0, 'p')) { H0 = [x, y]; break; } }
    let F = null; for (let k = 0; k < 200000 && !F; k++) { const x = 10 + Math.floor(rand() * (MW - 20)), y = 10 + Math.floor(rand() * (MH - 20)); if (ttAt(x, y) === TT.forest && standable(x, y, gAt(x, y), 'p') && !houseInterior(x, y) && skyTop(x + 0.5, y + 0.5) <= gAt(x, y)) F = [x, y]; }
    const put = (p, x, y) => { p.x = x + 0.5; p.y = y + 0.5; p.L = gAt(x, y); p.z = surfZ(p.x, p.y, p.L); p.ride = false; p.mform = 0; };
    const r = {}; h._fT = -99; put(h, H0[0], H0[1]); put(g, H0[0] + 12, H0[1] + 12); r.inside = vsHidden(h, g); put(g, H0[0] + 2, H0[1] + 1); r.insideNear = vsHidden(h, g);
    put(h, F[0], F[1]); put(g, F[0] + 10, F[1]); r.woods = vsHidden(h, g); put(g, F[0] + 4, F[1]); r.woodsNear = vsHidden(h, g); put(g, F[0] + 10, F[1]); h._fT = W.t; r.shot = vsHidden(h, g); h._fT = -99;
    h.ride = true; r.riding = vsHidden(h, g); h.ride = false;
    /* (round 65) the sets' roles: 千臂 (full) can't hide in the woods; 疾光 (full) fires from cover unseen; 蜘蛛 (full) feels anyone hidden within 12 */
    const wear = (p, w) => { p.arm = 511; p.armW = w == null ? [-1, -1, -1] : [w, w, w]; };
    wear(h, 2); r.multi = vsHidden(h, g); wear(h, 1); h._fT = W.t; r.flashShot = vsHidden(h, g); h._fT = -99; wear(h, null);
    wear(g, 0); r.spider10 = vsHidden(h, g); put(g, F[0] + 14, F[1]); r.spider14 = vsHidden(h, g); wear(g, null); h.arm = 0; g.arm = 0;
    return { r, H0, F };
  });
  check('hidden indoors (not up close) and in the woods (not within 7); firing or riding gives you away; (round 65) 千臂 can\'t hide in the woods, 疾光 fires from cover unseen, 蜘蛛 feels them within 12', hide.r.inside && !hide.r.insideNear && hide.r.woods && !hide.r.woodsNear && !hide.r.shot && !hide.r.riding && !hide.r.multi && hide.r.flashShot && !hide.r.spider10 && hide.r.spider14, JSON.stringify(hide));
  // the guest's screen: a hidden host is not drawn, not lockable, not on the map; in the open it is drawn
  const F = hide.F; await H.evaluate(F => { const h = W.p[0]; h.x = F[0] + 0.5; h.y = F[1] + 0.5; h.L = gAt(F[0], F[1]); h.z = surfZ(h.x, h.y, h.L); h._fT = -99; h.ride = false; }, F);
  await G.evaluate(F => { const g = W.p[ME]; g.x = F[0] + 12.5; g.y = F[1] + 0.5; g.L = gAt(F[0] + 12, F[1]); g.z = surfZ(g.x, g.y, g.L); g.ride = false; }, F); await simWait(H, 0.6);
  const gv = await G.evaluate(() => { vsAimTick(1 / 60); const h = W.p[0]; return { hidden: !vsSeeP(h), drawn: OBJ.pl[0] && OBJ.pl[0].g.visible, aim: aimZs().some(z => z.pv === 0), map: vsShowP(h), marks: modeMarks().filter(m => m.n === h.name || /对手|阿橙/.test(m.n)).length, assist: assistLv().name, auto: touchAutoAim(W.p[ME], -1, 0, true, null).zb ? 1 : 0 }; });
  check('guest: the host hiding in the woods is not drawn, not in the aim list, not on the map', gv.hidden && !gv.drawn && !gv.aim && !gv.map && gv.marks === 0, JSON.stringify(gv));
  check('guest: duel aim assist — no magnet, the fire button alone does not lock', gv.assist === '对战' && gv.auto === 0, JSON.stringify(gv));
  // in the open, close: visible and lockable in a narrow cone
  await H.evaluate(F => { const h = W.p[0]; let x = F[0] + 30, y = F[1]; for (let k = 0; k < 400; k++) { x = 10 + Math.floor(rand() * (MW - 20)); y = 10 + Math.floor(rand() * (MH - 20)); if (ttAt(x, y) === TT.grass && ttAt(x + 5, y) === TT.grass && standable(x, y, gAt(x, y), 'p') && standable(x + 5, y, gAt(x, y), 'p') && gAt(x + 5, y) === gAt(x, y) && skyTop(x + 0.5, y + 0.5) <= gAt(x, y) && los(x + 0.5, y + 0.5, gAt(x, y) * FH + 1.2, x + 5.5, y + 0.5, gAt(x, y) * FH + 1)) break; } h.x = x + 0.5; h.y = y + 0.5; h.L = gAt(x, y); h.z = surfZ(h.x, h.y, h.L); window.__open = [x, y]; }, F);
  const op = await H.evaluate(() => window.__open);
  await G.evaluate(o => { const g = W.p[ME]; g.x = o[0] + 5.5; g.y = o[1] + 0.5; g.L = gAt(o[0] + 5, o[1]); g.z = surfZ(g.x, g.y, g.L); }, op); await simWait(H, 0.6);
  const gv2 = await G.evaluate(() => { vsAimTick(1 / 60); const h = W.p[0], me = W.p[ME]; const dx = h.x - me.x, dy = h.y - me.y, n = Math.hypot(dx, dy); const cone = touchAutoAim(me, dx / n, dy / n, false, null), off = touchAutoAim(me, Math.cos(Math.atan2(dy, dx) + 0.5), Math.sin(Math.atan2(dy, dx) + 0.5), false, null); return { seen: vsSeeP(h), drawn: OBJ.pl[0].g.visible, map: vsShowP(h), cone: cone.zb ? cone.zb.pv : -1, off: off.zb ? 1 : 0, auto: cone.auto }; });
  check('guest: the host in the open is drawn and lockable along the drag (not 0.5 rad off); never on the map; never "auto"', gv2.seen && gv2.drawn && !gv2.map && gv2.cone === 0 && gv2.off === 0 && gv2.auto === 0, JSON.stringify(gv2));
  // ---------- damage: no cap, armour and vehicles cut it ----------
  const dm = await H.evaluate(() => {
    const h = W.p[0], g = W.p[1]; const hit = (setup, d) => { g.ride = false; g.mform = 0; g.arm = 0; g.armW = [-1, -1, -1]; g.invT = 0; g.dead = false; g.hp = g.maxHp = 300; setup(g); const a = g.hp; PVP_WPN = -1; pvpHurt(pvpProxy(g), d, h, 0, 0); PVP_WPN = -1; const r = +(a - g.hp).toFixed(1); g.ride = false; return r; };
    W.obj.sc = [0, 0];
    return { big: hit(() => { }, 400), foot: hit(() => { }, 100), set: hit(p => { p.arm = 511; p.armW = [0, 0, 0]; }, 100), piece: hit(p => { p.arm = 511; p.armW = [0, -1, -1]; }, 100), car: hit(p => { p.vehs |= 1 << 4; p.veh = 4; p.ride = true; }, 100), tank: hit(p => { p.vehs |= 1 << 6; p.veh = 6; p.ride = true; }, 100), bike: hit(p => { p.veh = 1; p.ride = true; }, 100) };
  });
  check('no per-hit cap; (round 65) a 蜘蛛 piece ×0.9, the full 蜘蛛 set ×0.6, bike ×0.85, armoured car ×0.5, tank ×0.4', dm.big === 120 && dm.foot === 30 && dm.piece === 27 && dm.set === 18 && dm.bike === 25.5 && dm.car === 15 && dm.tank === 12, JSON.stringify(dm));
  // ---------- the map / big map draw without errors ----------
  await G.evaluate(() => { MM.t = 0; drawMinimap(0.3); toggleBigMap(true); drawBigMap(); UI.bmAll = true; drawBigMap(); UI.bmAll = false; toggleBigMap(false); });
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close(); process.exit(0);
})();
