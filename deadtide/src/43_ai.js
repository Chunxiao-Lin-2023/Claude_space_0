/* ================= (round 69) 单人对战: the other side is the computer =================
   W.ai is the index of the computer's player (always 1; you are 0). It is driven on this machine like a remote player would be:
   its inputs (p.inp mx / my / fire / use, p.aim, p.aimPt) are set here every step, simStep then moves it (stepMove / kingMove)
   and runs its actions; discrete actions go straight to doAct. Three brains:
   - 废城决斗: searches, picks its gun by range, fights from range with aim error and reaction time, heals, throws grenades,
     rides between places, turns into a mech when it has a core, follows the ring, goes for supply drops and hunts what it heard;
   - 尸王夜袭, computer survivor: searches near the camp by day, holds the camp at night, shoots the king first, kites it, flees on a vehicle;
   - 尸王夜袭, computer king: walks the zombies' flow field to the survivor, smashes walls in the way, claws + 尸气刃, and casts its 8 skills.
   Difficulty (the game's 简单 / 普通 / 困难) sets aim error, reaction, burst length, skill use. */
const AIK = {
  easy: { err: 0.16, react: 0.8, burst: 0.7, rest: 0.7, think: 0.7, nade: 0.12, sk: 0.45, vis: 26, hear: 32, svT: 0.7, svTN: 0.7 },
  normal: { err: 0.085, react: 0.45, burst: 1.2, rest: 0.45, think: 0.45, nade: 0.3, sk: 0.75, vis: 32, hear: 42, svT: 0.5, svTN: 0.45 },
  hard: { err: 0.045, react: 0.25, burst: 2, rest: 0.25, think: 0.3, nade: 0.5, sk: 1, vis: 38, hear: 55, svT: 0.35, svTN: 0.4 },
  /* svT: the computer survivor can't build a base, so it takes less damage (harder = tougher) */
};
const aiK = () => AIK[W.diff] || AIK.normal;
const aiOn = () => !!(W && W.ai != null && W.p[W.ai] && !W.demo);
const AIH = new Heap(1 << 14);
const AIR = () => Math.random();
// guns: [shortest, longest] range it likes and how much it likes it; the distance it tries to keep
const AI_GUN = [[0, 14, 2], [0, 7, 7], [0, 19, 8], [9, 44, 7], [0, 25, 6], [0, 5, 7], [5, 21, 6]];
const AI_KEEP = [9, 4.5, 13, 22, 14, 3.8, 12];
const AI_RIDE = [2, 4, 1, 3, 6]; // ground vehicles it likes, best first (never the planes)

// a solo game against the computer (title screen and 再来一局)
function startSoloVs(mode, map, kp, goal) {
  audioInit(); netLeave(); NETROLE = 'solo';
  { const n = newRunSlot(t => (typeof TK !== 'undefined' ? TK.toast(t, 4500) : toast(t))); if (!n) return false; SLOT = n; } /* (round 78) versus matches are saved too */
  const zk = mode === 'zk', meKing = zk && +kp === 0, me = SET.name || (meKing ? '尸王' : '幸存者');
  startGame((Math.random() * 1e9) | 0, [me, zk ? (meKing ? '幸存者 · 电脑' : '尸王 · 电脑') : '对手 · 电脑'], SET.diff, 0, mode, map, zk ? (meKing ? 0 : 1) : 0, goal);
  W.ai = 1; W.p[1].ai = 1; W.p[0].uid = SET.uid;
  const M = MODES[mode]; banner(M.icon + ' ' + M.name + ' · 对电脑', zk ? (meKing ? '你是尸王，幸存者由电脑操控：把它击倒 ' + VS.zk.downs + ' 次就赢；白天骚扰它搜东西，夜里带尸群攻进去' : '你是幸存者，尸王由电脑操控：撑过 ' + VS.zk.nights + ' 夜就赢；白天搜刮建据点，夜里它会大举进攻') : '对手由电脑操控：先拿到 ' + W.obj.goal + ' 杀的赢。先去搜装备，躲进房子、树林它就看不见你', '#ffe7b0');
}

