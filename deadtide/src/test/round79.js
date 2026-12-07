// Round 79: zombies get 强化 stages I / II / III (every mode; stacking: summon / night base + 狂化 + 尖叫 + possession, at most III);
// the 尸王 by day is a soul under the ground with full sight: remote waves, traps in searchable things (a hand holds you 2 s + 5 强化 II),
// 现身 2 × 20 s a day (claws ×0.6), possessing a 强化 zombie with a random weakened skill; the first day is limited; at night the body is slower
// to strike and the waves are bigger and 强化 II (III from level 5).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = []; const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  // 1. stages in an ordinary mode
  const st = await p.evaluate(() => { window.__dbg.skipDraw = true; NETROLE = 'solo'; startGame(7979, ['甲'], 'normal', 0, 'siege', 'desert'); STATE.paused = true; const P = W.p[0];
    const roll = n => { W.night = n; const c = [0, 0, 0, 0]; for (let k = 0; k < 400; k++) c[zEvRoll(n)]++; return c; };
    const n1 = roll(1), n5 = roll(5), n10 = roll(10);
    const z = spawnZombie('walker', 0); z.evB = 0; zEvSet(z, 0); const h0 = z.max, s0 = z.spd; zEvSet(z, 2); const h2 = z.max, s2 = z.spd;
    P.invT = 0; P.hp = 100; z.ev = 0; hurtPlayer(P, 10, z); const took0 = 100 - P.hp; P.invT = 0; P.hp = 100; z.ev = 1; hurtPlayer(P, 10, z); const took1 = +((100 - P.hp) / took0).toFixed(2); z.ev = 0; z.hp = z.max = 1000; zEvSet(z, 3); const m3 = z.max; z.hp = z.max; hurtZombie(z, 100, P); const taken3 = Math.round(m3 - z.hp);
    z.evB = 1; z.scrB = W.t + 5; z.kbT = W.t + 5; z.pos = 1; const want = zEvWant(z); z.pos = 0; z.kbT = 0; const want2 = zEvWant(z);
    return { n1, n5, n10, hpK: +(h2 / h0).toFixed(2), spdK: +(s2 / s0).toFixed(2), took1, taken3, want, want2 }; });
  check('stage chances by night: none on night 1, some I by night 5, II and III by night 10', st.n1[1] + st.n1[2] + st.n1[3] === 0 && st.n5[1] > 40 && st.n5[3] === 0 && st.n10[2] > 20 && st.n10[3] > 5, JSON.stringify([st.n1, st.n5, st.n10]));
  check('a stage scales health ×2.3 and speed ×1.2 (II), hits ×1.25 (I), takes ×0.7 (III)', st.hpK === 2.3 && st.spdK === 1.2 && st.took1 === 1.25 && st.taken3 === 70, JSON.stringify(st));
  check('stages stack (base I + 尖叫 + 狂化 + possessed) but stop at III', st.want === 3 && st.want2 === 2, JSON.stringify(st));
  // 2. the king by day (you the king)
  const d = await p.evaluate(() => { startSoloVs('zk', 'desert', 0, 5); STATE.paused = true; window.__ai0 = window.aiTick; window.aiTick = () => {}; const K = W.p[0], S = W.p[1], O = W.obj, z = zkKing(); W.ai = 0; S.ai = 1; const out = {};
    const step = n => { for (let k = 0; k < n; k++) { K.inp = K.inp || {}; simStep(1 / 60); } };
    out.start = { lat: O.lat, hidden: z.hidden, day0: zkDay0() }; const h0 = z.hp; hurtZombie(z, 500, S); out.start.hurt = h0 - z.hp; step(40); out.start.seen = W.obj.rv[S.i];
    // the soul glides
    K.inp = { mx: 1, my: 0, fire: 0 }; const x0 = K.x; for (let k = 0; k < 30; k++) kingMove(K, 1 / 60); out.soul = +((K.x - x0) * 2).toFixed(1); K.inp = { mx: 0, my: 0, fire: 0 };
    // remote waves: too close / fine / out for the day (2 on the first day)
    const at = r => { for (let a = 0; a < 6.28; a += 0.3) { const x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r, L = inMap(Math.floor(x), Math.floor(y)) ? gAt(Math.floor(x), Math.floor(y)) : -1; if (L >= 0 && standable(Math.floor(x), Math.floor(y), L, 'z')) return [x, y]; } return null; };
    const n0 = W.zs.filter(q => q.kmin).length; const c = at(6); zkAct(K, { s: 'dsum', x: c[0], y: c[1] }); out.close = O.dS || 0;
    const f = at(13); zkAct(K, { s: 'dsum', x: f[0], y: f[1] }); step(60); const w1 = W.zs.filter(q => q.kmin && q.hp > 0); out.wave = { n: w1.length - n0, ev: w1.length ? w1[w1.length - 1].evB : -1, want: VS.zk.wave.d };
    zkAct(K, { s: 'dsum', x: f[0], y: f[1] }); zkAct(K, { s: 'dsum', x: f[0], y: f[1] }); out.used = O.dS;
    zkAct(K, { s: 'dsurf' }); zkAct(K, { s: 'dpos', id: w1[0] && w1[0].id }); out.day0 = { su: O.dSu || 0, pos: O.pos || 0 };
    // a trap in something next to the survivor
    let ti = -1; for (let r = 1; r < 25 && ti < 0; r++) for (let dy = -r; dy <= r && ti < 0; dy++) for (let dx = -r; dx <= r && ti < 0; dx++) { const x = Math.floor(S.x) + dx, y = Math.floor(S.y) + dy; if (!inMap(x, y)) continue; for (let L = 0; L < 3; L++) { const i = ci(x, y, L), bb = W.blk[i]; if (bb && B[bb].spot && !W.srch.has(i)) { ti = i; break; } } }
    out.trapSpot = ti; zkAct(K, { s: 'dtrap', i: ti }); out.traps = (O.traps || []).length;
    const early = zkTrapFire(S, ti); out.early = early; out.trapsAfterEarly = O.traps.length; zkAct(K, { s: 'dtrap', i: ti }); step(60 * 5.2);
    const n1 = W.zs.filter(q => q.kmin && q.hp > 0).length; S.x = cx_(ti) + 0.5; S.y = cy_(ti) + 0.5 + 1; S.L = cl_(ti); S.ride = false; S.dead = false; S.hp = S.maxHp; const fired = zkTrapFire(S, ti); S.inp = { mx: 0, my: 0, fire: 0 }; for (let k = 0; k < 63; k++) simStep(1 / 60); const grab = +(S._grabT - W.t).toFixed(2); /* (round 86) it cracks for 1 s first */ step(30);
    const w2 = W.zs.filter(q => q.kmin && q.hp > 0); out.trap = { early, fired, grab, wave: w2.length - n1, ev: w2[w2.length - 1] && w2[w2.length - 1].evB };
    // move while held: no
    S.inp = { mx: 1, my: 0, fire: 0 }; const sx = S.x; for (let k = 0; k < 30; k++) simStep(1 / 60); out.trap.moved = +(S.x - sx).toFixed(2); S.inp = { mx: 0, my: 0, fire: 0 };
    // day 2: surface, possess
    W.night = 1; O.dS = 0; O.trC = VS.zk.day.trap.max; O.dSu = 0; S._grabT = 0; zkAct(K, { s: 'dsurf' }); out.surf = { suT: +(O.suT - W.t).toFixed(1), hidden: z.hidden, lat: zkLat() }; O.suT = W.t + 0.05; step(10); out.surf.back = { lat: zkLat(), hidden: z.hidden };
    const m = W.zs.find(q => q.kmin && q.hp > 0 && !q.guard); const ev0 = m.ev; zkAct(K, { s: 'dpos', id: m.id }); step(2); out.pos = { pos: O.pos === m.id, ev: m.ev - ev0, sk: O.posSk };
    O.posSk = 6; for (const q of W.zs) q.kbT = 0; zkAct(K, { s: 'dsk', x: m.x, y: m.y, a: 0 }); out.pos.rage = W.zs.filter(q => q.kbT > W.t).length; out.pos.cd = +(O.posSkT - W.t).toFixed(1);
    hurtZombie(m, 1e6, S); step(2); out.pos.after = { pos: O.pos || 0, cd: +((O.posCd || 0) - W.t).toFixed(1) };
    // night: up out of the ground, bigger II waves, the body slower to strike
    startNight(); step(2); out.night = { lat: O.lat, hidden: z.hidden, rv: null }; O.ce = [0, 0, 0, 0, 0, 0, 0, 0]; const before = W.zs.filter(q => q.kmin && q.hp > 0).length; K.aimPt = { x: z.x + 5, y: z.y, z: z.z }; zkAct(K, { s: 0, x: z.x + 5, y: z.y }); const after = W.zs.filter(q => q.kmin && q.hp > 0);
    out.night.wave = after.length - before; out.night.ev = after.filter(q => !q.guard && !q.hound).slice(-3).map(q => q.evB); out.night.cd = { claw: VS.zk.claw.cd, leap: VS.zk.leap.cd, sum: VS.zk.sk[0].cd, recover: VS.zk.chase.recover, nightClaw: VS.zk.nightClaw };
    STATE.paused = false; return out; });
  console.log(JSON.stringify(d));
  check('by day the king starts under the ground: hidden, untouchable, and it sees the survivor', d.start.lat === 1 && d.start.hidden && d.start.hurt === 0 && d.start.seen === 1, JSON.stringify(d.start));
  check('the soul glides fast (22 a second)', d.soul > 20 && d.soul < 23, d.soul);
  check('remote wave: not within 10 of the survivor; elsewhere 8 + 2n 强化 I rise 0.8 s later; 2 on the first day', d.close === 0 && d.wave.n >= d.wave.want && d.wave.ev === 1 && d.used === 2, JSON.stringify([d.close, d.wave, d.used]));
  check('the first day: no 现身, no possessing', d.day0.su === 0 && d.day0.pos === 0, JSON.stringify(d.day0));
  check('a trap opened right away goes off (live at once since round 81c)', d.trapSpot >= 0 && d.traps === 1 && d.early === true && d.trapsAfterEarly === 0, JSON.stringify(d));
  check('an armed trap: after the 1 s crack, held 1.2 s (can\'t move), 4 强化 I come (round 86)', d.trap.fired && d.trap.grab > 1.0 && d.trap.wave >= 4 && d.trap.ev === 1 && Math.abs(d.trap.moved) < 0.05, JSON.stringify(d.trap));
  check('day 2: 现身 for 20 s (visible), then back under the ground', d.surf.suT === 20 && !d.surf.hidden && !d.surf.lat && d.surf.back.lat && d.surf.back.hidden, JSON.stringify(d.surf));
  check('possessing a 强化 zombie: +1 stage, a random weakened skill (狂化 here enrages those near it, 6 s cooldown); when it dies, 10 s before the next', d.pos.pos && d.pos.ev === 1 && d.pos.sk >= 0 && d.pos.rage > 0 && d.pos.cd === 6 && d.pos.after.pos === 0 && d.pos.after.cd > 9, JSON.stringify(d.pos));
  check('night: out of the ground; a summon is bigger and 强化 II; the body is slower to strike (claw 0.9 s, leap 3 s, recover 2 s (round 89), night claws ×1.0; summon every 9 s)', d.night.lat === 0 && !d.night.hidden && d.night.wave >= 8 && d.night.ev.every(e => e >= 2) && d.night.cd.claw === 0.9 && d.night.cd.leap === 3 && d.night.cd.recover === 2 && d.night.cd.nightClaw === 1 && d.night.cd.sum === 9, JSON.stringify(d.night));
  // 3. the computer king uses the day kit
  const ai = await p.evaluate(() => { window.aiTick = window.__ai0; startSoloVs('zk', 'desert', 1, 5); STATE.paused = true; W.night = 1; W.t = 200; const O = W.obj; for (let k = 0; k < 60 * 90; k++) simStep(1 / 60); return { pos: !!(O.pos || O.posCd), dS: O.dS || 0, dTr: VS.zk.day.trap.max - (O.trC | 0) + (O.traps || []).length, traps: (O.traps || []).length, kmin: W.zs.filter(q => q.kmin && q.hp > 0).length, lat: O.lat }; });
  check('the computer king by day drops waves and traps or possesses (traps need something to search nearby)', ai.dS > 0 && (ai.dTr > 0 || ai.pos), JSON.stringify(ai));
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAIL'); await b.close();
})();
