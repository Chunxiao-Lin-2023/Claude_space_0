/* ================= (round 80) what a 强化 stage gives each ground zombie, and the rules all of them keep (host) =================
   - a slow only ever comes from the ground (typed zones in W.goo), never put on a person; zones don't stack, the strongest counts
   - a hold (root) is short, leaves 3 s of immunity after it, and only a few zombies at a time may hold at all (W.zs[].tok, a ring at the feet)
   - unarmoured bikes get knocked over (you come off), short-lived walls get in your way, poison / fire / bleeding tick a little
   - every kill heals a little, capped per 10 s so it never outruns being bitten */
const STG = {
  zone: [ // per kind: slow on foot / on wheels (1 = none), the damage it ticks (-1 none), colour
    { slow: 0.5, dot: -1, col: '#9a5cff', n: '粘液' },              // 0 the jelly's goo
    { slow: 0.7, dot: -1, col: '#5a6a2a', n: '黏液拖痕' },          // 1 a crawler's trail
    { slow: 0.7, dot: 0, col: '#c8f03a', n: '酸池' },               // 2 acid
    { slow: 1, dot: 0, col: '#6adf5a', n: '毒雾', gas: 1 },          // 3 a poison cloud
    { slow: 1, dot: 1, col: '#ff7a2a', n: '火', fire: 1 },           // 4 fire
    { slow: 0.55, dot: -1, col: '#6a4a2a', n: '抓地的手' },          // 5 (round 86) a burst trap's cracked ground, hands still clutching
  ],
  zoneCap: 30, trailCap: 16, dotZoneCap: 10,
  dot: { dps: [3, 4, 2], T: 3, cap: 6, tick: 0.5, kps: 1.5, name: ['中毒', '着火', '流血'], col: ['#8aff5a', '#ff9a3a', '#ff5a5a'] }, // kps: the 尸王's 尸毒, per stack
  cc: { imm: 3, maxT: 0.5, few: 4, fewR: 12, fewK: 1.5, tok: 2, tok2: 3, tokR: 25, keepR: 40 },
  off: { prot: 4, win: 3, need: { bike: 1, moto: 1, cargo: 2, armor: 3, tank: 3 }, needElse: 2 }, // light hits count 1, heavy ones (a brute's throw, a boulder, a stamp, a burst, coming up from under you) 2
  ls: { sm: 2, md: 4, lg: 8, xl: 12, win: 10, cap: 15, vs: 0.5 },
  mid: new Set(['spitter', 'bloater', 'screamer', 'armored', 'vult', 'archer', 'jelly']),
  on: new Set(['walker', 'crawler', 'runner', 'dog', 'climber', 'spitter', 'bloater', 'screamer', 'armored', 'brute', 'boss']),
  walker: { psn: 2, hug: { r: 1.25, tell: 0.6, cd: 7, T: 0.4, kb: 4, dmg: 8 }, gas: { r: 2.2, t: 4 } },
  crawler: { trail: { every: 0.45, r: 0.5, t: 6, near: 30 }, ankle: { r: 1.0, tell: 0.4, cd: 6, T: 0.4, kb: 2, dmg: 6 }, dig: { cd: 12, min: 4, max: 12, sink: 0.5, spd: 4, T: 4, rise: 0.5, dmg: 10, kb: 6, R: 1.4 } },
  runner: { spCd: 0.7, ram: { kb: 6, dmg: 8 }, taken: 0.8 },
  dog: { bleed: 3, howl: { r: 6, tell: 0.6, d: 6 } },
  climber: { climb: 0.5, bleed: 3, lunge3: { r: 5, cd: 3.5, dmg: 8 } },
  spitter: { pool: { r: 1.0, t: 4 }, line: { n: 3, gap: 1.3 }, vul: { k: 1.15, T: 4 } },
  bloater: { lobCd: 0.8, pool: { r: 0.8, t: 3 }, gas: { r: 2.5, t: 5 }, swell: { r: 7, min: 1.5, tell: 1, spd: 1.6, T: 3, hit: 1.3, fire: { r: 1.8, t: 4 }, cd: 10 } },
  screamer: { R: 1.33, haste: { mul: 1.2, T: 4 }, sonic: { tell: 0.7, r: 6, cos: 0.5, T: 0.4, kb: 5, cd: 8 } },
  armored: { front: 0.67, bash: 6, wall: { cd: 14, min: 4, max: 10, tell: 0.8, d: 1.7, n: 5, T: 10 } },
  brute: { chg: 1.3, grab: { r: 1.7, tell: 0.6, cd: 8, T: 0.3, throwV: 22, dmg: 18 }, ring: { R: 3.5, n: 20, T: 10 } },
  boss: { bdmg: 1.5, rock: { cd: 9, min: 4, max: 14, tell: 1, fly: 0.9, R: 1.6, dmg: 30, kb: 6, T: 10 }, stomp: { cd: 12, r: 4, tell: 0.8, kb: 7, dmg: 20, n: 4 } },
  wallT: 9,
  /* (round 80b) the flyers and the 能力者 */
  crow: { bleed: 2, strafe: 0.7, strafe0: 0.4, call: 2 },
  bat: { drain: 1.5, bleed: 3, split: 2 },
  vult: { pool: { r: 1.2, t: 4 }, fire: { r: 1.3, t: 3 }, gap: 1.6 },
  archer: { aim: 0.85, fire: 3, fan: 0.15, pin: 0.4, kb: 3 },
  jelly: { r: 1.3, blob: 0.5, lead2: 2.0, t2: 0.6 },
  garg: { ring: { R: 2.2, n: 14, T: 10 } },
  blinker: { bleed: 3, cd: 0.8 },
  caller: { wall: { cd: 10, n: 3, d: 1.6, T: 10 } },
  warden: { sh: 1.3, heal: 0.03, psn: 3 },
  shade: { bleed: 3, ck: 2.5, amb2: { t: 0.3, dmg: 14, r: 1.7 } },
  /* (round 81) a full armour set turns the knife key into its own close-in move (index = AS_SP / AS_FL / AS_MU) */
  amel: [
    { n: '蛛丝缠扑', cd: 3, r: 8, cone: 0.3, k: 1, hold: 1.5, pvp: 0.8, kSlow: 0.6, kT: 2 },
    { n: '瞬斩', cd: 2.5, r: 6, cone: 0.6, k: 1.2, inv: 0.25, refund: 0.5 },
    { n: '千臂乱击', cd: 4, r: 2.8, cos: 0.5, T: 0.8, n: 8, k: 0.35, kb: 1.5, slow: 0.5 },
  ],
};
const STK = { hug: 1, ankle: 1, grab: 2, sonic: 3, swell: 4, plant: 5, rock: 6, howl: 7, stomp: 7, dig: 0 }; // the wind-up pose a guest draws (3 bits)

