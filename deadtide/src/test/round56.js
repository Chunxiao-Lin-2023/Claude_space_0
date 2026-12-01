// Round 56: 雷霆 fusions — its module (rail arm + V wings) on every body, the seven new ultimates; switching vehicles in the air
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let ok = true; const check = (n, c, v) => { console.log((c ? 'PASS ' : 'FAIL ') + n, v || ''); if (!c) ok = false; };
  const c = await b.newContext({ viewport: { width: 500, height: 360 } }); await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(240000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/test.html'); await p.waitForFunction(() => window.__ready); await p.evaluate(() => { window.__dbg.noAsm = true; });
  await p.evaluate(() => (SET.mode = 'classic', SET.map = 'town', SET.bconf = 0, $('soloBtn').click())); await p.waitForFunction(() => W && W.t > 0.5);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; window.__dbg.skipDraw = true;
    // helpers: an open spot under the sky and a spot indoors, both walkable
    window.spot = open => { const R = W.radio; for (let r = 4; r < 60; r++) for (let k = 0; k < 64; k++) { const a = k / 64 * 6.28, x = Math.floor(R.x + Math.cos(a) * r), y = Math.floor(R.y + Math.sin(a) * r); if (!inMap(x, y)) continue; const L = gAt(x, y); if (!standable(x, y, L, 'p') || W.blk[ci(x, y, L)]) continue;
      let clear = true; if (open) { for (let dy = -3; dy <= 3 && clear; dy++) for (let dx = -3; dx <= 3; dx++) if (!inMap(x + dx, y + dy) || skyTop(x + dx, y + dy) > gAt(x + dx, y + dy) + 0 || W.blk[ci(x + dx, y + dy, gAt(x + dx, y + dy))]) { clear = false; break; } } else clear = skyTop(x, y) > L + 1 && houseInterior(x, y);
      if (clear) return { x: x + 0.5, y: y + 0.5, L }; } return null; };
    window.put = (o) => { const me = W.p[ME]; me.ride = false; me.mform = 0; me.down = false; me.dead = false; me.hp = me.maxHp; me.invT = 0; me.x = o.x; me.y = o.y; me.L = o.L; me.z = pZ(me); me.rx = me.x; me.ry = me.y; W.zs.length = 0; W.wardens = []; W.spawnQ = []; W.phase = 'night'; W.nightT = 0; W.clock = 999; window.__dbg.god = false; visTick(); };
    window.run = (sec, f) => { for (let k = 0; k < sec * 60; k++) { stepZombies(1 / 60); if (f) f(k); } };
  });
  const S = (fn, a) => p.evaluate(fn, a);
  await S(() => { window.evs = []; const f0 = window.fxEvent; window.fxEvent = e => { window.evs.push(e); return f0(e); };
    window.mech = (v) => { const o = spot(true); put(o); W.phase = 'day'; const me = W.p[ME]; Object.assign(me, { vehs: 254, veh: v, ride: true, mform: 1, mtr: 0, mh: [], bat: 120, mcd: 0, gcd: 0, evoOn: false, evo: 0, aim: 0, aimPt: null, mcmb: 0, mlastT: -9 }); W.fus = null; window.evs.length = 0; return me; };
    window.zAt = (me, dx, dy, hp) => { const z = spawnZombie('walker', 0); z.x = me.x + dx; z.y = me.y + dy; z.L = me.L; z.z = me.z; z.hp = z.maxHp = hp || 1e5; z.sleep = false; z.stun = 99; visTick(); return z; };
    window.steps = (sec) => { for (let k = 0; k < Math.round(sec * 60); k++) { W.t += 1 / 60; stepDelayed(1 / 60); me_mv(1 / 60); } };
    window.me_mv = dt => { for (const q of W.p) { const d = q.dash; if (d && d.T) { f = Math.min(1, (d.t + dt) / d.T) - Math.min(1, d.t / d.T); q.x += d.dx * f; q.y += d.dy * f; d.t += dt; if (d.t >= d.T) q.dash = null; } } }; });
  await S(() => { window.duo = (kb, kp) => { const me = mech(kb); let q = W.p[1]; if (!q) { q = mkPlayer(1, 'B'); W.p.push(q); } Object.assign(q, { x: me.x + 1, y: me.y, L: me.L, z: me.z, vehs: 254, veh: kp, ride: true, mform: 1, mtr: 0, mh: [], evoOn: false, bat: 120, aim: 0, gone: false, dead: false, down: false, gcd: 0, mcd: 0, mfly: false, aimPt: null }); me.bat = 120; me.mfly = false; fuseStart(me, q); q.x = me.x; q.y = me.y; evs.length = 0; return [me, q]; };
    window.tk = (sec, f) => { for (let k = 0; k < Math.round(sec * 60); k++) { W.t += 1 / 60; stepDelayed(1 / 60); fuseStep(1 / 60); sboomStep(1 / 60); whirlStep(1 / 60); stepDrones(1 / 60); stepProj(1 / 60); me_mv(1 / 60); W.p.forEach(q => { if (q.invT > 0) q.invT -= 1 / 60; }); if (f) f(k); } }; });

  const keys = ['1-7', '2-7', '3-7', '4-7', '5-7', '6-7', '7-7'];
  for (const key of keys) {
    const s = await S((key) => { const [kb, kp] = key.split('-').map(Number), [me, g] = duo(kb, kp), out = {}; me.aim = 0; g.aim = 0; const F = W.fus; out.fname = fusName(F);
      const crowd = []; for (let k = 0; k < 8; k++) { const z = zAt(me, 5 + (k % 3) * 1.2, (Math.floor(k / 3) - 1) * 1.3, 4000); z.stun = 0; crowd.push(z); } const hp0 = crowd.reduce((t, z) => t + z.hp, 0);
      g.aimPt = { x: me.x + 6, y: me.y, z: me.z }; evs.length = 0; fuseSkill(g, { x: me.x + 6, y: me.y }); out.ev = evs.some(e => e.k === 'fskill' && e.kk === key); out.name = (evs.find(e => e.k === 'fskill') || {}).n; out.cd = F.cd;
      tk(11); out.dmg = Math.round(hp0 - crowd.reduce((t, z) => t + Math.max(0, z.hp), 0)); out.air = [me.mfly, g.mfly, airborne(me)].join(','); out.ult = F.ultT > W.t; out.fus = !!W.fus;
      out.fx = [...new Set(evs.map(e => e.k === 'fult' ? 'fult:' + e.ek : e.k))].filter(k => /zap|rail|mskill|fult|cshot|mrkt/.test(k)).join(' ');
      return out; }, key);
    check(key + ' ' + s.name + '（' + s.fname + '）: fires, hurts the crowd, right cooldown, ends back on the ground', s.ev && s.dmg > 1500 && s.cd === (key[0] === key[2] ? 22 : 18) && s.air === 'false,false,false' && s.fus && !s.ult && s.fname !== '合体机甲' && s.name !== '合体技', JSON.stringify(s));
  }
  const d = await S(() => { const me = mech(7), out = {}; out.deny = fuseDeny(me, null); W.bps = ['c7', 'c3']; const v = W.p[ME]; v.veh = 4; const F = fuseCapsule(v); out.cap = !!F && F.kp === 7; W.fus = null; out.ui = FUS_MOD[7] + ' / ' + FUS_ULT_NAME['7-7']; return out; });
  check('capsules: 雷霆 can be fused with now (capsule of 雷霆 onto 铁卫)', d.cap && /磁轨/.test(d.ui), JSON.stringify(d));
  // air switching
  const a = await S(() => { const o = spot(true); put(o); W.phase = 'day'; const me = W.p[ME], out = {}; Object.assign(me, { vehs: 254, veh: 5, ride: true, mform: 0, mtr: 0, fuel: 150, jfuel: 45, land: false });
    me.alt = 0; me.spool = 2; me.inp.mx = me.inp.my = 0; for (let i = 0; i < 120; i++) { simStep(1 / 60); } out.up = [airborne(me), +me.alt.toFixed(2)];
    doAct(me, 'ride', 7); for (let i = 0; i < 20; i++) simStep(1 / 60); out.jet = [me.veh, airborne(me), me.land];
    doAct(me, 'ride', 5); for (let i = 0; i < 20; i++) simStep(1 / 60); out.gyro = [me.veh, airborne(me)];
    doAct(me, 'ride', 2); out.req = [me.land, me.swV]; let t = 0; for (; t < 600 && airborne(me); t++) simStep(1 / 60); for (let i = 0; i < 5; i++) simStep(1 / 60); out.down = [me.ride, me.veh, airborne(me), t];
    me.veh = 5; me.ride = true; me.alt = 0; me.land = false; for (let i = 0; i < 120; i++) simStep(1 / 60); me.jfuel = 0; doAct(me, 'ride', 7); out.noFuel = [me.veh, airborne(me)]; doAct(me, 'vdef', 7); out.vdef = me.veh;
    me.jfuel = 45; doAct(me, 'vdef', 7); out.vdef2 = [me.veh, airborne(me)]; me.ride = false; me.alt = 0; return out; });
  check('in the air: picking the fighter / the gyro switches at once and keeps flying; a ground vehicle lands you and you are in it on touchdown; no fuel → refused; the 装备 default works the same', a.up[0] && a.jet.join() === '7,true,false' && a.gyro.join() === '5,true' && a.req[0] && a.req[1] === 2 && a.down[0] && a.down[1] === 2 && !a.down[2] && a.noFuel.join() === '5,true' && a.vdef === 5 && a.vdef2.join() === '7,true', JSON.stringify(a));
  check('no errors', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  // the module drawn on every body (a page that draws)
  const p2 = await c.newPage(); const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
  await p2.goto('http://localhost:8766/test.html'); await p2.waitForFunction(() => window.__ready); await p2.evaluate(() => { window.__dbg.noAsm = true; SET.mode = 'classic'; SET.map = 'desert'; $('soloBtn').click(); }); await p2.waitForFunction(() => W && W.t > 0.5);
  const md = []; for (const [kb, kp] of [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [7, 1], [7, 4], [7, 3]]) {
    md.push(await p2.evaluate(async ([kb, kp]) => { const me = W.p[ME]; W.fus = null; Object.assign(me, { vehs: 254, veh: kb, ride: true, mform: 1, mtr: 0, mh: [], bat: 120, evoOn: false, mfly: false }); W.bps = ['c' + kp]; fuseCapsule(me); await new Promise(r => setTimeout(r, 500)); const mm = OBJ.pl[ME].mech, mods = mm && mm.userData.fmods; const ok2 = !!(mods && mods[kp] && mods[kp].visible); W.fus = null; await new Promise(r => setTimeout(r, 150)); return ok2 ? 1 : 0; }, [kb, kp])); }
  check('雷霆 module on all seven bodies (and three modules on a 雷霆 body) builds and shows', md.every(x => x === 1) && errs2.length === 0, JSON.stringify([md, errs2.slice(0, 2)]));
  console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close();
})();
