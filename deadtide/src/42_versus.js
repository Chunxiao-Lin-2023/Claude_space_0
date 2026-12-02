/* ================= (round 59) 对战: two-player versus modes =================
   尸王夜袭 (W.vs 'zk'): 尸城求生 underneath, but one player is the 尸王. The king is a zombie in W.zs (k 'zking', z.ctl = its player),
   so every weapon, turret and mine already hurts it and no zombie ever goes for it; its player (W.p[W.kp]) is flagged gone + zk, which keeps
   it out of targeting, revives, sharing and the lose check. The king's owner moves it (kingMove, like a player moves itself) and sends the
   position; the host copies it onto the zombie every step (zkTick). 尸气 pays for summons; the survivor wins by living through VS.zk.nights
   nights, the king by knocking the survivor down VS.zk.downs times.
   废城决斗 (W.vs 'duel'): no zombies, everything unlocked, first to the goal in kills. Each player has a stand-in zombie (PVPX[i], z.pv = i) that is
   only in W.zs while the OTHER player's actions run (pvpWrap), so every gun, blast, punch and skill that hits zombies hits it; hurtZombie
   passes the hit on to the player (pvpHurt).
   (round 60) balance + playability pass on both: see README "Round 60". */
let VS_KP = 1, VS_GOAL = 5; // from the room (startGame sets them before newWorld): who plays the king; a duel's kill goal
const VS = {
  // 废城决斗
  pvp: 0.3, mechHit: 7, goals: [3, 5, 10], respawn: 3, inv: 2, invBehind: 3.5, hpK: 2, burnDps: 9, burnMax: 2, // (round 62) health ×2; 2+ points behind: 3.5 s of cover on respawn
  pvpW: [0.45, 0.25, 0.25, 0.3, 0.35, 0.2, 0.3],      // per gun (pistol, shotgun, rifle, sniper, crossbow, flamer, launcher); anything else ×pvp
  knife: 0.6, aux: 0.2, drone: 0.15, cap: 55, rate: 60, burst: 60, vehArm: { 4: 0.65, 6: 0.6 }, mechGun: 0.4, vehGun: { 6: 0.5 }, // (round 63) the armoured car / tank take 65% / 60% from a player; mech weapons ×0.4, the tank's gun ×0.5 // (round 63) 千臂's extra guns 0.5 → 0.2, drones 0.15; a player loses at most 60 a second to the other one
  trail: 0.1, trailMax: 3, bounty: 2, // the knife; 千臂's extra guns; one hit on foot at most 55; +8% damage a point behind (up to 3)
  dodgeK: 0.5, bikeDodgeK: 0.375, batK: 1.5, fuelK: 1.67, regenK: 0.5, // dodges halved (bike 40% → 15%), mech battery ×1.5 drain, planes' fuel ×1.67 drain, hull regen ×0.5
  heal: 6, healAfter: 6, evoPer: 10,                   // out of a fight 5 s: +4 hp/s; 10 player damage from a mech = 1% 进化
  zone: { r0: 46, r1: 18, wait: 120, T: 420, dps: 12 }, time: 720, start: 4, dropEvery: 45, dropMax: 2, reveal: 30, revealShot: 3,
  zk: {
    nights: 5, downs: 3, back: 5, hp: 3500, hpN: 400, hpGear: 0.5, respawnDay: 15, respawnNight: 9, qLoss: 0.2,
    q0: 60, qMax: 200, qDay: 1.2, qNight: 2.6, qDusk: 25, qHit: 4, qNightUp: 0.12, nat: 0.5, cap: 30, capN: 4, capDay: 12, capDay0: 8,
    mechTaken: 0.65, dayTaken: 1.2, dayClaw: 0.8, nightClaw: 1.15, nightSpd: 1.15, day0Claw: 0.6,
    regen: 0.02, regenAfter: 6, shockR: 7, shockStun: 1.5, visDay: 15, visNight: 20, warnR: 18, revealR: 25, fuzzy: 6,
    claw: { dmg: 26, dmgN: 3, cd: 0.75, reach: 1.75, arc: 1.05, bdmg: 90, kb: 5 },
    sk: [
      { n: '召唤尸群', s: '尸群', c: 20, cd: 2.5, tip: '身边钻出一群丧尸（越往后越多、越快）' },
      { n: '召唤精锐', s: '精锐', c: 40, cd: 6, tip: '召出特殊丧尸：喷吐、爆尸、尖叫、防暴，第 2 夜起有重锤，第 3 夜起有能力者' },
      { n: '尸王号令', s: '号令', c: 15, cd: 12, R: 18, wake: 22, tip: '18 格内的丧尸狂暴冲锋，22 格内睡着的全部叫醒' },
      { n: '尸王跃击', s: '跃击', c: 10, cd: 7, R: 9, dmg: 30, dmgN: 3, r: 2.4, tip: '按住瞄准、松开起跳（最远 9 格），落地砸地，能越过墙；落点有红圈预警' },
      { n: '尸遁', s: '尸遁', c: 25, cd: 20, T: 1.1, tip: '钻进地下，从离瞄准处最近的一只丧尸身边钻出来（40 格内）' },
    ],
  },
};
ZT.zking = { name: '尸王', hp: 3500, spd: 3.3, r: 0.48, h: 2.3, dmg: 26, bdmg: 90, cd: 0.75, sc: 2.1, kb: 7, boss: 1, look: 'boss', skin: '#5b3d6e' };
ZKEYS.push('zking'); // (the net id is the index: appended last)
MODE_IDS.push('zk', 'duel');
const vsOn = () => !!(W && W.vs);
const zkMe = () => !!(W && W.vs === 'zk' && ME === W.kp && W.p[ME]);
const zkKing = () => W && W.zs.find(z => z.k === 'zking' && z.hp > 0) || null;
const vsFoe = (a, b) => a !== b && !!W.vs && (W.vs === 'duel' || (a.zk ? 1 : 0) !== (b.zk ? 1 : 0));
let PVP_WPN = -1, PVP_AUX = false, PVP_KNIFE = false, PVP_DRONE = false;
// (round 63) a duel mech's hull, in player damage (eq = 350 + 0.12 × hull), so heavy ones can be beaten and light ones aren't paper
const vsHullK = p => { if (!inMech(p)) return 1; const M = MECHS[p.veh]; if (!M) return VS.mechHit; return M.hp * BAL.mechTough / (M.armor * (350 + 0.12 * M.hp)); }; /* 疾风 ≈ 470, 铁卫 ≈ 640 player damage */

