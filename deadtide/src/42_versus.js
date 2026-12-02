/* ================= (round 59) 对战: two-player versus modes =================
   尸王对战 (W.vs 'zk'): 尸城求生 underneath, but one player is the 尸王. The king is a zombie in W.zs (k 'zking', z.ctl = its player),
   so every weapon, turret and mine already hurts it and no zombie ever goes for it; its player (W.p[W.kp]) is flagged gone + zk, which keeps
   it out of targeting, revives, sharing and the lose check. The king's owner moves it (kingMove, like a player moves itself) and sends the
   position; the host copies it onto the zombie every step (zkTick). 尸气 pays for summons; the survivor wins by living through VS.zk.nights
   nights, the king by knocking the survivor down VS.zk.downs times.
   角色对战 (W.vs 'duel'): no zombies, everything unlocked, first to VS.goal kills. Each player has a stand-in zombie (PVPX[i], z.pv = i) that is
   only in W.zs while the OTHER player's actions run (pvpWrap), so every gun, blast, punch and skill that hits zombies hits it; hurtZombie
   passes the hit on to the player (pvpHurt). */
let VS_KP = 1; // who plays the king, from the room (startGame sets it before newWorld)
const VS = {
  pvp: 0.3, mechHit: 8, goal: 5, respawn: 3, inv: 2, burnDps: 9,          // duel: damage ×0.3 between players (a mech's hull ×8 of that), 5 kills, back in 3 s with 2 s of cover
  zk: {
    nights: 5, downs: 3, back: 5, hp: 3500, hpN: 400, respawn: 12, qLoss: 0.3, // survive 5 nights / be knocked down 3 times; down → back at the base in 5 s; king 3500 + 400 a night, back in 12 s after it falls
    q0: 60, qMax: 200, qDay: 1.2, qNight: 2.6, qDusk: 25, qHit: 4, nat: 0.6, cap: 40, capDay: 16, // 尸气: start 60, cap 200, +1.2/s by day, +2.6/s at night, +25 at dusk, +4 a claw hit; the natural hordes ×0.6; summons alive at most 40 (16 by day)
    claw: { dmg: 26, cd: 0.75, reach: 1.75, arc: 1.05, bdmg: 90, kb: 5 },
    sk: [
      { n: '召唤尸群', s: '尸群', c: 20, cd: 2.5, tip: '身边钻出一群丧尸（越往后越多、越快）' },
      { n: '召唤精锐', s: '精锐', c: 45, cd: 6, tip: '召出特殊丧尸：喷吐、爆尸、尖叫、防暴、重锤，后几夜还有能力者' },
      { n: '尸王号令', s: '号令', c: 15, cd: 12, tip: '16 格内的丧尸狂暴冲锋，睡着的全部叫醒' },
      { n: '尸王跃击', s: '跃击', c: 10, cd: 7, R: 10, dmg: 34, r: 2.4, tip: '跳到瞄准的地方（最远 10 格）砸地，能越过墙' },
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

/* ---------- placing people far apart ---------- */
function vsSpot(from, dmin, dmax) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 500; k++) {
    const x = 4 + Math.floor(rand() * (MW - 8)), y = 4 + Math.floor(rand() * (MH - 8)); if (!openCell(x, y, 1) || inLot(x, y, 2) || skyTop(x + 0.5, y + 0.5) > gAt(x, y)) continue;
    const L = gAt(x, y); if (!standable(x, y, L, 'p') || !standable(x, y, L, 'z')) continue;
    const d = from ? Math.min(...from.map(f => Math.hypot(f[0] - x, f[1] - y))) : 30, s = (d >= dmin && d <= dmax ? 100 : 0) - Math.abs(d - (dmin + dmax) / 2) * 0.5 + rand() * 4;
    if (s > bs) { bs = s; best = [x, y, L]; }
  }
  return best || [W.radio.x + 6, W.radio.y + 6, gAt(W.radio.x + 6, W.radio.y + 6)];
}

/* ================= 尸王对战 ================= */
MODES.zk = Object.assign({}, MODES.siege, {
  name: '尸王对战', icon: '👑', map: 'town', vs: 'zk',
  desc: '一人守城一人当尸王。幸存者照尸城求生的玩法搜刮、建据点，撑过 5 夜就赢；尸王亲自下场，用尸气召唤尸群和精锐、号令狂暴、跃过城墙，把幸存者击倒 3 次就赢。房间里选谁当尸王。',
  init() {
    MODES.siege.init();
    const O = W.obj; Object.assign(O, { zq: VS.zk.q0, downs: 0, kd: 0, ce: [0, 0, 0, 0], kc: 0, lp: null, kills: 0 });
    const p = W.p[W.kp]; if (!p) return;
    p.zk = 1; p.gone = true; p.r = ZT.zking.r; p.lives = 0; p.hp = p.maxHp;
    zkSpawnKing();
  },
  tick(dt) { MODES.siege.tick(dt); zkTick(dt); },
  night(n) { MODES.siege.night(n); const O = W.obj; O.zq = Math.min(VS.zk.qMax, O.zq + VS.zk.qDusk); objChanged(); },
  dawn() {
    for (const z of W.zs) { if (z.hp <= 0 || z.mz || z.ctl != null) continue; if (!nearPl(z.x, z.y, 14)) z.hp = 0; else z.mz = 1; }
    W.zs = W.zs.filter(z => z.hp > 0);
    if (W.night >= VS.zk.nights) { endGame('win', '幸存者撑过了 ' + VS.zk.nights + ' 夜，尸王的尸潮退去了'); return true; }
    siegeReoccupy(); modeSay('天亮了：第 ' + W.night + '/' + VS.zk.nights + ' 夜撑过去了', '#ffd76a'); return false;
  },
  hud() {
    const O = W.obj, z = zkKing(), kh = z ? Math.ceil(z.hp / z.max * 100) : 0, nt = W.phase === 'night' ? '第 ' + W.night + '/' + VS.zk.nights + ' 夜' : '第 ' + (W.night + 1) + '/' + VS.zk.nights + ' 夜前';
    if (zkMe()) return { t: '尸气 ' + Math.floor(O.zq || 0) + '/' + VS.zk.qMax + ' · 击倒 ' + (O.downs || 0) + '/' + VS.zk.downs + ' · ' + nt, s: !z ? '尸王倒下了：' + Math.ceil(O.kd || 0) + ' 秒后在远处复活' : INP.touch ? '摇杆移动 · 「爪击」打人和拆墙 · 右边四个键放技能' : '左键 爪击（拆墙）· 1 尸群 · 2 精锐 · 3 号令 · 4 跃击 · 绿点是幸存者', p: (O.zq || 0) / VS.zk.qMax };
    return { t: nt + ' · 尸王 ' + (z ? kh + '%' : '复活中 ' + Math.ceil(O.kd || 0) + 's') + ' · 被击倒 ' + (O.downs || 0) + '/' + VS.zk.downs, s: W.phase === 'night' ? '撑到天亮：尸王会亲自带尸群来，还能跳过墙——别让它把你击倒 ' + VS.zk.downs + ' 次' : '白天搜刮、清楼、建据点。尸王（紫色、戴王冠）白天也会来骚扰，打倒它能拖住它 ' + VS.zk.respawn + ' 秒', p: Math.min(1, W.night / VS.zk.nights), boss: !!z && W.phase === 'night' };
  },
  marks() {
    const out = [], z = zkKing();
    if (zkMe()) { for (const p of W.p) if (!p.gone && !p.dead) out.push({ x: p.x, y: p.y, n: p.name, c: '#8fe39a', a: 1 }); return out; }
    const m = MODES.siege.marks(); if (z) m.push({ x: z.x, y: z.y, n: '尸王', c: '#c46aff', a: 1 }); return m;
  },
});
function zkSpawnKing() {
  const p = W.p[W.kp]; if (!p) return null;
  const others = W.p.filter(q => !q.zk && !q.gone).map(q => [q.x, q.y]);
  const [x, y, L] = vsSpot(others.length ? others : [[W.radio.x, W.radio.y]], 32, 60);
  const z = putZombie('zking', x, y, L); z.ctl = W.kp; z.mz = 1; z.hp = z.max = VS.zk.hp + VS.zk.hpN * W.night; z.sleep = 0; z.x = x + 0.5; z.y = y + 0.5; z.z = surfZ(z.x, z.y, L);
  p.x = z.x; p.y = z.y; p.L = L; p.z = z.z; p.vx = p.vy = 0; p.jz = 0; p.kLeap = null;
  return z;
}
// the king's owner moves it (host or guest) — zombie rules: doors and walls stop it, stairs are fine; a leap (skill 4) is a scripted arc
function kingMove(p, dt) {
  const z = zkKing(); if (!z || W.over) { p.vx = p.vy = 0; return; }
  if (p.kLeap) {
    const J = p.kLeap; J.t += dt; const f = Math.min(1, J.t / J.T);
    p.x = lerp(J.x0, J.x1, f); p.y = lerp(J.y0, J.y1, f); const zz = lerp(J.z0, J.z1, f) + Math.sin(f * Math.PI) * J.h;
    p.L = f < 1 ? Math.max(J.L0, J.L1) : J.L1; p.jz = Math.max(0, zz - surfZ(p.x, p.y, p.L)); p.z = surfZ(p.x, p.y, p.L);
    p.vx = (J.x1 - J.x0) / J.T; p.vy = (J.y1 - J.y0) / J.T;
    if (f >= 1) { p.kLeap = null; p.jz = 0; p.L = J.L1; p.vx *= 0.2; p.vy *= 0.2; emitLocal('land'); }
    return;
  }
  const I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1, spd = ZT.zking.spd * (inMud(p.x, p.y, p.L) ? MUD_SLOW : 1) * ((W.cz && W.cz.length && cloudAt(p.x, p.y, p.z) & 1) ? BAL.slowMul : 1), a = Math.min(1, dt * 10);
  p.vx = lerp(p.vx || 0, I.mx * k * spd, a); p.vy = lerp(p.vy || 0, I.my * k * spd, a);
  moveEnt(p, p.vx * dt, p.vy * dt, 'z', true); p.jz = 0; p.z = surfZ(p.x, p.y, p.L);
  const sp = Math.hypot(p.vx, p.vy); if (sp > 0.3) p.anim = (p.anim || 0) + dt * sp * 1.5;
}
// where a leap aimed at (x, y) comes down: the top surface there, or the nearest spot round it a zombie can stand on
function kingLeapSpot(p, x, y) {
  const S = VS.zk.sk[3], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > S.R) { x = p.x + dx / d * S.R; y = p.y + dy / d * S.R; }
  let best = null, bd = 1e9;
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const cx = Math.floor(x) + ox, cy = Math.floor(y) + oy; if (!inMap(cx, cy)) continue; const L = skyTop(cx + 0.5, cy + 0.5); if (!standable(cx, cy, L, 'z')) continue; const e = ox * ox + oy * oy; if (e < bd) { bd = e; best = [cx + 0.5, cy + 0.5, L]; } }
  return best;
}
// the king's keys / buttons (its own screen)
function zkSkill(n) {
  const me = W.p[ME], O = W.obj, S = VS.zk.sk[n]; if (!zkMe() || !S || W.over || STATE.paused) return;
  if (!zkKing()) { toast('尸王倒下了，' + Math.ceil(O.kd || 0) + ' 秒后复活'); return; }
  if (me.kLeap) return;
  const cd = (O.ce && O.ce[n] || 0) - W.t; if (cd > 0) { toast(S.n + '还要 ' + cd.toFixed(1) + ' 秒'); return; }
  if ((O.zq || 0) < S.c) { toast('尸气不够：' + S.n + '要 ' + S.c + '（现在 ' + Math.floor(O.zq || 0) + '）', '#ff8a7a'); return; }
  if (n === 3) {
    const pt = me.aimPt || { x: me.x + Math.cos(me.aim) * 6, y: me.y + Math.sin(me.aim) * 6 }, s = kingLeapSpot(me, pt.x, pt.y);
    if (!s || Math.hypot(s[0] - me.x, s[1] - me.y) < 1.5) { toast('那里落不了脚'); return; }
    const d = Math.hypot(s[0] - me.x, s[1] - me.y), T = 0.45 + d * 0.045, z0 = surfZ(me.x, me.y, me.L), z1 = surfZ(s[0], s[1], s[2]);
    me.kLeap = { t: 0, T, x0: me.x, y0: me.y, z0, L0: me.L, x1: s[0], y1: s[1], z1, L1: s[2], h: 1.6 + d * 0.12 }; emitLocal('jump');
    act('zk', { s: 3, x: r2(s[0]), y: r2(s[1]), l: s[2], T: r2(T) }); return;
  }
  act('zk', { s: n });
}
// host: a skill from the king's player
function zkAct(p, v) {
  if (W.vs !== 'zk' || p.i !== W.kp || W.over || !v) return;
  const O = W.obj, n = v.s | 0, S = VS.zk.sk[n], z = zkKing(); if (!S || !z) return;
  const deny = why => emit({ k: 'deny', p: p.i, why });
  if ((O.ce[n] || 0) > W.t + 0.15) return deny(S.n + '还在冷却');
  if (O.zq < S.c) return deny('尸气不够');
  const night = W.phase === 'night', nn = W.night;
  if (n === 0) {
    const mine = W.zs.filter(q => q.kmin && q.hp > 0).length, cap = night ? VS.zk.cap : VS.zk.capDay, want = Math.min(5 + Math.floor(nn / 2), cap - mine);
    if (want <= 0) return deny('尸群已经够多了（' + (night ? '夜里' : '白天') + '最多 ' + cap + ' 只），等它们死掉一些');
    let made = 0; for (let k = 0; k < want; k++) { const r = rand(), kind = nn >= 2 && r < 0.2 ? 'runner' : nn >= 3 && r < 0.3 ? 'dog' : r < 0.42 ? 'crawler' : nn >= 1 && r < 0.52 ? 'climber' : 'walker', m = zAround(kind, z.x, z.y, 1.3, 3.4); if (m) { m.kmin = 1; m.rage = 2; made++; } }
    if (!made) return deny('身边没地方');
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'summon', x: z.x, y: z.y });
  } else if (n === 1) {
    const mine = W.zs.filter(q => q.kmin && q.hp > 0).length, cap = night ? VS.zk.cap : VS.zk.capDay; if (mine >= cap) return deny('尸群已经够多了，等它们死掉一些');
    const pool = ['spitter', 'bloater', 'screamer', 'armored'].concat(nn >= 1 ? ['brute'] : [], nn >= 3 ? ['blinker', 'shade', 'caller'] : []), cnt = nn >= 3 ? 2 : 1; let made = 0;
    for (let k = 0; k < cnt; k++) { const m = zAround(pool[Math.floor(rand() * pool.length)], z.x, z.y, 1.5, 3); if (m) { m.kmin = 1; made++; if (ZT[m.k].elite) say('尸王召出了能力者：' + ZT[m.k].name + '——' + ZT[m.k].elite.tip, ZT[m.k].elite.col); } }
    if (!made) return deny('身边没地方');
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y });
  } else if (n === 2) {
    let c = 0; for (const o of W.zs) { if (o === z || o.hp <= 0 || Math.hypot(o.x - z.x, o.y - z.y) > 16) continue; if (o.sleep) siegeWake(o, true); o.rage = Math.max(o.rage || 0, 6); c++; }
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + 2) });
    if (!c) emit({ k: 'deny', p: p.i, why: '附近没有丧尸听令（尸气照扣）' });
  } else if (n === 3) {
    const d = Math.hypot((+v.x || 0) - z.x, (+v.y || 0) - z.y); if (!(d <= S.R + 2.5)) return deny('太远了');
    O.lp = { t: W.t + clamp(+v.T || 0.6, 0.3, 1.2) }; emit({ k: 'sfx', n: 'jump', x: z.x, y: z.y });
  }
  O.zq -= S.c; O.ce[n] = W.t + S.cd; objChanged();
}
// host, every step: the king follows its player, claws, lands its leaps; 尸气; the survivor's knock-downs
function zkTick(dt) {
  const O = W.obj, p = W.p[W.kp]; if (!p || W.over) return;
  const q0 = Math.floor(O.zq); O.zq = Math.min(VS.zk.qMax, O.zq + dt * (W.phase === 'night' ? VS.zk.qNight : VS.zk.qDay)); if (Math.floor(O.zq) !== q0) objChanged();
  let z = zkKing();
  if (!z) {
    if (!(O.kd > 0)) { O.kd = VS.zk.respawn; O.kills = (O.kills || 0) + 1; O.zq = Math.floor(O.zq * (1 - VS.zk.qLoss)); O.lp = null; p.kLeap = null; W.res.parts += 8; W.res.steel += 5; objChanged(); modeSay('尸王倒下了！' + VS.zk.respawn + ' 秒后在远处复活（尸气 −30%；幸存者 +8 零件 +5 钢材）', '#c46aff', true); }
    const k0 = Math.ceil(O.kd); O.kd -= dt; if (Math.ceil(O.kd) !== k0) objChanged();
    if (O.kd <= 0) { O.kd = 0; z = zkSpawnKing(); if (W.kp !== ME) emit({ k: 'tp', p: W.kp, x: p.x, y: p.y, l: p.L }); objChanged(); modeSay('尸王在远处复活了', '#c46aff'); }
    return;
  }
  z.x = clamp(p.x, 1, MW - 1.01); z.y = clamp(p.y, 1, MH - 1.01); z.L = p.L; z.z = surfZ(z.x, z.y, z.L) + (p.jz || 0); z.face = p.aim || 0; z.moving = Math.hypot(p.vx || 0, p.vy || 0) > 0.3; z.kbx = z.kby = 0; z.sleep = 0;
  O.kc -= dt;
  const C = VS.zk.claw, D = W.D.dmg || 1;
  if (p.inp.fire && O.kc <= 0 && !(p.jz > 0.3)) {
    O.kc = C.cd; z.atk = 0.45; const ca = Math.cos(z.face), sa = Math.sin(z.face); let hit = 0;
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s);
      if (d < C.reach + (inMech(s) ? 0.7 : 0) && Math.abs(sz - z.z) < 1.8 && Math.cos(angDiff(z.face, Math.atan2(dy, dx))) > Math.cos(C.arc)) { hurtPlayer(s, C.dmg * D, z); knock(s, dx / d * C.kb, dy / d * C.kb); hit++; } }
    if (hit) { O.zq = Math.min(VS.zk.qMax, O.zq + VS.zk.qHit * hit); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
    const fx = Math.floor(z.x + ca * 0.95), fy = Math.floor(z.y + sa * 0.95);
    if (inMap(fx, fy)) for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(fx, fy, L); if (W.blk[i] && B[W.blk[i]].brk) { damageCell(i, C.bdmg * D); emit({ k: 'bash', i, z: 'brute' }); hit++; break; } }
    if (!hit) emit({ k: 'sfx', n: 'mswing', x: z.x, y: z.y });
  }
  if (O.lp && W.t >= O.lp.t) { // a leap comes down
    O.lp = null; const S = VS.zk.sk[3];
    for (const s of W.p) { if (s.gone || s.dead || s.zk) continue; const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 0.01, sz = s.z != null ? s.z : pZ(s); if (d < S.r + (inMech(s) ? 0.6 : 0) && Math.abs(sz - z.z) < 2.2) { hurtPlayer(s, S.dmg * D * (d < 1.2 ? 1 : 0.7), z); knock(s, dx / d * 9, dy / d * 9); mechCC(s, 'stg', 0.6); } }
    const x0 = Math.floor(z.x), y0 = Math.floor(z.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!inMap(x0 + dx, y0 + dy)) continue; for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(x0 + dx, y0 + dy, L); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, dx || dy ? 70 : 140); } }
    emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y });
  }
}
// a survivor down in 尸王对战: a point for the king, back at the base in a few seconds
function vsDown(p, src) {
  p.hp = 0; p.ride = false; p.pass = -1; for (const q of W.p) if (q.pass === p.i) q.pass = -1; p.reloadT = 0; p.medT = 0; p.build = false; p.burnT = 0;
  if (W.vs === 'duel') return duelDie(p, src);
  const O = W.obj; O.downs = (O.downs || 0) + 1; objChanged(); emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  p.dead = true; p.down = false; p.downT = VS.zk.back; p.lives = Math.max(1, p.lives || 0);
  if (O.downs >= VS.zk.downs) { endGame('lose', '尸王第 ' + O.downs + ' 次击倒了幸存者'); return; }
  modeSay(p.name + ' 被击倒了（' + O.downs + '/' + VS.zk.downs + '）—— ' + VS.zk.back + ' 秒后回到据点', '#ff6b5a', true);
}