/* ---------- moving about: A* over the cells (same rules as walking / driving / a zombie), then steering along it ---------- */
function aiNbrs(x, y, L, who, cb) {
  for (let k = 0; k < 4; k++) {
    const dx = DIRS[k][0], dy = DIRS[k][1], nx = x + dx, ny = y + dy; if (!inMap(nx, ny)) continue;
    const L2 = transition(x, y, nx, ny, L, who, true);
    if (L2 >= 0) { cb(nx, ny, L2, L2 < L && !B[blkAt(nx, ny, L2)].stairs ? 1.6 : 1); continue; }
    if (who !== 'p') continue;
    const b = W.blk[ci(nx, ny, L)];
    if ((b === 20 || b === 24) && L + 1 < ML && standable(nx, ny, L + 1, 'p') && enterable(x, y, L + 1, 'p') && !W.slab[ci(x, y, L + 1)]) { cb(nx, ny, L + 1, 2.5); continue; } /* a terrace edge: climbed by pushing */
    const vk = vaultKind(b); if (!vk || (vk === 2 && L + 1 < ML && (W.blk[ci(nx, ny, L + 1)] || W.slab[ci(nx, ny, L + 1)]))) continue;
    const bx = nx + dx, by = ny + dy; if (!inMap(bx, by)) continue; /* vaulted by pushing into it */
    for (let l = L; l >= Math.max(0, L - 2); l--) { if (standable(bx, by, l, 'p')) { cb(bx, by, l, 3); break; } if (!enterable(bx, by, l, 'p')) break; }
  }
}
// path from p to a cell that passes done(x, y, L); h: the distance estimate. A capped search: if it runs out it returns the way to the closest cell it reached
function aiPath(p, done, h, who, cap) {
  const sx = Math.floor(p.x), sy = Math.floor(p.y), s = ci(sx, sy, p.L), g = new Map(), from = new Map(), H = AIH; H.n = 0;
  g.set(s, 0); H.push(h(sx, sy, p.L) * 1.3, s); let best = s, bh = h(sx, sy, p.L), end = -1, n = 0;
  while (H.n && n < (cap || 9000)) {
    const f = H.k[0], v = H.pop(), gv = g.get(v), x = cx_(v), y = cy_(v), L = cl_(v), hv = h(x, y, L);
    if (f > gv + hv * 1.3 + 1e-4) continue; n++;
    if (done(x, y, L)) { end = v; break; }
    if (hv < bh) { bh = hv; best = v; }
    aiNbrs(x, y, L, who, (nx, ny, nL, c) => { const u = ci(nx, ny, nL), nd = gv + c; if (!(g.get(u) <= nd)) { g.set(u, nd); from.set(u, v); H.push(nd + h(nx, ny, nL) * 1.3, u); } });
  }
  const out = []; let v = end >= 0 ? end : best; while (v !== s && v != null) { out.push([cx_(v), cy_(v), cl_(v)]); v = from.get(v); }
  out.reverse(); out.full = end >= 0; return out;
}
// can it walk straight from (ax, ay) to (bx, by) on floor L (a little to each side too)?
function aiClear(ax, ay, bx, by, L, who) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.3), px = -(by - ay) / (d || 1) * 0.3, py = (bx - ax) / (d || 1) * 0.3;
  for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; for (const o of [0, 1, -1]) if (!standable(Math.floor(x + px * o), Math.floor(y + py * o), L, who)) return false; }
  return true;
}
const aiWho = p => p.zk ? 'z' : groundVeh(p) ? 'v' : 'p';
// go to the goal (key: when it changes the path is worked out again); near: how close counts as there. Returns true there.
function aiGo(p, A, x, y, L, key, near, dt) {
  const who = aiWho(p), I = p.inp, d = Math.hypot(x - p.x, y - p.y);
  if (d < (near || 1) && (L == null || L === p.L)) { I.mx = I.my = 0; A.path = null; return true; }
  if (A.gk !== key || A.pw !== who || !A.path || W.t >= A.pT) {
    const tx = Math.floor(x), ty = Math.floor(y), nr = Math.max(1, near || 1);
    A.path = aiPath(p, (cx, cy, cL) => Math.hypot(cx + 0.5 - x, cy + 0.5 - y) < nr + 0.3 && (L == null || cL === L), (cx, cy, cL) => Math.hypot(cx - tx, cy - ty) + (L == null ? 0 : Math.abs(cL - L) * 2), who);
    A.gk = key; A.pw = who; A.pT = W.t + (A.path.full ? 6 : 2.5);
    if (!A.path.length) { A.fail = (A.fail || 0) + 1; A.pT = W.t + 1; } else if (A.path.full) A.fail = 0;
  }
  return aiFollow(p, A, x, y, dt);
}
function aiFollow(p, A, gx, gy, dt) {
  const P = A.path, I = p.inp, who = aiWho(p);
  while (P && P.length && P[0][2] === p.L && Math.hypot(P[0][0] + 0.5 - p.x, P[0][1] + 0.5 - p.y) < 0.45) P.shift();
  if (P && P.length > 1 && Math.floor(p.x) === P[0][0] && Math.floor(p.y) === P[0][1] && p.L === P[0][2]) P.shift();
  let tx = gx, ty = gy;
  if (P && P.length) {
    let k = 0; for (let j = 1; j < Math.min(P.length, 6); j++) { if (P[j][2] !== p.L || P[j - 1][2] !== p.L || !aiClear(p.x, p.y, P[j][0] + 0.5, P[j][1] + 0.5, p.L, who)) break; k = j; }
    tx = P[k][0] + 0.5; ty = P[k][1] + 0.5;
    if (k === 0 && P[0][2] !== p.L) { const ax = P[0][0] - Math.floor(p.x), ay = P[0][1] - Math.floor(p.y); if (Math.abs(ax) + Math.abs(ay) >= 1) { tx = p.x + Math.sign(ax) * 2; ty = p.y + Math.sign(ay) * 2; } } /* a vault / climb / stairs: push straight along the axis */
  }
  aiSteer(p, tx - p.x, ty - p.y);
  // stuck: no progress for 1.2 s → work the path out again and wiggle
  A.sT = (A.sT || 0) + dt; if (A.sT > 1.2) { const mv = Math.hypot(p.x - (A.sx || 0), p.y - (A.sy || 0)); A.sx = p.x; A.sy = p.y; A.sT = 0; if (mv < 0.5 && !p.jmp) { A.pT = 0; A.wig = W.t + 0.5; A.wa = AIR() * Math.PI * 2; A.stk = (A.stk || 0) + 1; } else A.stk = 0; }
  if (A.wig > W.t) { I.mx = Math.cos(A.wa); I.my = Math.sin(A.wa); }
  return false;
}
function aiSteer(p, dx, dy) { const I = p.inp, d = Math.hypot(dx, dy); if (d < 0.05) { I.mx = I.my = 0; return; } I.mx = dx / d; I.my = dy / d; if (!p.zk && !p.inp.fire) p.aim = Math.atan2(dy, dx); }
// a step in a direction without a path (strafing, backing off): turns aside if the way is blocked
function aiStep(p, ux, uy) {
  const who = aiWho(p);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2]) { const c = Math.cos(da), s = Math.sin(da), vx = ux * c - uy * s, vy = ux * s + uy * c; if (standable(Math.floor(p.x + vx * 0.9), Math.floor(p.y + vy * 0.9), p.L, who)) { p.inp.mx = vx; p.inp.my = vy; return true; } }
  p.inp.mx = p.inp.my = 0; return false;
}

/* ---------- seeing ---------- */
const aiZ = q => (inAirZ(q) != null ? inAirZ(q) : q.z != null ? q.z : pZ(q));
const aiZh = z => Math.max(0.2, (z.h || 1.6) * 0.55); /* (round 84) where on a zombie to aim: about the middle of its own height */
function aiSeeP(p, q, R) {
  if (!q || q.dead || q.gone) return false; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > R) return false;
  if (W.vs === 'duel' && vsHidden(q, p)) return false;
  return los(p.x, p.y, aiZ(p) + 1.35, q.x, q.y, aiZ(q) + (inMech(q) ? 1.6 : 1));
}