/* ---------- placing people ---------- */
// an open spot dmin..dmax from all of `from`; inside the ring (cx, cy, R) if given
function vsSpot(from, dmin, dmax, ring) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 500; k++) {
    let x, y; if (ring) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * ring[2]; x = Math.floor(ring[0] + Math.cos(a) * d); y = Math.floor(ring[1] + Math.sin(a) * d); if (x < 4 || y < 4 || x > MW - 5 || y > MH - 5) continue; } else { x = 4 + Math.floor(rand() * (MW - 8)); y = 4 + Math.floor(rand() * (MH - 8)); }
    if (!openCell(x, y, 1) || inLot(x, y, 2) || skyTop(x + 0.5, y + 0.5) > gAt(x, y)) continue;
    const L = gAt(x, y); if (!standable(x, y, L, 'p') || !standable(x, y, L, 'z')) continue;
    const d = from && from.length ? Math.min(...from.map(f => Math.hypot(f[0] - x, f[1] - y))) : 30, s = (d >= dmin && d <= dmax ? 100 : 0) - Math.abs(d - (dmin + dmax) / 2) * 0.5 + rand() * 4;
    if (s > bs) { bs = s; best = [x, y, L]; }
  }
  return best || [W.radio.x + 6, W.radio.y + 6, gAt(W.radio.x + 6, W.radio.y + 6)];
}
// who the other side can see on the map (host, every 0.5 s): exact while revealed, else the last place they were seen (fuzzy for the king)
function vsReveal(dt, rule) {
  const O = W.obj; O.rv = O.rv || []; O.lk = O.lk || []; if ((O.rvT = (O.rvT || 0) - dt) > 0) return; O.rvT = 0.5; let ch = false;
  for (const p of W.p) {
    const pos = p.zk ? zkKing() : p; if (!pos || p.dead || (p.gone && !p.zk)) { if (O.rv[p.i]) { O.rv[p.i] = 0; ch = true; } continue; }
    const r = rule(p, pos) ? 1 : 0; if (r !== O.rv[p.i]) { O.rv[p.i] = r; ch = true; }
    const lk = O.lk[p.i], fz = p.zk ? VS.zk.fuzzy : 0, stale = !lk || W.t - (lk[2] || 0) > (p.zk ? 8 : 5);
    if (r || stale) { O.lk[p.i] = [r2(pos.x + (r ? 0 : (rand() - 0.5) * 2 * fz)), r2(pos.y + (r ? 0 : (rand() - 0.5) * 2 * fz)), r2(W.t)]; ch = true; }
  }
  if (ch) objChanged();
}
const vsShowP = p => !W.vs || p.i === ME || !W.obj.rv || !!W.obj.rv[p.i];