/* ================= 角色对战 ================= */
MODES.duel = {
  name: '角色对战', icon: '⚔', map: 'town', vs: 'duel',
  desc: '两个人直接对打：地图上没有丧尸，开局所有枪、载具、机甲和三套装甲都给齐（按 I 换装甲）。先击倒对方 ' + VS.goal + ' 次的人赢；倒下 ' + VS.respawn + ' 秒后在远处复活，枪和弹药补满。',
  init() {
    W.obj = { sc: W.p.map(() => 0), goal: VS.goal };
    let from = null;
    for (const p of W.p) { const s = vsSpot(from, 34, 60); from = (from || []).concat([[s[0], s[1]]]); p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); duelKit(p, true); }
  },
  tick(dt) {
    for (const p of W.p) {
      if (p.gone) continue;
      if (p.dead) { p.downT -= dt; if (p.downT <= 0) duelRespawn(p); continue; }
      if (p.burnT > 0) { p.burnT -= dt; const a = W.p[p.burnBy]; if (a && a !== p) { PVP_HULL = VS.mechHit; try { hurtPlayer(p, VS.burnDps * dt, a); } finally { PVP_HULL = 0; } } }
    }
  },
  hud() {
    const O = W.obj, me = W.p[ME], fo = W.p.find(q => q !== me), a = O.sc[ME] || 0, b = fo ? O.sc[fo.i] || 0 : 0;
    return { t: '你 ' + a + ' : ' + b + ' ' + (fo ? fo.name : '对手') + ' · 先到 ' + O.goal + ' 杀', s: me && me.dead ? '倒下了，' + Math.max(0, Math.ceil(me.downT)) + ' 秒后在远处复活' : '枪、载具、机甲都能打人（T 上车，X 变机甲，I 换装甲）。小地图上的另一个点就是对手', p: Math.max(a, b) / O.goal };
  },
  marks() { const me = W.p[ME]; return W.p.filter(q => q !== me && !q.gone && !q.dead).map(q => ({ x: q.x, y: q.y, n: q.name, c: '#ff6a5a', a: 1 })); },
};
function duelKit(p, full) {
  p.owned = WPN.map(() => 1); p.mag = WPN.map((w, k) => magCap(k)); p.ammo = WPN.map((w, k) => w.inf ? 0 : Math.max(full ? 0 : p.ammo[k] || 0, w.mag * 4));
  p.nades = Math.max(p.nades || 0, 3); p.gn = (p.gn || [0, 0, 0]).map(n => Math.max(n, 1)); p.meds = Math.max(p.meds || 0, 2); p.shield = 1;
  p.vehs = VMASK; if (!p.veh) p.veh = 2; if (full) { p.arm = (1 << ARM.length) - 1; p.armW = [-1, -1, -1]; p.armV = 3; }
  p.maxHp = pMaxHpOf(p); p.hp = p.maxHp; p.mh = []; p.bat = BAL.mechBat; p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; p.gam = Math.max(p.gam || 0, BAL.gyroStart || 0); p.shl = Math.max(p.shl || 0, BAL.tankStart || 0); p.lives = 0;
}
function duelDie(p, src) {
  const O = W.obj, k = src && src.i != null && src !== p ? src : W.p.find(q => q !== p && !q.gone);
  p.dead = true; p.down = false; p.downT = VS.respawn; p.mform = 0; p.mtr = 0; p.mfly = false; p.evoOn = false; p.jmp = null; p.dash = null;
  emit({ k: 'sfx', n: 'down', x: p.x, y: p.y });
  if (k) { O.sc[k.i] = (O.sc[k.i] || 0) + 1; k.kills++; }
  objChanged();
  if (k && O.sc[k.i] >= O.goal) { endGame('win', k.name + ' 先拿到 ' + O.goal + ' 杀', k.i); return; }
  modeSay((k ? k.name + ' 击倒了 ' + p.name : p.name + ' 倒下了') + '（' + W.p.map(q => O.sc[q.i] || 0).join(' : ') + '）', '#ffb35a', true);
}
function duelRespawn(p) {
  const foes = W.p.filter(q => q !== p && !q.gone && !q.dead).map(q => [q.x, q.y]), s = vsSpot(foes.length ? foes : null, 24, 50);
  p.dead = false; p.down = false; p.downT = 0; p.invT = VS.inv; p.x = s[0] + 0.5; p.y = s[1] + 0.5; p.L = s[2]; p.z = surfZ(p.x, p.y, p.L); p.vx = p.vy = 0; p.kbx = p.kby = 0; p.ride = false; p.pass = -1; p.burnT = 0;
  duelKit(p, false); p._tpT = W.t + 0.8;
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
function pvpAfter(px, o) { const q = W.p[px.pv]; if (!q) return; if (px.burn > 0) { q.burnT = Math.max(q.burnT || 0, Math.min(3, px.burn)); q.burnBy = o; } }
// run fn with the enemies of player o standing in W.zs (o = -2: everyone, for blasts that don't pick a target; a hit on yourself is ignored)
function pvpWrap(o, fn) {
  if (!W || W.vs !== 'duel' || PVP_CTX !== -1 || o == null || o === -1) return fn();
  const px = o === -2 ? W.p.filter(q => !q.gone && !q.dead).map(pvpProxy) : pvpFoes(o); if (!px.length) return fn();
  PVP_CTX = o; W.zs = W.zs.concat(px);
  try { return fn(); } finally { W.zs = W.zs.filter(z => z.pv == null); PVP_CTX = -1; for (const x of px) pvpAfter(x, x.burnBy != null ? x.burnBy : o); }
}
// hurtZombie on a stand-in: the hit goes to its player (scaled for player against player; a mech's hull takes it ×VS.mechHit)
function pvpHurt(z, dmg, src, kx, ky) {
  const q = W.p[z.pv]; if (!q || q.gone || q.dead || !(dmg > 0) || !src || src.i == null || src === q || !vsFoe(src, q)) return;
  if (kx || ky) knock(q, kx * 0.35, ky * 0.35);
  q._hitBy = src.i; PVP_HULL = VS.mechHit;
  try { hurtPlayer(q, dmg * VS.pvp, src); } finally { PVP_HULL = 0; }
}
// a launcher shell flying into an enemy player bursts on them
function pvpTouch(o, x, y, z) { if (W.vs !== 'duel') return false; for (const q of W.p) { if (q.i === o || q.gone || q.dead) continue; const P = pvpProxy(q); if (Math.hypot(P.x - x, P.y - y) < P.r + 0.2 && z > P.z - 0.1 && z < P.z + P.h + 0.15) return true; } return false; }

/* ---------- this screen: what aiming can lock on to ---------- */
let AIMZ = null;
function vsAimTick() {
  if (!W || !W.vs) { AIMZ = null; return; }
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
  const bar = $('zkBar'); if (!bar) return; bar.classList.toggle('hidden', !zk); if (!zk) return;
  const O = W.obj || {}, alive = !!zkKing();
  VS.zk.sk.forEach((S, n) => { const b = $('zk' + n); if (!b) return; const cd = Math.max(0, (O.ce && O.ce[n] || 0) - W.t), ok = alive && cd <= 0 && (O.zq || 0) >= S.c;
    b.classList.toggle('dim', !ok); const t = cd > 0 ? cd.toFixed(1) + 's' : S.c + ' 尸气'; if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; b.style.setProperty('--cd', cd > 0 ? (cd / S.cd * 100).toFixed(0) + '%' : '0%'); });
  const q = $('zkQ'); if (q) q.style.width = Math.round((O.zq || 0) / VS.zk.qMax * 100) + '%';
  const k = $('zkHp'); if (k) { const z = zkKing(); k.style.width = (z ? Math.round(z.hp / z.max * 100) : 0) + '%'; }
}
function vsTips() {
  if (W.vs === 'duel') return INP.touch ? ['对手在小地图上是另一个点：找到他，先打中 ' + VS.goal + ' 次的人赢', '「载具」上车，变形键变机甲；「装备」里换三套装甲', '倒下 ' + VS.respawn + ' 秒后在远处复活，枪和弹药补满'] : ['对手在小地图上是另一个点：找到他，先击倒 ' + VS.goal + ' 次的人赢', 'T 上车、X 变机甲、I 换装甲；手雷、榴弹、喷火都能伤到对手', '倒下 ' + VS.respawn + ' 秒后在远处复活，枪和弹药补满'];
  if (zkMe()) return INP.touch ? ['你是尸王：摇杆移动，「爪击」打人、拆门拆墙', '右边四个技能键花尸气：尸群 / 精锐 / 号令 / 跃击', '小地图上的绿点是幸存者：把他击倒 ' + VS.zk.downs + ' 次就赢', '号令能叫醒楼里睡着的丧尸；跃击能跳过墙'] : ['你是尸王：WASD 移动，左键爪击（打人、拆门拆墙）', '1 召唤尸群 · 2 召唤精锐 · 3 号令（叫醒睡着的丧尸）· 4 跃击（跳过墙）', '小地图上的绿点是幸存者：把他击倒 ' + VS.zk.downs + ' 次就赢', '尸气白天涨得慢、夜里快，入夜还送 ' + VS.zk.qDusk];
  return ['尸王是戴金冠的紫色巨尸，会亲自带尸群来，还会跳过墙', '撑过 ' + VS.zk.nights + ' 夜就赢；被击倒 ' + VS.zk.downs + ' 次就输', '打倒尸王能拖住它 ' + VS.zk.respawn + ' 秒，还给零件和钢材'];
}