/* ---------- shooting (a survivor or a duellist) ---------- */
function aiPickGun(p, A, d) {
  if (W.t < (A.wT || 0) || p.ride && vehGun(p)) return;
  let best = p.wpn, bs = -1e9;
  for (let k = 0; k < NW; k++) { if (!p.owned[k] || !(WPN[k].inf || p.mag[k] > 0 || p.ammo[k] > 0)) continue; const G = AI_GUN[k]; let s = G[2] - (d < G[0] ? (G[0] - d) * 0.8 : d > G[1] ? (d - G[1]) * 0.6 + 3 : 0); if (k === p.wpn) s += 0.8; if (s > bs) { bs = s; best = k; } }
  if (best !== p.wpn) { doAct(p, 'wpn', best); A.wT = W.t + 1.2; }
}
// T: { x, y, z, vx, vy, d } what it's shooting at
function aiShoot(p, A, T, dt) {
  const K = aiK(), I = p.inp;
  if ((A.eT = (A.eT || 0) - dt) <= 0) { A.eT = 0.3 + AIR() * 0.3; const g = (AIR() + AIR() + AIR() - 1.5) / 0.5; A.err = g * K.err * (1 + Math.min(1.5, Math.hypot(T.vx || 0, T.vy || 0) * 0.15)) * (p.ride && !vehGun(p) ? 1.4 : 1) * (WPN[p.wpn] && WPN[p.wpn].rate > 0.5 && !vehGun(p) ? 0.45 : 1); } /* (round 71) a slow, heavy shot (crossbow, sniper, launcher) is aimed with more care */
  const lead = Math.min(0.3, T.d / 70) * (K.err < 0.1 ? 1 : 0.5), x = T.x + (T.vx || 0) * lead, y = T.y + (T.vy || 0) * lead, a = Math.atan2(y - p.y, x - p.x) + A.err, dd = Math.hypot(x - p.x, y - p.y);
  p.aim = a; p.aimPt = { x: p.x + Math.cos(a) * dd, y: p.y + Math.sin(a) * dd, z: T.z };
  const w = WPN[p.wpn], rng = vehGun(p) ? 22 : (AI_GUN[p.wpn] || [0, 15])[1] + 2;
  if (A.seen < K.react || T.d > rng || p.medT > 0) { I.fire = 0; return; }
  if (A.rest > 0) { A.rest -= dt; I.fire = 0; return; }
  I.fire = 1; A.burst = (A.burst || 0) + dt; if (A.burst > K.burst * (w.rate > 0.5 ? 3 : 1)) { A.burst = 0; A.rest = K.rest * (0.6 + AIR() * 0.8); }
}
// medkit: low and nobody right on top of it
function aiHeal(p, A, T) { if (p.meds > 0 && p.medT <= 0 && !p.down && p.hp < p.maxHp * (T ? 0.45 : 0.65) && (!T || !A.see || T.d > 12 || p.hp < p.maxHp * 0.25 || (A.th && A.th.nd > 5) || (p.ride && Math.hypot(p.vx || 0, p.vy || 0) > 2.4)) && W.t > (A.mdT || 0)) { /* (round 83) also once clear of the crowd, or riding away */ doAct(p, 'med'); A.mdT = W.t + 2; } }
function aiNade(p, A, x, y, z, d) { const K = aiK(); if (!(d > 4 && d < 13) || W.t < (A.ndT || 0) || p.ride) return; A.ndT = W.t + 4 + 6 * (1 - K.nade); if (AIR() > K.nade) return; const t = (p.gn || [0, 0, 0]).findIndex(n => n > 0); if (p.nades > 0) doAct(p, 'nade', { t: 0, x, y, z }); else if (t >= 0) doAct(p, 'nade', { t: t + 1, x, y, z }); }
// get on (far to go, outdoors) / off (about to search, a fight on a bike)
function aiRide(p, A, far, fight, pref) {
  if (W.t < (A.rdT || 0) || p.jmp || airborne(p) || p.mtr > 0) return;
  if (!p.ride) { const inside = skyTop(p.x, p.y) > p.L, ok = k => ownsVeh(p, k) && !(inside && VEH[k].outdoor); if (!far || fight || (inside && !(W.vs === 'zk' && A.th && A.th.n12 >= 2))) return; /* (round 83) with zombies about it gets on a bike / motorbike indoors too */
    const v = pref && ok(pref) ? pref : AI_RIDE.find(ok); if (v) { doAct(p, 'ride', v); A.rdT = W.t + 2; A.pT = 0; } return; }
  if (inMech(p)) return;
  /* (round 83) the survivor stays on while zombies are about (moving fast, they can't bite); near a search it swaps to the 货运三轮 (searches from the seat),
     else gets off once the nearest zombie is 7 cells away */
  const zk = W.vs === 'zk', crowd = zk && A.th && A.th.n12 >= 2, near = zk && A.spot && Math.hypot(A.spot.x - p.x, A.spot.y - p.y) < 6;
  if (!fight && near && p.veh !== 3 && ownsVeh(p, 3)) { doAct(p, 'ride', 3); A.rdT = W.t + 1.5; return; }
  const srch = p.veh === 3 && A.spot, off = near && (!A.th || A.th.nd > 7);
  if ((fight && !vehGun(p) && !(VEH[p.veh] && VEH[p.veh].armor) && !crowd) || (!far && !fight && (!crowd || off) && !srch)) { doAct(p, 'ride'); A.rdT = W.t + 2; A.pT = 0; }
}
/* ---------- (round 83) the 尸王夜袭 survivor reads the crowd, runs from it, and spends what it finds ---------- */
// awake zombies within R (the king and high flyers aside); bosses and 强化 ones count for more
function aiThreat(p, R) { let n = 0, sx = 0, sy = 0, nd = 1e9, n12 = 0; const pz = aiZ(p);
  for (const z of W.zs) { if (z.hp <= 0 || z.sleep || z.k === 'zking' || z.hidden || z.ctl != null || z.bur) continue; if (ZT[z.k].fly && z.z - pz > 4) continue; const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < 12) n12++; if (d > R) continue;
    const w = ZT[z.k].boss || ZT[z.k].kaiju ? 4 : (z.ev | 0) >= 2 || z.kmin ? 1.5 : 1; n += w; sx += z.x * w; sy += z.y * w; if (d < nd) nd = d; }
  return { n, cx: n ? sx / n : p.x, cy: n ? sy / n : p.y, nd, n12 }; }
// somewhere to run to: away from the crowd and the king, through few zombies, outdoors; at night not too far from the camp
function aiEscPt(p, th) { const k = zkKing(), night = W.phase === 'night', base = Math.atan2(p.y - th.cy, p.x - th.cx), R = groundVeh(p) || AI_RIDE.some(v => ownsVeh(p, v)) ? 34 : 18; let best = null, bs = -1e9, nc = 0; for (const z of W.zs) if (z.hp > 0 && !z.sleep && Math.abs(z.x - W.radio.x) < 10 && Math.abs(z.y - W.radio.y) < 10) nc++; const campOK = nc < 6;
  for (let j = 0; j < 16; j++) { const a = base + (j - 7.5) * 0.39, x = clamp(p.x + Math.cos(a) * R, 4, MW - 5), y = clamp(p.y + Math.sin(a) * R, 4, MH - 5), gx = Math.floor(x), gy = Math.floor(y), L = gAt(gx, gy); if (!standable(gx, gy, L, 'p')) continue;
    let s = Math.cos(a - base) * 10; for (const z of W.zs) if (z.hp > 0 && !z.sleep && Math.abs(z.x - x) < 10 && Math.abs(z.y - y) < 10) s -= 2;
    for (let t = 0.25; t < 1; t += 0.25) { const qx = p.x + (x - p.x) * t, qy = p.y + (y - p.y) * t; for (const z of W.zs) if (z.hp > 0 && !z.sleep && Math.abs(z.x - qx) < 3 && Math.abs(z.y - qy) < 3) s -= 3; } /* a way out, not through them */
    if (k && !k.hidden) s -= Math.max(0, 22 - Math.hypot(k.x - x, k.y - y)) * 2;
    if (skyTop(gx, gy) > L) s -= 6; if ((night && campOK) || (!night && W.clock < 50)) s -= Math.max(0, Math.hypot(W.radio.x - x, W.radio.y - y) - (night ? 36 : 20)) * 0.8; /* dusk: running towards the camp */ /* the camp's turrets help, unless it's overrun */
    if (s > bs) { bs = s; best = { x: gx + 0.5, y: gy + 0.5 }; } }
  return best || { x: clamp(p.x + Math.cos(base) * R, 4, MW - 5), y: clamp(p.y + Math.sin(base) * R, 4, MH - 5) }; }
// in a building or the camp with nobody close: install found blueprints, wear a full armour set, restock medkits and ammo
const AI_BUY = ['med', 'rounds', 'shells', 'slugs', 'bolts', 'shells40', 'gfuel', 'nade', 'fuel'];
function aiShop(p, A) { if (W.t < (A.shT || 0) || !canCraft(p) || (A.th && A.th.nd < 6)) return; A.shT = W.t + 20;
  const bp = W.bps || []; for (let i = bp.length - 1; i >= 0; i--) if (bp[i] && bp[i][0] !== 'c') doAct(p, 'bpinst', i);
  { const s = [0, 2, 1].find(s => armFullS(p, s) || [0, 1, 2].every(sl => armHas(p, s * 3 + sl))); if (s != null && !(p.armW && p.armW.every(v => v === s))) doAct(p, 'armset', s); }
  buyAll(p, false, AI_BUY); }