/* ---------- ground zones ---------- */
function zoneAdd(x, y, z, k, r, t, tag) {
  const Q = W.goo = W.goo || []; Q.push({ x: r2(x), y: r2(y), z: r2(z), r: r2(r), t, k: k || 0, g: tag || 0 });
  const trim = (f, cap) => { let n = 0; for (let i = Q.length - 1; i >= 0; i--) if (f(Q[i]) && ++n > cap) Q.splice(i, 1); };
  if (tag === 'tr') trim(q => q.g === 'tr', STG.trailCap);
  if (STG.zone[k || 0].slow < 1) trim(q => STG.zone[q.k || 0].slow < 1, STG.zoneCap); else trim(q => STG.zone[q.k || 0].slow >= 1, STG.dotZoneCap);
}
/* the strongest slow under someone (1 = none); a guest works this out itself from the synced zones */
function zoneMul(p) {
  if (!W.goo || !W.goo.length || airborne(p) || inMech(p)) return 1; let m = 1;
  for (const q of W.goo) { const s = STG.zone[q.k || 0].slow; if (s < m && Math.abs(p.z - q.z) < 0.8 && Math.hypot(p.x - q.x, p.y - q.y) < q.r) m = s; }
  return m;
}
function zoneStep(dt) {
  if (!W.goo || !W.goo.length) return;
  for (const q of W.goo) { q.t -= dt; const Zn = STG.zone[q.k || 0];
    for (const p of W.p) { if (p.gone || p.dead || p.zk || airborne(p) || Math.abs(p.z - q.z) > (Zn.gas ? 1.6 : 0.8) || Math.hypot(p.x - q.x, p.y - q.y) > q.r) continue;
      if (inMech(p)) { if (!q.k) mechCC(p, 'slw', 0.4, 0.45, true); continue; } /* a mech: only the jelly's goo bogs it down */
      if (Zn.dot >= 0) dotAdd(p, Zn.dot, 1); } }
  W.goo = W.goo.filter(q => q.t > 0);
}

/* ---------- damage over time (host) ---------- */
function dotAdd(p, k, T) {
  if (!p || p.gone || p.dead || p.down || p.zk || inMech(p) || (p.invT || 0) > 0) return;
  p.dot = p.dot || [0, 0, 0]; const was = p.dot[k] > W.t; p.dot[k] = Math.max(p.dot[k], W.t + T);
  if (!was) emit({ k: 'pdot', p: p.i, d: p.dot.map(t => Math.max(0, r2(t - W.t))) });
}
function dotDps(p) { let s = 0; if (p.dot) for (let k = 0; k < 3; k++) if (p.dot[k] > W.t) s += STG.dot.dps[k]; if (p._psT > W.t) s += STG.dot.kps * (p._psN || 0); return Math.min(STG.dot.cap, s); }
function dotStep(dt) {
  for (const p of W.p) {
    if (!p.dot && !(p._psT > W.t) && !(p._dA > 0)) continue;
    if (p.dead || p.gone || p.down || inMech(p)) { if (p.dot) { p.dot = null; emit({ k: 'pdot', p: p.i, d: [0, 0, 0] }); } continue; }
    const dps = dotDps(p); if (!dps) { if (p.dot) { p.dot = null; emit({ k: 'pdot', p: p.i, d: [0, 0, 0] }); } if (p._dA > 0.05) hurtPlayer(p, p._dA, { dot: 1 }); /* what was still owed */ p._dA = 0; p._dTk = 0; continue; }
    p._dA = (p._dA || 0) + dps * dt * W.D.dmg; p._dTk = (p._dTk || 0) + dt;
    if (p._dTk >= STG.dot.tick) { p._dTk = 0; const a = p._dA; p._dA = 0; if (a > 0) hurtPlayer(p, a, { dot: 1 }); }
  }
}
function dotClear(p) { p._dA = 0; p._dTk = 0; if (p.dot) { p.dot = null; emit({ k: 'pdot', p: p.i, d: [0, 0, 0] }); } }

/* ---------- holds: short, then immune; only zombies holding a token may hold ---------- */
const stgCC = z => z.hp > 0 && !z.pv && z.ctl == null && (z.ev || 0) >= (z.k === 'screamer' || z.k === 'archer' ? 3 : 2) && (z.k === 'walker' || z.k === 'crawler' || z.k === 'screamer' || z.k === 'brute' || z.k === 'archer'); /* (round 80b) an archer III's pinning arrow */
function stgTok(dt) {
  W.tokT = (W.tokT || 0) - dt; if (W.tokT > 0) return; W.tokT = 0.5;
  const sv = W.p.filter(p => !p.gone && !p.dead && !p.zk), cap = sv.length > 1 ? STG.cc.tok2 : STG.cc.tok, dmin = z => { let d = 1e9; for (const p of sv) d = Math.min(d, Math.hypot(p.x - z.x, p.y - z.y)); return d; };
  let n = 0; for (const z of W.zs) if (z.tok) { if (stgCC(z) && dmin(z) < STG.cc.keepR) n++; else z.tok = 0; }
  if (n >= cap) return;
  const c = []; for (const z of W.zs) if (!z.tok && stgCC(z) && !z.sleep && !z.hidden) { const d = dmin(z); if (d < STG.cc.tokR) c.push([d, z]); }
  c.sort((a, b) => a[0] - b[0]); for (const [, z] of c) { if (n >= cap) break; z.tok = 1; n++; }
}
function ccTry(p, T, z) {
  if (!p || p.gone || p.dead || p.down || p.zk || (p.invT || 0) > 0) return false;
  if (inMech(p)) return mechCC(p, 'stg', T);
  if (p.ride || paxVeh(p)) return zOff(p); /* a hold on someone riding: a bike / motorbike tips over; armour shrugs it off */
  if (p.ccImm > W.t) return false;
  let n = 0; for (const o of W.zs) if (o.hp > 0 && o.pv == null && o.ctl == null && Math.hypot(o.x - p.x, o.y - p.y) < STG.cc.fewR) n++;
  T = Math.min(T, STG.cc.maxT) * (n <= STG.cc.few ? STG.cc.fewK : 1);
  p._grabT = Math.max(p._grabT || 0, W.t + T); p.ccImm = W.t + T + STG.cc.imm; p.vx = p.vy = 0; W.ccN = (W.ccN || 0) + 1;
  emit({ k: 'proot', p: p.i, t: r2(T), x: r2(p.x), y: r2(p.y), z: r2(p.z) }); return true;
}
/* knocked off a vehicle (or off the back seat): a bike / motorbike at once, the cargo trike by a heavy hit or two light ones within 3 s,
   the armoured car / tank by 3 points within 3 s (a heavy hit is 2); not again for 4 s after */
