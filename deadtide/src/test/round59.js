// Round 59: versus — 尸王对战 (the guest plays the king) and 角色对战 (a duel), two real clients
const { chromium } = require('playwright'); const OUT = process.env.OUT || '/tmp/r59';
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const U = 'http://localhost:8766/test.html?peerhost=127.0.0.1&peerport=9000';
  const PJ = require('fs').readFileSync(require.resolve('peerjs/dist/peerjs.min.js'), 'utf8');
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 1000, height: 620 } }); await c.route(/unpkg\.com|jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PJ })); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.evaluate(() => { VS.zk.day.off = 1; }); /* (round 79) the older rounds: the king stays up by day */ await p.evaluate(() => { window.__dbg.skipDraw = true; }); await p.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#nameIn', name]); return p; };
  const H = await mk('阿橙'), G = await mk('小青'); for (const [nm, pg] of [['H', H], ['G', G]]) pg.on('pageerror', e => console.log('ERR', nm, e.message));
  const simWait = (p, s) => p.evaluate(s => new Promise(r => { const t0 = W.t; const f = () => W.t - t0 >= s ? r() : setTimeout(f, 30); f(); }), s);
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  // the mode lists: solo has no versus modes, a room has both
  const lists = await H.evaluate(() => ({ solo: tkModes(false).map(o => o.v).join(), room: tkModes(true).map(o => o.v).join() }));
  check('solo setup lists no versus mode, a room lists 尸王对战 and 角色对战', !/zk|duel/.test(lists.solo) && /zk/.test(lists.room) && /duel/.test(lists.room), JSON.stringify(lists));
  await H.evaluate(() => { SET.mode = 'zk'; SET.map = 'town'; SET.kp = 1; SET.diff = 'normal'; });
  await H.evaluate(i => document.querySelector(i).click(), '#hostBtn'); await H.waitForFunction(() => NET.peer && NET.peer.open, null, { timeout: 30000 });
  const code = await H.evaluate(() => NET.code);
  await G.evaluate(([i, v]) => { const e = document.querySelector(i); e.value = v; e.dispatchEvent(new Event('input')); }, ['#codeIn', code]); await G.evaluate(i => document.querySelector(i).click(), '#joinBtn');
  await H.waitForFunction(() => NET.guestName === '小青', null, { timeout: 30000 });
  await G.waitForFunction(() => NET.mode === 'zk' && NET.kp === 1, null, { timeout: 10000 });
  await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
  await H.evaluate(i => document.querySelector(i).click(), '#lStart');
  await G.waitForFunction(() => STATE.mode === 'play' && W && W.p.length === 2, null, { timeout: 30000 });
  await H.waitForFunction(() => W.t > 1, null, { timeout: 90000 }); await simWait(H, 1);
  const s0 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return { vs: W.vs, kp: W.kp, gone: W.p[1].gone, zk: W.p[1].zk, king: !!z, hp: z && z.max, d: z ? Math.hypot(z.x - W.p[0].x, z.y - W.p[0].y) : -1, q: W.obj.zq } });
  const g0 = await G.evaluate(() => ({ vs: W.vs, me: zkMe(), king: !!zkKing(), body: document.body.classList.contains('zkme'), bar: !$('zkBar').classList.contains('hidden') }));
  check('尸王对战 starts: the guest is the king (a zombie in W.zs, its player out of the world), far from the survivor', s0.vs === 'zk' && s0.kp === 1 && s0.gone && s0.zk && s0.king && s0.d > 25, JSON.stringify(s0));
  check('the king\'s screen knows it is the king (skill bar up, survivor HUD hidden)', g0.vs === 'zk' && g0.me && g0.king && g0.body && g0.bar, JSON.stringify(g0));
  // the king walks: its own screen moves it, the host's king zombie follows
  const k0 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return [z.x, z.y]; });
  await G.bringToFront(); await G.keyboard.down('d'); await simWait(H, 1.2); await G.keyboard.up('d'); await simWait(H, 0.4);
  const k1 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return [z.x, z.y, W.p[1].x, W.p[1].y]; }), gm = await G.evaluate(() => [W.p[ME].x, W.p[ME].y]);
  check('the king walks (WASD on its own screen) and the host\'s king follows', Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) > 1.5 && Math.hypot(k1[0] - gm[0], k1[1] - gm[1]) < 1.2, JSON.stringify({ k0, k1, gm }));
  // skill 1: a horde round the king, 尸气 spent
  const q1 = await H.evaluate(() => W.obj.zq); await G.evaluate(() => zkSkill(0, 'down')); await simWait(H, 0.6); /* (round 72) skills belong to forms now */
  const h1 = await H.evaluate(() => ({ n: W.zs.filter(z => z.kmin && z.hp > 0).length, q: W.obj.zq, ce: W.obj.ce[0] - W.t }));
  check('1 召唤尸群: a horde comes up round the king and the cooldown is charged (round 68: no 尸气)', h1.n >= 3 && h1.ce > 5, JSON.stringify({ q1, h1 }));
  // (round 65) skill 2: 腐沼 where the king aims; the survivor standing in it is slowed and hurt
  await H.evaluate(() => { W.obj.zq = 150; objChanged(); const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; s.x = z.x + 8; s.y = z.y; s.L = z.L; s.z = surfZ(s.x, s.y, s.L); s.hp = 100; s.invT = 0; }); await simWait(H, 0.4);
  await G.evaluate(() => { window.__dbg.aimAt = () => { const s = W.p[0]; return { x: s.x, y: s.y, z: s.z + 1 }; }; }); await G.evaluate(() => zkSkill(1, 'down')); await simWait(H, 1.2);
  const h2 = await H.evaluate(() => ({ sw: (W.cz || []).some(c => c.k === 6), in: zkSwampAt(W.p[0]), hp: W.p[0].hp })), g2 = await G.evaluate(() => (W.cz || []).some(c => c.k === 6));
  check('2 腐沼: a swamp where the king aims (both screens); the survivor in it is slowed and hurt', h2.sw && g2 && h2.in && h2.hp < 100, JSON.stringify({ h2, g2 }));
  // skill 3: 尸链 — the survivor 12 away is dragged to the king
  await H.evaluate(() => { W.cz = []; const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; W.obj.ce = []; W.obj.zq = 150; objChanged(); let ok = null; for (let a = 0; a < 16 && !ok; a++) { const an = a / 16 * 6.28, x = z.x + Math.cos(an) * 12, y = z.y + Math.sin(an) * 12; if (standable(Math.floor(x), Math.floor(y), z.L, 'p') && los(z.x, z.y, z.z + 1.4, x, y, z.z + 1, 0.5)) ok = [x, y]; } s.x = ok[0]; s.y = ok[1]; s.L = z.L; s.z = surfZ(s.x, s.y, s.L); s.hp = 100; s.invT = 0; }); await simWait(H, 0.4);
  await G.evaluate(() => zkSkill(2, 'down')); await simWait(H, 0.8);
  const h3 = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; return { d: +Math.hypot(s.x - z.x, s.y - z.y).toFixed(1), hp: s.hp }; });
  check('3 尸链: the survivor 12 away is dragged to the king and hurt', h3.d < 3.5 && h3.hp < 100, JSON.stringify(h3));
  // claw: the survivor stands in front of the king; the king aims at it and claws
  await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1), s = W.p[0]; for (const o of W.zs) if (o.kmin) o.hp = 0; s.x = z.x + 1.1; s.y = z.y; s.L = z.L; s.z = surfZ(s.x, s.y, s.L); s.invT = 0; s.hp = 100; W.obj.kr = 0; /* (round 89) the 尸链's recovery (2 s) is over */ });
  await G.evaluate(() => { W.obj.kfT = 0; zkSetForm(0); }); await simWait(H, 0.3); /* (round 72) the claw is the 尸王 form's */
  await G.evaluate(() => { window.__dbg.aimAt = () => { const s = W.p[0]; return { x: s.x, y: s.y, z: s.z + 1 }; }; INP.mL = true; }); await simWait(H, 1.2); await G.evaluate(() => { INP.mL = false; });
  const c1 = await H.evaluate(() => ({ hp: W.p[0].hp, q: W.obj.zq }));
  check('爪击: the king claws the survivor in front of it', c1.hp < 95, JSON.stringify(c1));
  // the survivor shoots the king
  const kh0 = await H.evaluate(() => W.zs.find(z => z.ctl === 1).hp);
  await H.evaluate(() => { const s = W.p[0]; s.hp = 100; s.invT = 5; s.wpn = 2; s.owned[2] = 1; s.mag[2] = 30; s.ammo[2] = 300; window.__dbg.aimAt = () => { const z = W.zs.find(z => z.ctl === 1); return z ? { x: z.x, y: z.y, z: z.z + 1.2, zb: z } : { x: s.x + 1, y: s.y, z: 1 }; }; INP.mL = true; }); await simWait(H, 1.0); await H.evaluate(() => { INP.mL = false; window.__dbg.aimAt = null; });
  const kh1 = await H.evaluate(() => W.zs.find(z => z.ctl === 1).hp), gkh = await G.evaluate(() => { const z = zkKing(); return z && z.hp; });
  check('the survivor\'s rifle hurts the king (and the king\'s screen sees its health drop)', kh1 < kh0 - 100 && gkh < 100, JSON.stringify({ kh0, kh1, gkh }));
  // (round 65) 4 = 狂奔冲锋 (the leap is gone): the king's screen runs it, the host's king follows, the cooldown is charged
  await G.evaluate(() => { const me = W.p[ME]; let best = 0, ba = 0; for (let a = 0; a < 16; a++) { const an = a / 16 * 6.28; let k = 0; for (; k < 14; k++) { if (!standable(Math.floor(me.x + Math.cos(an) * k), Math.floor(me.y + Math.sin(an) * k), me.L, 'z')) break; } if (k > best) { best = k; ba = an; } } window.__dbg.aimAt = () => ({ x: me.x + Math.cos(ba) * 8, y: me.y + Math.sin(ba) * 8, z: 1 }); window.__c0 = [me.x, me.y, best]; });
  await H.evaluate(() => { W.obj.zq = 150; W.obj.ce = []; objChanged(); W.p[0].x += 30; }); await simWait(H, 0.4);
  const c0 = await G.evaluate(() => window.__c0); await G.evaluate(() => zkSkill(3, 'down')); await simWait(H, 1.4);
  const lp = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); return { x: z.x, y: z.y, ce: (W.obj.ce[3] || 0) - W.t }; });
  check('4 冲锋: the king runs (its screen moved it, the host followed) and the cooldown is charged', Math.hypot(lp.x - c0[0], lp.y - c0[1]) > Math.min(7, c0[2] - 1.5) && lp.ce > 0, JSON.stringify({ c0, lp }));
  await G.evaluate(() => { window.__dbg.aimAt = null; });
  // a knock-down: a point for the king, the survivor is back at the base in a few seconds
  await H.evaluate(() => { W.night = Math.max(1, W.night | 0); }); /* (round 77) no knock-downs on the first day */
  await H.evaluate(() => { const s = W.p[0]; s.invT = 0; hurtPlayer(s, 500, W.zs.find(z => z.ctl === 1)); });
  const d1 = await H.evaluate(() => ({ downs: W.obj.downs, dead: W.p[0].dead, down: W.p[0].down, over: W.over }));
  await simWait(H, 6.0); const d2 = await H.evaluate(() => ({ dead: W.p[0].dead, hp: W.p[0].hp }));
  check('survivor knocked down: the king scores 1, the survivor is back in ' + 5 + ' s', d1.downs === 1 && d1.dead && !d1.down && !d1.over && !d2.dead && d2.hp > 0, JSON.stringify({ d1, d2 }));
  // the king falls: back 12 s later far away, its player jumps there too
  const gp0 = await G.evaluate(() => [W.p[ME].x, W.p[ME].y]);
  await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1); hurtZombie(z, 1e6, W.p[0]); }); await simWait(H, 1);
  const kd = await H.evaluate(() => ({ kd: W.obj.kd, king: !!W.zs.find(z => z.ctl === 1 && z.hp > 0), kills: W.obj.kills })), gkd = await G.evaluate(() => ({ king: !!zkKing(), hud: modeHud().s }));
  await simWait(H, 15.5);
  const kb = await H.evaluate(() => { const z = W.zs.find(z => z.ctl === 1 && z.hp > 0); return z ? { x: z.x, y: z.y, d: Math.hypot(z.x - W.p[0].x, z.y - W.p[0].y) } : null; }), gp1 = await G.evaluate(() => [W.p[ME].x, W.p[ME].y]);
  check('the king falls (15 s by day to come back; its screen says so) and comes back far from the survivor; its screen moves there', kd.kd > 5 && !kd.king && kd.kills === 1 && !gkd.king && /复活/.test(gkd.hud) && kb && kb.d > 25 && Math.hypot(gp1[0] - kb.x, gp1[1] - kb.y) < 1.5, JSON.stringify({ kd, gkd, kb, gp0, gp1 }));
  // the third knock-down ends it: the king wins (its screen 胜利, the survivor's 落败)
  await H.evaluate(() => { W.obj.downs = 2; const s = W.p[0]; s.dead = false; s.invT = 0; s.hp = 10; hurtPlayer(s, 500, W.zs.find(z => z.ctl === 1)); }); await simWait(H, 0.1); await G.waitForTimeout(600);
  const o1 = await H.evaluate(() => ({ over: W.over, t: $('oT').textContent })), o2 = await G.evaluate(() => ({ t: $('oT').textContent, vis: !$('over').classList.contains('hidden') }));
  check('3 knock-downs: game over — the king\'s screen says 胜利, the survivor\'s 落败', o1.over === 'lose' && o1.t === '落败' && o2.vis && o2.t === '胜利！', JSON.stringify({ o1, o2 }));

  /* ---------- 角色对战 ---------- */
  await H.evaluate(() => { SET.mode = 'duel'; SET.map = 'town'; $('oLobby').click(); });
  await G.waitForFunction(() => STATE.mode === 'lobby', null, { timeout: 10000 }); await G.waitForFunction(() => NET.mode === 'duel', null, { timeout: 10000 }).catch(() => {});
  await H.evaluate(() => sendLobby()); await G.waitForFunction(() => NET.mode === 'duel', null, { timeout: 10000 });
  await G.evaluate(i => document.querySelector(i).click(), '#lReady'); await H.waitForFunction(() => NET.ready, null, { timeout: 10000 });
  await H.evaluate(i => document.querySelector(i).click(), '#lStart');
  await G.waitForFunction(() => STATE.mode === 'play' && W && W.vs === 'duel', null, { timeout: 30000 }); await H.waitForFunction(() => W && W.vs === 'duel' && W.t > W.obj.go + 0.5, null, { timeout: 60000 });
  const u0 = await H.evaluate(() => ({ d: Math.hypot(W.p[0].x - W.p[1].x, W.p[0].y - W.p[1].y), own: W.p.map(p => p.owned.join('') === '1000000' && p.vehs === 2 && p.arm === 0) /* (round 64) start bare */, zs: W.zs.length, gone: W.p.map(p => !!p.gone) }));
  check('角色对战 starts: both far apart, pistol + bike only (round 64), no zombies', u0.d > 28 && u0.own.every(Boolean) && u0.zs === 0 && !u0.gone.some(Boolean), JSON.stringify(u0));
  // the guest walks up next to the host; the host shoots it
  await G.evaluate(() => { const me = W.p[ME], h = W.p[0]; me.x = h.x + 4; me.y = h.y; me.L = h.L; me.z = surfZ(me.x, me.y, me.L); });
  await simWait(H, 0.6);
  await H.evaluate(() => { const g = W.p[1], me = W.p[0]; g.invT = 0; me.owned[2] = 1; me.ammo[2] = 90; me.wpn = 2; me.mag[2] = 30; window.__dbg.aimAt = () => ({ x: g.x, y: g.y, z: g.z + 1.0 }); INP.mL = true; }); await simWait(H, 0.5); await H.evaluate(() => { INP.mL = false; });
  const p1 = await H.evaluate(() => ({ g: W.p[1].hp, h: W.p[0].hp, mag: W.p[0].mag[2] })); await simWait(H, 0.3); const gp = await G.evaluate(() => W.p[ME].hp);
  check('the host\'s rifle hits the guest (×0.3: a few hits, not one); the guest sees its health drop', p1.g < 300 && p1.g > 0 && p1.h >= 100 && gp < 300, JSON.stringify({ p1, gp }));
  // the guest shoots back
  await G.evaluate(() => { const h = W.p[0]; W.p[ME].wpn = 0; window.__dbg.aimAt = () => ({ x: h.x, y: h.y, z: h.z + 1.0 }); INP.mL = true; }); await H.evaluate(() => { W.p[0].invT = 0; }); await simWait(H, 0.8); await G.evaluate(() => { INP.mL = false; window.__dbg.aimAt = null; });
  const p2 = await H.evaluate(() => W.p[0].hp);
  check('the guest\'s pistol hits the host', p2 < 300, p2);
  // a grenade: hurts the other player, not the thrower
  await H.evaluate(() => { const g = W.p[1], h = W.p[0]; g.hp = 100; h.hp = 100; h.invT = 0; g.invT = 0; explode(g.x, g.y, g.z + 0.3, h); explode(h.x, h.y, h.z + 0.3, h); });
  const p3 = await H.evaluate(() => ({ g: W.p[1].hp, h: W.p[0].hp }));
  check('a blast hurts the other player, never the one who made it', p3.g < 100 && p3.h === 100, JSON.stringify(p3));
  // a mech takes it on the hull
  await H.evaluate(() => { const g = W.p[1]; g.hp = 100; g.invT = 0; g.veh = 1; g.ride = true; g.mform = 1; g.mtr = 0; g.mh = []; window.__mh0 = mhpOf(g); const me = W.p[0]; me.wpn = 2; me.mag[2] = 30; window.__dbg.aimAt = () => ({ x: g.x, y: g.y, z: g.z + 1.5 }); INP.mL = true; });
  await simWait(H, 0.5); await H.evaluate(() => { INP.mL = false; });
  const p4 = await H.evaluate(() => ({ mh0: window.__mh0, mh: mhpOf(W.p[1]), hp: W.p[1].hp, mech: inMech(W.p[1]) }));
  check('a duel mech takes the hits on its hull (the pilot barely), much harder than ×0.3', p4.mech && p4.mh < p4.mh0 - 50 && p4.hp > 90, JSON.stringify(p4));
  await H.evaluate(() => { const g = W.p[1]; g.ride = false; g.mform = 0; });
  // a kill: a point, the loser comes back far away in 3 s with full health
  await H.evaluate(() => { const g = W.p[1]; g.hp = 5; g.invT = 0; const me = W.p[0]; me.mag[2] = 30; INP.mL = true; }); await simWait(H, 0.6); await H.evaluate(() => { INP.mL = false; window.__dbg.aimAt = null; });
  const k1d = await H.evaluate(() => ({ sc: W.obj.sc.join(), dead: W.p[1].dead })); await simWait(H, 3.6);
  const k2d = await H.evaluate(() => ({ dead: W.p[1].dead, hp: W.p[1].hp, d: Math.hypot(W.p[1].x - W.p[0].x, W.p[1].y - W.p[0].y) })), gk = await G.evaluate(() => ({ d: Math.hypot(W.p[ME].x - W.p[0].x, W.p[ME].y - W.p[0].y), hud: modeHud().t }));
  check('a kill scores 1:0; the loser is back 3 s later, far away, full health (its own screen moved too)', k1d.sc === '1,0' && k1d.dead && !k2d.dead && k2d.hp >= 100 && k2d.d > 20 && gk.d > 20 && /0 : 1/.test(gk.hud), JSON.stringify({ k1d, k2d, gk }));
  // no fusing, building or shopping
  await H.evaluate(() => { window.__deny = []; const f0 = fxEvent; window.fxEvent = e => { if (e.k === 'deny') window.__deny.push(e.why); return f0(e); }; doAct(W.p[0], 'fuse'); doAct(W.p[0], 'build', { x: 1, y: 1, l: 0, b: 1, d: 0 }); });
  const dn = await H.evaluate(() => window.__deny || []);
  // 5 kills wins
  await H.evaluate(() => { W.obj.sc[0] = 4; const g = W.p[1]; g.invT = 0; g.hp = 1; hurtPlayer(g, 50, W.p[0]); }); await G.waitForTimeout(700);
  const w1 = await H.evaluate(() => ({ over: W.over, t: $('oT').textContent })), w2 = await G.evaluate(() => ({ t: $('oT').textContent, st: $('oStats').textContent }));
  check('5 kills wins: the host\'s screen says 胜利, the guest\'s 落败 with the score', w1.over === 'win' && w1.t === '胜利！' && w2.t === '落败' && /5 杀/.test(w2.st), JSON.stringify({ w1, w2 }));
  const errs = (H.errs || []).concat(G.errs || []); check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(0);
})();