/* ---------- the fighter: 废城决斗 and the 尸王夜袭 survivor ---------- */
// the nearest unsearched container within R of (cx, cy) the computer hasn't given up on
function aiSpot(p, A, R, cx, cy, Rc) {
  let best = null, bd = 1e9; const x0 = Math.floor(p.x), y0 = Math.floor(p.y), zz = W.vs === 'duel' ? [] : W.zs.filter(z => z.hp > 0 && Math.abs(z.x - x0) < R + 6 && Math.abs(z.y - y0) < R + 6); /* the survivor keeps away from rooms full of sleepers */
  for (let y = Math.max(1, y0 - R); y < Math.min(MH - 1, y0 + R); y++) for (let x = Math.max(1, x0 - R); x < Math.min(MW - 1, x0 + R); x++) {
    if (Rc && Math.hypot(x - cx, y - cy) > Rc) continue; const dx = x - x0, dy = y - y0, d0 = Math.hypot(dx, dy); if (d0 > R || d0 > bd) continue;
    for (let L = 0; L < ML; L++) { const i = ci(x, y, L), b = W.blk[i]; if (!b || !B[b].spot || A.bad.has(i)) continue; const S = SPOTS[B[b].spot]; if (!S || (!S.vanish && W.srch.has(i))) continue;
      const d = d0 + Math.abs(L - p.L) * 4; if (d < bd && !zz.some(z => Math.abs(z.x - x - 0.5) < 4.5 && Math.abs(z.y - y - 0.5) < 4.5 && Math.abs(z.L - L) <= 1)) { bd = d; best = { i, x: x + 0.5, y: y + 0.5, L, b }; } }
  }
  return best;
}
function aiLoot(p, A, S, dt) { /* walks up to the container and holds 'use' until it's done */
  const I = p.inp, done = () => W.blk[S.i] !== S.b || (!SPOTS[B[S.b].spot].vanish && W.srch.has(S.i));
  if (done()) { A.spot = null; I.use = 0; return; }
  if (Math.hypot(S.x - p.x, S.y - p.y) < 1.2 && Math.abs(p.L - S.L) <= 0) { I.mx = I.my = 0; if (p.ride && !(VEH[p.veh] && VEH[p.veh].search)) { I.use = 0; return; } /* (round 83) still on a vehicle that can't search: wait to get off */ I.use = 1; A.useT = (A.useT || 0) + dt; if (A.useT > 4) { A.bad.add(S.i); A.spot = null; I.use = 0; } return; }
  I.use = 0; A.useT = 0;
  aiGo(p, A, S.x, S.y, S.L, 'spot' + S.i, 1.05, dt);
  if (A.fail > 2 || A.stk > 4) { A.bad.add(S.i); A.spot = null; A.fail = 0; A.stk = 0; }
}
function aiFighter(p, A, dt) {
  const K = aiK(), I = p.inp, duel = W.vs === 'duel', O = W.obj;
  I.fire = 0;
  if (p.dead || p.gone) { I.mx = I.my = 0; I.use = 0; A.path = null; A.spot = null; A.seen = 0; return; }
  if (p.down) { I.mx = I.my = 0; return; }
  // what to shoot at
  let T = null;
  if (duel) { const q = duelFoe(p); if (q && !q.dead) { const see = aiSeeP(p, q, K.vis); if (see) { T = { x: q.x, y: q.y, z: aiZ(q) + (inMech(q) ? 1.6 : 1), vx: q.vx || 0, vy: q.vy || 0, d: Math.hypot(q.x - p.x, q.y - p.y), q }; A.mem = { x: q.x, y: q.y, L: q.L, t: W.t }; }
      else if (W.t - (q._fT || -99) < 1 && Math.hypot(q.x - p.x, q.y - p.y) < K.hear) A.mem = { x: q.x + (AIR() - 0.5) * 6, y: q.y + (AIR() - 0.5) * 6, L: null, t: W.t };
      else { const d = Math.hypot(q.x - p.x, q.y - p.y), sp = Math.hypot(q.vx || 0, q.vy || 0); if ((!q.ride && sp > VS.see.stepV && d < VS.see.step) || (q.ride && sp > 0.5 && d < VS.see.eng)) A.mem = { x: q.x + (AIR() - 0.5) * 4, y: q.y + (AIR() - 0.5) * 4, L: null, t: W.t }; } } } /* (round 71) it hears running and engines too, like you do */
  else {
    const k = zkKing(); if (k && !k.hidden && !(k.ck && Math.hypot(k.x - p.x, k.y - p.y) > 5)) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < K.vis && los(p.x, p.y, aiZ(p) + 1.35, k.x, k.y, k.z + 1.4)) { T = { x: k.x, y: k.y, z: k.z + 1.4, vx: W.p[W.kp].vx || 0, vy: W.p[W.kp].vy || 0, d, king: 1 }; A.mem = { x: k.x, y: k.y, L: k.L, t: W.t }; } }
    if (!T || T.d > 14) { let bz = null, bd = 13; for (const z of W.zs) { if (z.hp <= 0 || z.sleep || z.ctl != null || z.hidden || z.bur || ZT[z.k].fly && !(z.z - aiZ(p) < 4)) continue; const d = Math.hypot(z.x - p.x, z.y - p.y) - (z.kmin ? 2 : 0); if (d < bd && los(p.x, p.y, aiZ(p) + 1.35, z.x, z.y, z.z + aiZh(z))) { bd = d; bz = z; } } /* (round 84) aim at the body's middle (a crawler is 0.46 tall: 0.9 went over it); skip one burrowed underground */
      if (bz && (!T || (bd < 6 && !(T.d < 10 && bd > 2.5)))) T = { x: bz.x, y: bz.y, z: bz.z + aiZh(bz), vx: bz.vx || 0, vy: bz.vy || 0, d: Math.hypot(bz.x - p.x, bz.y - p.y), z0: bz }; }
  }
  A.see = !!T; A.seen = T ? (A.seen || 0) + dt : Math.max(0, (A.seen || 0) - dt * 2);
  if (T) { aiPickGun(p, A, T.d); aiShoot(p, A, T, dt); } else if ((A.idleW = (A.idleW || 0) - dt) <= 0) { A.idleW = 2; aiPickGun(p, A, 14); }
  if (!duel) A.th = aiThreat(p, 8);
  aiHeal(p, A, T); if (!duel) aiShop(p, A);
  if (!duel && A.th && A.th.n >= 4 && !p.ride) aiNade(p, A, A.th.cx, A.th.cy, (p.z || 0) + 0.3, Math.hypot(A.th.cx - p.x, A.th.cy - p.y)); /* (round 83) a grenade into the crowd */
  if (!T && A.mem && W.t - A.mem.t < 3 && duel) { const d = Math.hypot(A.mem.x - p.x, A.mem.y - p.y); aiNade(p, A, A.mem.x, A.mem.y, (p.z || 0) + 0.5, d); }
  // 机甲: with a core, a fight is worth it
  if (duel && T && T.d < 26 && p.ride && !inMech(p) && !p.mtr && duelCore(p) && MECHS[p.veh] && W.t > (A.xfT || 0)) { A.xfT = W.t + 6; doAct(p, 'xform'); }
  // where to go
  const Z = duel ? vsZone() : null, outZ = Z && W.t >= (O.go || 0) && Math.hypot(p.x - Z.x, p.y - Z.y) > Z.r * 0.85 && (W.t > O.zone.t0 - 30);
  /* (round 86) a trap cracking open under it: a moment's start (its reaction time), then it runs out through the nearest gap */
  { const Q = !duel && (W.tq || []).find(q => q.p === p.i); if (Q) { const C = VS.zk.day.trap; I.use = 0; A.spot = null; A.path = null;
      if (W.t - (Q.tE - C.warn) < K.react) { I.mx = I.my = 0; return; }
      const a0 = Math.atan2(p.y - Q.y, p.x - Q.x); let ga = 0, bd = 9; for (const s of Q.gaps) { const a = s / 8 * Math.PI * 2, dd = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))); if (dd < bd) { bd = dd; ga = a; } }
      const tx = Q.x + Math.cos(ga) * (C.R + C.band + 1), ty = Q.y + Math.sin(ga) * (C.R + C.band + 1), dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1; I.mx = dx / d; I.my = dy / d; return; } }
  let goal = null;
  if (outZ) goal = { x: Z.x, y: Z.y, k: 'zone', near: Math.max(4, Z.r * 0.5) };
  if (!duel) {
    const k = zkKing(), kd = k ? Math.hypot(k.x - p.x, k.y - p.y) : 1e9, kp = W.p[W.kp];
    if (k && !k.hidden && (kd < (p.hp < p.maxHp * 0.5 ? 14 : 9) || (kp && kp.kChg && kd < 20)) /* (round 83) 20 / 14 → 14 / 9: it stands off and shoots before it runs */ && !(A.flee && W.t < A.flee.t - 2)) { /* it can't out-fight the king up close: run (on a bike if it can), shoot from range */ const cx = W.phase === 'night' ? W.radio.x - k.x : p.x - k.x, cy = W.phase === 'night' ? W.radio.y - k.y : p.y - k.y, ax = (p.x - k.x) / (kd || 1) + cx / (Math.hypot(cx, cy) || 1) * 0.5, ay = (p.y - k.y) / (kd || 1) + cy / (Math.hypot(cx, cy) || 1) * 0.5, d = Math.hypot(ax, ay) || 1; A.flee = { x: clamp(p.x + ax / d * 20, 3, MW - 4), y: clamp(p.y + ay / d * 20, 3, MH - 4), t: W.t + 3.5 }; }
    if (A.flee && W.t < A.flee.t && kd < 30) goal = { x: A.flee.x, y: A.flee.y, k: 'flee' + Math.round(A.flee.t), near: 3, far: true };
    /* (round 83) a crowd: it can't stand and fight a swarm, so it runs (on a vehicle if it has one, shooting back), then searches again somewhere quieter */
    const th = A.th, swarm = th.n >= 4 || (th.n >= 2 && (th.nd < 2.2 || p.hp < p.maxHp * 0.45));
    const night = W.phase === 'night', dE = A.esc ? Math.hypot(A.esc.x - p.x, A.esc.y - p.y) : 0;
    if (A.esc && night && dE < 8 && th.n12 >= 2) A.esc = null; /* at night it keeps moving: a new way out before the old one is reached */
    { const pw = !night && (O.pend || []).find(w => Math.hypot(w.x - p.x, w.y - p.y) < 13); if (pw && !(A.esc && A.esc.w === pw.t)) { const e = aiEscPt(p, { cx: pw.x, cy: pw.y, n: 6, nd: 3, n12: 4 }); A.esc = { x: e.x, y: e.y, t: W.t + 6, id: (A.escN = (A.escN || 0) + 1), w: pw.t }; A.spot = null; I.use = 0; } } /* (round 89) a purple ring on the ground near it (a wave about to climb out): it leaves before they're up */
    if (swarm && !(A.esc && W.t < A.esc.t)) { const e = aiEscPt(p, th); A.esc = { x: e.x, y: e.y, t: W.t + (night ? 4 : 8), id: (A.escN = (A.escN || 0) + 1) }; }
    if (A.esc && (W.t >= A.esc.t || (dE < 5 && th.n < 2))) A.esc = null;
    if (A.esc && p.aiHold && p.hp > p.maxHp * 0.5) A.esc = null; /* (round 89) holding a spot: it stands its ground while it can */
    if (!goal && A.esc) goal = { x: A.esc.x, y: A.esc.y, k: 'esc' + A.esc.id, near: 4, far: true, pref: 2 }; /* (round 89) the motorbike day and night: in the armoured car the night squads caught and ate it (dogs grab a vehicle) */
    if (!goal && !night && W.clock < 50 && Math.hypot(W.radio.x + 0.5 - p.x, W.radio.y + 0.5 - p.y) > 6) goal = { x: W.radio.x + 0.5, y: W.radio.y + 0.5, k: 'dusk', near: 5, far: true, pref: ownsVeh(p, 4) ? 4 : 2 }; /* dusk: back to the camp to restock and set turrets before dark */
    if (!goal && !night && W.clock < 50) { aiFortify(p, A); }
  }
  // the fight itself: keep the gun's distance, sidestep
  if (T && !goal && !(T.z0 && T.d > 7)) { /* (round 83) a lone zombie still far off doesn't stop the search: it shoots as it goes */
    const low = p.hp < p.maxHp * 0.35 && p.meds > 0, press = T.q && T.q.hp < T.q.maxHp * 0.4, keep = (T.king ? Math.max(10, AI_KEEP[p.wpn] || 10) : T.q ? AI_KEEP[p.wpn] || 10 : 5) * (low ? 2 : press ? 0.6 : 1), ux = (T.x - p.x) / (T.d || 1), uy = (T.y - p.y) / (T.d || 1);
    aiRide(p, A, false, true);
    if ((A.stT = (A.stT || 0) - dt) <= 0) { A.stT = 0.9 + AIR() * 1.4; A.str = AIR() < 0.5 ? -1 : 1; }
    const sx = -uy * A.str, sy = ux * A.str;
    if (T.d > keep + 3) aiStep(p, ux * 0.85 + sx * 0.4, uy * 0.85 + sy * 0.4);
    else if (T.d < keep - 2) { if (!aiStep(p, -ux * 0.85 + sx * 0.4, -uy * 0.85 + sy * 0.4)) A.str = -A.str; }
    else if (!aiStep(p, sx, sy)) A.str = -A.str;
    I.use = 0; A.path = null; return;
  }
  const hunt = duel && (W.t - (O.go || 0) > 100 || duelGs(p) >= 8);
  if (duel && hunt && (!A.mem || W.t - A.mem.t > 30)) { const q = duelFoe(p); if (q && !q.dead) { const fz = Math.max(10, 45 - (W.t - (O.go || 0)) / 60 * 8); A.mem = { x: clamp(q.x + (AIR() - 0.5) * 2 * fz, 3, MW - 4), y: clamp(q.y + (AIR() - 0.5) * 2 * fz, 3, MH - 4), L: null, t: W.t - 14, hunch: 1 }; } } /* after the first search it goes looking: a rough idea where you are, sharper as the match goes on */
  if (!goal && duel) {
    const dr = (O.drops || []).filter(q => !q.got).map(q => ({ q, d: Math.hypot(q.x + 0.5 - p.x, q.y + 0.5 - p.y) })).filter(o => o.d < (o.q.die ? 40 : 90) && !A.bad.has(o.q.ci)).sort((a, b) => a.d - b.d)[0];
    if (dr) goal = { x: dr.q.x + 0.5, y: dr.q.y + 0.5, L: dr.q.L, k: 'drop' + dr.q.ci, near: 1.05, use: dr.q.ci };
    else if (A.mem && W.t - A.mem.t < (hunt ? 32 : 15) && (p.hp > p.maxHp * 0.5 || !p.meds)) { const ns = A.mem.hunch && Math.hypot(A.mem.x - p.x, A.mem.y - p.y) < 14 ? aiSpot(p, A, 8) : null; if (ns) A.spot = ns; else goal = { x: A.mem.x, y: A.mem.y, L: A.mem.L, k: 'hunt' + Math.round(A.mem.t), near: 2 }; }
  }
  if (!goal && !duel && p.aiHold) { const H = p.aiHold, d = Math.hypot(H.x - p.x, H.y - p.y); if (d > H.r) goal = { x: H.x, y: H.y, L: H.L, k: 'hold', near: H.r * 0.5 }; else { I.mx = I.my = 0; I.use = 0; return; } } /* (round 89) hold an objective (the mode tests; an AI teammate later) */
  if (!goal && !duel && W.phase === 'night') { const d = Math.hypot(W.radio.x + 0.5 - p.x, W.radio.y + 0.5 - p.y); if (d > 7) goal = { x: W.radio.x + 0.5, y: W.radio.y + 0.5, k: 'camp', near: 4 }; else { I.mx = I.my = 0; I.use = 0; aiFortify(p, A); return; } }
  if (!goal) { // search
    if (!A.spot || W.t > (A.spT || 0)) { A.spT = W.t + 8; const ns = duel ? aiSpot(p, A, hunt ? 10 : 26) || (hunt ? null : aiSpot(p, A, 48)) : aiSpot(p, A, 26, W.radio.x, W.radio.y, 75) || aiSpot(p, A, 50, W.radio.x, W.radio.y, 75); if (ns && (!A.spot || ns.i !== A.spot.i)) { A.spot = ns; A.useT = 0; } }
    if (A.spot) { const far = Math.hypot(A.spot.x - p.x, A.spot.y - p.y) > (duel ? 30 : 18); aiRide(p, A, far, false, duel ? 0 : 3); aiLoot(p, A, A.spot, dt); return; } /* (round 83) the survivor rides the 货运三轮 between searches */
  }
  if (!goal && duel) { // nothing near: towards the middle of the ring; after a long quiet spell it "hears" roughly where you are
    const q = duelFoe(p); if (q && !q.dead && W.t - (A.mem ? A.mem.t : -99) > 75) A.mem = { x: clamp(q.x + (AIR() - 0.5) * 50, 3, MW - 4), y: clamp(q.y + (AIR() - 0.5) * 50, 3, MH - 4), L: null, t: W.t - 3 };
    goal = A.mem && W.t - A.mem.t < 20 ? { x: A.mem.x, y: A.mem.y, k: 'hunch' + Math.round(A.mem.t), near: 3 } : { x: Z.x, y: Z.y, k: 'mid', near: Math.max(5, Z.r * 0.3) };
  }
  if (!goal) goal = { x: W.radio.x + 0.5, y: W.radio.y + 0.5, k: 'camp', near: 5 };
  I.use = 0;
  const gd = Math.hypot(goal.x - p.x, goal.y - p.y);
  aiRide(p, A, gd > 26 || goal.far, false, goal.pref);
  if (goal.use != null) { if (gd < 1.3) { I.mx = I.my = 0; I.use = 1; A.useT = (A.useT || 0) + dt; if (A.useT > 5) { A.bad.add(goal.use); A.useT = 0; } return; } A.useT = 0; }
  if (aiGo(p, A, goal.x, goal.y, goal.L, goal.k, goal.near, dt) && goal.k.startsWith('hunt')) A.mem = null;
  if (A.fail > 3) { A.fail = 0; if (goal.use != null) A.bad.add(goal.use); if (goal.k.startsWith('hunt') || goal.k.startsWith('hunch')) A.mem = null; }
}