function zOff(p, why, pow) {
  if (!p || p.dead || p.gone || inMech(p)) return false;
  const pax = !p.ride && paxVeh(p), V = pax || (groundVeh(p) ? VEH[p.veh] : null); if (!V || p._offT > W.t - STG.off.prot) return false;
  const O = STG.off, need = O.need[V.k] || O.needElse; if (!(p._offW > W.t - O.win)) p._offP = 0; p._offW = W.t; p._offP = (p._offP || 0) + (pow || 1);
  if (p._offP < need) { emit({ k: 'deny', p: p.i, why: '车被丧尸掀得一晃（' + p._offP + ' / ' + need + '）' }); emit({ k: 'sfx', n: 'clank', x: p.x, y: p.y }); return false; }
  p._offP = 0; p._offT = W.t;
  if (pax) { p.pass = -1; emit({ k: 'deny', p: p.i, why: why || '被丧尸从后座拽了下来！' }); return true; } p.ride = false; p.pass = -1; for (const q of W.p) if (q.pass === p.i) q.pass = -1; W.offN = (W.offN || 0) + 1;
  emit({ k: 'deny', p: p.i, why: why || '被丧尸掀下了车！' }); emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y }); return true;
}

/* ---------- short-lived walls (people can't pass, zombies walk through, a few shots break them) ---------- */
function tWall(cells, id, T) {
  let n = 0; W.tw = W.tw || [];
  for (const [x, y, L] of cells) {
    if (!inMap(x, y) || L < 0 || L >= ML) continue; const i = ci(x, y, L);
    if (W.blk[i] || !support(x, y, L)) continue;
    if (W.p.some(p => !p.gone && !p.dead && Math.abs(p.z - L * FH) < 1.2 && Math.abs(p.x - x - 0.5) < (p.ride ? 1.3 : 0.95) && Math.abs(p.y - y - 0.5) < (p.ride ? 1.3 : 0.95))) continue;
    setCell(i, id, W.slab[i], null, 'zw'); W.tw.push({ i, id, t: T }); n++;
  }
  return n;
}
function twStep(dt) { if (!W.tw || !W.tw.length) return; for (const q of W.tw) { q.t -= dt; if (q.t <= 0 && W.blk[q.i] === q.id) setCell(q.i, 0, W.slab[q.i], null, 'zw'); } W.tw = W.tw.filter(q => q.t > 0 && W.blk[q.i] === q.id); }

/* ---------- a little health back for every kill ---------- */
function lsKill(z, p) {
  if (!p || p.i == null || !W.p[p.i] || p.zk || p.dead || p.down || p.gone || inMech(p) || z.ctl != null || z.pv != null) return;
  const T = ZT[z.k] || {}, L = STG.ls, vk = W.vs ? L.vs : 1;
  let h = (T.elite || T.boss || T.kaiju || z.k === 'boss' ? L.xl : z.k === 'brute' || z.k === 'garg' ? L.lg : STG.mid.has(z.k) ? L.md : L.sm) * vk;
  if (!(p.lsT > W.t - L.win)) { p.lsT = W.t; p.lsN = 0; }
  h = Math.min(h, L.cap * vk - p.lsN, (p.maxHp || BAL.pMaxHp) - p.hp); if (h <= 0.05) return;
  p.hp += h; p.lsN += h; W.lsN = (W.lsN || 0) + h;
  emit({ k: 'lsteal', p: p.i, d: Math.round(h * 10) / 10, x: r2(p.x), y: r2(p.y), z: r2(p.z) });
}

/* ---------- hooks from the zombie code ---------- */
function stgBite(z, p) { // a bite landed
  if (inMech(p)) return;
  if (z.k === 'walker') dotAdd(p, 0, STG.walker.psn);
  else if (z.k === 'dog') { dotAdd(p, 2, STG.dog.bleed); if (z.ev >= 2) zOff(p, '尸犬把你从车上拖了下来！'); }
}
function stgLunge(z, p) { // a pounce landed
  if (inMech(p) || !z.ev) return;
  if (z.k === 'climber' && z.ev >= 2) { dotAdd(p, 2, STG.climber.bleed); zOff(p, '攀爬者扑下了你！'); }
  else if (z.k === 'armored' && z.ev >= 2) { knock(p, Math.cos(z.face) * STG.armored.bash, Math.sin(z.face) * STG.armored.bash); zOff(p, '防暴尸一盾把你撞下了车！'); }
  else if (z.k === 'dog' && z.ev >= 2) zOff(p, '尸犬把你从车上拖了下来！');
}
function stgDie(z) { // walker III and bloater II leave a poison cloud; bat III splits
  if (z.k === 'bat') stgFlyDie(z);
  if (z.k === 'walker' && z.ev >= 3) { const C = STG.walker.gas; zoneAdd(z.x, z.y, z.z, 3, C.r, C.t); emit({ k: 'sgas', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: C.r }); }
  else if (z.k === 'bloater' && z.ev >= 2) { const C = STG.bloater.gas; zoneAdd(z.x, z.y, z.z, 3, C.r, C.t); emit({ k: 'sgas', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: C.r }); }
}
const zArm = z => ZT[z.k].armor * (z.k === 'armored' && z.ev ? STG.armored.front : 1); // riot gear: a staged one shrugs off more from the front
const stgLg = (z, Z) => z.k === 'climber' && (z.ev || 0) >= 3 ? STG.climber.lunge3 : Z.lunge;
function stgTell(z, s, o) { emit(Object.assign({ k: 'ktell', s, c: '#ff4a2a' }, o)); } // a red warning on the ground (the king's own tells)