/* ================= 尸王夜袭 ================= */
MODES.zk = Object.assign({}, MODES.siege, {
  name: '尸王夜袭', icon: '👑', map: 'town', vs: 'zk',
  desc: '一人守城一人当尸王。幸存者照尸城求生的玩法搜刮、建据点，撑过 5 夜就赢；尸王亲自下场，用尸气召唤尸群和精锐、号令狂暴、跃过城墙、尸遁偷袭，把幸存者击倒 3 次就赢。白天尸王弱、夜里强。房间里选谁当尸王。',
  init() {
    MODES.siege.init();
    const O = W.obj; Object.assign(O, { zq: VS.zk.q0, downs: 0, kd: 0, ce: [0, 0, 0, 0, 0], kc: 0, lp: null, dg: null, kills: 0, rv: [], lk: [], st: { sum: 0, hits: 0, kst: 0 } });
    const p = W.p[W.kp]; if (!p) return;
    p.zk = 1; p.gone = true; p.r = ZT.zking.r; p.lives = 0; p.hp = p.maxHp;
    zkSpawnKing();
  },
  tick(dt) { MODES.siege.tick(dt); zkTick(dt); },
  night(n) { MODES.siege.night(n); const O = W.obj; O.zq = Math.min(VS.zk.qMax, O.zq + VS.zk.qDusk); objChanged(); say('入夜：尸王更快更狠（尸气 +' + VS.zk.qDusk + '，最多召 ' + zkCap() + ' 只），幸存者能在地图上看到它的位置', '#c46aff'); },
  dawn() {
    for (const z of W.zs) { if (z.hp <= 0 || z.mz || z.ctl != null) continue; if (!nearPl(z.x, z.y, 14)) z.hp = 0; else z.mz = 1; }
    W.zs = W.zs.filter(z => z.hp > 0);
    if (W.night >= VS.zk.nights) { endGame('win', '幸存者撑过了 ' + VS.zk.nights + ' 夜，尸王的尸潮退去了'); return true; }
    siegeReoccupy(); modeSay('天亮了：第 ' + W.night + '/' + VS.zk.nights + ' 夜撑过去了——白天尸王变弱（爪击 ×0.8，受伤 ×1.2）', '#ffd76a'); return false;
  },
  hud() {
    const O = W.obj, z = zkKing(), kh = z ? Math.ceil(z.hp / z.max * 100) : 0, night = W.phase === 'night', nt = night ? '第 ' + W.night + '/' + VS.zk.nights + ' 夜' : '第 ' + (W.night + 1) + '/' + VS.zk.nights + ' 夜前';
    if (zkMe()) return { t: '尸气 ' + Math.floor(O.zq || 0) + '/' + VS.zk.qMax + ' · 击倒 ' + (O.downs || 0) + '/' + VS.zk.downs + ' · ' + nt + (night ? ' · 夜里你更强' : ' · 白天你较弱'), s: !z ? '尸王倒下了：' + Math.ceil(O.kd || 0) + ' 秒后在远处复活' : INP.touch ? '摇杆移动 · 「爪击」打人和拆墙 · 右边五个键放技能（跃击按住瞄准）' : '左键爪击 · 1 尸群 · 2 精锐 · 3 号令 · 4 跃击（按住瞄准）· 5 尸遁 · 绿点是幸存者', p: (O.zq || 0) / VS.zk.qMax };
    return { t: nt + ' · 尸王 ' + (z ? kh + '%' : '复活中 ' + Math.ceil(O.kd || 0) + 's') + ' · 被击倒 ' + (O.downs || 0) + '/' + VS.zk.downs, s: night ? '撑到天亮：尸王会亲自带尸群来、跳过墙、从地下钻出来——别让它把你击倒 ' + VS.zk.downs + ' 次' : '白天搜刮、建据点、加屋顶（跃击跳不进有顶的屋子）。打倒尸王能拖住它，还掉蓝图', p: z ? z.hp / z.max : 0, boss: !!z };
  },
  marks() {
    const out = [], O = W.obj, me = W.p[ME];
    if (zkMe()) { for (const p of W.p) if (!p.gone && !p.dead) { const show = vsShowP(p), lk = O.lk && O.lk[p.i]; if (show) out.push({ x: p.x, y: p.y, n: p.name, c: '#8fe39a', a: 1 }); else if (lk) out.push({ x: lk[0], y: lk[1], n: p.name + '?（' + Math.max(0, Math.round(W.t - lk[2])) + ' 秒前）', c: '#a0b8a0', a: 1, r: VS.zk.fuzzy }); } return out; }
    const m = MODES.siege.marks(), z = zkKing(), lk = O.lk && O.lk[W.kp];
    if (z && vsShowP(W.p[W.kp])) m.push({ x: z.x, y: z.y, n: '尸王', c: '#c46aff', a: 1 }); else if (z && lk) m.push({ x: lk[0], y: lk[1], n: '尸王?（大概）', c: '#9a7ab4', a: 1, r: VS.zk.fuzzy });
    return m;
  },
});
const zkCap = () => W.phase === 'night' ? VS.zk.cap + VS.zk.capN * W.night : W.night === 0 ? VS.zk.capDay0 : VS.zk.capDay;
function zkSpawnKing() {
  const p = W.p[W.kp]; if (!p) return null;
  const others = W.p.filter(q => !q.zk && !q.gone).map(q => [q.x, q.y]);
  const [x, y, L] = vsSpot(others.length ? others : [[W.radio.x, W.radio.y]], 40, 60);
  const z = putZombie('zking', x, y, L); z.ctl = W.kp; z.mz = 1; z.hp = z.max = Math.round((VS.zk.hp + VS.zk.hpN * W.night) * (1 + VS.zk.hpGear * gearG())); z.sleep = 0; z.x = x + 0.5; z.y = y + 0.5; z.z = surfZ(z.x, z.y, L);
  p.x = z.x; p.y = z.y; p.L = L; p.z = z.z; p.vx = p.vy = 0; p.jz = 0; p.kLeap = null; p.kDig = null; p.kbx = p.kby = 0;
  if (W.obj) { W.obj.lastHp = z.hp; W.obj.hitT = -99; }
  return z;
}
// the king's owner moves it (host or guest) — zombie rules: doors and walls stop it, stairs are fine; a leap is a scripted arc, 尸遁 a sink and a pop-up
function kingMove(p, dt) {
  const z = zkKing(); if (!z || W.over) { p.vx = p.vy = 0; p.kDig = null; p.kLeap = null; return; }
  if (p.kDig) { const D = p.kDig; D.t += dt; p.vx = p.vy = 0; p.jz = -Math.min(1, D.t / 0.4) * 2.2;
    if (D.t >= D.T) { p.x = D.x; p.y = D.y; p.L = D.L; p.z = surfZ(p.x, p.y, p.L); p.jz = 0; p.kDig = null; emitLocal('land'); } return; }
  if (p.kLeap) {
    const J = p.kLeap; J.t += dt; const f = Math.min(1, J.t / J.T);
    p.x = lerp(J.x0, J.x1, f); p.y = lerp(J.y0, J.y1, f); const zz = lerp(J.z0, J.z1, f) + Math.sin(f * Math.PI) * J.h;
    p.L = f < 1 ? Math.max(J.L0, J.L1) : J.L1; p.jz = Math.max(0, zz - surfZ(p.x, p.y, p.L)); p.z = surfZ(p.x, p.y, p.L);
    p.vx = (J.x1 - J.x0) / J.T; p.vy = (J.y1 - J.y0) / J.T;
    if (f >= 1) { p.kLeap = null; p.jz = 0; p.L = J.L1; p.vx *= 0.2; p.vy *= 0.2; emitLocal('land'); }
    return;
  }
  const I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1, spd = ZT.zking.spd * (W.phase === 'night' ? VS.zk.nightSpd : 1) * (inMud(p.x, p.y, p.L) ? MUD_SLOW : 1) * ((W.cz && W.cz.length && cloudAt(p.x, p.y, p.z) & 1) ? BAL.slowMul : 1), a = Math.min(1, dt * 10);
  p.vx = lerp(p.vx || 0, I.mx * k * spd, a); p.vy = lerp(p.vy || 0, I.my * k * spd, a);
  p.kbx = (p.kbx || 0) * Math.max(0, 1 - dt * 5); p.kby = (p.kby || 0) * Math.max(0, 1 - dt * 5); /* (round 60) a shove (the survivor's comeback blast) */
  moveEnt(p, (p.vx + p.kbx) * dt, (p.vy + p.kby) * dt, 'z', true); p.jz = 0; p.z = surfZ(p.x, p.y, p.L);
  const sp = Math.hypot(p.vx, p.vy); if (sp > 0.3) p.anim = (p.anim || 0) + dt * sp * 1.5;
}
// where a leap aimed at (x, y) comes down: the top surface there, or the nearest spot round it a zombie can stand on
function kingLeapSpot(p, x, y) {
  const S = VS.zk.sk[3], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > S.R) { x = p.x + dx / d * S.R; y = p.y + dy / d * S.R; }
  let best = null, bd = 1e9;
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const cx = Math.floor(x) + ox, cy = Math.floor(y) + oy; if (!inMap(cx, cy)) continue; const L = skyTop(cx + 0.5, cy + 0.5); if (!standable(cx, cy, L, 'z')) continue; const e = ox * ox + oy * oy; if (e < bd) { bd = e; best = [cx + 0.5, cy + 0.5, L]; } }
  return best;
}
const kingAimPt = me => me.aimPt || { x: me.x + Math.cos(me.aim) * 7, y: me.y + Math.sin(me.aim) * 7 };
// 尸遁: the zombie (not the king) nearest the aim point, within 40 of the king, and a free cell beside it
function kingDigSpot(me) {
  const pt = kingAimPt(me); let best = null, bd = 1e9;
  for (const z of W.zs) { if (z.k === 'zking' || z.hp <= 0 || ZT[z.k].fly || Math.hypot(z.x - me.x, z.y - me.y) > 40) continue; const d = Math.hypot(z.x - pt.x, z.y - pt.y); if (d < bd) { bd = d; best = z; } }
  if (!best) return null;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]]) { const cx = Math.floor(best.x) + ox, cy = Math.floor(best.y) + oy, L = best.L; if (inMap(cx, cy) && standable(cx, cy, L, 'z')) return [cx + 0.5, cy + 0.5, L]; }
  return null;
}
// the king's keys / buttons (its own screen); the leap is aimed while held (a red ring) and goes on release
function zkSkill(n, phase) {
  const me = W.p[ME], O = W.obj, S = VS.zk.sk[n]; if (!zkMe() || !S || W.over || STATE.paused) return;
  if (n === 3 && phase === 'down') { INP.zkLeapAim = true; return; }
  if (n === 3 && phase === 'up') { if (!INP.zkLeapAim) return; INP.zkLeapAim = false; }
  if (!zkKing()) { toast('尸王倒下了，' + Math.ceil(O.kd || 0) + ' 秒后复活'); return; }
  if (me.kLeap || me.kDig) return;
  const cd = (O.ce && O.ce[n] || 0) - W.t; if (cd > 0) { toast(S.n + '还要 ' + cd.toFixed(1) + ' 秒'); return; }
  if ((O.zq || 0) < S.c) { toast('尸气不够：' + S.n + '要 ' + S.c + '（现在 ' + Math.floor(O.zq || 0) + '）', '#ff8a7a'); return; }
  if (n === 3) {
    const pt = kingAimPt(me), s = kingLeapSpot(me, pt.x, pt.y);
    if (!s || Math.hypot(s[0] - me.x, s[1] - me.y) < 1.5) { toast('那里落不了脚'); return; }
    const d = Math.hypot(s[0] - me.x, s[1] - me.y), T = 0.45 + d * 0.045, z0 = surfZ(me.x, me.y, me.L), z1 = surfZ(s[0], s[1], s[2]);
    me.kLeap = { t: 0, T, x0: me.x, y0: me.y, z0, L0: me.L, x1: s[0], y1: s[1], z1, L1: s[2], h: 1.6 + d * 0.12 }; emitLocal('jump');
    act('zk', { s: 3, x: r2(s[0]), y: r2(s[1]), l: s[2], T: r2(T) }); return;
  }
  if (n === 4) {
    const s = kingDigSpot(me); if (!s) { toast('40 格内没有丧尸可以钻过去'); return; }
    me.kDig = { t: 0, T: S.T, x: s[0], y: s[1], L: s[2] }; emitLocal('jump');
    act('zk', { s: 4, x: r2(s[0]), y: r2(s[1]), l: s[2] }); return;
  }
  act('zk', { s: n });
}
// this screen, every frame: the leap's landing ring while aiming, the claw's swing right away
function zkLocal(dt) {
  if (!zkMe()) { INP.zkLeapAim = false; return; }
  const me = W.p[ME];
  if (INP.zkLeapAim && !me.kLeap && (INP.zkRingT = (INP.zkRingT || 0) - dt) <= 0) { INP.zkRingT = 0.22; const pt = kingAimPt(me), s = kingLeapSpot(me, pt.x, pt.y); if (s) fxEvent({ k: 'ktell', s: 'disc', x: s[0], y: s[1], z: surfZ(s[0], s[1], s[2]), r: VS.zk.sk[3].r, t: 0.26, local: 1 }); }
  INP.zkClaw = (INP.zkClaw || 0) - dt;
  if (me.inp.fire && INP.zkClaw <= 0 && zkKing() && !me.kLeap && !me.kDig) { INP.zkClaw = VS.zk.claw.cd; const z = zkKing(); z.atk = 0.45; sfx('mswing', me.x, me.y); }
}
// host: a skill from the king's player
function zkAct(p, v) {
  if (W.vs !== 'zk' || p.i !== W.kp || W.over || !v) return;
  const O = W.obj, n = v.s | 0, S = VS.zk.sk[n], z = zkKing(); if (!S || !z) return;
  const deny = why => emit({ k: 'deny', p: p.i, why });
  if ((O.ce[n] || 0) > W.t + 0.15) return deny(S.n + '还在冷却');
  if (O.zq < S.c) return deny('尸气不够');
  const night = W.phase === 'night', nn = W.night, mine = W.zs.filter(q => q.kmin && q.hp > 0).length, cap = zkCap();
  if (n === 0) {
    const want = Math.min(5 + Math.floor(nn / 2), cap - mine);
    if (want <= 0) return deny('尸群已经够多了（现在最多 ' + cap + ' 只），等它们死掉一些');
    let made = 0; for (let k = 0; k < want; k++) { const r = rand(), kind = nn >= 2 && r < 0.2 ? 'runner' : nn >= 3 && r < 0.3 ? 'dog' : r < 0.42 ? 'crawler' : nn >= 1 && r < 0.52 ? 'climber' : 'walker', m = zAround(kind, z.x, z.y, 1.3, 3.4); if (m) { m.kmin = 1; m.rage = 2; made++; } }
    if (!made) return deny('身边没地方'); O.st.sum += made;
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'summon', x: z.x, y: z.y });
  } else if (n === 1) {
    if (mine >= cap) return deny('尸群已经够多了，等它们死掉一些');
    const pool = ['spitter', 'bloater', 'screamer', 'armored'].concat(nn >= 2 ? ['brute'] : [], nn >= 3 ? ['blinker', 'shade', 'caller'] : []), cnt = nn >= 3 ? 2 : 1; let made = 0;
    for (let k = 0; k < cnt; k++) { const m = zAround(pool[Math.floor(rand() * pool.length)], z.x, z.y, 1.5, 3); if (m) { m.kmin = 1; made++; if (ZT[m.k].elite) say('尸王召出了能力者：' + ZT[m.k].name + '——' + ZT[m.k].elite.tip, ZT[m.k].elite.col); } }
    if (!made) return deny('身边没地方'); O.st.sum += made;
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y });
  } else if (n === 2) {
    let c = 0; for (const o of W.zs) { if (o === z || o.hp <= 0) continue; const d = Math.hypot(o.x - z.x, o.y - z.y); if (o.sleep && d < S.wake) { siegeWake(o, true); c++; } if (d < S.R) { o.rage = Math.max(o.rage || 0, 6); c++; } }
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + 2) });
    O.lkT = W.t + 6; /* the roar gives it away for 6 s */
    if (!c) emit({ k: 'deny', p: p.i, why: '附近没有丧尸听令（尸气照扣）' });
  } else if (n === 3) {
    const d = Math.hypot((+v.x || 0) - z.x, (+v.y || 0) - z.y); if (!(d <= S.R + 2.5)) return deny('太远了');
    const T = clamp(+v.T || 0.6, 0.3, 1.2), lz = surfZ(+v.x, +v.y, v.l | 0);
    O.lp = { t: W.t + T }; O.lkT = W.t + 6; emit({ k: 'sfx', n: 'jump', x: z.x, y: z.y });
    emit({ k: 'ktell', s: 'disc', x: r2(+v.x), y: r2(+v.y), z: r2(lz), r: S.r, t: r2(T) }); /* (round 60) the landing spot is marked */
  } else if (n === 4) {
    const x = +v.x, y = +v.y, L = v.l | 0; if (!inMap(Math.floor(x), Math.floor(y)) || !W.zs.some(o => o !== z && o.hp > 0 && Math.hypot(o.x - x, o.y - y) < 2.5) || Math.hypot(x - z.x, y - z.y) > 42) return deny('那里没有丧尸');
    O.dg = { t: W.t + S.T, x, y, L }; z.hidden = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 });
  }
  O.zq -= S.c; O.ce[n] = W.t + S.cd; objChanged();
}
// host, every step: the king follows its player, claws, lands its leaps, digs; 尸气; regen; mines; the survivor coming back; who sees whom
function zkTick(dt) {
  const O = W.obj, p = W.p[W.kp]; if (!p || W.over) return;
  const night = W.phase === 'night', q0 = Math.floor(O.zq);
  O.zq = Math.min(VS.zk.qMax, O.zq + dt * (night ? VS.zk.qNight : VS.zk.qDay) * (1 + VS.zk.qNightUp * W.night)); if (Math.floor(O.zq) !== q0) objChanged();
  // the survivors: back from a knock-down (full health, a medkit; a shockwave throws the king off them)
  for (const s of W.p) { if (s.zk || s.gone) continue;
    if (s.dead) { s._zkDead = 1; continue; }
    if (s._zkDead) { s._zkDead = 0; s.hp = s.maxHp; s.meds = Math.min((s.meds || 0) + 1, 8); const k = zkKing(); if (k && Math.hypot(k.x - s.x, k.y - s.y) < VS.zk.shockR) { const dx = k.x - s.x, dy = k.y - s.y, d = Math.hypot(dx, dy) || 1; knock(p, dx / d * 14, dy / d * 14); O.kst = W.t + VS.zk.shockStun; emit({ k: 'deny', p: p.i, why: '幸存者回来时的冲击波把你震开了（' + VS.zk.shockStun + ' 秒不能爪击）' }); }
      emit({ k: 'boom', x: r2(s.x), y: r2(s.y), z: r2(s.z || 0), r: 2, b: 1 }); } }
  let z = zkKing();
  if (!z) {
    if (!(O.kd > 0)) {
      O.kd = night ? VS.zk.respawnNight : VS.zk.respawnDay; O.kills = (O.kills || 0) + 1; O.zq = Math.floor(O.zq * (1 - VS.zk.qLoss)); O.lp = null; O.dg = null; p.kLeap = null; p.kDig = null;
      W.res.parts += 8; W.res.steel += 5; const sv = W.p.find(q => !q.zk && !q.gone); let bp = ''; if (sv) { sv.meds = Math.min((sv.meds || 0) + 1, 8); bp = bpRoll(sv) || ''; }
      objChanged(); modeSay('尸王倒下了！' + Math.round(O.kd) + ' 秒后在远处复活（尸气 −' + Math.round(VS.zk.qLoss * 100) + '%；幸存者 +8 零件 +5 钢材 +1 医疗包' + (bp ? ' + ' + bp : '') + '）', '#c46aff', true);
    }
    const k0 = Math.ceil(O.kd); O.kd -= dt; if (Math.ceil(O.kd) !== k0) objChanged();
    if (O.kd <= 0) { O.kd = 0; z = zkSpawnKing(); if (W.kp !== ME) emit({ k: 'tp', p: W.kp, x: p.x, y: p.y, l: p.L }); objChanged(); modeSay('尸王在远处复活了', '#c46aff'); }
    return;
  }
  if (O.dg) { z.hidden = 1; if (W.t >= O.dg.t) { const D = O.dg; O.dg = null; z.hidden = 0; p.x = D.x; p.y = D.y; p.L = D.L; emit({ k: 'dig', x: r2(D.x), y: r2(D.y), z: r2(surfZ(D.x, D.y, D.L)), big: 1 }); emit({ k: 'sfx', n: 'groan', x: D.x, y: D.y }); } }
  z.x = clamp(p.x, 1, MW - 1.01); z.y = clamp(p.y, 1, MH - 1.01); z.L = p.L; z.z = surfZ(z.x, z.y, z.L) + (p.jz > 0 ? p.jz : 0); z.face = p.aim || 0; z.moving = Math.hypot(p.vx || 0, p.vy || 0) > 0.3; z.kbx = z.kby = 0; z.sleep = 0;
  // health: a hit resets the clock; 6 s untouched it heals 2%/s
  if (z.hp < (O.lastHp || z.hp) - 0.01) O.hitT = W.t;
  if (W.t - (O.hitT || -99) > VS.zk.regenAfter && z.hp < z.max) z.hp = Math.min(z.max, z.hp + z.max * VS.zk.regen * dt);
  O.lastHp = z.hp;
  // mines and traps work on the king too
  if (!O.dg && !(p.jz > 0.3)) { scanCells(); const ti = W.trapAt[ci(Math.floor(z.x), Math.floor(z.y), z.L)], tb = ti >= 0 ? W.blk[ti] : 0;
    if (tb && B[tb].mine) { const mx = cx_(ti) + 0.5, my = cy_(ti) + 0.5, mz = cl_(ti) * FH; setCell(ti, 0, W.slab[ti], null, 'mine'); explode(mx, my, mz + 0.3, null, BAL.mineR, BAL.mineDmg); (W.cz = W.cz || []).push({ k: 1, x: mx, y: my, z: mz, r: BAL.mineSlowR, t: BAL.mineSlowT }); }
    else if (tb && B[tb].trap && !(O.trapT > W.t)) { O.trapT = W.t + 4; O.kst = W.t + 1; hurtZombie(z, BAL.trapDmg * 3, null); emit({ k: 'sfx', n: 'brk', x: z.x, y: z.y }); emit({ k: 'deny', p: p.i, why: '踩到陷阱了：1 秒不能爪击' }); W.bhp[ti] -= B[tb].hp / BAL.trapUses; W.dirty.add(ti); if (W.bhp[ti] <= 0.5) setCell(ti, 0, W.slab[ti], null, 'trap'); }
    z = zkKing(); if (!z) return; }
  O.kc -= dt;
  const C = VS.zk.claw, D = (W.D.dmg || 1) * (night ? VS.zk.nightClaw : W.night === 0 ? VS.zk.day0Claw : VS.zk.dayClaw), dmg = (C.dmg + C.dmgN * W.night) * D;
  if (p.inp.fire && O.kc <= 0 && !(p.jz > 0.3) && !O.dg && !(O.kst > W.t)) {
    O.kc = C.cd; z.atk = 0.45; const ca = Math.cos(z.face), sa = Math.sin(z.face); let hit = 0;
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s);
      if (d < C.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(C.arc)) { hurtPlayer(s, dmg, z); knock(s, dx / d * C.kb, dy / d * C.kb); hit++; } }
    if (hit) { O.zq = Math.min(VS.zk.qMax, O.zq + VS.zk.qHit * hit); O.st.hits += hit; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
    const fx = Math.floor(z.x + ca * 0.95), fy = Math.floor(z.y + sa * 0.95);
    if (inMap(fx, fy)) for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(fx, fy, L); if (W.blk[i] && B[W.blk[i]].brk) { damageCell(i, C.bdmg * (W.D.dmg || 1)); emit({ k: 'bash', i, z: 'brute' }); hit++; break; } }
  }
  if (O.lp && W.t >= O.lp.t) { // a leap comes down
    O.lp = null; const S = VS.zk.sk[3], ld = (S.dmg + S.dmgN * W.night) * (W.D.dmg || 1);
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s); if (d < S.r + (inMech(s) ? 0.6 : 0) && Math.abs(sz - z.z) < 2.2) { hurtPlayer(s, ld * (d < 1.2 ? 1 : 0.7), z); knock(s, dx / d * 9, dy / d * 9); mechCC(s, 'stg', 0.6); } }
    const x0 = Math.floor(z.x), y0 = Math.floor(z.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!inMap(x0 + dx, y0 + dy)) continue; for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(x0 + dx, y0 + dy, L); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, dx || dy ? 70 : 140); } }
    emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y });
  }
  // the survivor hears it coming
  for (const s of W.p) { if (s.zk || s.gone || s.dead) continue; const d = Math.hypot(s.x - z.x, s.y - z.y); if (d < VS.zk.warnR && !(s._zkWarn > W.t)) { s._zkWarn = W.t + 20; emit({ k: 'deny', p: s.i, why: '尸王就在附近（' + Math.round(d) + ' 格）！' }); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); } }
  // who is on whose map: the king at night, after a roar / leap, or close; the survivor when firing, driving something loud, or close
  vsReveal(dt, (q, pos) => {
    if (q.zk) return night || O.lkT > W.t || W.p.some(s => !s.zk && !s.gone && !s.dead && Math.hypot(s.x - pos.x, s.y - pos.y) < VS.zk.revealR);
    return W.t - (q._fT || -99) < 4 || (q.ride && VEH[q.veh] && VEH[q.veh].noise && Math.hypot(q.vx || 0, q.vy || 0) > 0.5) || Math.hypot(q.x - z.x, q.y - z.y) < VS.zk.revealR;
  });
}
// a survivor at zero in versus: a duel kill, or a knock-down point for the king (back at the base in a few seconds)
function vsDown(p, src) {
  p.hp = 0; p.ride = false; p.pass = -1; for (const q of W.p) if (q.pass === p.i) q.pass = -1; p.reloadT = 0; p.medT = 0; p.build = false; p.burnT = 0;
  { const g = skyTop(p.x, p.y); if (p.L > g || inAirZ(p) != null) { p.L = g; } p.z = surfZ(p.x, p.y, p.L); p.alt = 0; p.land = false; p.mfly = false; } /* (round 61) shot down in the air: the body lands */
  if (W.vs === 'duel') return duelDie(p, src);
  const O = W.obj; O.downs = (O.downs || 0) + 1; objChanged(); emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  p.dead = true; p.down = false; p.downT = VS.zk.back; p.lives = Math.max(1, p.lives || 0);
  if (O.downs >= VS.zk.downs) { endGame('lose', '尸王第 ' + O.downs + ' 次击倒了幸存者'); return; }
  modeSay(p.name + ' 被击倒了（' + O.downs + '/' + VS.zk.downs + '）—— ' + VS.zk.back + ' 秒后满血回到据点', '#ff6b5a', true);
}
// the king's own numbers on hits it takes (hurtZombie): mechs hurt it less, daylight more
const zkTaken = (z, p) => (p && p.i != null && inMech(p) ? VS.zk.mechTaken : 1) * (W.phase === 'day' ? VS.zk.dayTaken : 1);