// (the computer survivor can't plan walls) at the camp at night: a turret on a free spot round it, if it has the blueprint and the materials
const AI_TUR = [59, 52, 57, 58];
function aiFortify(p, A) {
  if (W.t < (A.ftT || 0)) return; A.ftT = W.t + 3;
  if (W.blk.length && (A.tur || 0) >= 2 + W.night) return;
  for (const id of AI_TUR) { if (!B[id] || !affordable(W.res, B[id].cost)) continue;
    for (let k = 0; k < 12; k++) { const a = AIR() * Math.PI * 2, r = 2 + AIR() * 3, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r), L = p.L; if (!inMap(x, y) || W.blk[ci(x, y, L)] || !standable(x, y, L, 'p') || Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) < 1.5 || canPlace(x, y, L, id, 0)) continue;
      doBuild(p, x, y, L, id, 0); if (B[W.blk[ci(x, y, L)]] && B[W.blk[ci(x, y, L)]].turret) { A.tur = (A.tur || 0) + 1; return; } break; } }
}

/* ---------- the computer king ---------- */
function aiZk(p, n, pt) { /* the king's skill n (what zkSkill does on a player's screen) */
  const S = VS.zk.sk[n]; if (p.kChg || p.kDig) return false;
  if (pt) p.aimPt = { x: pt.x, y: pt.y, z: pt.z || 0 };
  if (n === 0 || n === 1) { const R = n === 1 ? S.R : VS.zk.aimR, dx = pt.x - p.x, dy = pt.y - p.y, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; zkAct(p, { s: n, x: r2(p.x + dx * k), y: r2(p.y + dy * k) }); }
  else if (n === 2) zkAct(p, { s: 2, a: r2(Math.atan2(pt.y - p.y, pt.x - p.x)) });
  else if (n === 3) { const a = Math.atan2(pt.y - p.y, pt.x - p.x); p.kChg = { t: 0, T: S.T, a }; p.aim = a; zkAct(p, { s: 3, a: r2(a) }); }
  else if (n === 4) { const s = kingDigSpot(p); if (!s) return false; p.kDig = { t: 0, T: S.T, x: s[0], y: s[1], L: s[2] }; zkAct(p, { s: 4, x: r2(s[0]), y: r2(s[1]), l: s[2] }); }
  else if (n >= 8) zkAct(p, { s: n, x: r2(pt.x), y: r2(pt.y) }); /* (round 90e) no distance limit */ /* (round 88) a night squad */
  else zkAct(p, { s: n });
  return true;
}
// (round 79) the computer king by day: the soul hangs ~14 behind the survivor, drops waves near it, traps the things just ahead of it, rides a zombie in, surfaces on a weak survivor
function aiKingDay(p, A, dt, s) { const O = W.obj, I = p.inp, K = aiK(), D = VS.zk.day; if (s.dead) return; A.dT = (A.dT || 0) - dt; const think = A.dT <= 0; if (think) A.dT = K.think * 2;
  if (O.pos) { const m = W.zs.find(q => q.id === O.pos && q.hp > 0); if (!m) return; const dx = s.x - m.x, dy = s.y - m.y, d = Math.hypot(dx, dy) || 1; I.mx = dx / d; I.my = dy / d; p.aim = Math.atan2(dy, dx); p.aimPt = { x: s.x, y: s.y, z: s.z || 0 }; I.fire = d < 1.8 ? 1 : 0;
    if (d < 9 && !(O.posSkT > W.t) && AIR() < dt * 2 * K.sk) zkAct(p, { s: 'dsk', x: s.x, y: s.y, a: Math.atan2(dy, dx) }); if ((A.posT || 0) < W.t - 25) zkAct(p, { s: 'dout' }); }
  else { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1, want = 14; if (Math.abs(d - want) > 3) { const g = d > want ? 1 : -1; I.mx = dx / d * g; I.my = dy / d * g; } p.aim = Math.atan2(dy, dx); }
  if (!think || W.t < (A.dayGo || 0)) return; if (W.night === 0 && W.t < 60) return; /* the first morning: a minute's grace */
  const use = AIR() < K.sk;
  if (use && (O.dS || 0) < zkDayN('sum') && W.t - (A.sumT || -99) > 35) { const a = AIR() * 6.283, r = D.sum.minD + 2 + AIR() * 4, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, L = inMap(Math.floor(x), Math.floor(y)) ? gAt(Math.floor(x), Math.floor(y)) : -1; if (L >= 0 && standable(Math.floor(x), Math.floor(y), L, 'z')) { A.sumT = W.t; zkAct(p, { s: 'dsum', x, y }); return; } }
  if (use && (O.trC | 0) > 0 && (O.traps || []).length < D.trap.live && W.t - (A.trT || -99) > 20) { const vx = s.vx || 0, vy = s.vy || 0, ax = s.x + vx * 2, ay = s.y + vy * 2; let best = -1, bd = 1e9; const x0 = Math.floor(ax), y0 = Math.floor(ay);
    for (let y = y0 - 16; y <= y0 + 16; y++) for (let x = x0 - 16; x <= x0 + 16; x++) { if (!inMap(x, y)) continue; const L = gAt(x, y); for (const l of [L, L + 1]) { if (l >= ML) continue; const i = ci(x, y, l), b = W.blk[i]; if (!b || !B[b].spot || W.srch.has(i) || (O.traps || []).some(t => t.i === i)) continue; const d = Math.hypot(x + 0.5 - ax, y + 0.5 - ay) + (Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y) < 3 ? 8 : 0); if (d < bd) { bd = d; best = i; } } }
    if (best >= 0) { A.trT = W.t; zkAct(p, { s: 'dtrap', i: best }); return; } }
  if (use && !O.pos && !zkDay0() && !(O.posCd > W.t) && W.t - (A.posT || -99) > 30) { let best = null, bd = 24; for (const q of W.zs) { if (q.hp <= 0 || !q.kmin || q.guard || q.hound) continue; const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; best = q; } } if (best) { A.posT = W.t; zkAct(p, { s: 'dpos', id: best.id }); return; } }
  if (!zkDay0() && (O.dSu || 0) < zkDayN('surf') && s.hp < s.maxHp * 0.5 && Math.hypot(s.x - p.x, s.y - p.y) < 18 && AIR() < K.sk * 0.5) zkAct(p, { s: 'dsurf' }); }