/* ---------- the skills, each a short state machine; true = it moves the zombie this frame ---------- */
const STGF = {
  hug(z, S) { // walker II / crawler II: arms up, then a hold (a token) or a shove; a rider comes off
    const p = W.p[S.p]; z.moving = false; if (p) z.face = Math.atan2(p.y - z.y, p.x - z.x);
    if (S.t < S.C.tell) return true; S.done = 1;
    if (!p || !standingP(p) || Math.abs(p.z - z.z) > 1 || Math.hypot(p.x - z.x, p.y - z.y) > S.C.r + p.r + z.r) return true; /* stepped away: missed */
    const d = Math.hypot(p.x - z.x, p.y - z.y) || 1, ux = (p.x - z.x) / d, uy = (p.y - z.y) / d; z.atk = 0.3;
    hurtPlayer(p, S.C.dmg * W.D.dmg, z);
    if (!(z.tok && ccTry(p, S.C.T, z))) { knock(p, ux * S.C.kb, uy * S.C.kb); zOff(p); }
    return true;
  },
  dig(z, S, dt) { // crawler III: down, along under the ground at you, up under your feet
    const C = STG.crawler.dig, p = W.p[S.p];
    if (S.ph === 0) { z.moving = false; if (S.t < C.sink) return true; S.ph = 1; S.t = 0; z.hidden = 1; z.bur = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); return true; }
    if (S.ph === 1) {
      if (p && standingP(p) && p.L === z.L) { S.tx = p.x; S.ty = p.y; }
      const dx = S.tx - z.x, dy = S.ty - z.y, d = Math.hypot(dx, dy), st = Math.min(d, C.spd * dt);
      if (d > 0.01) { const nx = z.x + dx / d * st, ny = z.y + dy / d * st; if (standable(Math.floor(nx), Math.floor(ny), z.L, 'z')) { z.x = nx; z.y = ny; } else S.t = C.T + 1; z.face = Math.atan2(dy, dx); }
      z.z = surfZ(z.x, z.y, z.L); z.moving = true;
      if (d < 0.9 || S.t > C.T) { S.ph = 2; S.t = 0; stgTell(z, 'disc', { x: r2(z.x), y: r2(z.y), z: r2(z.z), r: C.R, t: C.rise, c: '#c8803a' }); }
      return true;
    }
    z.moving = false; if (S.t < C.rise) return true;
    z.hidden = 0; z.bur = 0; S.done = 1; z.scd2 = C.cd; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 });
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.4; zoneAdd(z.x + Math.cos(a) * 0.8, z.y + Math.sin(a) * 0.8, z.z, 1, 0.5, 5); }
    for (const q of W.p) { if (!standingP(q) || q.zk || Math.abs(q.z - z.z) > 1.2) continue; const dx = q.x - z.x, dy = q.y - z.y, d = Math.hypot(dx, dy); if (d < C.R) { hurtPlayer(q, C.dmg * W.D.dmg, z); knock(q, dx / (d || 1) * C.kb, dy / (d || 1) * C.kb); zOff(q, '爬行尸从你脚下钻了出来！', 2); } }
    return true;
  },
  howl(z, S) { // dog III: calls two more round your sides, once
    z.moving = false; if (S.t < STG.dog.howl.tell) return true; S.done = 1; z.howled = 1;
    const p = W.p[S.p]; if (!p) return true; const a0 = Math.atan2(p.y - z.y, p.x - z.x), D = STG.dog.howl.d;
    for (const sg of [-1, 1]) { const a = a0 + sg * Math.PI / 2, m = zAround('dog', p.x + Math.cos(a) * D, p.y + Math.sin(a) * D, 0, 1.6); if (m) { m.evB = 1; zEvSet(m, 1); m.howled = 1; m.rage = 20; if (z.kmin) m.kmin = 1; } }
    emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); return true;
  },
  swell(z, S, dt) { // bloater III: swells and flashes, then rushes you and bursts
    const C = STG.bloater.swell, p = W.p[S.p];
    if (S.ph === 0) { z.moving = false; if (p) z.face = Math.atan2(p.y - z.y, p.x - z.x); if (S.t < C.tell) return true; S.ph = 1; S.t = 0; }
    if (p && standingP(p)) { S.tx = p.x; S.ty = p.y; }
    const dx = S.tx - z.x, dy = S.ty - z.y, d = Math.hypot(dx, dy);
    if (d > 0.05) { moveEnt(z, dx / d * z.spd * C.spd * dt, dy / d * z.spd * C.spd * dt, 'z', false); z.face = Math.atan2(dy, dx); z.moving = true; } z.z = surfZ(z.x, z.y, z.L);
    if (d < C.hit || S.t > C.T) { S.done = 1; stgBurst(z); }
    return true;
  },
  sonic(z, S) { // screamer III: the throat swells (a pink fan on the ground), then a blast: a hold with a token, a shove without
    const C = STG.screamer.sonic; z.moving = false; z.face = S.a; z.scr = 0.6; if (S.t < C.tell) return true; S.done = 1; z.scd2 = C.cd; z.rgCD = Math.max(z.rgCD || 0, 3);
    for (const q of W.p) { if (!standingP(q) || q.zk || Math.abs(q.z - z.z) > 1.2) continue; const dx = q.x - z.x, dy = q.y - z.y, d = Math.hypot(dx, dy);
      if (d < C.r && Math.cos(angDiff(Math.atan2(dy, dx), S.a)) > C.cos) { hurtPlayer(q, ZT.screamer.sonic.dmg * W.D.dmg, z); if (!(z.tok && ccTry(q, C.T, z))) { knock(q, dx / (d || 1) * C.kb, dy / (d || 1) * C.kb); zOff(q, '尖叫者的音爆把你震下了车！'); } } }
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); return true;
  },
  plant(z, S) { // armored III: drives its shield into the ground: a 3-cell wall across where you are going
    z.moving = false; if (S.t < STG.armored.wall.tell) return true; S.done = 1; z.scd2 = STG.armored.wall.cd;
    if (tWall(S.cells, 61, STG.armored.wall.T)) { emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y }); const c = S.cells[(S.cells.length / 2) | 0]; stgEscape(c[0] + 0.5, c[1] + 0.5, c[2], 4); } return true;
  },
  grab(z, S) { // brute II (a token): arms out wide, then picks you up and throws you ~4 cells
    const C = STG.brute.grab, p = W.p[S.p]; z.moving = false; if (p && S.t < C.tell) z.face = Math.atan2(p.y - z.y, p.x - z.x);
    if (S.t < C.tell) return true; S.done = 1; z.slamCD = Math.max(z.slamCD || 0, 2); z.atk = 0.3;
    if (!p || !standingP(p) || Math.abs(p.z - z.z) > 1 || Math.hypot(p.x - z.x, p.y - z.y) > C.r + p.r + z.r) return true;
    const d = Math.hypot(p.x - z.x, p.y - z.y) || 1, ux = (p.x - z.x) / d, uy = (p.y - z.y) / d;
    hurtPlayer(p, C.dmg * W.D.dmg, z); emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y });
    if (inMech(p)) { mechCC(p, 'stg', 0.6); knock(p, ux * 6, uy * 6); return true; }
    zOff(p, '重锤把你从车上拎了起来！', 2); if (!p.ride) { if (z.tok) ccTry(p, C.T, z); knock(p, ux * C.throwV, uy * C.throwV); } else knock(p, ux * 6, uy * 6);
    return true;
  },
  rock(z, S) { // boss II: lifts a boulder, throws it at a marked ring; it leaves a lump of rubble
    const C = STG.boss.rock; z.moving = false;
    if (S.ph === 0) { z.face = Math.atan2(S.y - z.y, S.x - z.x); if (S.t < C.tell) return true; S.ph = 1; S.t = 0; emit({ k: 'krock', x: r2(z.x), y: r2(z.y), z: r2(z.z + z.h + 0.5), x2: r2(S.x), y2: r2(S.y), z2: r2(surfZ(S.x, S.y, S.L)), t: C.fly }); return true; }
    if (S.t < C.fly) return true; S.done = 1; const gz = surfZ(S.x, S.y, S.L);
    for (const q of W.p) { if (q.gone || q.dead || q.zk || Math.abs(q.z - gz) > 1.5) continue; const dx = q.x - S.x, dy = q.y - S.y, d = Math.hypot(dx, dy); if (d < C.R) { hurtPlayer(q, C.dmg * W.D.dmg, z); knock(q, dx / (d || 1) * C.kb, dy / (d || 1) * C.kb); zOff(q, '巨尸的石头把你砸下了车！', 2); } }
    emit({ k: 'slam', x: r2(S.x), y: r2(S.y), z: r2(gz), r: C.R }); emit({ k: 'sfx', n: 'collapse', x: S.x, y: S.y });
    const a = Math.atan2(S.y - z.y, S.x - z.x), px = -Math.sin(a), py = Math.cos(a), cells = []; for (let k = -1; k <= 1; k++) { const x = Math.floor(S.x + px * k * 1.05), y = Math.floor(S.y + py * k * 1.05); if (!cells.some(c => c[0] === x && c[1] === y)) cells.push([x, y, S.L]); } tWall(cells, 60, C.T); /* a 3-cell lump of rubble across the line it came in on (never on anyone) */ return true;
  },
  stomp(z, S) { // boss III: a stamp that throws you back, and four walkers climb out of the ground round it
    const C = STG.boss.stomp; z.moving = false; if (S.t < C.tell) return true; S.done = 1; z.scd2 = C.cd;
    for (const q of W.p) { if (q.gone || q.dead || q.zk || Math.abs(q.z - z.z) > 1.5) continue; const dx = q.x - z.x, dy = q.y - z.y, d = Math.hypot(dx, dy); if (d < C.r) { hurtPlayer(q, C.dmg * W.D.dmg, z); knock(q, dx / (d || 1) * C.kb, dy / (d || 1) * C.kb); zOff(q, '巨尸一脚把你震下了车！', 2); } }
    emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: C.r }); shakeAll(z);
    for (let k = 0; k < C.n; k++) { const m = zAround('walker', z.x, z.y, 1.5, 3.2); if (m) { m.evB = 0; zEvSet(m, 0); if (z.kmin) m.kmin = 1; emit({ k: 'dig', x: r2(m.x), y: r2(m.y), z: r2(m.z) }); } }
    return true;
  },
};
function shakeAll(z) { emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
function stgBurst(z) { // the swollen bloater goes off: its own blast (ZT.blast) + bikes over + a patch of fire
  const C = STG.bloater.swell;
  for (const q of W.p) { if (q.gone || q.dead || q.zk) continue; if (Math.hypot(q.x - z.x, q.y - z.y) < BAL.blastR && Math.abs(q.z - z.z) < 1.5) zOff(q, '爆尸的自爆把你掀下了车！', 2); }
  zoneAdd(z.x, z.y, z.z, 4, C.fire.r, C.fire.t); emit({ k: 'sgas', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: C.fire.r, f: 1 });
  killZombie(z, null);
}
/* a ring of bone walls round a brute's slam (III), three gaps */
function stgRing(z, C) { // two gaps, one cell wide, on opposite sides; always a way out (checked)
  C = C || STG.brute.ring; const g0 = Math.floor(rand() * C.n), gaps = [g0, (g0 + C.n / 2) % C.n], gapC = new Set(), cells = [], seen = new Set(), cell = k => { const a = k / C.n * 6.283; return [Math.floor(z.x + Math.cos(a) * C.R), Math.floor(z.y + Math.sin(a) * C.R)]; };
  for (const g of gaps) { const [x, y] = cell(g); gapC.add(x * 4096 + y); }
  for (let k = 0; k < C.n; k++) { const [x, y] = cell(k), key = x * 4096 + y; if (seen.has(key) || gapC.has(key)) continue; seen.add(key); cells.push([x, y, z.L]); }
  const L = z.L != null ? z.L : Math.max(0, Math.floor((z.z + 0.1) / FH)); for (const c of cells) c[2] = L; const n = tWall(cells, 60, C.T); stgEscape(z.x, z.y, L, C.R + 1.5); return n;
}
/* never shut anyone in: from inside the ring someone must be able to walk out past r; if not, knock walls down until they can */
function stgEscape(cx, cy, L, r) {
  for (const p of W.p) { if (p.gone || p.dead || p.zk || p.L !== L || Math.hypot(p.x - cx, p.y - cy) > r) continue;
    for (let tries = 0; tries < 6; tries++) {
      const sx = Math.floor(p.x), sy = Math.floor(p.y), seen = new Set([sx * 4096 + sy]), Q = [[sx, sy]]; let out = false;
      while (Q.length && !out) { const [x, y] = Q.shift(); if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r) { out = true; break; } for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay, k = nx * 4096 + ny; if (seen.has(k) || !standable(nx, ny, L, 'p')) continue; seen.add(k); Q.push([nx, ny]); } }
      if (out) break; const w = (W.tw || []).filter(q => W.blk[q.i] === q.id && cl_(q.i) === L); if (!w.length) break; const q = w[Math.floor(rand() * w.length)]; setCell(q.i, 0, W.slab[q.i], null, 'zw');
    } }
}