/* ================= 废城决斗 ================= */
MODES.duel = {
  name: '废城决斗', icon: '⚔', map: 'town', vs: 'duel',
  desc: '两个人直接对打：地图上没有丧尸，开局所有枪、载具、机甲和三套装甲都给齐（按 I 换装甲）。蓝色安全圈会慢慢缩小，圈里会掉补给。先击倒对方够数（房间里选 3 / 5 / 10）的人赢；12 分钟到了比分高的赢，平分就下一杀定胜负。血量是平时的两倍；落后的一方伤害更高、补给落在附近，领先 2 分就被悬赏（位置一直暴露）。',
  init() {
    const goal = VS.goals.includes(+VS_GOAL) ? +VS_GOAL : 5;
    W.obj = { sc: W.p.map(() => 0), goal, dm: W.p.map(() => 0), sk: W.p.map(() => 0), rv: [], lk: [], drops: [], dropT: VS.start + VS.dropEvery * 0.5, go: VS.start, end: VS.start + VS.time, sd: 0 };
    let from = null; const sp = [];
    for (const p of W.p) { const s = vsSpot(from, 34, 50); from = (from || []).concat([[s[0], s[1]]]); sp.push(s); p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); duelKit(p, true); }
    const cx = sp.reduce((a, s) => a + s[0], 0) / sp.length, cy = sp.reduce((a, s) => a + s[1], 0) / sp.length;
    W.obj.zone = { x: r2(clamp(cx, 20, MW - 20)), y: r2(clamp(cy, 20, MH - 20)), r0: VS.zone.r0, r1: VS.zone.r1, t0: VS.start + VS.zone.wait, T: VS.zone.T };
    for (const p of W.p) { const o = W.p.find(q => q !== p); if (o) p.aim = Math.atan2(o.y - p.y, o.x - p.x); }
  },
  tick(dt) {
    const O = W.obj, Z = vsZone();
    if (O.go > 0 && W.t >= O.go && !O.goSaid) { O.goSaid = 1; modeSay('开打！', '#ffb35a', true); emit({ k: 'sfx', n: 'night' }); }
    for (const p of W.p) {
      if (p.gone) continue;
      if (p.dead) { p.downT -= dt; if (p.downT <= 0) duelRespawn(p); continue; }
      if (p.burnT > 0) { p.burnT -= dt; p._brA = (p._brA || 0) + dt; const a = W.p[p.burnBy]; if (a && a !== p && (p._brA >= 0.25 || p.burnT <= 0)) { const d = VS.burnDps * p._brA; p._brA = 0; p._hitW = '火'; PVP_HULL = vsHullK(p); try { hurtPlayer(p, d, a); } finally { PVP_HULL = 0; } } } else p._brA = 0; /* (round 61) in 0.25 s chunks: one hurt event each, not 60 a second */
      if (p.dead) continue;
      if (W.t - (p.hitAt || -99) > VS.healAfter && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + VS.heal * dt); /* out of the fight: heal */
      // outside the ring: it hurts (the hull first in a mech)
      if (Math.hypot(p.x - Z.x, p.y - Z.y) > Z.r && W.t >= O.go) { p._zoT = (p._zoT || 0) - dt; if (p._zoT <= 0) { p._zoT = 0.5; PVP_HULL = vsHullK(p); try { hurtPlayer(p, VS.zone.dps * 0.5, null); } finally { PVP_HULL = 0; } if (!(p._zoW > W.t)) { p._zoW = W.t + 3; emit({ k: 'deny', p: p.i, why: '你在安全圈外，正在掉血——回到蓝圈里' }); } } }
    }
    // supply drops inside the ring
    if (W.t >= O.go && (O.dropT -= dt) <= 0) { O.dropT = VS.dropEvery; if (O.drops.filter(q => !q.got).length < VS.dropMax) { const tr = W.p.filter(q => !q.gone).sort((a, b) => vsLead(a) - vsLead(b))[0]; let s = null; if (tr && vsLead(tr) < 0) { s = vsSpot(null, 0, 1e9, [tr.x, tr.y, 12]); if (s && Math.hypot(s[0] - Z.x, s[1] - Z.y) > Z.r * 0.85) s = null; } /* (round 62) near whoever is behind */ if (!s) s = vsSpot(null, 0, 1e9, [Z.x, Z.y, Z.r * 0.7]); if (s) { const i = placeObj(s[0], s[1], s[2], 46); emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); O.drops.push({ x: s[0], y: s[1], L: s[2], ci: i, got: 0 }); emit({ k: 'boom', x: s[0] + 0.5, y: s[1] + 0.5, z: s[2] * FH + 0.3, s: 1 }); modeSay('补给箱落下了：医疗包、手雷、弹药、电和油（看大地图 / 屏幕边的箭头）', '#9ad0ff'); objChanged(); } } }
    // time's up: the higher score wins; level → the next kill
    if (!O.sd && W.t >= O.end) { const [a, b] = W.p.map(q => O.sc[q.i] || 0); if (a !== b) { const w = W.p.find(q => (O.sc[q.i] || 0) === Math.max(a, b)); endGame('win', '时间到：' + w.name + ' ' + Math.max(a, b) + ' : ' + Math.min(a, b) + ' 领先', w.i); return; } O.sd = 1; objChanged(); modeSay('时间到，平分！决胜局：下一个击倒对方的人赢', '#ff6a5a', true); }
    vsReveal(dt, (q) => W.t - (q._fT || -99) < VS.revealShot || vsLead(q) >= VS.bounty || W.p.some(o => o !== q && !o.gone && !o.dead && Math.hypot(o.x - q.x, o.y - q.y) < VS.reveal)); /* (round 62) a leader by 2+ is on the map all the time */
  },
  use(p, i, b) { if (b !== 46) return null; const q = W.obj.drops.find(q => q.ci === i && !q.got); return q ? { k: 'obj', i, t: 2, name: '打开补给' } : null; },
  done(p, tgt) {
    const O = W.obj, q = O.drops.find(q => q.ci === tgt.i && !q.got); if (!q) return; q.got = 1; setCell(tgt.i, 0, W.slab[tgt.i], null, 'loot');
    p.meds = Math.min((p.meds || 0) + 1, 8); p.nades = Math.min((p.nades || 0) + 1, 10); p.gn = (p.gn || [0, 0, 0]).map(n => Math.min(n + 1, 8)); WPN.forEach((w, k) => { if (!w.inf) p.ammo[k] += w.mag * 2; }); p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.mh = [];
    modeSay(p.name + ' 拿到了补给（医疗包、手雷、弹药、机甲修好充满、飞机加满油）', '#8fe39a'); emit({ k: 'sfx', n: 'craft', x: p.x, y: p.y }); objChanged();
  },
  hud() {
    const O = W.obj, me = W.p[ME], fo = W.p.find(q => q !== me), a = O.sc[ME] || 0, b = fo ? O.sc[fo.i] || 0 : 0, Z = vsZone(), out = me && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r;
    const tl = O.sd ? '决胜局：下一杀赢' : '剩 ' + fmtT(Math.max(0, O.end - W.t)), pre = W.t < O.go;
    return { t: '你 ' + a + ' : ' + b + ' ' + (fo ? fo.name : '对手') + ' · 先到 ' + O.goal + ' 杀 · ' + tl, s: pre ? Math.ceil(O.go - W.t) + ' 秒后开打（现在打不到人）' : me && me.dead ? '倒下了，' + Math.max(0, Math.ceil(me.downT)) + ' 秒后在圈里远处复活' : out ? '⚠ 你在安全圈外，正在掉血——回到蓝圈里' : a - b >= VS.bounty ? '你领先 ' + (a - b) + ' 分：被悬赏，对手地图上一直看得到你' : b - a >= VS.bounty ? '对手被悬赏：地图上一直看得到他 · 你伤害 +' + Math.round(Math.min(VS.trailMax, b - a) * VS.trail * 100) + '%，补给落在你附近' : b > a ? '落后时伤害更高（每差 1 分 +10%），补给落在你附近' : '红点是对手：他开枪或离你 30 格内才看得准，否则是最后看到的位置', p: Math.max(a, b) / O.goal, boss: !!out };
  },
  marks() {
    const O = W.obj, me = W.p[ME], Z = vsZone(), m = [{ x: Z.x, y: Z.y, n: '安全圈', c: '#4aa8ff', a: me && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r * 0.85 ? 1 : 0, ring: Z.r }];
    for (const q of W.p) { if (q === me || q.gone || q.dead) continue; const lk = O.lk && O.lk[q.i]; if (vsShowP(q)) m.push({ x: q.x, y: q.y, n: q.name, c: '#ff6a5a', a: 1 }); else if (lk) m.push({ x: lk[0], y: lk[1], n: q.name + '?（' + Math.max(0, Math.round(W.t - lk[2])) + ' 秒前）', c: '#b08080', a: 1 }); }
    for (const q of O.drops || []) if (!q.got) m.push({ x: q.x + 0.5, y: q.y + 0.5, n: '补给', c: '#9ad0ff', a: 1 });
    return m;
  },
};
const vsLead = p => { const O = W.obj; if (!O || !O.sc) return 0; const me = O.sc[p.i] || 0, other = Math.max(...W.p.filter(q => q !== p && !q.gone).map(q => O.sc[q.i] || 0), 0); return me - other; }; /* (round 62) + ahead, − behind */
function vsZone() { const Zn = W.obj && W.obj.zone; if (!Zn) return { x: MW / 2, y: MH / 2, r: 1e9 }; const f = clamp((W.t - Zn.t0) / Zn.T, 0, 1); return { x: Zn.x, y: Zn.y, r: Zn.r0 + (Zn.r1 - Zn.r0) * f }; }
function duelKit(p, full) {
  p.owned = WPN.map(() => 1); p.mag = WPN.map((w, k) => magCap(k)); p.ammo = WPN.map((w, k) => w.inf ? 0 : Math.max(full ? 0 : p.ammo[k] || 0, w.mag * 4));
  p.nades = Math.max(p.nades || 0, 3); p.gn = (p.gn || [0, 0, 0]).map(n => Math.max(n, 1)); p.meds = Math.max(p.meds || 0, 2); p.shield = 1;
  p.vehs = VMASK; if (!p.veh) p.veh = 2; if (full) { p.arm = (1 << ARM.length) - 1; p.armW = [-1, -1, -1]; p.armV = 3; }
  p.maxHp = pMaxHpOf(p); p.hp = p.maxHp; p.mh = []; p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); p.shl = Math.max(p.shl || 0, BAL.tankStart || 0); p.lives = 0;
}
const STREAK = ['', '', '二连杀', '三连杀', '四连杀', '五连杀'];
function duelDie(p, src) {
  const O = W.obj, k = src && src.i != null && src !== p ? src : W.p.find(q => q !== p && !q.gone), wn = p._hitW || '';
  p.dead = true; p.down = false; p.downT = VS.respawn; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.jmp = null; p.dash = null;
  emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  O.sk[p.i] = 0;
  if (k) { O.sc[k.i] = (O.sc[k.i] || 0) + 1; k.kills++; O.sk[k.i] = (O.sk[k.i] || 0) + 1; }
  objChanged();
  if (k && (O.sc[k.i] >= O.goal || O.sd)) { endGame('win', k.name + (O.sd ? ' 在决胜局拿下了最后一杀' : ' 先拿到 ' + O.goal + ' 杀'), k.i); return; }
  modeSay((k ? k.name + (wn ? ' 用' + wn : '') + ' 击倒了 ' + p.name : p.name + ' 倒下了') + '（' + W.p.map(q => O.sc[q.i] || 0).join(' : ') + '）' + (k && O.sk[k.i] >= 2 ? ' · ' + (STREAK[O.sk[k.i]] || O.sk[k.i] + ' 连杀') + '！' : ''), '#ffb35a', true);
}
function duelRespawn(p) {
  const Z = vsZone(), foes = W.p.filter(q => q !== p && !q.gone && !q.dead).map(q => [q.x, q.y]), s = vsSpot(foes.length ? foes : null, Math.min(24, Z.r), 50, [Z.x, Z.y, Math.max(6, Z.r * 0.9)]);
  p.dead = false; p.down = false; p.downT = 0; p.invT = VS.inv; p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); p.vx = p.vy = 0; p.kbx = p.kby = 0; p.ride = false; p.pass = -1; p.burnT = 0; p.hitAt = W.t;
  duelKit(p, false); p._tpT = W.t + 0.8; if (vsLead(p) <= -VS.bounty) { p.invT = VS.invBehind; p.meds = Math.min((p.meds || 0) + 1, 8); } /* (round 62) far behind: longer cover, a medkit */ const o = W.p.find(q => q !== p); if (o) p.aim = Math.atan2(o.y - p.y, o.x - p.x);
  emit({ k: 'tp', p: p.i, x: p.x, y: p.y, l: p.L }); emit({ k: 'sfx', n: 'ready', x: p.x, y: p.y });
}