function aiKing(p, A, dt) {
  const z = zkKing(), I = p.inp, K = aiK(), O = W.obj; I.mx = I.my = 0; I.fire = 0; if (!z || p.kDig) return;
  const night = W.phase === 'night', s = W.p.find(q => !q.zk && !q.gone); if (!s) return;
  if (!night && zkLat()) { aiKingDay(p, A, dt, s); return; } /* (round 79) under the ground by day */
  const d = Math.hypot(s.x - z.x, s.y - z.y), sees = !s.dead && d < (night ? VS.zk.visNight : VS.zk.visDay) && los(z.x, z.y, z.z + 2, s.x, s.y, aiZ(s) + 1);
  if (sees) A.mem = { x: s.x, y: s.y, L: s.L, t: W.t, ex: 1 }; else { const lk = O.lk && O.lk[s.i]; if (lk && (!A.mem || lk[2] > A.mem.t)) A.mem = { x: lk[0], y: lk[1], L: null, t: lk[2], ex: 1 }; } { const ns = O.ns && O.ns[s.i]; if (!sees && ns && (!A.mem || ns[2] > A.mem.t)) A.mem = { x: ns[0], y: ns[1], L: null, t: ns[2], cx: ns[0], cy: ns[1] }; } /* (round 77) by day it only hears a rough ping */
  A.seen = sees ? (A.seen || 0) + dt : 0;
  if (O.downs !== A.dn) { if (A.dn != null) { const a = AIR() * Math.PI * 2; A.away = { x: clamp(W.radio.x + Math.cos(a) * 40, 4, MW - 5), y: clamp(W.radio.y + Math.sin(a) * 40, 4, MH - 5), t: W.t + (night ? 12 : 25) }; } A.dn = O.downs; } /* after a knock-down it backs off: no waiting at the camp */
  if (A.away && W.t < A.away.t) { aiGo(p, A, A.away.x, A.away.y, null, 'away' + Math.round(A.away.t), 4, dt); if (Math.hypot(I.mx, I.my) > 0.1) p.aim = Math.atan2(I.my, I.mx); return; }
  if (!night && z.hp < z.max * 0.5 && !sees) A.flee = W.t + 6; else if (night) A.flee = 0;
  if (W.night === 0 && !night && W.t < 90 && !sees) { aiGo(p, A, z.x + Math.cos(W.t * 0.2) * 6, z.y + Math.sin(W.t * 0.2) * 6, null, 'wake' + Math.floor(W.t / 5), 1.5, dt); return; } /* the first morning: it wakes up slowly */
  aiKingSkills(p, A, z, s, d, sees, night);
  if (p.kChg) return; /* no steering: the charge homes on its own */
  aiKingForm(p, A, s, d, sees, night); const f = O.kf | 0;
  if (sees && A.seen > K.react) { /* (round 72) this form's attack: claws (+ 尸气刃) / bites / fangs up close, the tongue at range, the dive from the air */
    const a = Math.atan2(s.y - z.y, s.x - z.x) + (AIR() - 0.5) * K.err, rng = f === 0 ? Math.max((night ? VS.zk.blade.RN : VS.zk.blade.R) - 0.5, W.t >= (O.lsC || 0) ? zkReach(0, O, s) : 0) : f === 1 ? (night && W.t >= (O.lsC || 0) ? zkReach(1, O, s) : VS.zk.bite.reach + 0.6) /* (round 88) 扑咬 */ : f === 2 ? (W.t >= (O.lsC || 0) ? zkReach(2, O, s) : VS.zk.fang.reach + 0.4) /* (round 75) 跃斩 12 / 窜咬 6 */ : f === 3 ? VS.zk.sk[2].R - 2 : zkReach(4, O, s) + 1; /* (round 90) the chase tiers */
    if (d < rng && !(f === 3 && !night && s.hp > s.maxHp * 0.5)) { const lead = f === 0 ? VS.zk.leap.crouch + VS.zk.leap.T : f === 1 ? VS.zk.pounce.crouch + VS.zk.pounce.T : f === 2 ? VS.zk.fang.crouch + VS.zk.fang.T : f === 4 ? VS.zk.dive.fall : 0, sk = 0.5 + AIR() * 0.6; /* (round 76) the pounces and the dive land where it aimed: aim where you'll be (not perfectly) */ p.aim = a; p.aimPt = { x: s.x + (s.vx || 0) * lead * sk, y: s.y + (s.vy || 0) * lead * sk, z: aiZ(s) }; I.fire = f !== 0 || d < VS.zk.claw.reach + 0.8 || W.t >= (O.bc || 0) || (d < zkReach(0, O, s) && W.t >= (O.lsC || 0)) ? 1 : 0; /* (round 74) 跃斩 */ } } /* by day it doesn't reel you in with the tongue until you're hurt */
  if (A.flee > W.t && !s.dead) { const ax = z.x - s.x, ay = z.y - s.y, dd = Math.hypot(ax, ay) || 1; aiStep(p, ax / dd, ay / dd); if (!I.fire) p.aim = Math.atan2(p.inp.my, p.inp.mx); return; }
  if (sees && d < 1.6) { if (!I.fire) p.aim = Math.atan2(s.y - z.y, s.x - z.x); return; }
  if (!night && sees && s.hp > s.maxHp * 0.5 && d < 9) { const ax = z.x - s.x, ay = z.y - s.y, dd = Math.hypot(ax, ay) || 1; aiStep(p, ax / dd, ay / dd); return; } /* by day: harass from blade range, close in once it's hurt */
  // the way there: the zombies' field to the survivor where it reaches, else a path; walls in the way get clawed down
  const F = W.ff.pw, cx = Math.floor(z.x), cy = Math.floor(z.y), here = F[ci(cx, cy, z.L)];
  if (!s.dead && here < Infinity && (sees || (A.mem && A.mem.ex && W.t - A.mem.t < 6))) { /* (round 77) a rough ping isn't enough to home in */
    let bx = -1, by = -1, bv = here; navNbrs(cx, cy, z.L, false, (nx, ny, nL) => { const v = F[ci(nx, ny, nL)]; if (v < bv) { bv = v; bx = nx; by = ny; } });
    if (bx >= 0) aiSteer(p, bx + 0.5 - z.x, by + 0.5 - z.y); else aiSteer(p, s.x - z.x, s.y - z.y);
  } else {
    if (A.mem && !A.mem.ex && A.mem.cx != null && Math.hypot(A.mem.x - z.x, A.mem.y - z.y) < 3) { const a = AIR() * 6.283, r = AIR() * VS.zk.ping.r; A.mem = Object.assign({}, A.mem, { x: clamp(A.mem.cx + Math.cos(a) * r, 4, MW - 5), y: clamp(A.mem.cy + Math.sin(a) * r, 4, MH - 5) }); } /* (round 77) got to the ping and nobody's there: sweep the circle */
    const tg = s.dead || !A.mem ? { x: W.radio.x + 0.5, y: W.radio.y + 0.5 } : A.mem;
    aiGo(p, A, tg.x, tg.y, null, s.dead || !A.mem ? 'camp' : 'mem' + Math.round(A.mem.t / 4) + '_' + Math.round(A.mem.x) + '_' + Math.round(A.mem.y), s.dead ? 9 : 2, dt);
  }
  if (!I.fire) { if (Math.hypot(I.mx, I.my) > 0.1) p.aim = Math.atan2(I.my, I.mx); if (p.bump >= 0 && W.blk[p.bump] && B[W.blk[p.bump]].brk) { p.aim = Math.atan2(cy_(p.bump) + 0.5 - z.y, cx_(p.bump) + 0.5 - z.x); I.fire = 1; } }
}
// (round 72) which form to be in: the giant to fight up close, the wolf to close distance, the frog to hook from range, the snake to creep up by day, the bat to cross walls
function aiKingForm(p, A, s, d, sees, night) {
  const O = W.obj, z = zkKing(); if (!z || (O.kfT || 0) > W.t || p.kChg || p.kDig || O.dg || W.t < (A.fmT || 0)) return; A.fmT = W.t + 0.6;
  const all = night || s.hp < s.maxHp * 0.5, tng = (O.kc || 0) <= 0; let f;
  if (s.dead) f = 1; else if (sees && d < 3.2) f = all ? 0 : 2; else if (sees && d < 18 && tng && (all || AIR() < 0.5)) f = 3; else if (!sees && !all && d < 30) f = 2; else if (d > 12) f = (A.stk || 0) > 2 ? 4 : 1; else f = all ? 0 : 3;
  if (f === (O.kf | 0)) return; O.kf = f; p.kf = f; O.kfT = W.t + VS.zk.formCd; zkFormFx(z, f); objChanged(); A.pT = 0;
}
function aiKingSkills(p, A, z, s, d, sees, night) {
  const K = aiK(), O = W.obj; if (W.t < (A.skT || 0) || s.dead) return; A.skT = W.t + 0.4 + (1 - K.sk) * 0.8;
  const rdy = n => !((O.ce[n] || 0) > W.t), hurt = W.t - (O.hitT || -99) < 1.2, near = W.zs.filter(o => o !== z && o.hp > 0 && Math.hypot(o.x - z.x, o.y - z.y) < VS.zk.sk[7].R).length, fresh = A.mem && W.t - A.mem.t < 3;
  if (AIR() > K.sk * (night ? 1 : 0.5)) return; /* by day it uses half as many skills */
  if (rdy(6) && hurt && z.hp < z.max * 0.6) { aiZk(p, 6); return; }
  const all = night || s.hp < s.maxHp * 0.5; /* by day it harasses: no hook, charge, burrow or frenzy until the survivor is hurt */
  if (night && !VS.zk.sqOff) { const n2 = zkRmbSk(O.kf | 0); if (n2 >= 8 && rdy(n2) && (sees || fresh)) { const ux = s.x - z.x, uy = s.y - z.y, ul = Math.hypot(ux, uy) || 1, bk = n2 === 11 ? 0 : 6; aiZk(p, n2, { x: s.x + (s.vx || 0) * 0.5 + ux / ul * bk, y: s.y + (s.vy || 0) * 0.5 + uy / ul * bk }); return; } /* (round 90e) any distance, behind them: a pincer */ } /* (round 88) this form's squad */
  const sq = night && !VS.zk.sqOff; /* at night the old right-button skills are squads */
  if (rdy(0) && d < (all ? VS.zk.aimR + 6 : VS.zk.aimR) && (sees || fresh)) { aiZk(p, 0, { x: s.x, y: s.y }); return; }
  if (!sq && rdy(7) && near >= 4 && d < 24 && all) { aiZk(p, 7); return; }
  if (sees && A.seen > K.react) {
    if (!all) { if (rdy(1) && d < VS.zk.sk[1].R) aiZk(p, 1, { x: s.x + (s.vx || 0) * 0.6, y: s.y + (s.vy || 0) * 0.6 }); return; }
    if (rdy(2) && d > 4 && d < VS.zk.sk[2].R - 2 && !airborne(s)) { aiZk(p, 2, s); return; }
    if (!sq && rdy(3) && d > 5 && d < 24) { aiZk(p, 3, s); return; }
    if (!sq && rdy(1) && d < VS.zk.sk[1].R) { aiZk(p, 1, { x: s.x + (s.vx || 0) * 0.6, y: s.y + (s.vy || 0) * 0.6 }); return; }
  }
  if (rdy(5) && !sees && !(O.ck > W.t) && d > 18 && d < 55) { aiZk(p, 5); return; }
  if (!sq && rdy(4) && d > 45 && night) { p.aimPt = { x: s.x, y: s.y, z: 0 }; const sp = kingDigSpot(p); if (sp && Math.hypot(sp[0] - s.x, sp[1] - s.y) < d - 15) aiZk(p, 4); } /* only if it comes up much nearer */
}