/* passives every frame (whatever it is doing) */
function stgPassive(z, Z, dt) {
  if (z.k === 'crawler' && z.ev >= 1 && z.moving && !z.hidden) { // a slime trail behind it (winding lines, not a blob)
    const C = STG.crawler.trail; z._trT = (z._trT || 0) - dt;
    if (z._trT <= 0) { z._trT = C.every; let near = false; for (const p of W.p) if (!p.gone && !p.dead && !p.zk && Math.hypot(p.x - z.x, p.y - z.y) < C.near) near = true; if (near) zoneAdd(z.x, z.y, z.z, 1, C.r, C.t, 'tr'); }
  }
  if (z.k === 'runner' && z.ev >= 2) { // II: a sprint that reaches you rams you (and a bike) over; III: sprints twice
    const on = z.spr > 0;
    if (on && !z._sprOn) { z._sprOn = 1; z._ram = 0; }
    if (on && !z._ram) for (const p of W.p) { if (!standingP(p) || p.zk || Math.abs(p.z - z.z) > 0.9) continue; const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d < p.r + z.r + 0.4 + (inMech(p) ? 0.7 : 0)) { z._ram = 1; const C = STG.runner.ram; hurtPlayer(p, C.dmg * W.D.dmg, z); knock(p, dx / (d || 1) * C.kb, dy / (d || 1) * C.kb); if (inMech(p)) mechCC(p, 'stg', 0.3); else zOff(p, '疾跑者把你撞下了车！'); emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y }); break; } }
    if (!on && z._sprOn) { z._sprOn = 0; if (z.ev >= 3 && !z._dbl && Z.sprint) { z._dbl = 1; z.spr = Z.sprint.t; z._sprOn = 1; z._ram = 0; } else z._dbl = 0; }
  }
}
/* starts a skill when it can; runs one in progress */
function stgStep(z, Z, dt) {
  if (z.sk) { const S = z.sk; S.t += dt; z.tk = STK[S.k] || 0;
    if (z.stun > 0 && S.k !== 'dig' && !(S.k === 'swell' && S.ph === 1) && !(S.k === 'rock' && S.ph === 1)) { z.sk = null; z.tk = 0; if (S.k === 'swell') z.scd2 = 3; return false; } /* stunned in the wind-up: it's off */
    const r = STGF[S.k](z, S, dt); if (S.done) { z.sk = null; z.tk = 0; } return r !== false; }
  z.tk = 0; stgPassive(z, Z, dt);
  if (!z.ev || z.hp <= 0 || z.sleep || z.climbing || z.stun > 0 || z.conf > 0 || z.hidden || z.lg || z.chg || z.slam) return false;
  if (!(z.kmin || W.phase !== 'day' && zSeen(z))) return false;
  const dk = dt * (1 + BAL.gear.sk * gearG()); z.scd = (z.scd == null ? 1.5 + rand() * 2 : z.scd) - dk; z.scd2 = (z.scd2 == null ? 3 + rand() * 3 : z.scd2) - dk;
  let p = null, d = 1e9; for (const q of W.p) { if (!standingP(q) || q.zk || inAirZ(q) != null || Math.abs(q.z - z.z) > 1.2) continue; const e = Math.hypot(q.x - z.x, q.y - z.y); if (e < d) { d = e; p = q; } }
  if (!p || d > 16) return false;
  const go = (k, o) => { z.sk = Object.assign({ k, t: 0, p: p.i, ph: 0 }, o || {}); z.tk = STK[k] || 0; return true; }, sight = () => los(z.x, z.y, z.z + 0.9, p.x, p.y, p.z + 0.6), reach = r => d < r + p.r + z.r;
  switch (z.k) {
    case 'walker': if (z.ev >= 2 && z.scd <= 0 && reach(STG.walker.hug.r * 0.9)) { z.scd = STG.walker.hug.cd; return go('hug', { C: STG.walker.hug }); } break;
    case 'crawler':
      if (z.ev >= 2 && z.tok && z.scd <= 0 && reach(STG.crawler.ankle.r * 0.9)) { z.scd = STG.crawler.ankle.cd; return go('ankle', { C: STG.crawler.ankle }); }
      if (z.ev >= 3 && z.scd2 <= 0 && p.L === z.L && d > STG.crawler.dig.min && d < STG.crawler.dig.max) { z.scd2 = STG.crawler.dig.cd; return go('dig', { tx: p.x, ty: p.y }); }
      break;
    case 'dog': if (z.ev >= 3 && !z.howled && d < STG.dog.howl.r) return go('howl'); break;
    case 'bloater': if (z.ev >= 3 && z.scd2 <= 0 && d < STG.bloater.swell.r && d > STG.bloater.swell.min && sight()) { z.scd2 = STG.bloater.swell.cd; return go('swell', { tx: p.x, ty: p.y }); } break;
    case 'screamer': if (z.ev >= 3 && z.scd2 <= 0 && d < STG.screamer.sonic.r - 0.5 && sight()) { const a = Math.atan2(p.y - z.y, p.x - z.x); z.scd2 = STG.screamer.sonic.cd; emit({ k: 'scone', x: r2(z.x), y: r2(z.y), z: r2(z.z), a: r2(a), r: STG.screamer.sonic.r, t: STG.screamer.sonic.tell }); return go('sonic', { a }); } break;
    case 'armored': {
      const C = STG.armored.wall; if (!(z.ev >= 3 && z.scd2 <= 0 && d > C.min && d < C.max && sight())) break;
      const sp = Math.hypot(p.vx || 0, p.vy || 0), ux = sp > 0.8 ? p.vx / sp : (p.x - z.x) / d, uy = sp > 0.8 ? p.vy / sp : (p.y - z.y) / d, cx = p.x + ux * C.d, cy = p.y + uy * C.d, cells = [];
      const h = (C.n - 1) / 2; for (let k = -h; k <= h; k++) { const bk = Math.abs(k) >= h ? 0.9 : 0, x = Math.floor(cx - uy * k * 1.05 - ux * bk), y = Math.floor(cy + ux * k * 1.05 - uy * bk); if (!cells.some(c => c[0] === x && c[1] === y)) cells.push([x, y, p.L]); } /* (5 cells, the ends bent back round you) */
      z.scd2 = C.cd; for (const c of cells) stgTell(z, 'disc', { x: c[0] + 0.5, y: c[1] + 0.5, z: r2(p.L * FH), r: 0.55, t: C.tell, c: '#5a8ad8' });
      return go('plant', { cells });
    }
    case 'brute': if (z.ev >= 2 && z.tok && z.scd <= 0 && reach(STG.brute.grab.r * 0.85)) { z.scd = STG.brute.grab.cd; return go('grab'); } break;
    case 'boss': {
      if (z.ev >= 3 && z.scd2 <= 0 && d < STG.boss.stomp.r - 0.5) { z.scd2 = STG.boss.stomp.cd; stgTell(z, 'disc', { x: r2(z.x), y: r2(z.y), z: r2(z.z), r: STG.boss.stomp.r, t: STG.boss.stomp.tell }); return go('stomp'); }
      const C = STG.boss.rock; if (z.ev >= 2 && z.scd <= 0 && d > C.min && d < C.max && sight()) { const lead = (C.tell + C.fly) * 0.5, x = clamp(p.x + (p.vx || 0) * lead, 1, MW - 1), y = clamp(p.y + (p.vy || 0) * lead, 1, MH - 1); z.scd = C.cd; stgTell(z, 'disc', { x: r2(x), y: r2(y), z: r2(p.z), r: C.R, t: C.tell + C.fly }); return go('rock', { x, y, L: p.L }); }
      break;
    }
  }
  return false;
}
STGF.ankle = STGF.hug;

