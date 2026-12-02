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
  // 废城决斗 (round 64: you loot your own kit, hide in buildings and woods, no lock-on, and no damage floor — more health and damage reduction instead)
  pvp: 0.3, mechHit: 7, goals: [3, 5, 10], respawn: 4, inv: 2, invBehind: 3.5, hpK: 3, burnDps: 9, burnMax: 2, // health ×3 (300)
  pvpW: [0.6, 0.7, 0.25, 0.3, 0.35, 0.2, 0.3],       // (round 64) pistol 0.45 → 0.6 (you start with it); shotgun 0.25 → 0.7: its pellets mostly miss a thin target      // per gun (pistol, shotgun, rifle, sniper, crossbow, flamer, launcher); anything else ×pvp
  knife: 0.6, aux: 0.15, evoK: 0.6, drone: 0.15, mechGun: 0.4, vehGun: { 6: 0.5 }, // the knife; 千臂's extra guns; 疾风's drones; mech weapons; the tank's gun
  vehArm: { 1: 0.85, 2: 0.8, 3: 0.75, 4: 0.5, 5: 0.75, 6: 0.4, 7: 0.75 }, // (round 64) what a rider takes from the other player, by vehicle
  armPiece: 0.08, armSet: 0.06, hullEq: [600, 0.2],  // each armour piece worn −8%, a full set another −6% (×0.7 in all); a mech hull lasts 600 + 0.2 × hull of player damage
  trail: 0.1, trailMax: 3, bounty: 2, // +10% damage a point behind (up to 3); 2+ behind: longer cover on respawn
  dodgeK: 0.5, bikeDodgeK: 0.375, batK: 1.5, fuelK: 1.67, regenK: 0.5, // dodges halved (bike 40% → 15%), mech battery ×1.5 drain, planes' fuel ×1.67 drain, hull regen ×0.5
  heal: 6, healAfter: 6, evoPer: 10,                   // out of a fight 6 s: +6 hp/s; 10 player damage from a mech = 1% 进化
  zone: { r0: 120, r1: 22, wait: 240, T: 420, dps: 12 }, time: 900, start: 4, spawnD: [70, 110], respawnD: [40, 70], dropEvery: 50, dropMax: 2,
  see: { close: 4, bush: 7, shot: 1.5 },               // (round 64) hidden in woods / tall grass unless within 7, indoors unless within 4 or in the same building; firing shows you for 1.5 s
  loot: { t: 0.5, t2: 150, t3: 240, gear: 0.42, pace0: 4, pace: 2, ahead: 0.15, aheadMin: 0.3, behind: 0.12, behindMax: 1.6, capAhead: 4, dropBest: 2, medCap: 4, nadeCap: 4 },
  zk: {
    nights: 5, downs: 3, back: 5, hp: 3500, hpN: 500, spd: 5.2, mechClaw: 2.5, vehMin: 0.6, kq: 3, /* (round 64) faster than you on foot (4.4); tears mech armour ×2.5; vehicle armour stops at most 40% of it */ hpGear: 0.5, respawnDay: 15, respawnNight: 9, qLoss: 0.2,
    q0: 60, qMax: 200, qDay: 1.2, qNight: 2.6, qDusk: 25, qHit: 4, qNightUp: 0.12, nat: 0.5, cap: 30, capN: 4, capDay: 12, capDay0: 8,
    mechTaken: 0.65, dayTaken: 1.2, dayClaw: 0.8, nightClaw: 1.15, nightSpd: 1.15, day0Claw: 0.6,
    regen: 0.02, regenAfter: 6, shockR: 7, shockStun: 1.5, visDay: 22, visNight: 28, warnR: 22, revealR: 32, fuzzy: 6, aimR: 16, /* (round 64) sees farther; summons land up to 16 away */
    claw: { dmg: 36, dmgN: 4, cd: 0.6, reach: 2.4, arc: 1.2, bdmg: 140, kb: 6 }, /* (round 64) was 26 / 3 / 0.75 s / reach 1.75: it couldn't hit anyone */
    sk: [
      { n: '召唤尸群', s: '尸群', c: 20, cd: 3, tip: '瞄准处（16 格内）钻出一群丧尸（越往后越多、越快），可以截住开车逃的人' },
      { n: '召唤精锐', s: '精锐', c: 40, cd: 6, tip: '瞄准处（16 格内）钻出 2 只特殊丧尸：喷吐、爆尸、尖叫、防暴，第 2 夜起有重锤，第 3 夜起有能力者' },
      { n: '尸王号令', s: '号令', c: 15, cd: 10, R: 30, wake: 36, tip: '30 格内的丧尸狂暴冲锋（更快），36 格内睡着的全部叫醒' },
      { n: '尸王跃击', s: '跃击', c: 10, cd: 6, R: 16, dmg: 60, dmgN: 6, r: 3.2, tip: '按住瞄准、松开起跳（最远 16 格），落地砸地（把人掀下车、机甲踉跄），能越过墙；落点有红圈预警' },
      { n: '尸遁', s: '尸遁', c: 25, cd: 14, T: 1.1, R: 60, dmg: 45, dmgN: 5, r: 2.6, tip: '钻进地下，从离瞄准处最近的一只丧尸身边钻出来（60 格内），破土时掀翻身边的人' },
    ],
  },
};
ZT.zking = { name: '尸王', hp: 3500, spd: 5.2, r: 0.48, h: 2.3, dmg: 26, bdmg: 90, cd: 0.75, sc: 2.1, kb: 7, boss: 1, look: 'boss', skin: '#5b3d6e' };
ZKEYS.push('zking'); // (the net id is the index: appended last)
MODE_IDS.push('zk', 'duel');
const vsOn = () => !!(W && W.vs);
const zkMe = () => !!(W && W.vs === 'zk' && ME === W.kp && W.p[ME]);
const zkKing = () => W && W.zs.find(z => z.k === 'zking' && z.hp > 0) || null;
const vsFoe = (a, b) => a !== b && !!W.vs && (W.vs === 'duel' || (a.zk ? 1 : 0) !== (b.zk ? 1 : 0));
let PVP_WPN = -1, PVP_AUX = false, PVP_KNIFE = false, PVP_DRONE = false;
// (round 63) a duel mech's hull, in player damage (eq = 350 + 0.12 × hull), so heavy ones can be beaten and light ones aren't paper
const vsHullK = p => { if (!inMech(p)) return 1; const M = MECHS[p.veh]; if (!M) return VS.mechHit; return M.hp * BAL.mechTough / (M.armor * (VS.hullEq[0] + VS.hullEq[1] * M.hp)); }; /* (round 64) 疾风 ≈ 800, 铁卫 ≈ 1080 player damage */
const vsArmK = p => { if (inMech(p)) return 1; let n = 0; for (let s = 0; s < 3; s++) if (p.armW && p.armW[s] >= 0 && armHas(p, p.armW[s] * 3 + s)) n++; return 1 - VS.armPiece * n - (armFull(p) ? VS.armSet : 0); }; /* (round 64) a duel: each armour piece worn takes 8% off, a full set 30% */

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
const vsShowP = p => !W.vs || p.i === ME || (W.vs !== 'duel' && (!W.obj.rv || !!W.obj.rv[p.i])); /* (round 64) a duel: the other player is never on the map */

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
  const I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1, spd = VS.zk.spd * (W.phase === 'night' ? VS.zk.nightSpd : 1) * (inMud(p.x, p.y, p.L) ? MUD_SLOW : 1) * ((W.cz && W.cz.length && cloudAt(p.x, p.y, p.z) & 1) ? BAL.slowMul : 1), a = Math.min(1, dt * 10);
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
  for (const z of W.zs) { if (z.k === 'zking' || z.hp <= 0 || ZT[z.k].fly || Math.hypot(z.x - me.x, z.y - me.y) > VS.zk.sk[4].R) continue; const d = Math.hypot(z.x - pt.x, z.y - pt.y); if (d < bd) { bd = d; best = z; } }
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
    const s = kingDigSpot(me); if (!s) { toast(VS.zk.sk[4].R + ' 格内没有丧尸可以钻过去'); return; }
    me.kDig = { t: 0, T: S.T, x: s[0], y: s[1], L: s[2] }; emitLocal('jump');
    act('zk', { s: 4, x: r2(s[0]), y: r2(s[1]), l: s[2] }); return;
  }
  if (n <= 1) { const pt = kingAimPt(me), dx = pt.x - me.x, dy = pt.y - me.y, d = Math.hypot(dx, dy), k = d > VS.zk.aimR ? VS.zk.aimR / d : 1; act('zk', { s: n, x: r2(me.x + dx * k), y: r2(me.y + dy * k) }); return; } /* (round 64) summons where you aim */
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
// (round 64) where a summon goes: the aim point the king sent (within VS.zk.aimR, on open ground), else round the king
function zkAt(z, v) { const x = +v.x, y = +v.y; if (!isFinite(x) || !isFinite(y) || Math.hypot(x - z.x, y - z.y) > VS.zk.aimR + 2 || !inMap(Math.floor(x), Math.floor(y))) return { x: z.x, y: z.y, far: 0 }; return { x, y, far: Math.hypot(x - z.x, y - z.y) > 4 ? 1 : 0 }; }
// (round 64) the king hits a survivor: a mech's armour is torn (×VS.zk.mechClaw); off = throw them off a light ground vehicle (bike, motorbike, trike)
function zkHit(s, dmg, z, kx, ky, off) {
  if (inMech(s)) dmg *= VS.zk.mechClaw;
  hurtPlayer(s, dmg, z); if (kx || ky) knock(s, kx, ky);
  if (off && !s.dead && groundVeh(s) && !VEH[s.veh].armor && VEH[s.veh].gun !== 'cannon') { s.ride = false; s.pass = -1; for (const q of W.p) if (q.pass === s.i) q.pass = -1; emit({ k: 'deny', p: s.i, why: '尸王把你掀下了车！' }); emit({ k: 'sfx', n: 'smash', x: s.x, y: s.y }); }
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
    const want = Math.min(6 + nn, cap - mine), at = zkAt(z, v);
    if (want <= 0) return deny('尸群已经够多了（现在最多 ' + cap + ' 只），等它们死掉一些');
    let made = 0; for (let k = 0; k < want; k++) { const r = rand(), kind = nn >= 2 && r < 0.2 ? 'runner' : nn >= 3 && r < 0.3 ? 'dog' : r < 0.42 ? 'crawler' : nn >= 1 && r < 0.52 ? 'climber' : 'walker', m = zAround(kind, at.x, at.y, at.far ? 0.5 : 1.3, at.far ? 3 : 3.4) || zAround(kind, z.x, z.y, 1.3, 3.4); if (m) { m.kmin = 1; m.rage = 3; made++; } }
    if (!made) return deny('那里没地方'); O.st.sum += made;
    emit({ k: 'scream', x: r2(at.x), y: r2(at.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'summon', x: at.x, y: at.y }); if (at.far) emit({ k: 'dig', x: r2(at.x), y: r2(at.y), z: r2(surfZ(at.x, at.y, gAt(Math.floor(at.x), Math.floor(at.y)))), big: 0 });
  } else if (n === 1) {
    if (mine >= cap) return deny('尸群已经够多了，等它们死掉一些');
    const pool = ['spitter', 'bloater', 'screamer', 'armored'].concat(nn >= 2 ? ['brute'] : [], nn >= 3 ? ['blinker', 'shade', 'caller'] : []), cnt = nn >= 3 ? 3 : 2, at = zkAt(z, v); let made = 0;
    for (let k = 0; k < cnt; k++) { const kind = pool[Math.floor(rand() * pool.length)], m = zAround(kind, at.x, at.y, at.far ? 0.5 : 1.5, 3) || zAround(kind, z.x, z.y, 1.5, 3); if (m) { m.kmin = 1; made++; if (ZT[m.k].elite) say('尸王召出了能力者：' + ZT[m.k].name + '——' + ZT[m.k].elite.tip, ZT[m.k].elite.col); } }
    if (!made) return deny('身边没地方'); O.st.sum += made;
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y });
  } else if (n === 2) {
    let c = 0; for (const o of W.zs) { if (o === z || o.hp <= 0) continue; const d = Math.hypot(o.x - z.x, o.y - z.y); if (o.sleep && d < S.wake) { siegeWake(o, true); c++; } if (d < S.R) { o.rage = Math.max(o.rage || 0, 8); o.hasteT = W.t + 8; c++; } } /* (round 64) and they run faster for 8 s */
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + 2) });
    O.lkT = W.t + 6; /* the roar gives it away for 6 s */
    if (!c) emit({ k: 'deny', p: p.i, why: '附近没有丧尸听令（尸气照扣）' });
  } else if (n === 3) {
    const d = Math.hypot((+v.x || 0) - z.x, (+v.y || 0) - z.y); if (!(d <= S.R + 2.5)) return deny('太远了');
    const T = clamp(+v.T || 0.6, 0.3, 1.2), lz = surfZ(+v.x, +v.y, v.l | 0);
    O.lp = { t: W.t + T }; O.lkT = W.t + 6; emit({ k: 'sfx', n: 'jump', x: z.x, y: z.y });
    emit({ k: 'ktell', s: 'disc', x: r2(+v.x), y: r2(+v.y), z: r2(lz), r: S.r, t: r2(T) }); /* (round 60) the landing spot is marked */
  } else if (n === 4) {
    const x = +v.x, y = +v.y, L = v.l | 0; if (!inMap(Math.floor(x), Math.floor(y)) || !W.zs.some(o => o !== z && o.hp > 0 && Math.hypot(o.x - x, o.y - y) < 2.5) || Math.hypot(x - z.x, y - z.y) > S.R + 2) return deny('那里没有丧尸');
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
  if (O.dg) { z.hidden = 1; if (W.t >= O.dg.t) { const D = O.dg; O.dg = null; z.hidden = 0; p.x = D.x; p.y = D.y; p.L = D.L; emit({ k: 'dig', x: r2(D.x), y: r2(D.y), z: r2(surfZ(D.x, D.y, D.L)), big: 1 }); emit({ k: 'sfx', n: 'groan', x: D.x, y: D.y });
    { const S = VS.zk.sk[4], bd = (S.dmg + S.dmgN * W.night) * (W.D.dmg || 1); for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - D.x, dy = s.y - D.y, d = Math.hypot(dx, dy) || 0.01; if (d < S.r && Math.abs((s.z != null ? s.z : pZ(s)) - surfZ(D.x, D.y, D.L)) < 2.2) { zkHit(s, bd, z, dx / d * 8, dy / d * 8, true); mechCC(s, 'stg', 0.8); } } emit({ k: 'slam', x: r2(D.x), y: r2(D.y), z: r2(surfZ(D.x, D.y, D.L)), r: S.r }); } } } /* (round 64) breaking out of the ground throws people about */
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
      if (d < C.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(C.arc)) { zkHit(s, dmg, z, dx / d * C.kb, dy / d * C.kb, (O.kn = (O.kn || 0) + 1) % VS.zk.kq === 0); hit++; } } /* (round 64) every 3rd hit throws them off a light vehicle */
    if (hit) { O.zq = Math.min(VS.zk.qMax, O.zq + VS.zk.qHit * hit); O.st.hits += hit; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
    const fx = Math.floor(z.x + ca * 0.95), fy = Math.floor(z.y + sa * 0.95);
    if (inMap(fx, fy)) for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(fx, fy, L); if (W.blk[i] && B[W.blk[i]].brk) { damageCell(i, C.bdmg * (W.D.dmg || 1)); emit({ k: 'bash', i, z: 'brute' }); hit++; break; } }
  }
  if (O.lp && W.t >= O.lp.t) { // a leap comes down
    O.lp = null; const S = VS.zk.sk[3], ld = (S.dmg + S.dmgN * W.night) * (W.D.dmg || 1);
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s); if (d < S.r + (inMech(s) ? 0.6 : 0) && Math.abs(sz - z.z) < 2.2) { zkHit(s, ld * (d < 1.4 ? 1 : 0.75), z, dx / d * 10, dy / d * 10, true); mechCC(s, 'stg', 1.2); } }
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
// (round 64) you start with a pistol, a knife, a bike and a medkit and search for the rest (3× faster than 尸城求生). Gear has tiers: the better guns,
// the armoured car and the gyrocopter turn up after VS.loot.t2; the sniper rifle, tank, fighter and the 机甲核心 (needed to turn a vehicle into its mech,
// lost when the hull breaks) only come in supply drops, which fall near whoever is behind. Getting ahead on gear slows you down: fewer finds the further
// ahead you are, nothing past a pace that grows with time, and a big leader drops their best piece when knocked down.
const DUEL_IT = [ // t: g gun / a armour piece / v vehicle / c 机甲核心; tier 1 search, 2 search after VS.loot.t2, 3 drops only; gs gear points; w weight
  { t: 'g', v: 1, tier: 1, gs: 1, w: 3 }, { t: 'g', v: 4, tier: 1, gs: 1, w: 3 }, { t: 'g', v: 5, tier: 1, gs: 1, w: 2 },
  { t: 'g', v: 2, tier: 2, gs: 2, w: 3 }, { t: 'g', v: 6, tier: 2, gs: 2, w: 2 }, { t: 'g', v: 3, tier: 3, gs: 3, w: 1 },
  ...ARM.map((a, k) => ({ t: 'a', v: k, tier: 1, gs: 1, w: 1.1 })),
  { t: 'v', v: 2, tier: 1, gs: 1, w: 2 }, { t: 'v', v: 3, tier: 1, gs: 1, w: 1 }, { t: 'v', v: 4, tier: 2, gs: 2, w: 1.5 }, { t: 'v', v: 5, tier: 2, gs: 2, w: 1.2 },
  { t: 'v', v: 6, tier: 3, gs: 3, w: 1 }, { t: 'v', v: 7, tier: 3, gs: 3, w: 1 }, { t: 'c', v: 0, tier: 3, gs: 3, w: 1.6 },
];
const SPQ = { milcrate: 1.6, bpcase: 1.5, toolbox: 1.1, crate: 1, backpack: 1, cabinet: 0.8, car: 0.7, ammobox: 0.5, vending: 0.4, trash: 0.35, rubble: 0.35, barrel: 0.3 }; // how good a container is
const duelCore = p => !!(W.obj && W.obj.mc && W.obj.mc[p.i]);
function duelHas(p, it) { return it.t === 'g' ? !!p.owned[it.v] : it.t === 'a' ? armHas(p, it.v) : it.t === 'v' ? ownsVeh(p, it.v) : duelCore(p); }
const duelItName = it => it.t === 'g' ? WPN[it.v].name : it.t === 'a' ? ARM[it.v].n : it.t === 'v' ? VEH[it.v].name : '机甲核心';
function duelGs(p) { let s = 0; for (const it of DUEL_IT) if (duelHas(p, it)) s += it.gs; for (let k = 0; k < ASETS.length; k++) if (armHas(p, k * 3) && armHas(p, k * 3 + 1) && armHas(p, k * 3 + 2)) s++; return s; }
const duelFoe = p => W.p.find(q => q !== p && !q.gone) || null;
const duelPace = () => VS.loot.pace0 + VS.loot.pace * Math.max(0, (W.t - (W.obj.go || 0)) / 60);
function duelPick(p, tiers) { const L = DUEL_IT.filter(it => tiers.includes(it.tier) && !duelHas(p, it)); if (!L.length) return null; let r = rand() * L.reduce((a, it) => a + it.w, 0); for (const it of L) { r -= it.w; if (r <= 0) return it; } return L[L.length - 1]; }
function duelGive(p, it) {
  if (it.t === 'g') { p.owned[it.v] = 1; p.mag[it.v] = magCap(it.v); p.ammo[it.v] = (p.ammo[it.v] || 0) + WPN[it.v].mag * 2; if (!p.wpn) p.wpn = it.v; }
  else if (it.t === 'a') armGive(p, it.v);
  else if (it.t === 'v') { const g0 = (DUEL_IT.find(q => q.t === 'v' && q.v === p.veh) || { gs: 0 }).gs; p.vehs = (p.vehs || 0) | 1 << it.v; if (VEH[it.v].fly) p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); if (VEH[it.v].gun === 'cannon') p.shl = Math.max(p.shl || 0, BAL.tankStart || 0); if (!p.ride && it.gs >= g0) p.veh = it.v; }
  else { W.obj.mc = W.obj.mc || []; W.obj.mc[p.i] = 1; objChanged(); }
  return duelItName(it);
}
function duelTake(p, it) { // (a knocked-down leader) lose it
  if (it.t === 'g') { p.owned[it.v] = 0; p.mag[it.v] = 0; p.ammo[it.v] = 0; if (p.wpn === it.v) p.wpn = 0; }
  else if (it.t === 'a') { p.arm &= ~(1 << it.v); const A = ARM[it.v]; if (p.armW && p.armW[A.slot] === A.set) p.armW[A.slot] = -1; }
  else if (it.t === 'v') { p.vehs &= ~(1 << it.v); if (p.veh === it.v) p.veh = [4, 5, 2, 3, 6, 7, 1].find(v => ownsVeh(p, v)) || 0; }
  else if (W.obj.mc) { W.obj.mc[p.i] = 0; objChanged(); }
}
// one search: a piece of gear now and then (rarer the further ahead you are, never past the pace), ammo for your guns, sometimes a medkit or a grenade
function duelSearch(p, key, wx, wy, wz) {
  const L = VS.loot, O = W.obj, fo = duelFoe(p), me = duelGs(p), diff = me - (fo ? duelGs(fo) : me), q = SPQ[key] != null ? SPQ[key] : 0.6, got = [];
  const f = diff > 0 ? Math.max(L.aheadMin, 1 - L.ahead * diff) : Math.min(L.behindMax, 1 - L.behind * diff), tm = W.t - (O.go || 0);
  if (rand() < L.gear * q * f && me < duelPace()) { const it = duelPick(p, diff >= L.capAhead || tm < L.t2 ? [1] : [1, 2]); if (it) got.push(duelGive(p, it)); }
  let am = 0; for (let k = 1; k < NW; k++) if (p.owned[k] && !WPN[k].inf && p.ammo[k] < WPN[k].mag * 6 && rand() < 0.25 + 0.45 * q) { p.ammo[k] += Math.max(1, Math.round(WPN[k].mag * (key === 'ammobox' ? 1.5 : 1))); am++; } if (am) got.push('子弹');
  if (rand() < 0.22 * q + (key === 'cabinet' ? 0.12 : 0) && p.meds < L.medCap) { p.meds++; got.push('医疗包'); }
  if (rand() < 0.16 * q + (key === 'milcrate' ? 0.3 : 0)) { const t = tm >= L.t2 && rand() < 0.4 ? 1 + Math.floor(rand() * 3) : 0; if (t) { p.gn = p.gn || [0, 0, 0]; if (p.gn[t - 1] < L.nadeCap) { p.gn[t - 1]++; got.push(GREN[t].name); } } else if (p.nades < L.nadeCap) { p.nades++; got.push(GREN[0].name); } }
  if ((key === 'barrel' || rand() < 0.1) && (ownsVeh(p, 5) || ownsVeh(p, 7))) { p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; got.push('飞机油'); }
  if (!got.length) got.push('什么也没有');
  emit({ k: 'loot', p: p.i, x: wx, y: wy, z: wz, text: got.join('  ') }); /* only the finder sees it (fxEvent) */
}
MODES.duel = {
  name: '废城决斗', icon: '⚔', map: 'town', vs: 'duel',
  desc: '两个人在大地图上对打：没有丧尸，开局只有手枪、小刀、自行车和一个医疗包，枪、装甲、载具都要自己搜（搜得很快）。好东西要过一阵才搜得到，狙击枪、坦克、战斗机和变机甲用的机甲核心只在空投里。躲进房子、树林、草丛里对手就看不见你（开枪会暴露），地图上也不显示对方。蓝色安全圈 4 分钟后开始缩小。先击倒对方够数（3 / 5 / 10）的人赢；15 分钟到了比分高的赢。装备领先太多会越来越难搜到新东西。',
  init() {
    const goal = VS.goals.includes(+VS_GOAL) ? +VS_GOAL : 5;
    W.obj = { sc: W.p.map(() => 0), goal, dm: W.p.map(() => 0), sk: W.p.map(() => 0), rv: [], lk: [], mc: W.p.map(() => 0), drops: [], dropT: VS.start + VS.dropEvery, go: VS.start, end: VS.start + VS.time, sd: 0 };
    let from = null; const sp = [], c0 = [MW / 2, MH / 2];
    for (const p of W.p) { const s = vsSpot(from, VS.spawnD[0], VS.spawnD[1], from ? null : [c0[0], c0[1], 60]); from = (from || []).concat([[s[0], s[1]]]); sp.push(s); p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); duelKit(p, true); }
    const cx = sp.reduce((a, s) => a + s[0], 0) / sp.length, cy = sp.reduce((a, s) => a + s[1], 0) / sp.length;
    W.obj.zone = { x: r2(clamp(cx, VS.zone.r0 * 0.5, MW - VS.zone.r0 * 0.5)), y: r2(clamp(cy, VS.zone.r0 * 0.5, MH - VS.zone.r0 * 0.5)), r0: VS.zone.r0, r1: VS.zone.r1, t0: VS.start + VS.zone.wait, T: VS.zone.T };
  },
  tick(dt) {
    const O = W.obj, Z = vsZone();
    if (O.go > 0 && W.t >= O.go && !O.goSaid) { O.goSaid = 1; modeSay('开始！先去搜装备——对手也在找你', '#ffb35a', true); emit({ k: 'sfx', n: 'night' }); }
    if (O.zone && W.t >= O.zone.t0 && !O.zSaid) { O.zSaid = 1; modeSay('安全圈开始缩小了（大地图上的蓝圈）', '#9ad0ff', true); }
    for (const p of W.p) {
      if (p.gone) continue;
      if (p.dead) { p.downT -= dt; if (p.downT <= 0) duelRespawn(p); continue; }
      if (p.burnT > 0) { p.burnT -= dt; p._brA = (p._brA || 0) + dt; const a = W.p[p.burnBy]; if (a && a !== p && (p._brA >= 0.25 || p.burnT <= 0)) { const d = VS.burnDps * p._brA; p._brA = 0; p._hitW = '火'; PVP_HULL = vsHullK(p); try { hurtPlayer(p, d, a); } finally { PVP_HULL = 0; } } } else p._brA = 0; /* (round 61) in 0.25 s chunks: one hurt event each, not 60 a second */
      if (p.dead) continue;
      if (W.t - (p.hitAt || -99) > VS.healAfter && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + VS.heal * dt); /* out of the fight: heal */
      // outside the ring: it hurts (the hull first in a mech)
      if (Math.hypot(p.x - Z.x, p.y - Z.y) > Z.r && W.t >= O.go) { p._zoT = (p._zoT || 0) - dt; if (p._zoT <= 0) { p._zoT = 0.5; PVP_HULL = vsHullK(p); try { hurtPlayer(p, VS.zone.dps * 0.5, null); } finally { PVP_HULL = 0; } if (!(p._zoW > W.t)) { p._zoW = W.t + 3; emit({ k: 'deny', p: p.i, why: '你在安全圈外，正在掉血——回到蓝圈里' }); } } }
    }
    // supply drops inside the ring, near whoever is behind
    if (W.t >= O.go && (O.dropT -= dt) <= 0) { O.dropT = VS.dropEvery; if (O.drops.filter(q => !q.got && !q.die).length < VS.dropMax) { const tr = W.p.filter(q => !q.gone).sort((a, b) => (vsLead(a) - vsLead(b)) || (duelGs(a) - duelGs(b)))[0]; let s = null; if (tr && (vsLead(tr) < 0 || duelGs(tr) < duelGs(duelFoe(tr) || tr))) { s = vsSpot(null, 0, 1e9, [tr.x, tr.y, 18]); if (s && Math.hypot(s[0] - Z.x, s[1] - Z.y) > Z.r * 0.85) s = null; } /* (round 62/64) near whoever is behind on kills or gear */ if (!s) s = vsSpot(null, 0, 1e9, [Z.x, Z.y, Z.r * 0.7]); if (s) { const i = placeObj(s[0], s[1], s[2], 46); emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); O.drops.push({ x: s[0], y: s[1], L: s[2], ci: i, got: 0 }); emit({ k: 'boom', x: s[0] + 0.5, y: s[1] + 0.5, z: s[2] * FH + 0.3, s: 1 }); modeSay('空投补给落下了（大地图上能看到）：医疗包、手雷、弹药，可能有机甲核心、狙击枪、坦克或战斗机', '#9ad0ff'); objChanged(); } } }
    // time's up: the higher score wins; level → the next kill
    if (!O.sd && W.t >= O.end) { const [a, b] = W.p.map(q => O.sc[q.i] || 0); if (a !== b) { const w = W.p.find(q => (O.sc[q.i] || 0) === Math.max(a, b)); endGame('win', '时间到：' + w.name + ' ' + Math.max(a, b) + ' : ' + Math.min(a, b) + ' 领先', w.i); return; } O.sd = 1; objChanged(); modeSay('时间到，平分！决胜局：下一个击倒对方的人赢', '#ff6a5a', true); }
  },
  use(p, i, b) { if (b !== 46) return null; const q = W.obj.drops.find(q => q.ci === i && !q.got); return q ? { k: 'obj', i, t: q.die ? 1 : 2, name: q.die ? '捡起掉落的装备' : '打开空投补给' } : null; },
  done(p, tgt) {
    const O = W.obj, q = O.drops.find(q => q.ci === tgt.i && !q.got); if (!q) return; q.got = 1; setCell(tgt.i, 0, W.slab[tgt.i], null, 'loot'); const got = [];
    if (q.die) { const it = DUEL_IT[q.it]; if (it && !duelHas(p, it)) got.push(duelGive(p, it)); else got.push('（你已经有了）'); }
    else {
      const L = VS.loot, fo = duelFoe(p), diff = duelGs(p) - (fo ? duelGs(fo) : 0), tm = W.t - (O.go || 0);
      const it = diff < L.capAhead ? duelPick(p, tm >= L.t3 ? [3] : []) || duelPick(p, tm >= L.t2 ? [2, 1] : [1]) : null; if (it) got.push(duelGive(p, it));
      p.meds = Math.min((p.meds || 0) + 1, L.medCap); p.nades = Math.min((p.nades || 0) + 1, L.nadeCap); p.gn = (p.gn || [0, 0, 0]).map(n => Math.min(n + 1, L.nadeCap)); WPN.forEach((w, k) => { if (!w.inf && p.owned[k]) p.ammo[k] += w.mag * 2; }); p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.mh = [];
      got.push('医疗包、手雷、弹药、机甲修好充满、飞机加满油');
    }
    emit({ k: 'loot', p: p.i, x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1.2, text: got.join('  ') }); emit({ k: 'sfx', n: 'craft', x: p.x, y: p.y }); objChanged(); /* (round 64) nobody else is told what's in it */
  },
  hud() {
    const O = W.obj, me = W.p[ME], fo = W.p.find(q => q !== me), a = O.sc[ME] || 0, b = fo ? O.sc[fo.i] || 0 : 0, Z = vsZone(), out = me && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r, tm = W.t - (O.go || 0);
    const tl = O.sd ? '决胜局：下一杀赢' : '剩 ' + fmtT(Math.max(0, O.end - W.t)), pre = W.t < O.go, cv = me ? vsCover(me) : 0;
    return { t: '你 ' + a + ' : ' + b + ' ' + (fo ? fo.name : '对手') + ' · 先到 ' + O.goal + ' 杀 · ' + tl, s: pre ? Math.ceil(O.go - W.t) + ' 秒后开始' : me && me.dead ? '倒下了，' + Math.max(0, Math.ceil(me.downT)) + ' 秒后在圈里远处复活' : out ? '⚠ 你在安全圈外，正在掉血——回到蓝圈里' : (cv === 2 ? '🏠 你在屋里：对手在外面看不见你' : cv === 1 ? '🌲 你在树林 / 草丛里：对手 7 格外看不见你' : '你在明处') + (W.t - (me && me._fT || -99) < VS.see.shot ? '（刚开过枪，暴露了）' : '') + (me && duelCore(me) ? ' · 有机甲核心（上车按 X 变机甲）' : '') + ' · ' + (tm < VS.loot.t2 ? '好枪 ' + fmtT(VS.loot.t2 - tm) + ' 后搜得到' : tm < VS.loot.t3 ? '空投 ' + fmtT(VS.loot.t3 - tm) + ' 后可能有重装备' : b > a ? '落后时伤害更高，补给落在你附近' : '搜东西、找空投、伏击对手'), p: Math.max(a, b) / O.goal, boss: !!out };
  },
  marks() {
    const O = W.obj, me = W.p[ME], Z = vsZone(), m = [{ x: Z.x, y: Z.y, n: '安全圈', c: '#4aa8ff', a: me && Math.hypot(me.x - Z.x, me.y - Z.y) > Z.r * 0.85 ? 1 : 0, ring: Z.r }];
    for (const q of O.drops || []) if (!q.got && !q.die) m.push({ x: q.x + 0.5, y: q.y + 0.5, n: '空投', c: '#9ad0ff', a: 1 }); /* (round 64) never the other player */
    return m;
  },
};
const vsLead = p => { const O = W.obj; if (!O || !O.sc) return 0; const me = O.sc[p.i] || 0, other = Math.max(...W.p.filter(q => q !== p && !q.gone).map(q => O.sc[q.i] || 0), 0); return me - other; }; /* (round 62) + ahead, − behind */
function vsZone() { const Zn = W.obj && W.obj.zone; if (!Zn) return { x: MW / 2, y: MH / 2, r: 1e9 }; const f = clamp((W.t - Zn.t0) / Zn.T, 0, 1); return { x: Zn.x, y: Zn.y, r: Zn.r0 + (Zn.r1 - Zn.r0) * f }; }
// full: the starting kit (a pistol, a knife, a bike, a medkit, a grenade); a respawn keeps what you own, magazines full and two spare
function duelKit(p, full) {
  if (full) { p.owned = WPN.map((w, k) => k === 0 ? 1 : 0); p.mag = WPN.map((w, k) => k === 0 ? magCap(0) : 0); p.ammo = WPN.map(() => 0); p.wpn = 0; p.nades = 1; p.gn = [0, 0, 0]; p.meds = 1; p.arm = 0; p.armW = [-1, -1, -1]; p.armV = 3; p.vehs = 1 << 1; p.veh = 1; p.gam = 0; p.shl = 0; }
  else { p.mag = WPN.map((w, k) => p.owned[k] ? magCap(k) : 0); p.ammo = WPN.map((w, k) => w.inf || !p.owned[k] ? 0 : Math.max(p.ammo[k] || 0, w.mag * 2)); p.meds = Math.max(p.meds || 0, 1); if (!p.owned[p.wpn]) p.wpn = 0; }
  p.shield = 1; if (ownsVeh(p, 5)) p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); if (ownsVeh(p, 6)) p.shl = Math.max(p.shl || 0, BAL.tankStart || 0);
  p.maxHp = pMaxHpOf(p); p.hp = p.maxHp; p.mh = []; p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.lives = 0;
}
const STREAK = ['', '', '二连杀', '三连杀', '四连杀', '五连杀'];
function duelDie(p, src) {
  const O = W.obj, k = src && src.i != null && src !== p ? src : W.p.find(q => q !== p && !q.gone), wn = p._hitW || '';
  // (round 64) far ahead on gear: the best piece falls out where you went down (anyone can pick it up)
  if (k && duelGs(p) - duelGs(k) >= VS.loot.dropBest) { const own = DUEL_IT.map((it, n) => [it, n]).filter(([it]) => duelHas(p, it)).sort((a, b) => b[0].gs - a[0].gs || rand() - 0.5); const best = own[0];
    if (best) { duelTake(p, best[0]); const x0 = Math.floor(p.x), y0 = Math.floor(p.y); let c = null; for (let r = 0; r <= 3 && !c; r++) for (let dy = -r; dy <= r && !c; dy++) for (let dx = -r; dx <= r && !c; dx++) { const x = x0 + dx, y = y0 + dy; for (const L of [p.L, gAt(x, y)]) if (!c && standable(x, y, L, 'p') && !W.blk[ci(x, y, L)]) c = [x, y, L]; }
      if (c) { const i = placeObj(c[0], c[1], c[2], 46); emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); O.drops.push({ x: c[0], y: c[1], L: c[2], ci: i, got: 0, die: 1, it: best[1] }); }
      emit({ k: 'deny', p: p.i, why: '你装备领先太多：倒下时「' + duelItName(best[0]) + '」掉在了原地' }); } }
  p.dead = true; p.down = false; p.downT = VS.respawn; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.jmp = null; p.dash = null;
  emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  O.sk[p.i] = 0;
  if (k) { O.sc[k.i] = (O.sc[k.i] || 0) + 1; k.kills++; O.sk[k.i] = (O.sk[k.i] || 0) + 1; }
  objChanged();
  if (k && (O.sc[k.i] >= O.goal || O.sd)) { endGame('win', k.name + (O.sd ? ' 在决胜局拿下了最后一杀' : ' 先拿到 ' + O.goal + ' 杀'), k.i); return; }
  modeSay((k ? k.name + (wn ? ' 用' + wn : '') + ' 击倒了 ' + p.name : p.name + ' 倒下了') + '（' + W.p.map(q => O.sc[q.i] || 0).join(' : ') + '）' + (k && O.sk[k.i] >= 2 ? ' · ' + (STREAK[O.sk[k.i]] || O.sk[k.i] + ' 连杀') + '！' : ''), '#ffb35a', true);
}
function duelRespawn(p) {
  const Z = vsZone(), foes = W.p.filter(q => q !== p && !q.gone && !q.dead).map(q => [q.x, q.y]), s = vsSpot(foes.length ? foes : null, Math.min(VS.respawnD[0], Z.r), VS.respawnD[1], [Z.x, Z.y, Math.max(6, Z.r * 0.9)]);
  p.dead = false; p.down = false; p.downT = 0; p.invT = VS.inv; p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); p.vx = p.vy = 0; p.kbx = p.kby = 0; p.ride = false; p.pass = -1; p.burnT = 0; p.hitAt = W.t;
  duelKit(p, false); p._tpT = W.t + 0.8; if (vsLead(p) <= -VS.bounty) { p.invT = VS.invBehind; p.meds = Math.min((p.meds || 0) + 1, VS.loot.medCap); } /* (round 62) far behind: longer cover, a medkit */
  emit({ k: 'tp', p: p.i, x: p.x, y: p.y, l: p.L }); emit({ k: 'sfx', n: 'ready', x: p.x, y: p.y });
}
/* ---------- (round 64) hiding: under a roof, or on foot in woods / tall grass. A hidden player isn't drawn, can't be locked on to and is never on the map ---------- */
// 0 in the open, 1 woods / tall grass, 2 indoors (a mech or a vehicle never hides; a rider can't hide in the woods)
function vsCover(q) {
  if (!q || q.dead || inMech(q)) return 0; const x = Math.floor(q.x), y = Math.floor(q.y);
  if (!q.ride && inAirZ(q) == null && (houseInterior(x, y) || skyTop(q.x, q.y) > q.L)) return 2;
  const t = ttAt(x, y); if (!q.ride && (t === TT.forest || t === TT.meadow)) return 1;
  return 0;
}
function vsHidden(q, v) {
  if (!W || W.vs !== 'duel' || !q || !v || q === v || q.dead) return false;
  const c = vsCover(q); if (!c || W.t - (q._fT || -99) < VS.see.shot) return false;
  const d = Math.hypot(q.x - v.x, q.y - v.y);
  if (c === 2) { const k = HOUSE_ID[Math.floor(q.y) * MW + Math.floor(q.x)]; if (d < VS.see.close || (k >= 0 && k === HOUSE_ID[Math.floor(v.y) * MW + Math.floor(v.x)] && vsCover(v) === 2)) return false; return true; }
  return d >= VS.see.bush;
}
const vsSeeP = q => !W || W.vs !== 'duel' || !q || q.i === ME || !vsHidden(q, W.p[ME]);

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
  let m = PVP_KNIFE ? VS.knife : PVP_DRONE ? VS.drone : PVP_WPN >= 0 && VS.pvpW[PVP_WPN] != null ? VS.pvpW[PVP_WPN] : inMech(src) ? VS.mechGun : src.ride && VS.vehGun[src.veh] ? VS.vehGun[src.veh] : VS.pvp; if (PVP_AUX) m *= VS.aux; if (src.evoOn) m *= VS.evoK; /* (round 64) 千臂's extra guns 0.2 → 0.15 (their launcher shells count now); a beast's blows ×0.6 */
  const a = O.sc ? O.sc[src.i] || 0 : 0, b = O.sc ? O.sc[q.i] || 0 : 0; if (a < b) m *= 1 + Math.min(VS.trailMax, b - a) * VS.trail;
  dmg *= m; /* (round 64) no cap / damage budget any more: health and damage reduction (vsArmK, VS.vehArm, vsHullK) carry it */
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
  const foes = W.p.filter(q => q !== me && !q.gone && !q.dead && (W.vs === 'duel' || !q.zk) && !vsHidden(q, me)).map(pvpProxy); /* (round 64) not while they're hidden */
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
  if (W.vs === 'duel') return INP.touch ? ['开局只有手枪、小刀和自行车：先去搜（箱子、柜子、车，搜一下只要半秒）', '躲进房子、树林、草丛对手就看不见你；开枪会暴露 1.5 秒', '没有自动锁定：拖右边瞄准，靠近才锁得上，而且打得散', '空投里有机甲核心（变机甲用）、狙击枪、坦克和战斗机'] : ['开局只有手枪、小刀和自行车：先去搜（F，搜一下只要半秒）', '躲进房子、树林、草丛对手就看不见你；开枪会暴露 1.5 秒；地图上永远不显示对手', '好枪 2 分半后才搜得到；空投里有机甲核心（X 变机甲要它）、狙击枪、坦克和战斗机', '装备领先太多：越来越难搜到新东西，倒下时最好的那件会掉在原地'];
  if (zkMe()) return INP.touch ? ['你是尸王：比人走得快，「爪击」打人、拆墙、撕机甲，每第 3 下把人掀下车', '尸群 / 精锐钻在你瞄准的地方（16 格内）：截住开车逃的人', '跃击最远 16 格，落地把人掀下车；尸遁 60 格，破土掀翻身边的人', '白天你较弱，夜里更快更狠；6 秒没挨打会回血'] : ['你是尸王：WASD 移动（比人走路快），左键爪击（打人、拆墙、撕机甲，每第 3 下把人掀下车）', '1 尸群 · 2 精锐（钻在瞄准处，16 格内）· 3 号令 · 4 跃击（最远 16 格）· 5 尸遁（60 格）', '白天你较弱，夜里更快更狠；6 秒没挨打会回血', '小地图上的幸存者：他开枪、开吵的车或离你 25 格内才准，否则只是大概位置'];
  return ['尸王是戴金冠的紫色巨尸：白天弱、夜里强，会跳过墙、从地下钻出来', '撑过 ' + VS.zk.nights + ' 夜就赢；被击倒 ' + VS.zk.downs + ' 次就输', '给据点加屋顶，尸王跳不进来；地雷和陷阱对它也有用', '打倒尸王能拖住它，还给零件、钢材、医疗包和一张蓝图'];
}
