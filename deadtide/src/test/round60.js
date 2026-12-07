// Round 60: versus balance / playability — 尸王对战 (the guest plays the king) and 角色对战 (a duel), two real clients
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/r59';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */ await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青'); for (const [nm, pg] of [['H', H], ['G', G]]) pg.on('pageerror', e => console.log('ERR', nm, e.message));
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const room = async (mode, extra) => {
    await H.evaluate(([m, e]) => { Object.assign(SET, { mode: m, map: 'town', diff: 'normal' }, e); }, [mode, extra || {}]);
    if (await H.evaluate(() => !NET.peer)) {
      await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
      const code = await H.evaluate(() => NET.code);
      await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
      await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });
    } else { await H.evaluate(() => $('oLobby').click()); await G.waitForFunction(() => STATE.mode === 'lobby', null, { timeout: 10000 }); }
    await H.evaluate(() => sendLobby()); await G.waitForFunction(m => NET.mode === m, mode, { timeout: 10000 });
    await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
    await H.evaluate(i => document.querySelector(i).click(), '#lStart');
    await G.waitForFunction(m => STATE.mode === 'play' && W && W.mode === m, mode, { timeout: 30000 }); await H.waitForFunction(() => W.t > 1.5, null, { timeout: 90000 });
  };
  /* ---------- 尸王对战 (guest king) ---------- */
  await room('zk', { kp: 1 });
  const kz = () => W.zs.find(z => z.ctl === 1 && z.hp > 0);
  const a1 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; const h0 = z.hp; z.hp = z.max; const b = z.hp; hurtZombie(z, 100, s); const day = b - z.hp; return { day, cap0: zkCap(), max: z.max, want: zkKingHp(), tk: VS.zk.forms[W.obj.kf | 0].taken }; });
  check('Z2/Z3 a survivor\'s 100 hits the king for 156 by day (round 78: ×1.3); Z1 king HP = 3000 + 400 × level (round 70: level from the survivors\' gear, not the night); Z7 day-1 summon cap 20 (round 79; was 10)', Math.abs(a1.day - 156 * a1.tk) < 0.5 /* (round 72) × the form */ && a1.max === a1.want && a1.cap0 === 20, JSON.stringify(a1));
  await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); z.hp = z.max * 0.5; }); await simWait(H, 7.5);
  const a2 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return z.hp / z.max; });
  check('Z10 the king heals 2%/s after 6 s untouched', a2 > 0.52 && a2 < 0.6, a2.toFixed(3));
  // a mine under the king
  const a3 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1), x = Math.floor(z.x), y = Math.floor(z.y), i = ci(x, y, z.L); const h0 = z.hp; W.blk[i] = 51; W.bhp[i] = 60; W.cellsDirty = true; W.ver++; if (typeof scanDirty !== 'undefined') scanDirty = true; return { h0, i }; });
  await simWait(H, 0.5); const a3b = await H.evaluate(i => ({ hp: W.zs.find(z => z.ctl === 1).hp, blk: W.blk[i] }), a3.i);
  check('Z11 a mine goes off under the king', a3b.hp < a3.h0 - 50 && a3b.blk !== 51, JSON.stringify({ a3, a3b }));
  // the survivor knocked down, then back: full health, a medkit, and the king next to it is thrown off
  await H.evaluate(() => { W.night = Math.max(1, W.night | 0); }); /* (round 77) the first day has no knock-downs and no pings: test from the second */
  await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; s.invT = 0; window.__m0 = s.meds; hurtPlayer(s, 500, z); });
  await G.evaluate(() => { const me = W.p[ME], h = W.p[0]; me.x = W.radio.x + 1.5; me.y = W.radio.y + 1.5; me.L = gAt(Math.floor(me.x), Math.floor(me.y)); });
  await simWait(H, 6.0);
  const a4 = await H.evaluate(() => { const s = W.p[0], z = W.zs.find(z => z.ctl === 1); return { dead: s.dead, hp: s.hp, max: s.maxHp, meds: s.meds - window.__m0, kst: (W.obj.kst || 0) - W.t, d: Math.hypot(z.x - s.x, z.y - s.y) }; });
  check('Z13 back from a knock-down at full health with +1 medkit; Z12 the shockwave throws the king off (and stops its claw)', !a4.dead && a4.hp === a4.max && a4.meds === 1 && (a4.kst > -2 || a4.d >= 30) /* (round 89) or it came back far from the king */ && a4.d > 2.5, JSON.stringify(a4));
  // map visibility: by day, far apart, quiet → neither exact; the survivor fires → revealed; night → the king revealed
  await H.evaluate(() => { const s = W.p[0], z = W.zs.find(z => z.ctl === 1); W.obj.lkT = 0; s.x = z.x + 40 < MW - 5 ? z.x + 40 : z.x - 40; s.y = z.y; s.L = gAt(Math.floor(s.x), Math.floor(s.y)); s._fT = -99; s.ride = false; }); await G.evaluate(() => { const me = W.p[ME]; me.x = W.p[0].x > me.x ? me.x : me.x; }); await simWait(H, 1.2);
  const v1 = await H.evaluate(() => [...W.obj.rv]); await H.evaluate(() => { W.p[0]._fT = W.t; }); await simWait(H, 0.8); const v2 = await H.evaluate(() => [...W.obj.rv]);
  const gv = await G.evaluate(() => ({ marks: modeMarks().map(m => m.n).join('|'), rv: W.obj.rv && [...W.obj.rv] }));
  check('Z24/Z25 (round 79) by day the king sees the survivor exactly; the king stays off the survivor\'s map', v1[0] === 1 && v1[1] === 0 && v2[0] === 1 && /阿橙/.test(gv.marks), JSON.stringify({ v1, v2, gv }));
  // (round 65) skill 4 is 狂奔冲锋 now (the leap is gone): the guest king runs fast the way it aims, the host's king follows
  await H.evaluate(() => { W.obj.zq = 150; W.obj.ce = [0, 0, 0, 0, 0]; objChanged(); const s = W.p[0], z = W.zs.find(z => z.ctl === 1); s.x = z.x + 30; });
  await G.evaluate(() => { const me = W.p[ME]; let best = 0, ba = 0; for (let a = 0; a < 16; a++) { const an = a / 16 * 6.28; let k = 0; for (; k < 14; k++) { const x = Math.floor(me.x + Math.cos(an) * k), y = Math.floor(me.y + Math.sin(an) * k); if (!standable(x, y, me.L, 'z')) break; } if (k > best) { best = k; ba = an; } } window.__dbg.aimAt = () => ({ x: me.x + Math.cos(ba) * 8, y: me.y + Math.sin(ba) * 8, z: 1 }); window.__c0 = [me.x, me.y, best]; });
  await simWait(H, 0.4); await G.bringToFront(); await G.evaluate(() => zkSkill(3, 'down')); await simWait(H, 0.3); const chg = await G.evaluate(() => ({ on: !!W.p[ME].kChg })); await simWait(H, 1.2);
  const c1 = await G.evaluate(() => { const me = W.p[ME]; return { d: Math.hypot(me.x - window.__c0[0], me.y - window.__c0[1]), room: window.__c0[2] }; }), ce = await H.evaluate(() => W.obj.ce[3] - W.t);
  check('Z22 (round 65) 4 = 狂奔冲锋: the king runs fast (way faster than walking), the host charges the cooldown', chg.on && c1.d > Math.min(8, c1.room - 1.5) && ce > 3, JSON.stringify({ chg, c1, ce }));
  // skill 5 尸遁: next to the zombie nearest the aim
  await H.evaluate(() => { W.obj.zq = 150; objChanged(); const z = W.zs.find(z => z.ctl === 1); let m = null; for (let r = 12; r < 24 && !m; r += 2) m = zAround('walker', z.x, z.y, r, r + 2); /* (round 72) 尸遁 reaches 30 now */ m.stun = 99; window.__dz = [m.x, m.y, m.z]; });
  await simWait(H, 0.5); const dz = await H.evaluate(() => window.__dz); await G.evaluate(dz => { window.__dbg.aimAt = () => ({ x: dz[0], y: dz[1], z: dz[2] + 0.1 }); W.p[ME].aimPt = { x: dz[0], y: dz[1], z: dz[2] + 0.1 }; }, dz); /* (round 78) at the zombie's own height: a fixed z = 1 picked the wrong floor on raised ground */ /* (round 74) the guest page is in the background (no animation frames), so set its aim directly */
  await G.evaluate(() => zkSkill(4, 'down')); await simWait(H, 0.4); const hid = await H.evaluate(() => W.zs.find(z => z.ctl === 1).hidden); await simWait(H, 1.4);
  const dg = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return { x: z.x, y: z.y, hid: z.hidden, ce: W.obj.ce[4] - W.t }; });
  check('Z21 5 尸遁: the king sinks (can\'t be shot) and comes up next to the zombie it aimed at', hid && !dg.hid && Math.hypot(dg.x - dz[0], dg.y - dz[1]) < 2 && dg.ce > 10, JSON.stringify({ hid, dg, dz }));
  await G.evaluate(() => { window.__dbg.aimAt = null; });
  // night: the king is on the survivor's map; it is faster; its respawn is 9 s
  await H.evaluate(() => { W.clock = 0.1; W.obj.kf = 0; W.p[1].kf = 0; }); await G.evaluate(() => { W.p[ME].kf = 0; }); await H.waitForFunction(() => W.phase === 'night', null, { timeout: 30000 }); await simWait(H, 1.2); /* (round 72) the 尸王 form: a snake would be hidden */
  const n1 = await H.evaluate(() => ({ rv: W.obj.rv[1], cap: zkCap(), capW: VS.zk.cap + VS.zk.capN * zkLvI() })), gs = await G.evaluate(() => { const me = W.p[ME]; me.inp = me.inp || {}; return W.phase; });
  await H.evaluate(() => { hurtZombie(W.zs.find(z => z.ctl === 1), 1e7, W.p[0]); }); await simWait(H, 0.3); const kd = await H.evaluate(() => W.obj.kd);
  check('Z24 at night the king is exact on the map; Z8 night summon cap 30 + 4 × level (round 70: level, not night); Z4 back in 9 s at night', n1.rv === 1 && n1.cap === n1.capW && kd > 8 && kd <= 9, JSON.stringify({ n1, kd }));
  await simWait(H, 9.5);
  const fin = await H.evaluate(() => ({ st: W.obj.st, king: !!W.zs.find(z => z.ctl === 1 && z.hp > 0) }));
  check('the king is back after 9 s; stats are counted for the end screen', fin.king && fin.st && fin.st.sum >= 0, JSON.stringify(fin));

  /* ---------- 角色对战 ---------- */
  await room('duel', { goal: 3 });
  const d0 = await H.evaluate(() => ({ goal: W.obj.goal, go: W.obj.go, t: W.t, zone: vsZone() })), dg0 = await G.evaluate(() => W.obj.goal);
  // before the start: no damage
  await G.evaluate(() => { const me = W.p[ME], h = W.p[0]; me.x = h.x + 4; me.y = h.y; me.L = h.L; me.z = surfZ(me.x, me.y, me.L); });
  await simWait(H, 0.3); const pre = await H.evaluate(() => { const g = W.p[1]; if (W.t >= W.obj.go) return null; const h0 = g.hp; PVP_WPN = 2; pvpHurt(pvpProxy(g), 34, W.p[0]); PVP_WPN = -1; return h0 - g.hp; });
  check('D18 the room\'s goal (3) reaches both; D27 nothing hurts during the countdown', d0.goal === 3 && dg0 === 3 && (pre === null || pre === 0), JSON.stringify({ d0, dg0, pre }));
  await H.waitForFunction(() => W.t > W.obj.go + 0.2, null, { timeout: 60000 });
  const hit = (w, d) => H.evaluate(([w, d]) => { const g = W.p[1]; g.hp = 300; g.dead = false; g.invT = 0; g.ride = false; PVP_WPN = w; pvpHurt(pvpProxy(g), d, W.p[0]); PVP_WPN = -1; const r = +(300 - g.hp).toFixed(2); g.hp = 300; return r; }, [w, d]);
  const hp0 = await hit(0, 26), hr = await hit(2, 34), hs = await hit(3, 550);
  await H.evaluate(() => { W.obj.sc = [0, 2]; }); const hb = await hit(2, 34); await H.evaluate(() => { W.obj.sc = [0, 0]; });
  check('D1 per-gun: pistol 26 → 15.6, rifle 34 → 8.5; D2 (round 64) no per-hit cap: sniper 550 → 165; D10 two points behind → +20% (round 62)', Math.abs(hp0 - 15.6) < 0.1 && Math.abs(hr - 8.5) < 0.1 && Math.abs(hs - 165) < 0.1 && Math.abs(hb - 10.2) < 0.1, JSON.stringify({ hp0, hr, hs, hb }));
  // regen
  await H.evaluate(() => { const g = W.p[1]; g.hp = 50; g.hitAt = W.t - 10; }); await simWait(H, 1.5); const rg = await H.evaluate(() => W.p[1].hp);
  check('D9 out of the fight: +6 hp/s (round 62)', rg > 57 && rg < 61, rg);
  // the hit marker reaches the shooter (the guest shoots the host)
  await G.evaluate(() => { window.__ph = 0; const f0 = fxEvent; window.fxEvent = e => { if (e.k === 'pvphit' && e.o === ME) window.__ph++; return f0(e); }; const h = W.p[0]; W.p[ME].wpn = 0; window.__dbg.aimAt = () => ({ x: h.x, y: h.y, z: h.z + 1 }); INP.mL = true; });
  await H.evaluate(() => { W.p[0].invT = 0; }); await simWait(H, 0.6); await G.evaluate(() => { INP.mL = false; window.__dbg.aimAt = null; }); const ph = await G.evaluate(() => window.__ph);
  check('D21 the shooter gets hit numbers', ph >= 1, ph);
  // firing ends respawn cover
  await H.evaluate(() => { const me = W.p[0]; me.invT = 2; me.wpn = 0; me.mag[0] = 12; fireWeapon(me, 0); }); const inv = await H.evaluate(() => W.p[0].invT);
  check('D8 firing ends your respawn cover', inv === 0, inv);
  // evo from fighting in a mech
  const ev = await H.evaluate(() => { const me = W.p[0], g = W.p[1]; me.veh = 1; me.ride = true; me.mform = 1; me.mtr = 0; me.evo = 0; g.hp = 100; g.invT = 0; pvpHurt(pvpProxy(g), 30, me); const e = me.evo; me.ride = false; me.mform = 0; return e; });
  check('D14 player damage from a mech fills the 进化 meter (10 damage = 1%)', ev > 0.5, ev);
  // the ring hurts outside
  await G.evaluate(() => { const me = W.p[ME], Z = vsZone(), h = W.p[0]; let done = 0; for (let k = 0; k < 64 && !done; k++) { const a = k / 64 * 6.283; for (let r = Z.r + 4; r < Z.r + 80 && !done; r += 3) { const x = Math.floor(Z.x + Math.cos(a) * r), y = Math.floor(Z.y + Math.sin(a) * r); if (x > 3 && y > 3 && x < MW - 4 && y < MH - 4 && standable(x, y, gAt(x, y), 'p') && Math.hypot(x - h.x, y - h.y) > 34) { me.x = x + 0.5; me.y = y + 0.5; me.L = gAt(x, y); done = 1; } } } });
  await H.evaluate(() => { W.p[1].hp = 100; W.p[1].invT = 0; }); await simWait(H, 2.2); const zo = await H.evaluate(() => { const g = W.p[1], Z = vsZone(); return { hp: g.hp, out: Math.hypot(g.x - Z.x, g.y - Z.y) > Z.r }; });
  check('D16 outside the ring you lose health', zo.out && zo.hp < 95, JSON.stringify(zo));
  // a supply drop
  await H.evaluate(() => { W.obj.dropT = 0; }); await simWait(H, 0.4); const dr = await H.evaluate(() => { const q = W.obj.drops.find(q => !q.got); if (!q) return null; const g = W.p[1], m0 = g.meds; modeDone(g, { k: 'obj', i: q.ci }); return { m: g.meds - m0, got: q.got, Z: vsZone(), q: [q.x, q.y] }; });
  check('D19 a supply drop lands inside the ring and opening it gives a medkit (and the rest)', dr && dr.m === 1 && dr.got === 1 && Math.hypot(dr.q[0] - dr.Z.x, dr.q[1] - dr.Z.y) <= dr.Z.r, JSON.stringify(dr));
  // map: far and quiet → not exact
  await H.evaluate(() => { W.p[0]._fT = -99; W.p[1]._fT = -99; }); await simWait(H, 1.2); const rv = await H.evaluate(() => [...W.obj.rv]), gm = await G.evaluate(() => vsShowP(W.p[0]));
  check('D20 far apart and not shooting: the other player is not exact on the map (round 64: never on it)', !rv[0] && !rv[1] && !gm, JSON.stringify({ rv, gm }));
  // time's up level → sudden death → the next kill wins
  await H.evaluate(() => { W.obj.sc = [1, 1]; W.obj.end = W.t + 0.1; }); await simWait(H, 0.5); const sd = await H.evaluate(() => W.obj.sd);
  await H.evaluate(() => { const g = W.p[1]; g.invT = 0; g.hp = 1; hurtPlayer(g, 50, W.p[0]); }); await G.waitForTimeout(700);
  const w1 = await H.evaluate(() => ({ over: W.over, t: $('oT').textContent })), w2 = await G.evaluate(() => ({ t: $('oT').textContent, st: $('oStats').textContent }));
  check('D17 time up at 1:1 → sudden death; the next kill wins (stats show damage)', sd === 1 && w1.over === 'win' && w1.t === '胜利！' && w2.t === '落败' && /伤害/.test(w2.st), JSON.stringify({ sd, w1, w2 }));
  const errs = (H.errs || []).concat(G.errs || []); check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