/* ================= (round 80b) the flyers and the 能力者 ================= */
function stgFly(z, p, what) { // a flyer's peck / bite landed
  if (!z.ev || inMech(p)) return;
  if (z.k === 'crow') { dotAdd(p, 2, STG.crow.bleed); if (z.ev >= 2) zOff(p, '尸鸦把你啄下了车！'); }
  else if (z.k === 'bat' && z.ev >= 2) dotAdd(p, 2, STG.bat.bleed);
}
function stgFlyTick(z, Z, tp, dist) { // crow III: one caw that brings two more
  if (z.k === 'crow' && z.ev >= 3 && !z.called && tp && dist < Z.fly.dive && W.phase !== 'day') { z.called = 1;
    for (let k = 0; k < STG.crow.call; k++) { const m = spawnZombie('crow', 0), a = rand() * 6.283; m.x = clamp(z.x + Math.cos(a) * 2.5, 1, MW - 1.01); m.y = clamp(z.y + Math.sin(a) * 2.5, 1, MH - 1.01); m.z = z.z + 0.5; m.L = z.L; m.evB = 1; zEvSet(m, 1); m.called = 1; m.fk = z.fk; if (z.kmin) m.kmin = 1; }
    emit({ k: 'sfx', n: 'caw', x: z.x, y: z.y }); emit({ k: 'sfx', n: 'screech', x: z.x, y: z.y }); }
}
function stgFlyDie(z) { // bat III: splits into two small bats
  if (z.k === 'bat' && z.ev >= 3 && !z.split) for (let k = 0; k < STG.bat.split; k++) { const m = spawnZombie('bat', 0); m.x = z.x + (k ? 0.5 : -0.5); m.y = z.y; m.z = z.z + 0.3; m.L = z.L; m.evB = 1; zEvSet(m, 1); m.split = 1; m.hp = m.max = m.max * 0.6; m.kbx = (k ? 4 : -4); if (z.kmin) m.kmin = 1; }
}
/* 尸鹫: where its bombs land (I acid, II fire, III three across your path) */
function stgVultBomb(z, Bm) {
  const ev = z.ev || 0, pts = [[Bm.x, Bm.y]].concat(Bm.extra || []);
  return pts.map(([x, y]) => { if (ev >= 2) zoneAdd(x, y, Bm.z, 4, STG.vult.fire.r, STG.vult.fire.t); else if (ev >= 1) zoneAdd(x, y, Bm.z, 2, STG.vult.pool.r, STG.vult.pool.t); return [x, y]; });
}
/* the jelly's puddle: II spreads into a cross of five */
function stgGoo(x, y, z, ev) {
  const r = BAL.gooR * (ev >= 1 ? STG.jelly.r : 1);
  if (ev >= 2) { const b = r * STG.jelly.blob; zoneAdd(x, y, z, 0, b, BAL.gooT); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; zoneAdd(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, z, 0, b, BAL.gooT); } }
  else zoneAdd(x, y, z, 0, r, BAL.gooT);
}
/* a 能力者 landed a blow */
function stgElite(z, p, what) {
  if (!z.ev || inMech(p)) return;
  if (z.k === 'blinker') { dotAdd(p, 2, STG.blinker.bleed); if (z.ev >= 2) zOff(p, '闪影者一刀把你劈下了车！'); }
  else if (z.k === 'shade') { dotAdd(p, 2, STG.shade.bleed); if (z.ev >= 2) zOff(p, '隐身者把你拽下了车！'); if (z.ev >= 3) z._amb2 = { t: W.t + STG.shade.amb2.t, p: p.i }; }
  else if (z.k === 'warden' && z.ev >= 3) { dotAdd(p, 0, STG.warden.psn); zOff(p, '护盾者把你震下了车！'); }
}
function stgEliteTick(z, Z, dt) {
  if (z.k === 'shade' && z._amb2 && W.t >= z._amb2.t) { const p = W.p[z._amb2.p], C = STG.shade.amb2; z._amb2 = null; // the second cut
    emit({ k: 'elx', a: 'ambush', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) });
    if (p && standingP(p) && Math.hypot(p.x - z.x, p.y - z.y) < C.r && Math.abs(p.z - z.z) < 1.1) { hurtPlayer(p, C.dmg * W.D.dmg, z); knock(p, (p.x - z.x) * 3, (p.y - z.y) * 3); } }
  if (z.k === 'warden' && z.ev >= 2 && z.sh > 0) { z._hT = (z._hT || 0) - dt; if (z._hT <= 0) { z._hT = 1; // II: the bubble mends what is inside it
    for (const o of W.zs) if (o !== z && o.hp > 0 && o.ctl == null && Math.hypot(o.x - z.x, o.y - z.y) < SHIELD_R) o.hp = Math.min(o.max, o.hp + o.max * STG.warden.heal); } }
}
function stgCallerWall(z, tp) { // caller II: a 3-cell bone wall between it and you as it backs off
  const C = STG.caller.wall; if (!(z.ev >= 2) || z._wT > W.t || !tp) return; z._wT = W.t + C.cd;
  const a = Math.atan2(tp.y - z.y, tp.x - z.x), cx = z.x + Math.cos(a) * C.d, cy = z.y + Math.sin(a) * C.d, px = -Math.sin(a), py = Math.cos(a), cells = [];
  for (let k = -1; k <= 1; k++) { const x = Math.floor(cx + px * k * 1.05), y = Math.floor(cy + py * k * 1.05); if (!cells.some(c => c[0] === x && c[1] === y)) cells.push([x, y, z.L]); }
  if (tWall(cells, 60, C.T)) emit({ k: 'dig', x: r2(cx), y: r2(cy), z: r2(z.z) });
}