/* ---------- stand-ins: a player as a zombie-shaped target for the other player's weapons ---------- */
const PVPX = []; let PVP_CTX = -1, PVP_HULL = 0;
function pvpProxy(q) {
  const P = PVPX[q.i] || (PVPX[q.i] = { id: -10 - q.i, k: 'walker', pv: q.i, seed: 0, anim: 0, cd: 0, atk: 0, hitT: 0 });
  const m = inMech(q), s = m ? ((MECH_DIM[(MECHS[q.veh] || {}).style] || { s: 1 }).s || 1) : 1, az = inAirZ(q);
  P.x = q.rx != null && q.i === ME ? q.rx : q.x; P.y = q.ry != null && q.i === ME ? q.ry : q.y; P.L = q.L; P.z = (az != null ? az : (q.z != null ? q.z : pZ(q))) + (q.jz || 0);
  P.r = m ? 0.75 * s : q.ride ? 0.6 : 0.34; P.h = m ? 3.2 * s : q.ride ? 1.4 : 1.6; P.hp = q.dead || q.gone ? 0 : Math.max(1, q.hp); P.max = q.maxHp || 100; P.face = q.aim || 0;
  P.stun = 0; P.kbx = P.kby = 0; P.burn = 0; P.psn = 0; P.hidden = 0; P.sleep = 0; P.mlat = null; P.air = null;
  return P;
}
const pvpFoes = o => W.p.filter(q => q.i !== o && !q.gone && !q.dead && vsFoe(q, W.p[o] || q)).map(pvpProxy);
function pvpAfter(px, o) { const q = W.p[px.pv]; if (!q) return; if (px.burn > 0) { q.burnT = Math.max(q.burnT || 0, Math.min(VS.burnMax, px.burn)); q.burnBy = o; } }
// run fn with the enemies of player o standing in W.zs (o = -2: everyone, for blasts that don't pick a target; a hit on yourself is ignored)
function pvpWrap(o, fn) {
  if (!W || W.vs !== 'duel' || PVP_CTX !== -1 || o == null || o === -1) return fn();
  const px = o === -2 ? W.p.filter(q => !q.gone && !q.dead).map(pvpProxy) : pvpFoes(o); if (!px.length) return fn();
  PVP_CTX = o; W.zs = W.zs.concat(px);
  try { return fn(); } finally { W.zs = W.zs.filter(z => z.pv == null); PVP_CTX = -1; for (const x of px) pvpAfter(x, x.burnBy != null ? x.burnBy : o); }
}
// hurtZombie on a stand-in: the hit goes to its player, scaled by the weapon (a mech's hull takes it ×VS.mechHit), capped on foot, more when you're behind
function pvpHurt(z, dmg, src, kx, ky) {
  const q = W.p[z.pv], O = W.obj; if (!q || q.gone || q.dead || !(dmg > 0) || !src || src.i == null || src === q || !vsFoe(src, q)) return;
  if (W.t < (O.go || 0)) return; /* the countdown */
  let m = PVP_KNIFE ? VS.knife : PVP_DRONE ? VS.drone : PVP_WPN >= 0 && VS.pvpW[PVP_WPN] != null ? VS.pvpW[PVP_WPN] : inMech(src) ? VS.mechGun : src.ride && VS.vehGun[src.veh] ? VS.vehGun[src.veh] : VS.pvp; if (PVP_AUX) m *= VS.aux;
  const a = O.sc ? O.sc[src.i] || 0 : 0, b = O.sc ? O.sc[q.i] || 0 : 0; if (a < b) m *= 1 + Math.min(VS.trailMax, b - a) * VS.trail;
  dmg *= m; if (!inMech(q)) dmg = Math.min(dmg, VS.cap);
  { const now = W.t; q._pb = Math.min(VS.burst, (q._pb != null ? q._pb : VS.burst) + (now - (q._pbT != null ? q._pbT : now)) * VS.rate); q._pbT = now; dmg = Math.min(dmg, q._pb); if (dmg <= 0.01) return; q._pb -= dmg; } /* (round 63) no one-shots: at most VS.rate a second, VS.burst at once */
  if (kx || ky) knock(q, kx * 0.35, ky * 0.35);
  q._hitBy = src.i; q._hitW = PVP_KNIFE ? '刀' : PVP_WPN >= 0 ? WPN[PVP_WPN].name : inMech(src) ? mechOf(src).name : src.ride && VEH[src.veh] ? VEH[src.veh].name : '爆炸';
  const hp0 = q.hp, mh0 = inMech(q) ? mhpOf(q) : 0;
  PVP_HULL = vsHullK(q);
  try { hurtPlayer(q, dmg, src); } finally { PVP_HULL = 0; }
  const did = Math.max(0, hp0 - Math.max(0, q.hp)) + Math.max(0, mh0 - (inMech(q) ? mhpOf(q) : mh0));
  if (did > 0) {
    if (O.dm) O.dm[src.i] = (O.dm[src.i] || 0) + did;
    q._phA = (q._phA || 0) + did; if (W.t - (q._phT || -9) >= 0.12 || q.dead) { emit({ k: 'pvphit', o: src.i, p: q.i, d: Math.max(1, Math.round(q._phA)), x: r2(q.x), y: r2(q.y), z: r2((q.z || 0) + (inMech(q) ? 3.4 : 1.8)), m: inMech(q) ? 1 : 0 }); q._phA = 0; q._phT = W.t; } /* (round 61) at most ~8 a second: a flamer / rifle stream adds up */
    if (inMech(src) && !src.evoOn && EVO[src.veh] && a <= b) { /* (round 62) not while you're ahead */ const was = src.evo || 0; src.evo = Math.min(BAL.evoCap, was + did / VS.evoPer); if (was < 100 && src.evo >= 100) emit({ k: 'evoready', p: src.i, n: EVO[src.veh].name, m: inMech(src) ? 1 : 0 }); } /* 进化 from fighting */
  }
}
// a launcher shell flying into an enemy player bursts on them
function pvpTouch(o, x, y, z) { if (W.vs !== 'duel') return false; for (const q of W.p) { if (q.i === o || q.gone || q.dead) continue; const P = pvpProxy(q); if (Math.hypot(P.x - x, P.y - y) < P.r + 0.2 && z > P.z - 0.1 && z < P.z + P.h + 0.15) return true; } return false; }

