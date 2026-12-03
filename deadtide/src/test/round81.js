// Round 80b + 81: 强化 abilities for the flyers and the 能力者 (same rules as round 80), and the full-armour-set close-in moves
// that replace the knife: 蜘蛛 蛛丝缠扑 (pull to big / yank + hold small), 疾光 瞬斩 (blink-cut ×1.2, a kill refunds half), 千臂 千臂乱击 (8 blows in 0.8 s).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const errs = []; const p = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => {
    window.__dbg.skipDraw = true; window.EVS = []; const e0 = emit; emit = e => { EVS.push(e); return e0(e); };
    window.R = {
      arena() { NETROLE = 'solo'; startGame(8080, ['甲'], 'normal', 0, 'siege', 'city'); STATE.paused = true; W.phase = 'night'; W.night = 10; W.zs = []; W.goo = []; W.proj = []; W.tw = []; EVS.length = 0;
        const P = W.p[0]; let best = null;
        for (let y = 20; y < MH - 20 && !best; y += 3) for (let x = 20; x < MW - 20 && !best; x += 3) { const L = gAt(x, y); let okc = true; for (let dy = -8; dy <= 8 && okc; dy++) for (let dx = -8; dx <= 8 && okc; dx++) if (gAt(x + dx, y + dy) !== L || !standable(x + dx, y + dy, L, 'p') || W.blk[ci(x + dx, y + dy, L)] || (L + 1 < ML && W.slab[ci(x + dx, y + dy, L + 1)])) okc = false; if (okc) best = [x, y, L]; }
        P.x = best[0] + 0.5; P.y = best[1] + 0.5; P.L = best[2]; P.z = surfZ(P.x, P.y, P.L); P.inp = { mx: 0, my: 0, fire: 0 }; P.ride = false; P.hp = P.maxHp; P.invT = 0; P.dead = P.down = false; P.vx = P.vy = P.kbx = P.kby = 0; P.aim = 0; P.dot = null; P._offT = -99; P.ccImm = 0; P._grabT = 0; return P; },
      z(k, ev, dx, dy, dz) { const P = W.p[0], z = spawnZombie(k, 0); z.x = P.x + dx; z.y = P.y + dy; z.L = P.L; z.z = ZT[k].fly ? P.z + (dz || ZT[k].fly.alt) : surfZ(z.x, z.y, z.L); z.evB = ev; zEvSet(z, ev); z.ev = ev; z.cd = 0; z.dvCD = 0; z.eCD = 0; z.face = Math.atan2(-dy, -dx); return z; },
      step(n) { for (let k = 0; k < n; k++) simStep(1 / 60); },
    };
  });
  // 1. flyers
  const fl = await p.evaluate(() => { const out = {}; let P = R.arena(), z;
    z = R.z('crow', 2, 1, 0); P.vehs = 255; P.veh = 1; P.ride = true; P.mform = 0; stgFly(z, P, 'peck'); out.crow = { bleed: !!(P.dot && P.dot[2] > W.t), off: !P.ride };
    P = R.arena(); z = R.z('crow', 3, 5, 0); z.fk = 7; stgFlyTick(z, ZT.crow, P, 5); out.crowCall = W.zs.filter(q => q.k === 'crow').length;
    P = R.arena(); z = R.z('bat', 3, 3, 0); hurtZombie(z, 1e6, P); out.batSplit = W.zs.filter(q => q.k === 'bat' && q.hp > 0).length;
    P = R.arena(); window.__dbg.god = 1; z = R.z('vult', 3, 3, 0); for (let k = 0; k < 60 * 5 && !W.goo.some(q => q.k === 4); k++) simStep(1 / 60); R.step(10); out.vult = W.goo.filter(q => q.k === 4).length;
    P = R.arena(); z = R.z('archer', 3, 7, 0); z.tok = 1; for (let k = 0; k < 60 * 5 && !EVS.some(e => e.k === 'zloose'); k++) simStep(1 / 60); out.arrows = W.proj.filter(q => q.k === 'arrow').length; out.fireArrow = W.proj.some(q => q.k === 'arrow' && q.fi); R.step(40); out.archer = { held: P.ccImm > W.t, fire: !!(P.dot && P.dot[1] > W.t) };
    P = R.arena(); W.goo = []; gooPuddle(P.x, P.y, P.z, 2); out.jelly = W.goo.length; W.goo = []; gooPuddle(P.x, P.y, P.z, 1); out.jellyR = +(W.goo[0].r / BAL.gooR).toFixed(2);
    P = R.arena(); z = R.z('garg', 2, 3, 0); for (let k = 0; k < 60 * 6 && !EVS.some(e => e.k === 'zslamhit'); k++) simStep(1 / 60); out.garg = (W.tw || []).filter(q => q.id === 60).length;
    P = R.arena(); z = R.z('garg', 3, 3, 0); for (let k = 0; k < 60 * 8 && EVS.filter(e => e.k === 'zslamhit').length < 2; k++) simStep(1 / 60); out.garg3 = EVS.filter(e => e.k === 'zslamhit').length;
    window.__dbg.god = 0; return out; });
  console.log(JSON.stringify(fl));
  check('尸鸦 II: a peck bleeds and knocks a bike over; III: one caw brings two more', fl.crow.bleed && fl.crow.off && fl.crowCall === 3, JSON.stringify(fl.crow) + ' ' + fl.crowCall);
  check('尸蝠 III splits into two small bats when killed', fl.batSplit === 2, fl.batSplit);
  check('尸鹫 III: three fire patches across your path', fl.vult === 3, fl.vult);
  check('弓手 III: three arrows (fire, II), the middle one pins with a token', fl.arrows === 3 && fl.fireArrow && (fl.archer.held || fl.archer.fire), JSON.stringify(fl));
  check('水母 I: puddle ×1.3; II: a cross of five', fl.jellyR === 1.3 && fl.jelly === 5, JSON.stringify([fl.jellyR, fl.jelly]));
  check('石像鬼 II: bone walls round its slam; III: slams twice', fl.garg >= 6 && fl.garg3 === 2, JSON.stringify([fl.garg, fl.garg3]));
  // 2. the 能力者
  const el = await p.evaluate(() => { const out = {}; let P = R.arena(), z; window.__dbg.god = 1;
    z = R.z('blinker', 3, 6, 0); P.aim = Math.PI; for (let k = 0; k < 60 * 6 && EVS.filter(e => e.k === 'elx' && e.a === 'blink1').length < 2; k++) simStep(1 / 60); out.blinks = EVS.filter(e => e.k === 'elx' && e.a === 'blink1').length;
    P = R.arena(); z = R.z('caller', 2, 3, 0); R.step(20); out.callerWall = (W.tw || []).length;
    P = R.arena(); z = R.z('caller', 3, 10, 0); z.eCD = 0; for (let k = 0; k < 60 * 4 && !EVS.some(e => e.k === 'elx' && e.a === 'call1'); k++) simStep(1 / 60); out.called = W.zs.filter(q => q !== z && q.k !== 'caller').map(q => q.evB);
    P = R.arena(); z = R.z('warden', 2, 6, 0); const w = R.z('walker', 0, 6.5, 0.5); w.hp = w.max * 0.5; w.stun = 99; z.stun = 99; R.step(60 * 2); out.heal = +(w.hp / w.max).toFixed(2);
    P = R.arena(); z = R.z('shade', 3, 1.2, 0); z.ck = 1; P.aim = Math.PI; z.face = Math.PI; window.__dbg.god = 0; P.hp = 1000; P.maxHp = 1000; for (let k = 0; k < 60 * 3 && !EVS.some(e => e.k === 'elx' && e.a === 'ambush'); k++) simStep(1 / 60); const h1 = P.hp; R.step(40); out.shade = { first: +(1000 - h1).toFixed(0), second: +(h1 - P.hp).toFixed(0), cuts: EVS.filter(e => e.k === 'elx' && e.a === 'ambush').length };
    window.__dbg.god = 0; P.maxHp = 100; return out; });
  console.log(JSON.stringify(el));
  check('闪影者 III: a second blink right after the first cut', el.blinks >= 2, el.blinks);
  check('唤尸者 II: a bone wall as it backs off; III: what it calls is 强化 II', el.callerWall >= 2 && el.called.length > 0 && el.called.every(v => v === 2), JSON.stringify([el.callerWall, el.called]));
  check('护盾者 II: zombies in its bubble mend (3% a second)', el.heal > 0.54, el.heal);
  check('隐身者 III: the ambush cuts twice', el.shade.cuts >= 2 && el.shade.second > 0, JSON.stringify(el.shade));
  // 3. full-armour-set moves
  const am = await p.evaluate(() => { const out = {}; let P = R.arena(), z;
    const wear = s => { P.arm = 511; P.armW = [s, s, s]; P.amCDh = 0; };
    wear(0); z = R.z('walker', 0, 5, 0); z.hp = z.max = 5000; doAct(P, 'amel', { s: 0, a: 0 }); out.webSmall = { d: +Math.hypot(z.x - P.x, z.y - P.y).toFixed(1), stun: +z.stun.toFixed(1), hurt: 5000 - z.hp };
    P.amCDh = 0; W.zs = []; z = R.z('brute', 0, 6, 0); z.hp = z.max = 5000; doAct(P, 'amel', { s: 0, a: 0 }); const x0 = P.x; R.step(30); out.webBig = +(P.x - x0).toFixed(1);
    P.amCDh = 0; W.zs = []; z = R.z('walker', 0, 4, 0); z.sleep = 1; doAct(P, 'amel', { s: 0, a: 0 }); out.sleeper = z.hp <= 0;
    P = R.arena(); wear(1); z = R.z('walker', 0, 4.5, 0); z.hp = z.max = 5000; const fx = P.x; doArmMelee(P, 1); R.step(1); out.blink = { moved: +(P.x - fx).toFixed(1), hurt: +(5000 - z.hp).toFixed(0), inv: P.invT > 0 };
    P.amCDh = 0; W.zs = []; z = R.z('walker', 0, 3, 0); z.hp = 10; doArmMelee(P, 1); out.refund = +(P.amCDh - W.t).toFixed(2);
    P = R.arena(); wear(2); W.zs = []; const zs = [R.z('walker', 0, 1.6, 0), R.z('walker', 0, 1.8, 0.8), R.z('walker', 0, 2.2, -0.6), R.z('walker', 0, -2, 0)]; for (const q of zs) { q.hp = q.max = 5000; q.stun = 99; }
    doAct(P, 'amel', { s: 2, a: 0 }); P.amT = W.t + 0.8; P.inp = { mx: 1, my: 0, fire: 0 }; const mx0 = P.x; R.step(20); const moved = P.x - mx0; R.step(40); P.inp = { mx: 0, my: 0, fire: 0 };
    out.flurry = { front: zs.slice(0, 3).map(q => +(5000 - q.hp).toFixed(0)), behind: 5000 - zs[3].hp, slow: +(moved / (4.4 / 3)).toFixed(2), hits: EVS.filter(e => e.k === 'amhit').length };
    out.knife = BAL.knifeDmg * (1 + 0.12 * W.upg); return out; });
  console.log(JSON.stringify(am));
  check('蛛丝缠扑: a small one is yanked to you and held 1.5 s (one knife of damage)', am.webSmall.d < 1.4 && am.webSmall.stun >= 1.4 && Math.abs(am.webSmall.hurt - am.knife) < 0.5, JSON.stringify(am.webSmall));
  check('蛛丝缠扑: a big one pulls you in', am.webBig > 3.5, am.webBig);
  check('a sleeper still dies to one quiet blow', am.sleeper, am.sleeper);
  check('瞬斩: blinks next to it, cuts ×1.2, untouchable for a moment', am.blink.moved > 3 && Math.abs(am.blink.hurt - am.knife * 1.2) < 1 && am.blink.inv, JSON.stringify(am.blink));
  check('瞬斩: a kill gives back half the cooldown', am.refund > 0.9 && am.refund < 1.1, am.refund);
  check('千臂乱击: 8 blows ≈ 2.8 knives to everything in front, nothing behind, moving at half speed', am.flurry.hits === 8 && am.flurry.front.every(v => Math.abs(v - am.knife * 0.35 * 8) < 2) && am.flurry.behind === 0 && am.flurry.slow < 0.65, JSON.stringify(am.flurry));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