// every sim step, before the players move
// (round 76) the computer survivor sees a pounce / dive marked on the ground under it (after its reaction time) and steers out of it, across the king's line
function aiDodgeTell(p, A) { const O = W.obj || {}, J = O.pj || O.dv, z = zkKing(); if (!J || !z || p.dead) { A.tellT = 0; A.dodgeS = 0; return; } const r = O.pj ? (O.pj.f === 2 ? VS.zk.fang.r : O.pj.f === 1 ? VS.zk.pounce.r : VS.zk.leap.r) : VS.zk.dive.r, tl = Math.max(0, (O.pj ? O.pj.t2 : J.t) - W.t), dx = p.x + (p.vx || 0) * tl - J.x, dy = p.y + (p.vy || 0) * tl - J.y, d = Math.hypot(dx, dy); /* where it'll be when it lands */
  if (d > r + 1.5) return; if (!A.tellT) A.tellT = W.t; if (W.t - A.tellT < aiK().react * 0.8) return;
  const ka = Math.atan2(p.y - z.y, p.x - z.x), side = (A.dodgeS = A.dodgeS || (AIR() < 0.5 ? -1 : 1)), ux = Math.cos(ka + side * 1.3), uy = Math.sin(ka + side * 1.3); p.inp.mx = ux; p.inp.my = uy; }
function aiTick(dt) {
  if (!aiOn() || W.over) return;
  for (const p of W.p) { if (!p.ai) continue; const A = p._ai || (p._ai = { bad: new Set(), mem: null, path: null }); if (p.i === W.ai) W.aiS = A;
    if (W.vs === 'zk' && p.zk) aiKing(p, A, dt); else { aiFighter(p, A, dt); if (W.vs === 'zk') aiDodgeTell(p, A); } } /* (tests can make both sides the computer) */
}