/* ================= (round 81) full armour sets: the knife key becomes 蛛丝缠扑 / 瞬斩 / 千臂乱击 (host side; the client lunges / blinks itself) ================= */
const amSet = p => p && !p.ride ? [AS_SP, AS_FL, AS_MU].find(s => armFullS(p, s)) : undefined;
const amBig = z => z.ctl != null || z.pv != null || !!(ZT[z.k] && (ZT[z.k].boss || ZT[z.k].kaiju || ZT[z.k].elite)) || z.k === 'brute' || z.k === 'boss' || z.k === 'armored';
function amDmg(p, z, k) { if (z.sleep && !(ZT[z.k] && ZT[z.k].boss)) return z.hp + 1; /* a sleeper still dies to one quiet blow */
  const back = Math.cos(angDiff(z.face || 0, Math.atan2(p.y - z.y, p.x - z.x))) < -0.2; let d = BAL.knifeDmg * (1 + 0.12 * W.upg) * k * (back ? BAL.knifeBack : 1); if (ZT[z.k] && ZT[z.k].armor && !back) d *= zArm(z); return d; }
function amPick(p, a, R, cone) { // the nearest thing along the aim within R (and the cone), in sight
  const [sx, sy, sz] = shoulder(p); let best = null, bs = 1e9;
  for (const z of tgtZs()) { if (z.hp <= 0 || z.hidden || Math.abs(z.z - p.z) > 1.4 && !(ZT[z.k] && ZT[z.k].fly)) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > R + z.r) continue;
    const off = Math.abs(angDiff(a, Math.atan2(dy, dx))); if (off > cone && d > z.r + 0.6) continue; const sc = d + off * 3; if (sc < bs && los(sx, sy, sz, z.x, z.y, z.z + (z.h || 1) * 0.5, 0)) { bs = sc; best = z; } }
  return best;
}
function armMelee(p, v) {
  if (!v || p.down || p.dead || p.build || p.medT > 0) return; const s = amSet(p); if (s == null || s !== (v.s | 0)) return;
  const C = STG.amel[s]; if ((p.amCDh || 0) > W.t) return; p.amCDh = W.t + C.cd * 0.8; p.knT = 0.28; const a = v.a != null ? +v.a : p.aim; p.aim = a;
  if (s === AS_FL) { // 瞬斩: the client has blinked next to it; cut ×1.2, a kill gives back half the cooldown
    const z = v.id != null ? tgtZs().find(q => q.id === v.id && q.hp > 0) : null; p.invT = Math.max(p.invT || 0, C.inv);
    if (!z || Math.hypot(z.x - p.x, z.y - p.y) > z.r + p.r + 2.2) { emit({ k: 'amel', p: p.i, s, x: r2(p.x + Math.cos(a) * 1.2), y: r2(p.y + Math.sin(a) * 1.2), z: r2(p.z + 0.8) }); return; }
    const d = Math.hypot(z.x - p.x, z.y - p.y) || 1; hurtZombie(z, amDmg(p, z, C.k), p, (z.x - p.x) / d * 3, (z.y - p.y) / d * 3); z.stun = Math.max(z.stun || 0, 0.3);
    const kill = z.hp <= 0 && z.pv == null; if (kill) { p.amCDh = W.t + C.cd * 0.8 * (1 - C.refund); emit({ k: 'amcd', p: p.i, t: r2(C.cd * (1 - C.refund)) }); }
    emit({ k: 'amel', p: p.i, s, x: r2(z.x), y: r2(z.y), z: r2(z.z + (z.h || 1) * 0.6), kill: kill ? 1 : 0 }); taskAdd('shove', 1); return;
  }
  if (s === AS_SP) { // 蛛丝缠扑: a web line; a big one pulls you in, a small one is yanked to you and held
    const z = amPick(p, a, C.r, C.cone), x0 = r2(p.x), y0 = r2(p.y), z0 = r2(p.z + 1);
    if (!z) { emit({ k: 'aweb', p: p.i, x0, y0, z0, x: r2(p.x + Math.cos(a) * C.r), y: r2(p.y + Math.sin(a) * C.r), z: r2(p.z + 0.8), h: 0 }); return; }
    const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; hurtZombie(z, amDmg(p, z, C.k), p, 0, 0);
    if (z.pv != null) { const q = W.p[z.pv]; if (q && !q.dead) { q._grabT = Math.max(q._grabT || 0, W.t + C.pvp); emit({ k: 'proot', p: q.i, t: C.pvp, x: r2(q.x), y: r2(q.y), z: r2(q.z) }); } } // a duel: the other player is held 0.8 s
    else if (z.ctl != null) { if (W.obj) { W.obj.wsl = W.t + C.kT; objChanged(); } } // the 尸王: slowed 40% for 2 s
    else if (z.hp > 0 && !amBig(z)) { const go = Math.max(0, d - (p.r + z.r + 0.45)); for (let t = 0; t < go; t += 0.25) { const st = Math.min(0.25, go - t), ox = z.x, oy = z.y; moveEnt(z, -ux * st, -uy * st, 'z', false); if (Math.hypot(z.x - ox, z.y - oy) < 0.05) break; } z.z = surfZ(z.x, z.y, z.L); z.stun = Math.max(z.stun || 0, C.hold); z.lg = null; z.sk = null; }
    if (amBig(z) && z.pv == null) { const go = Math.max(0, d - (p.r + z.r + 0.35)); emit({ k: 'apull', p: p.i, dx: r2(ux * go), dy: r2(uy * go) }); if (p.ai || p.i === ME) amPull(p, ux * go, uy * go); }
    emit({ k: 'aweb', p: p.i, x0, y0, z0, x: r2(z.x), y: r2(z.y), z: r2(z.z + (z.h || 1) * 0.5), h: 1, big: amBig(z) ? 1 : 0 }); taskAdd('shove', 1); return;
  }
  if (s === AS_MU) { p.amT = W.t + C.T; p.amF = { a, n: 0, next: W.t }; emit({ k: 'amel', p: p.i, s, x: r2(p.x), y: r2(p.y), z: r2(p.z), a: r2(a), t: C.T }); }
}
function amPull(p, dx, dy) { const d = Math.hypot(dx, dy); if (d < 0.05) return; p.dash = { t: 0, T: Math.min(0.35, 0.08 + d * 0.035), dx, dy }; }
function armFlurry(p) { // 千臂乱击: eight blows in 0.8 s across the cone in front (host); a duel counts them as knife hits
  const F = p.amF, C = STG.amel[AS_MU]; if (!F) return; if (p.dead || p.down || p.ride) { p.amF = null; return; }
  const one = () => { let n = 0; for (const z of tgtZs()) { if (z.hp <= 0 || z.hidden || Math.abs(z.z - p.z) > 1.2) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) || 0.01; if (d > C.r + z.r || (d > z.r + 0.4 && Math.cos(angDiff(F.a, Math.atan2(dy, dx))) < C.cos)) continue;
    const kb = amBig(z) ? 0.3 : C.kb; hurtZombie(z, amDmg(p, z, C.k), p, dx / d * kb, dy / d * kb); n++; } return n; };
  while (F.n < C.n && W.t >= F.next) { F.n++; F.next += C.T / C.n; let n = 0;
    if (W.vs === 'duel' && PVP_CTX === -1) pvpWrap(p.i, () => { PVP_KNIFE = true; try { n = one(); } finally { PVP_KNIFE = false; } }); else n = one();
    emit({ k: 'amhit', p: p.i, n, i: F.n, x: r2(p.x + Math.cos(F.a) * 1.3), y: r2(p.y + Math.sin(F.a) * 1.3), z: r2(p.z + 0.9), a: r2(F.a) }); if (n) taskAdd('shove', n); }
  if (F.n >= C.n) p.amF = null;
}