/* ---------- this screen: what aiming can lock on to ---------- */
let AIMZ = null;
function vsAimTick(dt) {
  if (!W || !W.vs) { AIMZ = null; return; }
  zkLocal(dt || 1 / 60);
  const me = W.p[ME];
  if (W.vs === 'zk' && !zkMe()) { AIMZ = null; return; }
  const foes = W.p.filter(q => q !== me && !q.gone && !q.dead && (W.vs === 'duel' || !q.zk)).map(pvpProxy);
  AIMZ = W.vs === 'zk' ? foes : W.zs.concat(foes);
}
const aimZs = () => AIMZ || W.zs;
const tgtZs = () => PVP_CTX !== -1 || !W.vs ? W.zs : aimZs(); // inside the host's sim the stand-ins are already in W.zs
// the HUD bits only versus has
function vsHud(me) {
  const zk = zkMe(), duel = !!(W && W.vs === 'duel'), B2 = document.body;
  if (B2.classList.contains('zkme') !== zk) B2.classList.toggle('zkme', zk);
  if (B2.classList.contains('vsduel') !== duel) B2.classList.toggle('vsduel', duel);
  { const li = $('iLife'), v = W && W.vs ? 'none' : ''; if (li && li.parentElement.style.display !== v) li.parentElement.style.display = v; } /* lives don't count in versus */
  // a big line in the middle while you wait to come back
  if (W && W.vs && !W.over) { const k = zk ? zkKing() : null, wait = zk ? (!k ? Math.ceil(W.obj.kd || 0) : 0) : me && me.dead ? Math.ceil(me.downT || 0) : 0;
    if (wait > 0 && UI.vsWait !== wait) { UI.vsWait = wait; banner(zk ? '尸王倒下了' : '被击倒了', wait + ' 秒后' + (zk ? '在远处复活' : '在圈里复活，枪和弹药补满'), '#ff6b5a'); } else if (!wait) UI.vsWait = 0; }
  const bar = $('zkBar'); if (!bar) return; bar.classList.toggle('hidden', !zk); if (!zk) return;
  const O = W.obj || {}, alive = !!zkKing();
  VS.zk.sk.forEach((S, n) => { const b = $('zk' + n); if (!b) return; const cd = Math.max(0, (O.ce && O.ce[n] || 0) - W.t), ok = alive && cd <= 0 && (O.zq || 0) >= S.c;
    b.classList.toggle('dim', !ok); const t = cd > 0 ? cd.toFixed(1) + 's' : S.c + ' 尸气'; if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; b.style.setProperty('--cd', cd > 0 ? (cd / S.cd * 100).toFixed(0) + '%' : '0%'); });
  const q = $('zkQ'); if (q) q.style.width = Math.round((O.zq || 0) / VS.zk.qMax * 100) + '%';
}
function vsTips() {
  if (W.vs === 'duel') return INP.touch ? ['开局 ' + VS.start + ' 秒倒计时，之后才打得到人', '蓝色安全圈 2 分钟后开始缩，圈外掉血；圈里会掉补给箱', '「载具」上车，变形键变机甲；「装备」里换三套装甲', '对手开枪、或离你 30 格内，地图上才看得准他'] : ['开局 ' + VS.start + ' 秒倒计时，之后才打得到人', '蓝色安全圈 2 分钟后开始缩，圈外掉血；圈里会掉补给箱（F 打开）', 'T 上车、X 变机甲、I 换装甲；手雷、榴弹、喷火、机甲都能伤到对手', '对手开枪、离你 30 格内、或领先 2 分被悬赏时，地图上才看得准他；落后时伤害更高'];
  if (zkMe()) return INP.touch ? ['你是尸王：摇杆移动，「爪击」打人、拆门拆墙', '右边五个技能键花尸气：尸群 / 精锐 / 号令 / 跃击（按住瞄准）/ 尸遁', '白天你较弱，夜里更快更狠；6 秒没挨打会回血', '号令能叫醒楼里睡着的丧尸；跃击跳不进有屋顶的房子'] : ['你是尸王：WASD 移动，左键爪击（打人、拆门拆墙）', '1 尸群 · 2 精锐 · 3 号令 · 4 跃击（按住看落点，松开起跳）· 5 尸遁（钻到瞄准处附近的丧尸身边）', '白天你较弱，夜里更快更狠；6 秒没挨打会回血', '小地图上的幸存者：他开枪、开吵的车或离你 25 格内才准，否则只是大概位置'];
  return ['尸王是戴金冠的紫色巨尸：白天弱、夜里强，会跳过墙、从地下钻出来', '撑过 ' + VS.zk.nights + ' 夜就赢；被击倒 ' + VS.zk.downs + ' 次就输', '给据点加屋顶，尸王跳不进来；地雷和陷阱对它也有用', '打倒尸王能拖住它，还给零件、钢材、医疗包和一张蓝图'];
}
