/* ================= simulation: players, weapons, building, gathering, crafting, day/night ================= */
function mkPlayer(i, name) {
  return {
    i, name, x: RADIO_XY[0] - 0.5 + i * 2, y: RADIO_XY[1] + 0.5 + i, L: 0, z: 0, r: 0.28, h: 1.0, vx: 0, vy: 0, kbx: 0, kby: 0, aim: -Math.PI / 2, aimPt: null,
    hp: BAL.pMaxHp, maxHp: BAL.pMaxHp, arm: 0, armW: [-1, -1, -1], armV: 3, down: false, downT: 0, dead: false, gone: false,
    wpn: 1, owned: WPN.map((w, k) => START_GUNS.includes(k) ? 1 : 0), mag: WPN.map((w, k) => k === 0 ? 12 : k === 1 ? 6 : k === 4 ? w.mag : 0), ammo: WPN.map((w, k) => k === 1 ? w.start : k === 4 ? w.loot * 2 : 0), /* (round 48) + the crossbow */ bloom: 0, reloadT: 0, reloadW: 0, fireCD: 0, shoveCD: 0, shoveT: 0,
    nades: 2, meds: 2, gn: [1, 1, 1], gt: 0, lives: 3, fuel: 150, jfuel: 45, land: false, gam: 0, gcd: 0, shl: 0, mform: 0, mtr: 0, mto: 0, mh: [], bat: 120, mcd: 0, medT: 0, selfRev: false, useT: 0, useK: '', build: false, sel: 1, demo: false, sdir: 3, veh: 0, vehs: 0, shield: 0, melee: 0,
    inp: { mx: 0, my: 0, fire: 0, use: 0 }, kills: 0, hurtT: 0, anim: 0, emptyT: 0, ready: false, recoilT: 0,
  };
}
let W0G = null; // (round 64) the map as generated, before anyone touched it: saves store only what differs
function newWorld(seed, names, diff, mode) {
  const m = genMap(seed); W0G = { blk: m.blk.slice(), slab: m.slab.slice(), bdir: m.bdir.slice(), bhp: m.bhp.slice(), shp: m.shp.slice() };
  W = {
    mode: MODES[mode] ? mode : 'classic', map: MAP_ID, obj: {}, obv: 1, vs: (MODES[mode] && MODES[mode].vs) || '', kp: MODES[mode] && MODES[mode].vs === 'zk' ? VS_KP : -1, /* (round 59) versus */
    seed, t: 0, G: m.G, tt: m.tt, blk: m.blk, bhp: m.bhp, slab: m.slab, shp: m.shp, bdir: m.bdir, stab: new Int8Array(NC), srch: new Set(),
    radio: { x: m.radio.x, y: m.radio.y }, bench: m.bench, tasks: [], tkv: 0, clean: true,
    p: names.map((n, i) => mkPlayer(i, n)), zs: [], proj: [], zid: 1, gid: 0,
    phase: 'day', clock: BAL.dayLen[0], dayLen: BAL.dayLen[0], night: 0, res: Object.assign({}, BAL.startRes), upg: BAL.upgStart, kills: 0, vbp: (typeof SET !== 'undefined' && Array.isArray(SET.vstart) && SET.vstart.length === VSTART_N && SET.vstart.every(k => VKEY(k) > 0) ? SET.vstart : VSTART).slice(), bpN: 0, bps: [], mlv: [0, 0, 0, 0, 0, 0, 0, 0], wlv: WPN.map(() => 0), /* (round 38i/j) */
    spawnQ: [], nightT: 0, strayT: 8, diff, D: BAL.diff[diff] || BAL.diff.normal, rng: mulberry(seed ^ 0x9e3779b9), seq: 0,
    dirty: new Set(), endless: false, over: null, stats: { built: 0, lost: 0 }, navDirty: true, ver: 1,
    ff: { rw: new Float32Array(NC), rc: new Float32Array(NC), pw: new Float32Array(NC), pc: new Float32Array(NC), rT: 0, pT: 0 },
  };
  recomputeStab();
  restockSpots(true);
  // day one also gets supplies out in the open (the buildings are already stocked by the generator)
  for (const k of ['crate', 'toolbox', 'rubble']) for (let j = Math.round(SPOTS[k].n * 1.2 * AREA_K); j > 0; j--) { const i = pickSpot(k, true); if (i >= 0) { W.blk[i] = SPOT_IDS[k]; W.bhp[i] = 1; } }
  W.spotN = spotCount();
  modeInit();
  updateFields(0, true);
  W.edges = edgeSpawns();
  { const n = livesFor(W.diff, W.mode); for (const p of W.p) p.lives = n; }                   // (round 24) respawns per player
  rollTasks();
  return W;
}
const rand = (a = 0, b = 1) => a + W.rng() * (b - a);
const activeP = () => W.p.filter(p => !p.gone);
const standingP = p => !p.gone && !p.dead && !p.down;
// shooting from a vehicle (round 20): the driver fires at 40% the rate, a pillion rider at 70% (same accuracy as on foot)
const rideK = p => p.ride ? { rate: VEH[p.veh] && VEH[p.veh].quiet ? 1.0 : 2.1, spread: 1 } : p.pass != null && p.pass >= 0 ? { rate: paxVeh(p) && paxVeh(p).port ? 1.0 : 1.3, spread: 1 } : { rate: 1, spread: 1 }; /* (round 36n) bike 1.1 → 1.0, armoured-car back seat 1.3 → 1.0 */
const paxVeh = p => p && p.pass != null && p.pass >= 0 && W.p[p.pass] && W.p[p.pass].ride && !inMech(W.p[p.pass]) ? VEH[W.p[p.pass].veh] : null; /* (round 36n) the vehicle someone sits on the back of */
const rideVeh = p => p && p.ride && !inMech(p) ? VEH[p.veh] : null; /* (round 36b) firing from a vehicle, a little quicker: cooldown driver ×2.5 → ×2.1, bicycle ×1.2 → ×1.1, back seat ×1.43 → ×1.3 */ // only the rate drops; aim stays as true as on foot
function emit(e) { if (!W) return; e.q = ++W.seq; /* NB: `q`, not `s` — cell events carry the slab id in `s` */ fxEvent(e); if (NETROLE === 'host') netSendCtl({ t: 'ev', e }); }
function say(text, col) { emit({ k: 'say', text, col: col || '' }); }
const pZ = p => surfZ(p.x, p.y, p.L);

/* ---------- cells ---------- */
function setCell(i, b, s, d, cause) {
  W.blk[i] = b; W.bhp[i] = b ? (B[b].hp || 1) : 0; W.slab[i] = s; W.shp[i] = s ? (B[s].hp || 1) : 0; if (d != null) W.bdir[i] = d;
  W.navDirty = true; W.ver++;
  emit({ k: 'cell', i, b, s, d: W.bdir[i], c: cause || '' });
}
function damageCell(i, dmg, slabToo) {
  const b = W.blk[i];
  if (b && B[b].brk) { W.bhp[i] -= dmg; W.dirty.add(i); if (W.bhp[i] <= 0) return destroyBlk(i); return; }
  if (slabToo && W.slab[i] && B[W.slab[i]].brk) { W.shp[i] -= dmg; W.dirty.add(i); if (W.shp[i] <= 0) { W.stats.lost++; setCell(i, W.blk[i], 0, null, 'brk'); collapseCheck(); } }
}
function destroyBlk(i) {
  W.stats.lost++;
  setCell(i, 0, W.slab[i], null, 'brk');
  collapseCheck();
}
function collapseCheck() {
  recomputeStab();
  for (let pass = 0; pass < 8; pass++) {
    const u = unsupported(); if (!u.length) break;
    for (const i of u) { const water = cl_(i) === 0 && W.tt[cy_(i) * MW + cx_(i)] === TT.water; setCell(i, B[W.blk[i]].nat ? W.blk[i] : (water && W.slab[i] ? 23 : 0), 0, null, 'fall'); }
    if (u.length > 3) emit({ k: 'collapse', i: u[(u.length / 2) | 0], n: u.length });
    recomputeStab();
  }
}

/* ---------- (round 29) flying: the gyrocopter ---------- */
/* (round 44) melee reaches up at flying zombies (to BAL.aaZ above); everything else keeps its own height limit */
const zReach = (z, p, lim) => Math.abs(z.z - p.z) <= (ZT[z.k] && ZT[z.k].fly ? BAL.aaZ : lim);
const airborne = p => !!(p && p.ride && VEH[p.veh] && (VEH[p.veh].fly || (p.mform === 1 && p.mfly && fusFlyNow(p))) && (p.mform !== 1 || p.mfly)); /* (round 43) a fusion with 苍隼 flies in its combo */ // (round 34b) a gyrocopter stood up as a mech walks; (34d) unless 苍隼 is flying
// the level you would stand on at the top of this column (ground, a roof, a wall top)
// (round 30) the gyrocopter's chin gun: its own ammo (p.gam), a hitscan burst toward where you aim
// (round 52) the fighter: twin cannon (no ammo; it overheats after a long burst), 3 homing missiles on the skill key
function planeLow(p, eps = 1) { return (ownsVeh(p, 5) && (p.fuel || 0) < VEH[5].fuel - eps) || (ownsVeh(p, 7) && (p.jfuel != null ? p.jfuel : VEH[7].fuel) < VEH[7].fuel - eps); }
function planeLowName(p) { const g = ownsVeh(p, 5) && (p.fuel || 0) < VEH[5].fuel - 1, j = ownsVeh(p, 7) && (p.jfuel || 0) < VEH[7].fuel - 1; return j ? '给' + (g ? '旋翼机和战斗机' : '战斗机') + '加油（战斗机 ' + Math.floor(p.jfuel || 0) + '/' + VEH[7].fuel + ' 秒）' : ''; }
function jetFire(p) {
  if (p.gcd > 0) return;
  if (p.jhot) { if (!(p.emptyT > 0)) { p.emptyT = 1; emit({ k: 'deny', p: p.i, why: '机炮过热：松开开火键，' + BAL.jetCool + ' 秒就好' }); } return; }
  p.gcd = BAL.jetRate; p.jheat = (p.jheat || 0) + BAL.jetRate; if (p.jheat >= BAL.jetHeat) { p.jhot = true; emit({ k: 'jhot', p: p.i }); }
  p.jside = 1 - (p.jside || 0); const a = p.aim, sd = p.jside ? 1 : -1, sx = p.x + Math.cos(a) * 0.9 - Math.sin(a) * 0.42 * sd, sy = p.y + Math.sin(a) * 0.9 + Math.cos(a) * 0.42 * sd, sz = p.z + 0.15;
  const T = p.aimPt || { x: sx + Math.cos(a) * 8, y: sy + Math.sin(a) * 8, z: Math.max(0, sz - 3) };
  let dx = T.x - sx, dy = T.y - sy, dz = T.z - sz; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  dx += (rand() - 0.5) * 2 * BAL.jetSpread; dy += (rand() - 0.5) * 2 * BAL.jetSpread; dz += (rand() - 0.5) * BAL.jetSpread; const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
  const wall = rayWorld(sx, sy, sz, dx, dy, dz, BAL.jetRange, { lean: LEAN }); let best = null, bd = wall.d;
  for (const z of W.zs) { if (z.hp <= 0) continue; const d = rayBox(sx, sy, sz, dx, dy, dz, z.x - z.r, z.y - z.r, z.z, z.r * 2, z.r * 2, z.h, bd); if (d >= 0 && d < bd) { bd = d; best = z; } }
  if (best) hurtZombie(best, BAL.jetDmg * (1 + 0.12 * W.upg), p, dx * 0.5, dy * 0.5);
  noiseAt(p.x, p.y, 12, p.z);
  emit({ k: 'gshot', o: p.i, jet: 1, x: r2(sx), y: r2(sy), z: r2(sz), e: [r2(sx + dx * bd), r2(sy + dy * bd), r2(sz + dz * bd)], h: best ? 1 : 0 });
}
function jetMissiles(p, v) {
  if (p.jmcd > 0) { emit({ k: 'deny', p: p.i, why: '导弹装填中（' + Math.ceil(p.jmcd) + ' 秒）' }); return; }
  const tx = v && v.x != null ? v.x : p.x + Math.cos(p.aim) * 9, ty = v && v.y != null ? v.y : p.y + Math.sin(p.aim) * 9;
  const C = W.zs.filter(z => z.hp > 0 && !z.hidden && !z.sleep && Math.hypot(z.x - p.x, z.y - p.y) < 20).map(z => ({ z, s: Math.hypot(z.x - tx, z.y - ty) - (ZT[z.k].boss || ZT[z.k].kaiju ? 12 : ZT[z.k].elite || z.k === 'brute' ? 7 : 0) })).sort((a, b) => a.s - b.s).slice(0, 3);
  if (!C.length) { emit({ k: 'deny', p: p.i, why: '附近没有目标' }); return; }
  p.jmcd = BAL.jetMisCd;
  for (let i = 0; i < 3; i++) { const z = C[i % C.length].z, t = clamp(Math.hypot(z.x - p.x, z.y - p.y) / BAL.jetMisSpd, 0.25, 1.4) + i * 0.12;
    (W.dly = W.dly || []).push({ t, aa: 1, zid: z.id, dmg: BAL.jetMisDmg, o: p.i, kind: 'missile', x: z.x + (z.evx || 0) * t, y: z.y + (z.evy || 0) * t });
    emit({ k: 'aa', o: p.i, kd: 'missile', x: r2(p.x), y: r2(p.y), z: r2(p.z - 0.2), e: [r2(z.x + (z.evx || 0) * t), r2(z.y + (z.evy || 0) * t), r2(z.z + z.h * 0.5)], t: r2(t), d: r2(i * 0.12), s: i % 2 ? 1 : -1 }); }
  noiseAt(p.x, p.y, 14, p.z); }
function gyroFire(p) {
  if (p.gcd > 0) return;
  if (!(p.gam > 0)) { if (!(p.emptyT > 0)) { p.emptyT = 1.5; emit({ k: 'deny', p: p.i, why: '旋翼机机枪没子弹了：商店「武器 · 弹药」里买' }); } return; }
  p.gcd = BAL.gyroRate; p.gam--;
  const a = p.aim, sx = p.x + Math.cos(a) * 0.55, sy = p.y + Math.sin(a) * 0.55, sz = p.z + 0.25;
  const T = p.aimPt || { x: sx + Math.cos(a) * 6, y: sy + Math.sin(a) * 6, z: Math.max(0, sz - 3) };
  let dx = T.x - sx, dy = T.y - sy, dz = T.z - sz; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  dx += (rand() - 0.5) * 2 * BAL.gyroSpread; dy += (rand() - 0.5) * 2 * BAL.gyroSpread; dz += (rand() - 0.5) * BAL.gyroSpread; const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
  const wall = rayWorld(sx, sy, sz, dx, dy, dz, BAL.gyroRange, { lean: LEAN }); let best = null, bd = wall.d;
  for (const z of W.zs) { if (z.hp <= 0) continue; const d = rayBox(sx, sy, sz, dx, dy, dz, z.x - z.r, z.y - z.r, z.z, z.r * 2, z.r * 2, z.h, bd); if (d >= 0 && d < bd) { bd = d; best = z; } }
  if (best) hurtZombie(best, BAL.gyroDmg * (1 + 0.12 * W.upg), p, dx * 0.4, dy * 0.4);
  noiseAt(p.x, p.y, 11, p.z);
  emit({ k: 'gshot', o: p.i, x: r2(sx), y: r2(sy), z: r2(sz), e: [r2(sx + dx * bd), r2(sy + dy * bd), r2(sz + dz * bd)], h: best ? 1 : 0 });
}
// (round 34d) vision: zombies are only shown (on screen and on the maps) within sight of a survivor — shared between teammates.
// Higher floors see further; each vehicle / mech has its own reach (the armoured car's slits least, flying most); nights are shorter-sighted.
function visR(p) { if (!p || p.gone || p.dead) return 0; const V = BAL.vis; let r = V.foot + Math.max(0, (p.L || 0) - gAt(Math.floor(p.x), Math.floor(p.y))) * V.floor;
  if (p.ride && VEH[p.veh]) r = inMech(p) ? (airborne(p) ? V.fly : V.mech) : airborne(p) ? VEH[p.veh].vis : (VEH[p.veh].vis || V.foot) + (r - V.foot);
  if (!p.ride && armOn(p, AS_SP, 0)) r += 2; /* (round 53) 八眼护目: sees in the dark too */
  return r * (W.phase === 'night' && !(!p.ride && armOn(p, AS_SP, 0)) ? V.night : 1); }
let VIS = [];
function visTick() { VIS = W.p.filter(p => !p.gone && !p.dead).map(p => ({ x: p.rx != null ? p.rx : p.x, y: p.ry != null ? p.ry : p.y, r2: visR(p) ** 2 })); if (W.vs === 'zk' && W.p[W.kp] && W.kp === ME) { const k = W.p[W.kp]; VIS.push({ x: k.x, y: k.y, r2: (W.phase === 'night' ? VS.zk.visNight : VS.zk.visDay) ** 2 }); } } /* (round 59) the king sees round itself (its own screen) */
const zSeen = z => { if (W.demo) return true; if (z.ck || z.ckF) { for (const v of VIS) if ((z.x - v.x) ** 2 + (z.y - v.y) ** 2 < 25) return true; return false; } /* (round 36) the shimmer shows from 5 tiles (was 3.5) */ // (round 35) a cloaked 隐身者: only a shimmer, and only up close
  for (const v of VIS) { const dx = z.x - v.x, dy = z.y - v.y; if (dx * dx + dy * dy < v.r2) return true; } return !VIS.length; };
const vehGun = p => p && p.ride ? (inMech(p) ? 'mech' : p.mtr > 0 ? 'busy' : VEH[p.veh] && VEH[p.veh].gun || null) : null; // (round 34b) mid-transform nothing fires
/* ---------- (round 34) mechs ---------- */
// why you can't climb into the mech right now ('' = you can)
// (round 34b) 变形: vehicle ⇄ mech, 1 s during which you can't move or shoot; why not ('' = go)
function xformDeny(p, to) {
  if (!p.ride || p.down || p.dead || !MECHS[p.veh]) return '先上车才能变形';
  if (p.mtr > 0) return '正在变形';
  if (to) { if (mhpOf(p) <= 0) return MECHS[p.veh].name + '的装甲还没修好（慢慢会恢复，或在商店修）'; if ((p.bat || 0) < 5) return '机甲电量不够（慢慢会充回来，或在商店充电）'; if (skyTop(p.x, p.y) > (airborne(p) ? skyTop(p.x, p.y) : p.L)) return '头顶有屋顶，站不起来：到室外再变形'; }
  return '';
}
function startXform(p, to, why) { if (p.ccLat) shakeOff(p, 99); /* (round 38g) */
  p.mto = to ? 1 : 0; p.mtr = BAL.xformT; if (!to) { p.mform = 0; p.mfly = false; p.evoOn = false; p.spinT = 0; p.rageT = 0; } // (turning back, it is a vehicle again as soon as it starts folding: the mech's guard drops)
  if (to) for (const q of W.p) if (q.pass === p.i) q.pass = -1; // the back seat folds away
  if (why) emit({ k: 'deny', p: p.i, why });
  emit({ k: 'xform', o: p.i, to: p.mto, v: p.veh });
}
function mechEject(p, why) { if (inMech(p)) startXform(p, 0, why); }
// (round 64) a duel: a broken hull breaks the 机甲核心 too (an empty battery doesn't)
function duelCoreBreak(p) { if (W.vs === 'duel' && W.obj.mc && W.obj.mc[p.i]) { W.obj.mc[p.i] = 0; objChanged(); emit({ k: 'deny', p: p.i, why: '机甲被打爆，机甲核心碎了：再去空投里找一个才能变机甲' }); } }
// fire: a punch / blade swing in front, hits everything in the arc (alternating arms)
// (round 35) what a mech's next attack goes for: the zombie you picked if it is in range, else the best one in front of you (closer to where you aim
// and nearer scores higher), in sight, awake and not cloaked. Melee looks a little past its reach (it steps in); ranged within its range.
const mechRanged = M => M.atk === 'rocket' || M.atk === 'cannon' || M.atk === 'parcel' || M.atk === 'rail';
// (round 36k) smart aim for a mech's lobbed / explosive shot when nobody aimed by hand (touch auto-aim, or no aim at all):
// every zombie in range is a candidate centre, each at its predicted spot when the shot lands; a centre scores the threat-weighted zombies its blast would catch
// (big ones and elites count more, near ones and ones coming at you count more, a little preference for where you face); the shot goes to the weighted middle of the best group
function mechSmart(p, M, range) {
  const lob = M.atk === 'parcel', R = (M.blast || 1.5) * 0.9, spd = M.atk === 'rocket' ? 20 : M.atk === 'cannon' ? 45 : 0, pz = p.z + 1.6, C = [];
  for (const z of W.zs) {
    if (!(z.hp > 0) || z.hidden || z.sleep || z.ck || z.ckF || Math.abs(z.z - p.z) > 6) continue; const fly = ZT[z.k].fly; if (lob && fly) continue;
    const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > range + z.r || d < 0.8) continue; if (!lob && !los(p.x, p.y, pz, z.x, z.y, z.z + z.h * 0.5)) continue;
    let tt = spd ? d / spd : 0.25 + Math.min(range, d) / 14, x = z.x + (z.evx || 0) * tt, y = z.y + (z.evy || 0) * tt; { const d2 = Math.hypot(x - p.x, y - p.y); tt = spd ? d2 / spd : 0.25 + Math.min(range, d2) / 14; x = z.x + (z.evx || 0) * tt; y = z.y + (z.evy || 0) * tt; }
    const T = ZT[z.k], big = T.boss || T.kaiju || T.elite || z.k === 'brute' || z.k === 'riot', vr = -((z.evx || 0) * dx + (z.evy || 0) * dy) / (d || 1);
    const w = (big ? 2.5 : 1) * (1 + 1.6 * (1 - d / (range + 1))) * (1 + 0.12 * clamp(vr, 0, 5)) * (0.85 + 0.15 * Math.cos(angDiff(Math.atan2(dy, dx), p.aim)));
    C.push({ z, x, y, w, zz: z.z + z.h * 0.45 });
  }
  if (!C.length) return null; let best = null, bs = -1;
  for (const c of C) { let s = 0; for (const o of C) if (Math.hypot(o.x - c.x, o.y - c.y) < R) s += o.w; if (c.z.id === p._smZ) s *= 1.15; if (s > bs) { bs = s; best = c; } } // a slight stickiness so it doesn't flick between equal groups
  let sx = 0, sy = 0, sw = 0, sz = 0; for (const o of C) if (Math.hypot(o.x - best.x, o.y - best.y) < R) { sx += o.x * o.w; sy += o.y * o.w; sz += o.zz * o.w; sw += o.w; }
  p._smZ = best.z.id; return { z: best.z, pt: { x: sx / sw, y: sy / sw, z: sz / sw } };
}
// (round 36n) 疾风's machine gun: hitscan, endless, no reload. Mouse aim shoots where you point; touch / no aim picks the best target in front (flyers too)
function mgunPick(p, range, sx, sy, sz) {
  let best = null, bs = -1e9;
  for (const z of W.zs) { if (!(z.hp > 0) || z.hidden || z.sleep || z.ck || z.ckF || !zSeen(z)) continue; const dx = z.x - sx, dy = z.y - sy, d = Math.hypot(dx, dy); if (d > range + z.r || d < 0.3) continue;
    const c = Math.cos(angDiff(Math.atan2(dy, dx), p.aim)), sc = c * 1.2 - d / range + (ZT[z.k].elite || ZT[z.k].kaiju ? 0.3 : 0); if (c < 0.2 && d > 2) continue; if (sc > bs && los(sx, sy, sz, z.x, z.y, z.z + z.h * 0.5)) { bs = sc; best = z; } }
  return best;
}
function mgunRay(sx, sy, sz, dx, dy, dz, range) {
  const wall = rayWorld(sx, sy, sz, dx, dy, dz, range, { lean: LEAN }); let best = null, bd = wall.d;
  for (const z of W.zs) { if (z.hp <= 0 || z.hidden) continue; const d = rayBox(sx, sy, sz, dx, dy, dz, z.x - z.r - 0.05, z.y - z.r - 0.05, z.z, z.r * 2 + 0.1, z.r * 2 + 0.1, z.h, bd); if (d >= 0 && d < bd) { bd = d; best = z; } }
  return { z: best, d: bd };
}
function mechGun(p, M) {
  const fm = fusModSide(p), S = fm ? fusBodyS(p) : J_MECHS_S(p), a0 = p.aim, side = fm ? (W.fus.kb === 6 ? -1 : 1) : -1; /* (round 43) the partner's gatling is on the body's free arm */ sx0 = p.x + Math.cos(a0) * 0.85 * S + Math.cos(a0 + Math.PI / 2) * side * 0.3 * S, sy0 = p.y + Math.sin(a0) * 0.85 * S + Math.sin(a0 + Math.PI / 2) * side * 0.3 * S, sz = p.z + 1.45 * S;
  let T = null; const A = p.aimPt; if (A && !A.auto) T = A.zb && A.zb.hp > 0 ? { x: A.zb.x, y: A.zb.y, z: A.zb.z + A.zb.h * 0.55 } : { x: A.x, y: A.y, z: A.z != null ? A.z + 0.5 : p.z + 0.6 };
  else { const z = mgunPick(p, M.range, sx0, sy0, sz); if (z) T = { x: z.x, y: z.y, z: z.z + z.h * 0.55 }; }
  if (!T) T = { x: sx0 + Math.cos(a0) * 8, y: sy0 + Math.sin(a0) * 8, z: p.z + 0.7 };
  const a = Math.atan2(T.y - p.y, T.x - p.x); p.mAim = a;
  let dx = T.x - sx0, dy = T.y - sy0, dz = T.z - sz; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n; const sp = BAL.mgSpread;
  dx += (rand() - 0.5) * 2 * sp; dy += (rand() - 0.5) * 2 * sp; dz += (rand() - 0.5) * sp; const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
  const r = mgunRay(sx0, sy0, sz, dx, dy, dz, M.range);
  if (r.z) hurtZombie(r.z, M.dmg * (1 + 0.12 * W.upg), p, dx * 0.25, dy * 0.25);
  if (r.z && fusOf(p) && airborne(p)) for (const z of W.zs) { if (z === r.z || z.hp <= 0 || z.hidden) continue; if (Math.hypot(z.x - r.z.x, z.y - r.z.y) < 0.6 + z.r) hurtZombie(z, M.dmg * 0.5 * (1 + 0.12 * W.upg), p, dx * 0.2, dy * 0.2); } /* (round 43) strafing from the air: each round splashes a little */
  noiseAt(p.x, p.y, 9, p.z);
  emit({ k: 'gshot', o: p.i, mg: 1, fm: FUS_ALT ? 1 : 0, a: r2(a), x: r2(sx0), y: r2(sy0), z: r2(sz), e: [r2(sx0 + dx * r.d), r2(sy0 + dy * r.d), r2(sz + dz * r.d)], h: r.z ? 1 : 0 });
}
const J_MECHS_S = p => (MECH_DIM[(MECHS[p.veh] || {}).style] || {}).s || 1;
// where drone k of a 浮游炮 swarm hovers at time t (host and screens work it out the same way)
function dronePos(o, k, t, ro) { const N = BAL.droneN, a = t * (ro ? -0.9 : 1.1) + k / N * Math.PI * 2 + (ro ? 0.3 : 0), r = 2.1 + (k % 2) * 0.7 + (ro || 0); /* (round 43) ro: a second, wider ring turning the other way */ return { x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, z: o.z + 2.3 + (k % 2) * 0.5 + Math.sin(t * 2.3 + k) * 0.18 }; }
function stepDrones(dt) {
  if (!W.drones || !W.drones.length) return;
  for (const D of W.drones) { const o = W.p[D.o]; D.t -= dt; if (!o || o.dead || o.gone || !inMech(o) || !(mechOf(o).skill === 'drones' || D.fu && fusOf(o))) D.t = Math.min(D.t, 0); if (D.nofire) continue; /* (round 43) a fusion's drones (some only carry parcels / point the guns) */ if (D.t <= 0) { emit({ k: 'drones', o: D.o, t: 0 }); continue; }
    pvpWrap(D.o, () => { PVP_DRONE = true; for (let k = 0; k < BAL.droneN; k++) { D.cd[k] -= dt; /* (round 60) a duel: the drones shoot the other player too */ if (D.cd[k] > 0) continue; D.cd[k] += BAL.droneRate; const q = dronePos(o, k, W.t, D.ro);
      let best = null, bd = BAL.droneRange; for (const z of W.zs) { if (!(z.hp > 0) || z.hidden || z.sleep || z.ck || z.ckF || !zSeen(z) || (z.pv != null && vsHidden(W.p[z.pv], o))) continue; /* (round 64) not someone hiding */ const d = Math.hypot(z.x - q.x, z.y - q.y); if (d < bd && los(q.x, q.y, q.z, z.x, z.y, z.z + z.h * 0.5)) { bd = d; best = z; } }
      if (!best) continue; const tz = best.z + best.h * 0.5; let dx = best.x - q.x, dy = best.y - q.y, dz = tz - q.z; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
      const r = mgunRay(q.x, q.y, q.z, dx, dy, dz, BAL.droneRange + 1); if (r.z) hurtZombie(r.z, BAL.droneDmg * (1 + 0.12 * W.upg), o, dx * 0.15, dy * 0.15, true);
      D.buf.push(k, r2(q.x + dx * r.d), r2(q.y + dy * r.d), r2(q.z + dz * r.d)); } PVP_DRONE = false; });
    if (D.buf.length && W.t - D.eT > 0.1) { emit({ k: 'dsh', o: D.o, s: D.buf }); D.buf = []; D.eT = W.t; } }
  W.drones = W.drones.filter(D => D.t > 0);
}
function mechLock(p, M, far) {
  M = M || mechOf(p); if (!M) return null; const ranged = mechRanged(M) || far, range = far || (ranged ? M.range || 16 : M.reach + 2.4), cmin = ranged ? 0.64 : 0.17, a = p.aim;
  const ok = z => z && z.hp > 0 && !z.hidden && !z.sleep && !(z.ck || z.ckF) && Math.abs(z.z - p.z) < (ranged || ZT[z.k].fly ? 6 : 2.6); /* (round 44) a melee mech locks onto flyers too */
  p._smPt = null; if (mechRanged(M) && !far && (!p.aimPt || p.aimPt.auto) && W.vs !== 'duel') { /* (round 64) no smart aim in a duel */ const sm = mechSmart(p, M, M.range || 16); if (sm) { p._smPt = sm.pt; return sm.z; } } // (round 36k) no hand aim: smart aim
  const pz = p.z + 1.6, lob = M.atk === 'parcel' && !far; let zb = p.aimPt && p.aimPt.zb; /* (round 36j) a lobbed parcel goes over walls: no line of sight needed */
  if (ranged && !far && p.aimPt && !zb) { const A = p.aimPt; let nz = null, nd = 1e9; for (const z of W.zs) { if (!ok(z)) continue; const d = Math.hypot(z.x - A.x, z.y - A.y); if (d < z.r + 0.55 && d < nd) { nd = d; nz = z; } } // (round 36j) a lobbed / explosive mech shot goes where you point: on a zombie = that zombie (led), on the ground = that spot (no auto-lock)
    if (!nz && Math.hypot(A.x - p.x, A.y - p.y) <= range + 1) return null; zb = nz; }
  if (ok(zb) && Math.hypot(zb.x - p.x, zb.y - p.y) <= range + zb.r && (lob || los(p.x, p.y, pz, zb.x, zb.y, zb.z + zb.h * 0.5))) return zb;
  let best = null, bs = -1e9;
  for (const z of W.zs) { if (!ok(z)) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > range + z.r || d < 0.3) continue; const c = Math.cos(angDiff(Math.atan2(dy, dx), a)); if (c < cmin && d > 1.2) continue;
    const sc = c * 1.5 - d / range + (ZT[z.k].fly && !ranged ? -0.5 : 0); if (sc > bs && (lob || los(p.x, p.y, pz, z.x, z.y, z.z + z.h * 0.5))) { bs = sc; best = z; } }
  return best;
}
function mechPunch(p) {
  if (p.gcd > 0 || p.ccStg > 0) return; if (W.fus && W.fus.ultT > W.t && fusOf(p)) return; /* (round 43) a fusion ultimate is running */ const M = mechOf(p); p.gcd = M.rate; if (p.ccLat) shakeOff(p, 1); /* (round 38g) */ p.mside = 1 - (p.mside || 0); if (M.atk === 'mgun') return mechGun(p, M); /* (round 36n) 疾风's machine gun */ if (M.evo) return evoAttack(p, M); /* (round 37) beast form */
  if (M.atk === 'heavy' && fusOf(p) && (fusRole(p) === 'g' || FUS_ALT)) return shieldAttack(p, M); /* (round 43) the module 铁卫 fights with its tower shield */
  p.mcmb = W.t - (p.mlastT || -9) < M.rate + 0.5 ? ((p.mcmb || 0) + 1) % 3 : 0; p.mlastT = W.t; // (round 34d) a quick follow-up continues the combo (the host decides, every screen shows the same move)
  // (round 35) turn to the target (and step in if it is just out of reach) so the blow / shot goes where the zombie is
  const fistN = M.atk === 'heavy' && p.mcmb === 2, /* (round 43) 铁卫: two pounds, then the third blow fires the fist off (the rocket punch, 9 tiles) */ T = mechLock(p, M, fistN ? BAL.rfRange : 0), ranged = mechRanged(M) || fistN; let a = p.aim;
  if (T) { a = Math.atan2(T.y - p.y, T.x - p.x); const d = Math.hypot(T.x - p.x, T.y - p.y), want = M.reach * 0.75;
    if (!ranged && d > want + 0.2 && !airborne(p) && fusRole(p) !== 'g' && !FUS_ALT) { const st = Math.min(d - want, 2.2); mechMove(p, { dash: { dx: Math.cos(a) * st, dy: Math.sin(a) * st, t: 0, T: 0.12 } }); } }
  p.mAim = a; p.mTgt = T ? T.id : -1;
  emit({ k: 'mpunch', o: p.i, s: p.mside, c: p.mcmb, a: r2(a), fm: FUS_ALT ? 1 : 0, sk: fusModSide(p) && Math.abs(angDiff(a, fusFace(p))) > BAL.fBackArc ? 3 : 0 }); /* (round 43) sk 3: the partner's arm strikes behind the body (a backhand) */ /* (round 40d) fm: the capsule module's blow, not the body's */
  if (!ranged && !(M.atk === 'chop' && airborne(p) && fusOf(p)) && (!T || Math.hypot(T.x - p.x, T.y - p.y) > M.reach + T.r + 0.4 || ZT[T.k].fly && Math.abs(T.z - p.z) > 2.6 && Math.hypot(T.x - p.x, T.y - p.y) > M.reach * 0.75)) { const AA = aaPick(p, M); if (AA) { const aa = Math.atan2(AA.y - p.y, AA.x - p.x); p.mAim = aa; if (M.atk === 'heavy' && !fusModSide(p)) { emit({ k: 'mpunch', o: p.i, s: p.mside, c: 2, a: r2(aa), fm: FUS_ALT ? 1 : 0 }); const tt = mechShoot(p, 'fist', AA, aa); p.gcd = Math.max(p.gcd, (tt || 0.3) + BAL.rfBack); return; } emit({ k: 'mpunch', o: p.i, s: p.mside, c: p.mcmb, a: r2(aa), fm: FUS_ALT ? 1 : 0 }); aaShot(p, AA, M.atk === 'heavy' ? 'shield' : 'blade', M.dmg * BAL.aaMul * mechMul()); return; } } /* (round 44) a flyer out of reach: the melee mechs throw something at it (赤刃 a blade wave, 铁卫 its rocket fist) */
  if (M.atk === 'chop' && airborne(p) && fusOf(p)) { bladeWave(p, a, M); return; } /* (round 43) in the air the blade throws a crescent wave */
  if (M.atk === 'rocket' && fusOf(p) && fusFlyKind(W.fus) === 2) { const F = W.fus; F.rc = ((F.rc || 0) + 1) % 4; if (F.rc === 0) { fuseWhirl(p, T, a); return; } } /* (round 43) heavy + wings: every 4th 苍隼 blow fans out a whirlwind */
  if (fistN) { const tt = mechShoot(p, 'fist', T, a); p.gcd = Math.max(p.gcd, (tt || 0.3) + BAL.rfBack); return; } /* (round 43) the arm is empty until the fist comes back */
  if (M.atk === 'rail') return mechRail(p, M, T, a); /* (round 52) 雷霆 */
  if (M.atk === 'rocket' || M.atk === 'cannon' || M.atk === 'parcel') return mechShoot(p, M.atk, T, a);
  (W.dly = W.dly || []).push({ t: 0.13, punch: p.i, c: p.mcmb, a, fm: FUS_ALT ? 1 : 0 }); // the blow lands when the swing does (after the wind-up)
}
// a melee blow lands: every style hits the ground in front of the mech (zombie height), some in a sector, some round a point
function mechPunchHit(p, cmb, aa) {
  if (!inMech(p)) return; const M = mechOf(p), a = aa != null ? aa : p.aim, ca = Math.cos(a), sa = Math.sin(a); let n = 0;
  const stomp = false, hammer = M.atk === 'heavy', dbl = hammer && cmb === 2, cleave = M.atk === 'chop' && cmb === 2, spin = M.atk === 'kick' && cmb === 2; /* (round 36n) 铁卫: every blow pounds the ground (left, right, both fists) */
  const cx = spin ? p.x : p.x + ca * (hammer ? (dbl ? 1.9 : 2.0) : M.reach * 0.7), cy = spin ? p.y : p.y + sa * (hammer ? (dbl ? 1.9 : 2.0) : M.reach * 0.7), R = spin ? 2.7 : hammer ? (dbl ? 3.1 : 2.5) : 0; /* (round 35) hammer 1.7 / r 1.5 → 2.2 / 2.2, stomp r 2.0 → 2.8 */
  for (const z of W.zs) {
    if (z.hp <= 0 || z.hidden || !zReach(z, p, 2.6)) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy);
    let hit; if (R) hit = Math.hypot(z.x - cx, z.y - cy) < R + z.r; else hit = d <= M.reach + z.r && (d <= 0.6 || Math.cos(angDiff(Math.atan2(dy, dx), a)) >= Math.cos(M.arc));
    if (!hit) continue;
    const big = ZT[z.k].boss || ZT[z.k].kaiju, dm = M.dmg * mechMul() * (dbl ? 1.6 : stomp ? 1.1 : hammer || cleave || spin ? 1.3 : 1), k = big ? M.kb * 0.15 : M.kb, ex = R ? z.x - cx : dx, ey = R ? z.y - cy : dy, el = Math.hypot(ex, ey) || 1;
    hurtZombie(z, dm, p, ex / el * k, ey / el * k); z.stun = Math.max(z.stun || 0, big ? 0.05 : dbl ? 1.0 : hammer ? 0.5 : spin ? 0.7 : 0.35); n++;
  }
  // knocks over light stuff in front (fences, barricades; not walls, not what you built)
  const fx = Math.floor(p.x + ca * 1.6), fy = Math.floor(p.y + sa * 1.6);
  if (inMap(fx, fy)) for (let l = p.L; l < p.L + 2 && l < ML; l++) { const i = ci(fx, fy, l); if (W.blk[i] && B[W.blk[i]].brk && !B[W.blk[i]].st && !(W.mine && W.mine.has(i))) { const b0 = W.blk[i], d0 = W.bdir[i]; damageCell(i, M.dmg * 1.5); if (!W.blk[i]) mechScar(i, b0, d0); } }
  emit({ k: 'mhit', o: p.i, h: n ? 1 : 0, x: r2(cx), y: r2(cy), z: r2(p.z + 0.15), g: R || M.atk === 'chop' || M.atk === 'shovel' ? 1 : 0, r: R || 1 }); noiseAt(p.x, p.y, 6, p.z);
}
// (round 34d) ranged mech attacks: 苍隼's shoulder rockets, 重炮's arm cannon, 铁卫's fist cannon (the third blow of its combo).
// A straight shot to the first zombie / wall / where you aim; rockets and the cannon burst there, the fist hits the first zombie hard.
function mechShoot(p, kind, LK, aa) {
  const M = mechOf(p), a = aa != null ? aa : p.aim, fist = kind === 'fist', range = fist ? BAL.rfRange : M.range || 16, side = fist ? -1 : p.mside ? 1 : -1, ca = Math.cos(a), sa = Math.sin(a); /* (round 43) the rocket fist leaves the right (main) hand */
  const fm = fusModSide(p), sh = fm ? (kind === 'rocket' ? [-0.3, side * 1.05, 2.5] : kind === 'cannon' ? [0.85, side * 0.72, 2.8] : kind === 'parcel' ? (W.fus && W.fus.same ? [-0.1, -0.75, 2.4] : [0.05, (W.fus && W.fus.kb === 6 ? -1 : 1) * 0.62, 2.95]) : [1.3, side * 0.6, 1.9]) /* (round 43b) 工蜂 throws from the shoulder it sits on */ : kind === 'rocket' ? [-0.1, side * 0.42, 2.75] : kind === 'cannon' ? [1.5, -0.6, 2.05] : kind === 'parcel' ? [-0.55, side * 0.25, 2.35] : [1.3, side * 0.6, 1.9]; /* (round 43) the partner's shots leave from where its parts sit on the body: rockets off the wings, shells from the shoulder guns, parcels from the backpack */ /* (round 35) rockets from the shoulder pods, shells from the arm barrel's muzzle, parcels off the back rack */ // where it leaves the mech (forward, left, up), at the mech's own size
  const s = fm ? fusBodyS(p) : (MECH_DIM[M.style] || {}).s || 1, sx = p.x + (ca * sh[0] - sa * sh[1]) * s, sy = p.y + (sa * sh[0] + ca * sh[1]) * s, z0 = pZ(p) + sh[2] * s;
  let T = p.aimPt ? { x: p.aimPt.x, y: p.aimPt.y, z: p.aimPt.z } : { x: p.x + ca * 10, y: p.y + sa * 10, z: pZ(p) + 0.6 };
  let flyT = null; { const best = LK && LK.hp > 0 && Math.hypot(LK.x - p.x, LK.y - p.y) <= range + LK.r ? LK : LK === undefined ? mechLock(p, M) : null; if (best && ZT[best.k].fly) flyT = best; /* (round 44) */ // (round 35) the target mechPunch picked (mechLock: a wider cone, in sight)
    if (best && p._smPt) { T = { x: p._smPt.x, y: p._smPt.y, z: p._smPt.z }; p._smPt = null; } /* (round 36k) the smart-aim point already has the lead and the group centre */
    else if (best) { T = { x: best.x, y: best.y, z: best.z + best.h * 0.45 }; // (round 36j) lead it: aim where it will be when the shot arrives (its smoothed velocity × flight time)
      const spd = kind === 'rocket' ? 20 : kind === 'cannon' ? 45 : 0; let tt = 0; for (let it = 0; it < 3; it++) { const d = Math.hypot(T.x - p.x, T.y - p.y); tt = spd ? d / spd : 0.25 + Math.min(range, d) / 14; T.x = best.x + (best.evx || 0) * tt; T.y = best.y + (best.evy || 0) * tt; } } }
  if (kind === 'parcel') { const d = Math.min(range, Math.hypot(T.x - p.x, T.y - p.y)), ex = p.x + Math.cos(Math.atan2(T.y - p.y, T.x - p.x)) * d, ey = p.y + Math.sin(Math.atan2(T.y - p.y, T.x - p.x)) * d, cx = Math.floor(ex), cy = Math.floor(ey), L = inMap(cx, cy) ? gAt(cx, cy) : p.L, gz = L * FH + 0.15, tt = 0.25 + d / 14; // a parcel lobbed in an arc
    const ua = Math.atan2(ey - p.y, ex - p.x), px_ = -Math.sin(ua), py_ = Math.cos(ua), airZ = flyT ? flyT.z + flyT.h * 0.5 : null; /* (round 44) at a flyer the parcels burst up at its height */ /* (round 36n) three parcels a throw: one on the spot, one each side */
    for (let k = 0; k < 3; k++) { const off = k === 0 ? 0 : (k === 1 ? -1 : 1) * (0.9 + rand() * 0.3), fw = k ? frnd(-0.5, 0.5) : 0, x = ex + px_ * off + Math.cos(ua) * fw, y = ey + py_ * off + Math.sin(ua) * fw, c3x = Math.floor(x), c3y = Math.floor(y), L3 = inMap(c3x, c3y) ? gAt(c3x, c3y) : L, g3 = airZ != null ? airZ : L3 * FH + 0.15, t3 = tt * (k ? frnd(0.9, 1.12) : 1);
      emit({ k: 'mrkt', o: p.i, kd: 'parcel', x: r2(sx), y: r2(sy), z: r2(z0), e: [r2(x), r2(y), r2(g3)], t: r2(t3) }); (W.dly = W.dly || []).push({ t: t3, box: 1, x, y, zz: g3, R: airborne(p) && fusOf(p) ? 1.6 : M.blast, /* (round 43) dropped from the air: a wider burst */ dmg: M.dmg * mechMul(), o: p.i }); }
    noiseAt(p.x, p.y, 5, p.z); return; }
  let dx = T.x - sx, dy = T.y - sy, dz = (T.z != null ? T.z : z0 - 1) - z0; const hl = Math.hypot(dx, dy) || 1; dz = clamp(dz / hl, airborne(p) ? -6 : -1.2, flyT ? 2.2 : 0.4) * hl; /* (round 44) steep up at a flyer */ /* (round 36b) from the air it can shoot steeply down (was capped at -1.2: rockets at close targets flew over them) */ const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  const want = Math.min(range, Math.hypot(T.x - sx, T.y - sy) + 0.3), wall = rayWorld(sx, sy, z0, dx, dy, dz, range, { lean: LEAN }); let bd = Math.min(wall.d, p.aimPt && !fist ? want : range), hz = null;
  for (const z of W.zs) { if (z.hp <= 0 || z.hidden) continue; const d = rayBox(sx, sy, z0, dx, dy, dz, z.x - z.r - 0.15, z.y - z.r - 0.15, z.z, z.r * 2 + 0.3, z.r * 2 + 0.3, z.h, bd); if (d >= 0 && d < bd) { bd = d; hz = z; } }
  const ex = sx + dx * bd, ey = sy + dy * bd, ez = Math.max(z0 + dz * bd, 0), spd = kind === 'rocket' ? 20 : kind === 'cannon' ? 45 : 26, tt = bd / spd;
  emit({ k: 'mrkt', o: p.i, kd: kind, x: r2(sx), y: r2(sy), z: r2(z0), e: [r2(ex), r2(ey), r2(ez)], t: r2(tt) });
  const salvo = kind === 'rocket' && airborne(p), dmK = salvo ? BAL.flyRkMul : 1; /* (round 36n) 苍隼 flying: a salvo of three, each harder */
  if (salvo) for (let k = 1; k < BAL.flyRk; k++) { const side2 = k === 1 ? -1 : 1, px_ = -dy, py_ = dx, pl = Math.hypot(px_, py_) || 1, off = 1.3 * side2, x = ex + px_ / pl * off, y = ey + py_ / pl * off, c4x = Math.floor(x), c4y = Math.floor(y), gz4 = inMap(c4x, c4y) ? surfZ(x, y, gAt(c4x, c4y)) + 0.2 : ez, t4 = tt * frnd(1.0, 1.15);
    emit({ k: 'mrkt', o: p.i, kd: kind, x: r2(sx - side2 * 0.3 * sa), y: r2(sy + side2 * 0.3 * ca), z: r2(z0), e: [r2(x), r2(y), r2(gz4)], t: r2(t4) }); (W.dly = W.dly || []).push({ t: t4, x, y, L: Math.max(0, Math.floor(gz4 / FH)), R: M.blast || 1.5, dmg: M.dmg * dmK, o: p.i, shell: 1, zz: gz4 }); }
  if (fist) { (W.dly = W.dly || []).push({ t: tt, rfist: 1, x: ex, y: ey, zz: ez, o: p.i, dmg: M.dmg * BAL.rfMul * mechMul(), R: BAL.rfR }); noiseAt(p.x, p.y, 8, p.z); return tt; } /* (round 43) the rocket fist bursts where it hits: a zombie, a wall or the end of its reach */
  else (W.dly = W.dly || []).push({ t: tt, x: ex, y: ey, L: Math.max(0, Math.floor(ez / FH)), R: M.blast || 1.5, dmg: M.dmg * dmK, o: p.i, shell: 1, zz: ez });
  noiseAt(p.x, p.y, kind === 'cannon' ? 12 : 9, p.z);
}
// (round 44) anti-air: the flyer a melee mech / beast throws at — in the aim cone (or the one you point at), beyond its melee reach, within BAL.aaR, in sight
function aaPick(p, M) { const A = p.aimPt && p.aimPt.zb; if (A && A.hp > 0 && ZT[A.k].fly && Math.hypot(A.x - p.x, A.y - p.y) <= BAL.aaR + A.r) return A;
  let best = null, bs = -1e9; const pz = pZ(p) + 2; for (const z of W.zs) { if (z.hp <= 0 || z.hidden || z.sleep || !ZT[z.k].fly) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > BAL.aaR + z.r) continue;
    const c = Math.cos(angDiff(Math.atan2(dy, dx), p.aim)); if (c < 0.25 && d > 2) continue; if (!los(p.x, p.y, pz, z.x, z.y, z.z + z.h * 0.5)) continue; const sc = c * 2 - d / BAL.aaR; if (sc > bs) { bs = sc; best = z; } } return best; }
// a homing shot at a flyer: lands after its flight time on wherever the flyer is then; kinds look different (blade wave, venom, fire, crescent, water, rock, shield)
function aaShot(p, z, kind, dmg) { const pz = pZ(p) + (MECH_DIM[(MECHS[p.veh] || {}).style] || { s: 1 }).s * 2, d = Math.hypot(z.x - p.x, z.y - p.y, z.z + z.h * 0.5 - pz), t = clamp(d / BAL.aaSpd, 0.08, 0.6);
  (W.dly = W.dly || []).push({ t, aa: 1, zid: z.id, dmg, o: p.i, kind }); emit({ k: 'aa', o: p.i, kd: kind, x: r2(p.x), y: r2(p.y), z: r2(pz), e: [r2(z.x + (z.evx || 0) * t), r2(z.y + (z.evy || 0) * t), r2(z.z + z.h * 0.5)], t: r2(t) }); noiseAt(p.x, p.y, 5, p.z); }
function aaHit(q) { const z = W.zs.find(z2 => z2.id === q.zid), o = W.p[q.o]; if (q.kind === 'missile') { const x = z ? z.x : q.x, y = z ? z.y : q.y; if (x == null) return; const zz = z ? z.z + z.h * 0.4 : 0; explode(x, y, zz, o, BAL.jetMisR, q.dmg); emit({ k: 'boom', x: r2(x), y: r2(y), z: r2(zz), r: BAL.jetMisR }); return; } /* (round 52) a missile: a blast where it lands */ if (!z || z.hp <= 0) return; hurtZombie(z, q.dmg, o, 0, 0); z.stun = Math.max(z.stun || 0, 0.3); if (q.kind === 'venom') { z.psn = Math.max(z.psn || 0, 3); z.psnBy = q.o; } if (q.kind === 'fire') { z.burn = Math.max(z.burn || 0, 2.5); z.burnBy = q.o; }
  emit({ k: 'aahit', kd: q.kind, x: r2(z.x), y: r2(z.y), z: r2(z.z + z.h * 0.5) }); }
// (round 43) 铁卫's rocket fist lands: a burst round the point — everything in it is hurt, flung out and stunned
function rocketFistHit(q) { const o = W.p[q.o]; let n = 0;
  for (const z of W.zs) { if (z.hp <= 0 || z.hidden) continue; const dx = z.x - q.x, dy = z.y - q.y, d = Math.hypot(dx, dy, (z.z + z.h / 2 - q.zz) * 0.7); if (d > q.R + z.r) continue;
    const big = ZT[z.k].boss || ZT[z.k].kaiju, f = 1 - 0.35 * Math.max(0, d - z.r) / q.R, kb = (big ? BAL.rfKB * 0.2 : BAL.rfKB) * f, l = Math.hypot(dx, dy) || 1; hurtZombie(z, q.dmg * f, o, dx / l * kb, dy / l * kb); z.stun = Math.max(z.stun || 0, big ? 0.15 : 0.6); n++; }
  const fx = Math.floor(q.x), fy = Math.floor(q.y), L0 = Math.max(0, Math.floor(q.zz / FH)); if (inMap(fx, fy)) for (let l = L0; l < L0 + 2 && l < ML; l++) { const i = ci(fx, fy, l); if (W.blk[i] && B[W.blk[i]].brk && !B[W.blk[i]].st && !(W.mine && W.mine.has(i))) damageCell(i, q.dmg); }
  emit({ k: 'rfboom', o: q.o, x: r2(q.x), y: r2(q.y), z: r2(q.zz), r: q.R, h: n ? 1 : 0 }); noiseAt(q.x, q.y, 8, q.zz); }
// the skill (grenade key): slam / dash / leap toward v = { x, y }
// (round 52) 雷霆's rail cannon: a straight line through up to 5 zombies (each next one a little less), walls stop it
function mechRail(p, M, T, a) { const s = (MECH_DIM.jet || { s: 1 }).s, pz = pZ(p) + 1.35 * s, ux = Math.cos(a), uy = Math.sin(a), wx = p.x + ux * 0.9, wy = p.y + uy * 0.9;
  const D = Math.min(M.range, rayWorld(wx, wy, pz, ux, uy, 0, M.range, { lean: LEAN }).d + 0.9), hits = [];
  for (const z of W.zs) { if (z.hp <= 0 || z.hidden || !zReach(z, p, 3.2)) continue; const rx = z.x - p.x, ry = z.y - p.y, t = rx * ux + ry * uy; if (t < 0 || t > D + z.r) continue; if (Math.abs(rx * uy - ry * ux) > 0.75 + z.r) continue; hits.push({ z, t }); }
  hits.sort((q1, q2) => q1.t - q2.t); const H = hits.slice(0, M.pierce || BAL.railPierce);
  H.forEach((h, i) => { const big = ZT[h.z.k].boss || ZT[h.z.k].kaiju; hurtZombie(h.z, M.dmg * mechMul() * (1 - i * 0.08), p, ux * (big ? 0.5 : 3), uy * (big ? 0.5 : 3)); h.z.stun = Math.max(h.z.stun || 0, 0.2); });
  const L = H.length >= (M.pierce || BAL.railPierce) ? H[H.length - 1].t + 0.6 : D;
  emit({ k: 'rail', o: p.i, x: r2(wx), y: r2(wy), z: r2(pz), e: [r2(p.x + ux * L), r2(p.y + uy * L), r2(T ? T.z + T.h * 0.5 : pz - 0.6)], n: H.length }); noiseAt(p.x, p.y, 10, p.z); }
function mechSkill(p, v, Mo) { /* (round 40) Mo: a fusion fires another mech's skill */
  const M = Mo || mechOf(p); if ((p.mcd || 0) > 0) { emit({ k: 'deny', p: p.i, why: M.sn + '冷却中（' + Math.ceil(p.mcd) + ' 秒）' }); return; }
  if (p.ccStg > 0) { emit({ k: 'deny', p: p.i, why: '硬直中，马上就好' }); return; } if (p.ccLat) shakeOff(p, 99); /* (round 38g) */
  let tx = v && v.x != null ? v.x : p.x + Math.cos(p.aim) * 8, ty = v && v.y != null ? v.y : p.y + Math.sin(p.aim) * 8;
  const ang = Math.atan2(ty - p.y, tx - p.x), dist = Math.hypot(tx - p.x, ty - p.y);
  if (M.evo) return evoSkill(p, M, ang, dist, tx, ty); /* (round 37) beast skills */
  if (M.skill === 'fly') { // (round 34d) 苍隼: take off / come down
    if (!p.mfly) { if ((p.bat || 0) < 15) { emit({ k: 'deny', p: p.i, why: '电量不够起飞' }); return; } if (skyTop(p.x, p.y) > p.L) { emit({ k: 'deny', p: p.i, why: '头顶有屋顶，飞不起来' }); return; } p.mfly = true; p.alt = 0; p.land = false; p._cz = null; }
    else p.land = true;
    emit({ k: 'mskill', o: p.i, t: 'fly', x: r2(p.x), y: r2(p.y), z: r2(p.z) }); p.mcd = M.cd; return;
  }
  if (M.skill === 'drones') { // (round 36n) 疾风 浮游炮: ten hovering guns orbit you for a while and shoot whatever they can see
    W.drones = (W.drones || []).filter(d => d.o !== p.i); W.drones.push({ o: p.i, t: BAL.droneT, cd: [...Array(BAL.droneN)].map((_, k) => k * BAL.droneRate / BAL.droneN), buf: [], eT: 0 });
    emit({ k: 'drones', o: p.i, t: BAL.droneT }); emit({ k: 'mskill', o: p.i, t: 'drones', x: r2(p.x), y: r2(p.y), z: r2(p.z) });
    p.mcd = M.cd; return;
  }
  if (M.skill === 'parcels') { // (round 34d) 工蜂: a heap of big parcels rains down round the target
    const D = clamp(dist, 3, 12), cx0 = p.x + Math.cos(ang) * D, cy0 = p.y + Math.sin(ang) * D, s2 = (MECH_DIM[M.style] || {}).s || 1;
    const N = BAL.rainN; for (let k = 0; k < N; k++) { const a2 = rand() * Math.PI * 2, r2_ = BAL.rainR * Math.sqrt(rand()), x = cx0 + Math.cos(a2) * r2_, y = cy0 + Math.sin(a2) * r2_, c2x = Math.floor(x), c2y = Math.floor(y), L = inMap(c2x, c2y) ? gAt(c2x, c2y) : p.L, gz = L * FH + 0.2, go = 0.15 + k / N * BAL.rainT; /* (round 36n) a torrent: 36 big parcels poured out over 2 s */
      (W.dly = W.dly || []).push({ t: go, launch: 1, o: p.i, x, y, zz: gz, ft: 0.5 + D / 18, s2 }); }
    emit({ k: 'mskill', o: p.i, t: 'parcels', x: r2(p.x), y: r2(p.y), z: r2(p.z), a: r2(ang) }); p.mcd = M.cd; noiseAt(p.x, p.y, 7, p.z); return;
  }
  if (M.skill === 'throw') { // 工蜂: grab the zombie in front and hurl it at the target
    let g = null, gd = 9; for (const z of W.zs) { if (z.hp <= 0 || z.hidden || z.sleep || ZT[z.k].boss || ZT[z.k].kaiju || z.k === 'boss' || Math.abs(z.z - p.z) > 2) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d < 3.4 && d < gd && Math.cos(angDiff(Math.atan2(dy, dx), p.aim)) > 0.2) { gd = d; g = z; } }
    if (!g) { emit({ k: 'deny', p: p.i, why: '面前没有抓得起来的丧尸（太大的抓不动）' }); return; }
    const D = clamp(dist, 3, 9), lx = p.x + Math.cos(ang) * D, ly = p.y + Math.sin(ang) * D, cx = Math.floor(lx), cy = Math.floor(ly), L = inMap(cx, cy) ? gAt(cx, cy) : p.L;
    g.stun = 2; (W.dly = W.dly || []).push({ t: 0.6, T: 0.6, thr: g.id, x0: g.x, y0: g.y, z0: g.z, x: lx, y: ly, L, o: p.i });
    emit({ k: 'mskill', o: p.i, t: 'throw', x: r2(p.x), y: r2(p.y), z: r2(p.z), a: r2(ang) }); p.mcd = M.cd; return;
  }
  if (M.skill === 'volley') { // 重炮: three shells from the shoulder guns, using the tank's ammo
    const n = Math.min(3, p.shl || 0); if (!n) { emit({ k: 'deny', p: p.i, why: '没炮弹了：商店「武器 · 弹药」里买坦克炮弹' }); return; }
    p.shl -= n; const D = Math.min(18, Math.max(4, dist)), cx0 = p.x + Math.cos(ang) * D, cy0 = p.y + Math.sin(ang) * D, offs = [[0, 0], [1.3, 0.8], [-1.1, -1.0]];
    for (let k = 0; k < n; k++) { const [ox, oy] = offs[k], x = cx0 + ox * Math.cos(ang) - oy * Math.sin(ang), y = cy0 + ox * Math.sin(ang) + oy * Math.cos(ang), c2x = Math.floor(x), c2y = Math.floor(y), L = inMap(c2x, c2y) ? gAt(c2x, c2y) : p.L;
      (W.dly = W.dly || []).push({ t: 0.3 + k * 0.18, x, y, L, R: 2.2, dmg: 110, o: p.i, shell: 1 }); emit({ k: 'cshot', o: p.i, x: r2(p.x), y: r2(p.y), z: r2(p.z + 2.6), e: [r2(x), r2(y), r2(L * FH + 0.3)] }); }
    emit({ k: 'mskill', o: p.i, t: 'volley', x: r2(p.x), y: r2(p.y), z: r2(p.z), a: r2(ang) }); p.mcd = M.cd; noiseAt(p.x, p.y, SIEGE.boomR, p.z); return;
  }
  if (M.skill === 'slam') { // (round 36n) 铁卫 掀地: heaves the ground up all round — everything within 7 is thrown into the air and lands stunned
    const RQ = BAL.quakeR;
    for (const z of W.zs) { if (z.hp <= 0 || z.hidden || Math.abs(z.z - p.z) > 2.5) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > RQ + z.r) continue;
      const Zt = ZT[z.k], big = Zt.boss || Zt.kaiju, f = d < 3 ? 1 : 1 - 0.45 * (d - 3) / (RQ - 3); hurtZombie(z, BAL.quakeDmg * mechMul() * f, p, 0, 0); if (z.hp <= 0) continue;
      z.stun = Math.max(z.stun || 0, big ? 0.7 : 2.0); if (!big && !Zt.fly) { const u = dx / (d || 1), v = dy / (d || 1), out = 1.6 + 1.6 * (1 - d / RQ), T = 0.9; z.air = { t: 0, T, h: 2.0 + 1.4 * (1 - d / RQ), vx: u * out / T, vy: v * out / T }; } }
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + rand() * 0.3, r = 2 + rand() * (RQ - 2), x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r); if (!inMap(x, y)) continue; const i = ci(x, y, p.L); if (W.blk[i] && B[W.blk[i]].brk && !B[W.blk[i]].st && !(W.mine && W.mine.has(i))) { const b0 = W.blk[i], d0 = W.bdir[i]; damageCell(i, 200); if (!W.blk[i]) mechScar(i, b0, d0); } }
    emit({ k: 'mskill', o: p.i, t: 'quake', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: RQ }); noiseAt(p.x, p.y, 14, p.z);
  } else if (M.skill === 'boom') { // (round 52) 雷霆 音爆突进: engines open, a 14-tile rush that throws aside what it hits; a sonic boom goes off where it started
    const D = BAL.boomD, ux = Math.cos(ang), uy = Math.sin(ang), x0 = p.x, y0 = p.y, L0 = p.L;
    for (const z of W.zs) { if (z.hp <= 0 || z.hidden || !zReach(z, p, 2.6)) continue; const rx = z.x - p.x, ry = z.y - p.y, t = clamp(rx * ux + ry * uy, 0, D), off = Math.hypot(rx - ux * t, ry - uy * t); if (off > 1.8 + z.r) continue;
      const big = ZT[z.k].boss || ZT[z.k].kaiju, sg = Math.sign(ux * ry - uy * rx || 1); hurtZombie(z, BAL.boomDmg * mechMul(), p, -uy * sg * (big ? 1 : 7) + ux * (big ? 0 : 2), ux * sg * (big ? 1 : 7) + uy * (big ? 0 : 2)); z.stun = Math.max(z.stun || 0, big ? 0.3 : 1); }
    mechMove(p, { dash: { t: 0, T: 0.42, dx: ux * D, dy: uy * D } });
    (W.dly = W.dly || []).push({ t: 0.22, stomp: 1, x: x0, y: y0, L: L0, R: BAL.boomR, dmg: BAL.boomWave * mechMul(), kb: 9, st: 0.8, o: p.i, ring: 1 });
    emit({ k: 'mskill', o: p.i, t: 'boom', x: r2(x0), y: r2(y0), z: r2(p.z), a: r2(ang), d: D });
  } else if (M.skill === 'dash') {
    const D = Math.min(8, Math.max(3, dist)), ex = p.x + Math.cos(ang) * D, ey = p.y + Math.sin(ang) * D;
    for (const z of W.zs) { if (z.hp <= 0 || z.hidden || !zReach(z, p, 2)) continue; // anything within 1.5 of the path
      const ux = Math.cos(ang), uy = Math.sin(ang), rx = z.x - p.x, ry = z.y - p.y, t = clamp(rx * ux + ry * uy, 0, D), off = Math.hypot(rx - ux * t, ry - uy * t); if (off > 1.5 + z.r) continue;
      const big = ZT[z.k].boss || ZT[z.k].kaiju, sx = -uy * Math.sign(ux * ry - uy * rx || 1); hurtZombie(z, 180 * mechMul(), p, sx * (big ? 1 : 6), (ux * Math.sign(ux * ry - uy * rx || 1)) * (big ? 1 : 6)); z.stun = Math.max(z.stun || 0, big ? 0.2 : 0.8); }
    mechMove(p, { dash: { t: 0, T: 0.32, dx: ex - p.x, dy: ey - p.y } });
    emit({ k: 'mskill', o: p.i, t: 'dash', x: r2(p.x), y: r2(p.y), z: r2(p.z), a: r2(ang) });
  } else { // leap: over roofs to open ground near the target, a shockwave where it lands
    let D = Math.min(12, dist), best = null;
    for (let r = 0; r <= 3 && !best; r++) for (let k = 0; k < 12 && !best; k++) { const a2 = k / 12 * Math.PI * 2, x = p.x + Math.cos(ang) * D + Math.cos(a2) * r, y = p.y + Math.sin(ang) * D + Math.sin(a2) * r, cx = Math.floor(x), cy = Math.floor(y);
      if (!inMap(cx, cy)) continue; const g = gAt(cx, cy); if (skyTop(cx, cy) > g || !standable(cx, cy, g, 'p') || ttAt(cx, cy) === TT.water) continue; best = { x: cx + 0.5, y: cy + 0.5, L: g }; }
    if (!best) { emit({ k: 'deny', p: p.i, why: '那里落不了地：要空旷的地面' }); return; }
    mechMove(p, { jmp: { t: 0, T: 1.05, x0: p.x, y0: p.y, x1: best.x, y1: best.y, L: best.L, h: 4.2, mech: 1 } });
    (W.dly = W.dly || []).push({ t: 1.05, x: best.x, y: best.y, L: best.L, R: 3, dmg: 150, o: p.i });
    emit({ k: 'mskill', o: p.i, t: 'leap', x: r2(p.x), y: r2(p.y), z: r2(p.z), e: [r2(best.x), r2(best.y)] });
  }
  p.mcd = M.cd; noiseAt(p.x, p.y, SIEGE.boomR, p.z);
}
// movement belongs to whoever plays that survivor: do it here, or tell their screen to
function mechMove(p, m) { if ((p.i === ME || p.ai) && NETROLE !== 'guest') { if (m.dash) p.dash = m.dash; if (m.jmp) p.jmp = m.jmp; } else emit({ k: 'mmove', p: p.i, m }); }
// delayed shockwaves (the leap landing)
function stepDelayed(dt) { if (W.vs === 'duel' && W.dly && W.dly.length && PVP_CTX === -1) return pvpWrap(-2, () => stepDelayed0(dt)); return stepDelayed0(dt); } /* (round 59) delayed punches / shells / stomps in a duel */
function stepDelayed0(dt) {
  if (!W.dly || !W.dly.length) return;
  for (const q of W.dly) { q.t -= dt;
    if (q.thr != null) { const z = W.zs.find(z => z.id === q.thr); if (z && z.hp > 0) { const f = clamp(1 - q.t / q.T, 0, 1), gz = surfZ(q.x, q.y, q.L); z.x = lerp(q.x0, q.x, f); z.y = lerp(q.y0, q.y, f); z.z = lerp(q.z0, gz, f) + Math.sin(f * Math.PI) * 3; z.stun = Math.max(z.stun || 0, 0.3);
      if (q.t <= 0) { z.L = q.L; z.z = gz; const o = W.p[q.o]; hurtZombie(z, 200 * mechMul(), o, 0, 0); for (const y of W.zs) { if (y === z || y.hp <= 0 || y.hidden) continue; const d = Math.hypot(y.x - q.x, y.y - q.y); if (d < 2) { hurtZombie(y, 100, o, (y.x - q.x) / (d || 1) * 5, (y.y - q.y) / (d || 1) * 5); y.stun = Math.max(y.stun || 0, 0.8); } } emit({ k: 'slam', x: r2(q.x), y: r2(q.y), z: r2(gz), r: 2 }); emit({ k: 'sfx', n: 'smash', x: q.x, y: q.y }); } } else q.t = 0; continue; } // (round 34b) a thrown zombie flies, then smashes down
    if (q.t > 0) continue; if (q.punch != null) { if (W.p[q.punch]) { FUS_ALT = !!(q.fm && W.fus && W.fus.v && W.fus.a === q.punch); mechPunchHit(W.p[q.punch], q.c, q.a); FUS_ALT = false; } continue; } const o = W.p[q.o];
    if (q.stomp) { if (q.zap) { const gz = surfZ(q.x, q.y, q.L); emit({ k: 'zap', s: 1, r: q.R, e: [r2(q.x + frnd(-0.6, 0.6)), r2(q.y + frnd(-0.6, 0.6)), r2(gz + 10), r2(q.x), r2(q.y), r2(gz)] }); } /* (round 52) 雷鹏's storm: each bolt comes down from the sky */ if (o) { evoRound(o, q.x, q.y, q.R, q.dmg, q.kb || 8, q.st || 1, q.psn, q.psnM, q.ring); if (q.moon) { const gz = surfZ(q.x, q.y, q.L); emit({ k: 'moonfx', x: r2(q.x), y: r2(q.y), z: r2(gz), r: q.R }); if (q.zone) { (W.evz = W.evz || []).push({ k: 'moon', x: q.x, y: q.y, z: gz, r: q.R, t: q.zone, o: q.o, m: q.dmg / 320 }); (W.cz = W.cz || []).push({ k: 5, x: r2(q.x), y: r2(q.y), z: r2(gz), r: q.R, t: q.zone }); emit({ k: 'ezone', zk: 'moon', x: r2(q.x), y: r2(q.y), z: r2(gz), r: q.R, t: q.zone }); } } } continue; } if (q.claw) { if (o && inMech(o)) evoClaw(o, q.a, q.dmg); continue; } if (q.ears) { if (o && inMech(o)) evoEars(o, q.a, q.dmg, q.big); continue; } if (q.earspin) { if (o && inMech(o)) evoEarSpin(o, q.dmg); continue; } /* (round 38d) 玉兔 */ /* (round 37) beast blows */
    if (q.launch) { if (o && inMech(o)) { const ft = q.ft * frnd(0.85, 1.1), sd = rand() < 0.5 ? -1 : 1, ca2 = Math.cos(o.aim), sa2 = Math.sin(o.aim); emit({ k: 'mrkt', o: q.o, kd: 'bigparcel', x: r2(o.x - ca2 * 0.5 * q.s2 - sa2 * sd * 0.3), y: r2(o.y - sa2 * 0.5 * q.s2 + ca2 * sd * 0.3), z: r2(pZ(o) + 2.4 * q.s2), e: [r2(q.x), r2(q.y), r2(q.zz)], t: r2(ft) }); W.dly.push({ t: ft, box: 1, big: 1, x: q.x, y: q.y, zz: q.zz, R: 1.5, dmg: BAL.rainDmg * mechMul(), o: q.o }); } continue; } /* (round 36n) one parcel of the 快递雨 torrent leaves the rack */
    if (q.rfist) { rocketFistHit(q); continue; } /* (round 43) */
    if (q.aa) { aaHit(q); continue; } /* (round 44) */
    if (q.fasm) { fuseAsmBurst(q); continue; } /* (round 47) */
    if (q.sslam) { shieldSlamHit(q); continue; }
    if (q.fsweep) { fuseSweepHit(q); continue; }
    if (q.fistZ != null) { const z = W.zs.find(z => z.id === q.fistZ); if (z && z.hp > 0) { const big = ZT[z.k].boss || ZT[z.k].kaiju; hurtZombie(z, 140 * mechMul(), o, q.dx * (big ? 2 : 9), q.dy * (big ? 2 : 9)); z.stun = Math.max(z.stun || 0, big ? 0.2 : 1); emit({ k: 'mhit', o: q.o, h: 1, x: r2(z.x), y: r2(z.y), z: r2(z.z + 0.8), r: 1 }); } continue; }
    if (q.shell) { explode(q.x, q.y, q.zz != null ? q.zz : surfZ(q.x, q.y, q.L) + 0.3, o, q.R, q.dmg); continue; }
    if (q.box) { let n = 0; for (const z of W.zs) { if (z.hp <= 0 || z.hidden || Math.abs(z.z - q.zz) > 2) continue; const dx = z.x - q.x, dy = z.y - q.y, d = Math.hypot(dx, dy); if (d > q.R + z.r) continue; const big = ZT[z.k].boss || ZT[z.k].kaiju; hurtZombie(z, q.dmg * (d < q.R * 0.5 ? 1 : 0.7), o, dx / (d || 1) * (big ? 1 : 4), dy / (d || 1) * (big ? 1 : 4)); z.stun = Math.max(z.stun || 0, big ? 0.1 : q.big ? 0.8 : 0.3); n++; } emit({ k: 'mhit', o: q.o, h: n ? 1 : 0, x: r2(q.x), y: r2(q.y), z: r2(q.zz), g: 1, r: q.R, box: q.big ? 2 : 1 }); continue; } // (round 34d) a parcel smashes down
    for (const z of W.zs) { if (z.hp <= 0 || z.hidden || Math.abs(z.z - surfZ(q.x, q.y, q.L)) > 2) continue; const dx = z.x - q.x, dy = z.y - q.y, d = Math.hypot(dx, dy); if (d > q.R) continue; const big = ZT[z.k].boss || ZT[z.k].kaiju; hurtZombie(z, q.dmg, o, dx / (d || 1) * (big ? 2 : 8), dy / (d || 1) * (big ? 2 : 8)); z.stun = Math.max(z.stun || 0, big ? 0.4 : 1.2); }
    emit({ k: 'boom', x: r2(q.x), y: r2(q.y), z: r2(surfZ(q.x, q.y, q.L) + 0.2), s: 1 }); }
  W.dly = W.dly.filter(q => q.t > 0);
}
// (round 31) tank cannon: a shell flies flat from the muzzle to the first thing in the way (or where you aim) and bursts there
function tankFire(p) {
  if (p.gcd > 0) return;
  if (!(p.shl > 0)) { if (!(p.emptyT > 0)) { p.emptyT = 1.5; emit({ k: 'deny', p: p.i, why: '坦克没炮弹了：商店「武器 · 弹药」里买' }); } return; }
  p.gcd = BAL.tankRate; p.shl--;
  const a = p.aim, z0 = pZ(p) + 0.82, sx = p.x + Math.cos(a) * 1.4, sy = p.y + Math.sin(a) * 1.4;
  const T = p.aimPt || { x: sx + Math.cos(a) * 10, y: sy + Math.sin(a) * 10, z: z0 - 0.5 };
  let dx = T.x - sx, dy = T.y - sy, dz = T.z - z0; const hl = Math.hypot(dx, dy) || 1; dz = clamp(dz / hl, -0.3, 0.6) * hl; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  const want = Math.min(BAL.tankRange, Math.hypot(T.x - sx, T.y - sy, T.z - z0) + 0.2), wall = rayWorld(sx, sy, z0, dx, dy, dz, BAL.tankRange, { lean: LEAN }); let bd = Math.min(wall.d, p.aimPt ? want : BAL.tankRange);
  for (const z of W.zs) { if (z.hp <= 0) continue; const d = rayBox(sx, sy, z0, dx, dy, dz, z.x - z.r, z.y - z.r, z.z, z.r * 2, z.r * 2, z.h, bd); if (d >= 0 && d < bd) bd = d; }
  const ex = sx + dx * bd, ey = sy + dy * bd, ez = Math.max(z0 + dz * bd, 0);
  emit({ k: 'cshot', o: p.i, x: r2(sx), y: r2(sy), z: r2(z0), e: [r2(ex), r2(ey), r2(ez)] });
  explode(ex, ey, ez, p, BAL.tankR, BAL.tankDmg); noiseAt(p.x, p.y, SIEGE.boomR, p.z);
}
function skyTop(x, y) {
  x = Math.floor(x); y = Math.floor(y); if (!inMap(x, y)) return 0;
  for (let L = ML - 1; L >= 0; L--) { const i = ci(x, y, L), b = W.blk[i]; if (b && B[b].P) return Math.min(ML - 1, L + 1); if (L > 0 && W.slab[i]) return L; }
  return 0;
}
// (round 32) getting off a back seat: if the seat was over something you can't stand in (a railing, a crate), step onto the driver's spot or the nearest free one
function offSeat(p, d) {
  const fx = Math.floor(p.x), fy = Math.floor(p.y); if (p.L <= skyTop(p.x, p.y) && standable(fx, fy, p.L, 'p')) return;
  if (d && !d.gone && standable(Math.floor(d.x), Math.floor(d.y), d.L, 'p') && !airborne(d)) { p.x = d.x; p.y = d.y; p.L = d.L; }
  else { const t = landSpot(p.x, p.y); if (t) { p.x = t[0]; p.y = t[1]; p.L = skyTop(t[0], t[1]); } }
  p.z = pZ(p); p.zv = p.z;
}
const landOK = (x, y) => { x = Math.floor(x); y = Math.floor(y); return inMap(x, y) && standable(x, y, skyTop(x, y), 'p'); };
function landSpot(x, y) { let best = null, bd = 1e9; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const cx = Math.floor(x) + dx, cy = Math.floor(y) + dy, d = dx * dx + dy * dy; if (d < bd && landOK(cx, cy)) { bd = d; best = [cx + 0.5, cy + 0.5]; } } return best; }
// take off only from the ground or a roof: nothing overhead, and some fuel
const fuelK = v => v === 7 ? 'jfuel' : 'fuel'; /* (round 52) the fighter has its own tank */
function flyOK(p, v) { v = v || p.veh; const nm = VEH[v] ? VEH[v].name : '飞机';
  if (skyTop(p.x, p.y) > p.L) { emit({ k: 'deny', p: p.i, why: nm + '只能在地面或楼顶起飞：头顶不能有屋顶' }); return false; }
  if (!((p[fuelK(v)] != null ? p[fuelK(v)] : VEH[v].fuel) > 0.5)) { emit({ k: 'deny', p: p.i, why: nm + '没油了：进楼里按 F 加油' }); return false; }
  return true;
}
// owner-side flight: glide where you steer, hover 2.2 floors over whatever is below (looking ahead so it climbs before a building), come down when landing
function flyStep(p, dt) {
  const I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1, V = VEH[p.veh];
  p.spool = p.mform === 1 ? 2 : (p.spool || 0) + dt; // (round 30) 1.2 s of rotor spin-up on the ground first: time for a teammate to hop in the back (34d: 苍隼's jets don't need it)
  let lx = I.mx * k, ly = I.my * k, hold = false;
  if (V.jet && p.mform !== 1) { p.spool = 2; /* (round 52) the fighter: no hovering — it turns at a limited rate toward where you steer and keeps flying when you let go */
    if (p._jh == null) p._jh = Math.hypot(p.vx, p.vy) > 0.3 ? Math.atan2(p.vy, p.vx) : p.aim;
    if (m > 0.2) { const d = angDiff(p._jh, Math.atan2(ly, lx)); p._jh += clamp(d, -BAL.jetTurn * dt, BAL.jetTurn * dt); } /* (round 54) was angDiff(target, heading): it turned away from where you steered */
    const thr = p.land ? 0.5 : m > 0.2 ? 1 : BAL.jetMin; lx = Math.cos(p._jh) * thr; ly = Math.sin(p._jh) * thr; }
  else p._jh = null;
  if (p.land && !landOK(p.x, p.y)) { const t = landSpot(p.x, p.y); if (t) { const dx = t[0] - p.x, dy = t[1] - p.y, d = Math.hypot(dx, dy) || 1; lx = dx / d; ly = dy / d; } hold = p.alt < 0.35; } // (round 31) never set down on a car, a crate or a fence: slide to the nearest spot you can stand on
  p.alt = clamp((p.alt || 0) + (p.land ? (hold ? 0 : -BAL.flyDrop) : p.spool > 1.2 ? BAL.flyClimb : 0) * dt, 0, 1);
  const spd = BAL.pSpeed * (p.mform === 1 ? mechOf(p).spd * 1.15 : V.spd) * (0.3 + 0.7 * p.alt) * (p.land ? 0.7 : 1), a = Math.min(1, dt * 3.5);
  p.vx = lerp(p.vx, lx * spd, a); p.vy = lerp(p.vy, ly * spd, a);
  const nx = clamp(p.x + p.vx * dt, 1.5, MW - 1.5), ny = clamp(p.y + p.vy * dt, 1.5, MH - 1.5);
  if (skyTop(nx, ny) * FH <= p.z + 0.25) { p.x = nx; p.y = ny; } else { p.vx *= 0.3; p.vy *= 0.3; }  // low down, a wall still stops you
  let top = 0; const ax = p.x + p.vx * 0.7, ay = p.y + p.vy * 0.7;
  for (const [qx, qy] of [[p.x, p.y], [ax, ay]]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) top = Math.max(top, skyTop(qx + dx, qy + dy));
  const g = skyTop(p.x, p.y), gz = surfZ(p.x, p.y, g), cz = (top + BAL.flyHover) * FH;
  p._cz = p._cz == null ? cz : lerp(p._cz, cz, Math.min(1, dt * (cz > p._cz ? 3 : 0.7)));
  p.z = lerp(gz, Math.max(p._cz, gz + 0.6), ease(p.alt)); p.zv = p.z; p.jz = 0;
  p.L = p.alt <= 0 ? g : clamp(Math.floor(p.z / FH + 0.01), g, ML - 1);
  p.anim += dt * 3;
}

/* ---------- player movement (owner-side) ---------- */
function stepMove(p, dt) {
  if (p.dead || p.gone) return;
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (W.fus && fusRole(p) === 'g') { fuseSnap(p); return; } /* (round 40) the gunner rides inside the fused body */
  if (p._wasPass != null && p._wasPass >= 0 && !(p.pass >= 0)) offSeat(p, W.p[p._wasPass]); p._wasPass = p.pass; // (round 32) however the back seat ended (landing, the driver went down, synced from the host), step off onto free ground
  // riding pillion on a teammate's motorbike: sit just behind the driver
  if (p.pass != null && p.pass >= 0) {
    const d = W.p[p.pass];
    if (!d || !d.ride || !vehSeats(d) || d.dead || d.down || d.gone) { p.pass = -1; offSeat(p, d); }
    else { const a = d._ly != null ? d._ly : Math.atan2(d.vy || 0, d.vx || 1); p.x = d.x - Math.cos(a) * PILLION; p.y = d.y - Math.sin(a) * PILLION; /* (round 26) was -d._ly: the pillion sat mirrored, off the bike */ p.L = d.L; p.z = d.z; p.zv = d.zv; p.vx = d.vx; p.vy = d.vy; p._ly = d._ly; return; }
  }
  if (airborne(p)) { flyStep(p, dt); return; } // (round 29)
  p.spool = 0;
  const I = p.inp, m = Math.hypot(I.mx, I.my), k = m > 1 ? 1 / m : 1;
  if (p.jmp) { // mid-vault / mid-jump: a scripted arc
    const J = p.jmp; J.t += dt; const f = Math.min(1, J.t / J.T);
    if (J.k === 6) { const fu = Math.min(1, f / 0.8), fo = Math.max(0, (f - 0.8) / 0.2), wx = lerp(J.x0, J.x1, 0.32), wy = lerp(J.y0, J.y1, 0.32); /* (round 55) spider: up the wall face, then over the top */
      p.x = fo > 0 ? lerp(wx, J.x1, fo) : lerp(J.x0, wx, Math.min(1, fu * 5)); p.y = fo > 0 ? lerp(wy, J.y1, fo) : lerp(J.y0, wy, Math.min(1, fu * 5)); p.jz = J.up * FH * fu + Math.sin(fo * Math.PI) * 0.15; }
    else { p.x = lerp(J.x0, J.x1, f); p.y = lerp(J.y0, J.y1, f); p.jz = Math.sin(f * Math.PI) * J.h + (J.up ? J.up * FH * f : 0); } // J.up: floors gained (jump pad), eased in so the landing doesn't pop
    p.vx = (J.x1 - J.x0) / J.T; p.vy = (J.y1 - J.y0) / J.T; p.anim += dt * 6;
    if (f >= 1) { const drop = p.L - J.L; p.L = J.L; p.jmp = null; p.jz = 0; p.vx *= 0.3; p.vy *= 0.3; if (drop > 0 || J.k) emitLocal('land'); }
    p.z = pZ(p); return;
  }
  if (p.dash) { const D = p.dash, f = Math.min(dt, D.T - D.t) / D.T; moveEnt(p, D.dx * f, D.dy * f, 'p', true); D.t += dt; if (D.t >= D.T) p.dash = null; p.z = pZ(p); p.anim += dt * 8; return; }
  if (p.L > 0 && p.L > skyTop(p.x, p.y)) { p.L = skyTop(p.x, p.y); p.z = pZ(p); } // (round 31) knocked down mid-air, or a save made in flight: fall to what is below
  if (unstick(p, dt)) return; /* (round 46) inside a solid block (e.g. pushed into a hillside from a room): out to the nearest place you can stand */
  const spd = BAL.pSpeed * (p.bumpT > 0 && groundVeh(p) ? BAL.vehBumpSlow : 1) * (p._swT > W.t && groundVeh(p) ? VS.zk.swarmSlow : 1) /* (round 65) the king's zombies hanging on */ * (W.vs === 'zk' && !p.zk && W.cz && W.cz.length && zkSwampAt(p) ? VS.zk.swampSlow : 1) * (W.vs === 'zk' ? zkSlowP(p) * (p._hbT > W.t ? (p.ride ? VS.zk.chase.burstV : VS.zk.chase.burst) : 1) : 1) /* (round 67) 尸毒; (round 76) a burst of speed after the king hits you */ /* (round 65) 腐沼 (k 6 only slows survivors) */ * (p.down ? 0.22 : 1) * (p.medT > 0 && !p.ride ? 0.45 : 1) * (p.build ? 0.9 : 1) * (inMud(p.x, p.y, p.L) && !(p.ride && VEH[p.veh] && VEH[p.veh].mud) && !(!p.ride && armOn(p, AS_SP, 2)) ? MUD_SLOW : 1) * (p.ride && VEH[p.veh] ? (inMech(p) ? mechOf(p).spd * (p.spinT > 0 ? 1.7 : 1) * (W.fus && fusOf(p) ? fusSpd(W.fus) : 1) : VEH[p.veh].spd) : 1) * (p.mtr > 0 ? 0 : 1) * (p._grabT > W.t ? 0 : 1) * (W.vs === 'zk' && !p.zk ? zkClutch(p).m : 1) /* (round 90e) 强化 zombies grasping */ * (p._twT > W.t && p.ride && !inMech(p) ? VS.zk.day.trap.vehSlow : 1) /* (round 86) a trap cracking open: hands on the wheels */ /* (round 79) a trap's hand holds you */ * (p.amT > W.t ? STG.amel[AS_MU].slow : 1) /* (round 81) mid-flurry */ * ccSpeed(p) * (!p.ride ? armSpd(p) : 1) * (!inMech(p) && !(!p.ride && armOn(p, AS_SP, 2)) ? zoneMul(p) : 1); /* (round 80) only ground zones slow you, the strongest one counts */ /* (round 53) armour sets: legs / 疾光 stride; 抓地腿甲 ignores mud and goo */ /* (round 41) goo (a guest checks the puddles itself) */ /* (round 38k/l) leg armour */ // (round 34b) standing still while it transforms; (round 38g) staggered / slowed / climbers on it
  const tx = I.mx * k * spd, ty = I.my * k * spd, a = Math.min(1, dt * 14);
  p.vx = lerp(p.vx, tx, a); p.vy = lerp(p.vy, ty, a);
  p.kbx *= Math.max(0, 1 - dt * 6); p.kby *= Math.max(0, 1 - dt * 6);
  p.dropped = 0; p.edgeWant = 0;
  const wv = groundVeh(p) ? 'v' : 'p'; /* (round 49) */
  const ox = p.x, oy = p.y, oL = p.L; moveEnt(p, (p.vx + p.kbx) * dt, (p.vy + p.kby) * dt, wv, true);
  vehJolt(p, dt, wv);
  if (!p.ride && !p.down && !p.jmp && !p.build && p.medT <= 0 && armOn(p, AS_FL, 2) && m > 0.5) { const fF = armFullS(p, AS_FL); p.blT = (p.blT || 0) + dt; if (p.blT >= (fF ? BAL.blinkTF : BAL.blinkT)) { p.blT = 0; blink(p, I.mx / m, I.my / m, fF ? BAL.blinkDF : BAL.blinkD); } } else p.blT = Math.min(p.blT || 0, 0.15); /* (round 55) 疾光: blink forward */
  if (p.ride && VEH[p.veh] && (VEH[p.veh].outdoor || p.mform === 1) && skyTop(p.x, p.y) > p.L + (wv === 'v' && VEH_OVER.has(blkAt(Math.floor(p.x), Math.floor(p.y), p.L)) ? 1 : 0)) { /* (round 49) a rock under the tank isn't a roof */ p.x = ox; p.y = oy; p.L = oL; p.vx *= 0.2; p.vy *= 0.2; } // (round 31) the tank doesn't fit under a roof
  if (inMech(p) && !p.jmp && !airborne(p)) { const r = 0.8 * ((MECH_DIM[mechOf(p).style] || {}).s || 1); // (round 34d) rocks, bushes, fences, trees in the way get flattened, not in the way
    for (const [ox2, oy2] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) { const cx = Math.floor(p.x + ox2 + p.vx * 0.12), cy = Math.floor(p.y + oy2 + p.vy * 0.12); if (!inMap(cx, cy)) continue;
      const i = ci(cx, cy, p.L), b = W.blk[i]; if (b && MECH_CRUSH.has(b)) { p._crT = p._crT || {}; if (!(p._crT[i] > W.t)) { p._crT[i] = W.t + 0.6; act('crush', i); } } } }
  p.edgeK = p.edgeWant; p.edgeT = p.edgeWant && m > 0.3 ? (p.edgeT || 0) + dt : 0;
  // keep pushing into a low obstacle (or a wall) to vault over it
  let vk = 0;
  if (p.bump >= 0 && m > 0.5 && !p.down) {
    const bx = cx_(p.bump) - Math.floor(p.x), by = cy_(p.bump) - Math.floor(p.y);
    const jt = Math.abs(bx) + Math.abs(by) === 1 && (bx * I.mx + by * I.my) / m > 0.7 ? jumpTarget(p, bx, by) : null; /* (round 46) k 5: climb up a terrace edge */
    if (jt) { vk = jt.k === 5 || jt.k === 6 ? 5 : vaultKind(W.blk[p.bump]); p.vaultT = (p.vaultT || 0) + dt; if (p.vaultT >= (vk === 2 ? 0.2 : vk === 5 ? (!p.ride && armOn(p, AS_SP, 1) ? 0.03 : 0.15) : 0.06)) { p.vaultT = 0; startJump(p, bx, by); } }
  }
  if (!vk) p.vaultT = 0; else p.edgeK = 3;
  // (round 23, no jump button any more) running at a one-tile gap leaps it; walking up to the edge and pushing still drops you down it
  p.runT = m > 0.6 ? (p.runT || 0) + dt : 0;
  if (!vk && p.edgeWant && m > 0.6 && !p.down && !p.ride && p.runT > 0.35 && p.edgeT <= dt * 1.5) {
    const ax = Math.abs(I.mx), ay = Math.abs(I.my), dx = ax > ay * 1.6 ? Math.sign(I.mx) : 0, dy = ay > ax * 1.6 ? Math.sign(I.my) : 0;
    if (dx || dy) { const t = jumpTarget(p, dx, dy); if (t && t.k === 3) startJump(p, dx, dy); }
  }
  if (p.dropped) emitLocal('land');
  // a jump pad under your feet (round 22): fling yourself the way you're going; the host takes the pad away
  if ((p.padCD = Math.max(0, (p.padCD || 0) - dt)) <= 0 && !p.down && !p.ride && W.blk[ci(Math.floor(p.x), Math.floor(p.y), p.L)] === 56) {
    const t = padTarget(p), px = Math.floor(p.x), py = Math.floor(p.y), pl = p.L; p.padCD = 0.6;
    if (t) { p.jmp = { t: 0, T: 0.5 + t.d * 0.06, x0: p.x, y0: p.y, x1: t.x, y1: t.y, L: t.L, h: 1.2 + t.d * 0.12 + Math.max(0, t.L - p.L) * 0.4, up: t.L - p.L, k: 4 }; emitLocal('jump'); if (typeof act === 'function' && p.i === ME) act('pad', { x: px, y: py, l: pl }); else doAct(p, 'pad', { x: px, y: py, l: pl }); }
  }
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 0.3) p.anim += dt * sp * 2.6; else p.anim = lerp(p.anim, Math.round(p.anim / Math.PI) * Math.PI, Math.min(1, dt * 8));
  p.z = pZ(p);
}
// (round 34d) a thrown grenade only bounces off what is as tall as it is: it sails over rocks, bushes, logs, fences, crates
const NADE_LOW = { 21: 0.45, 27: 0.6, 29: 0.4, 32: 0.6, 39: 0.4, 40: 0.4, 41: 0.6, 26: 0.55, 36: 0.45, 37: 0.74, 25: 0.95 };
function nadeStop(blk, hz) { if (!blk) return false; if (solidFor(blk, 'b') && !NADE_LOW[blk] && !B[blk].low) return true; if (!solidFor(blk, 'b') && !solidFor(blk, 'p')) return false; const h = B[blk].low || NADE_LOW[blk]; return h ? hz < h : true; }
/* ---------- vaulting and jumping (local to each player, like walking) ---------- */
function vaultKind(b) { if (!b) return 0; const Bb = B[b]; if (Bb.vault || b === 27 || b === 29 || b === 26 || b === 32 || b === 37 || b === 21 || b === 39 || b === 40) return 1; /* (round 34d) you hop over rocks, scrap and logs */ if (b === 1 || b === 2 || b === 3 || b === 8 || b === 24 || b === 31 || b === 40) return 2; return 0; }
// (round 46) a player whose feet are inside something solid (terrain, a wall) for a quarter second is moved to the nearest cell they can stand in —
// same floor first, then one up (the hill top) or down; a mech pushing through something it crushes is left alone
// (round 49) on a ground vehicle (not a mech, not flying): rocks, fences, rubble, bins, scrap and logs are rolled over
function groundVeh(p) { return !!(p.ride && VEH[p.veh] && !inMech(p) && !airborne(p) && !p.mfly); }
// rolling over clutter: the body rides up onto it (with a little shake) and you go at 80 % until you're off it
function vehJolt(p, dt, wv) {
  if (wv !== 'v') { if (p.bumpT > 0) { p.bumpT = 0; if (!p.jmp) p.jz = 0; } return; }
  const cx = Math.floor(p.x), cy = Math.floor(p.y), on = inMap(cx, cy) && VEH_OVER.has(W.blk[ci(cx, cy, p.L)]), u0 = p.bumpT || 0;
  if (on && u0 <= 0) emitLocal('land');
  const u = p.bumpT = on ? Math.min(1, u0 + dt / 0.1) : Math.max(0, u0 - dt / BAL.vehBumpT);
  p.jz = u > 0 ? u * (BAL.vehBumpZ + (on ? 0.035 * Math.sin(W.t * 38) : 0)) : 0;
}
// the same jolt drawn for a teammate (their own machine moves them; it isn't in the snapshot)
function vehJoltVis(p, dt) { const cx = Math.floor(p.x), cy = Math.floor(p.y), on = groundVeh(p) && inMap(cx, cy) && VEH_OVER.has(W.blk[ci(cx, cy, p.L)]);
  p._vj = on ? Math.min(1, (p._vj || 0) + dt / 0.1) : Math.max(0, (p._vj || 0) - dt / BAL.vehBumpT); if (p._vj > 0) p.rjz = Math.max(p.rjz || 0, p._vj * (BAL.vehBumpZ + (on ? 0.035 * Math.sin(W.t * 38) : 0))); }
function unstick(p, dt) {
  if (p.jmp || p.dead || airborne(p) || p.mfly) { p.stuckT = 0; return false; }
  const cx = Math.floor(p.x), cy = Math.floor(p.y); if (!inMap(cx, cy)) return false; const b = W.blk[ci(cx, cy, p.L)];
  if (!b || enterable(cx, cy, p.L, groundVeh(p) ? 'v' : 'p') || (inMech(p) && MECH_CRUSH.has(b))) { p.stuckT = 0; return false; }
  const over = VEH_OVER.has(b); /* (round 49) got off a vehicle on top of a rock / fence: just step off it, no message */
  p.stuckT = (p.stuckT || 0) + dt; if (p.stuckT < (over ? 0 : 0.25)) return false;
  const s = freeSpot(p.x, p.y, p.L); p.stuckT = 0; if (!s) return false;
  p.x = s.x; p.y = s.y; p.L = s.L; p.z = pZ(p); p.vx = p.vy = 0; p.kbx = p.kby = 0; p.dash = null; if (p.ride && W.fus && fusOf(p)) for (const q of W.p) if (q && q !== p && fusOf(q)) { q.x = p.x; q.y = p.y; q.L = p.L; q.z = p.z; }
  if (p.i === ME && !over) toast('卡进墙里了，已经把你挪出来', '#ffd27a'); return true; }
function freeSpot(x, y, L) { const x0 = Math.floor(x), y0 = Math.floor(y); let best = null, bs = 1e9;
  for (let r = 0; r <= 6 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const xx = x0 + dx, yy = y0 + dy; if (!inMap(xx, yy)) continue;
    for (const l of [L, L + 1, L - 1, L + 2, L - 2]) { if (l < 0 || l >= ML || !standable(xx, yy, l, 'p')) continue; const sc = Math.hypot(xx + 0.5 - x, yy + 0.5 - y) + Math.abs(l - L) * 0.7; if (sc < bs) { bs = sc; best = { x: xx + 0.5, y: yy + 0.5, L: l }; } } }
  return best; }
function climbTarget(p, cx, cy, ax, ay, L) { /* (round 46) terrace edges; (round 53) 蜘蛛装甲 climbs anything — checked before vaulting, so a spider goes up onto a crate instead of over it */
  const bb = W.blk[ci(ax, ay, L)], spB = !p.ride && armOn(p, AS_SP, 1), spF = !p.ride && armFullS(p, AS_SP); /* (round 53) 蜘蛛装甲: legs climb any one-high block; the full set two at once */
    if (spB && bb && B[bb].P) { const mh = spF ? BAL.spClimbF : 2; let h = 0; while (h < mh && L + h < ML && W.blk[ci(ax, ay, L + h)] && B[W.blk[ci(ax, ay, L + h)]].P) h++; /* (round 55) wall crawl: up the face of the wall to its top (or the first opening) */
      let ok = h >= 1 && L + h < ML && standable(ax, ay, L + h, 'p'); for (let l = 1; ok && l <= h; l++) if (!enterable(cx, cy, L + l, 'p') || W.slab[ci(cx, cy, L + l)]) ok = false;
      if (ok) return { x: ax + 0.5, y: ay + 0.5, L: L + h, T: 0.25 + 0.22 * h, h: 0.15, k: 6, up: h }; }
    if ((bb === 20 || bb === 24) && L + 1 < ML && !(p.ride && !inMech(p)) && standable(ax, ay, L + 1, 'p') && enterable(cx, cy, L + 1, 'p') && !W.slab[ci(cx, cy, L + 1)]) return { x: ax + 0.5, y: ay + 0.5, L: L + 1, T: inMech(p) ? 0.5 : 0.42, h: 0.4, k: 5, up: 1 };
  return null; }
// (round 55) 疾光 blink: a short instant step forward, in small slices so walls and drops still stop it
function blink(p, ux, uy, D) { const x0 = p.x, y0 = p.y; for (let d = 0; d < D - 1e-6; d += 0.2) { const L0 = p.L, qx = p.x, qy = p.y; moveEnt(p, ux * Math.min(0.2, D - d), uy * Math.min(0.2, D - d), 'p', false); if (p.L !== L0) { p.x = qx; p.y = qy; p.L = L0; break; } if (Math.hypot(p.x - qx, p.y - qy) < 0.06) break; }
  if (Math.hypot(p.x - x0, p.y - y0) > 0.3) { p.z = pZ(p); p.blN = (p.blN || 0) + 1; emitLocal('pblink'); } }
// (round 56) switching in the air: another plane takes over at once (still flying, its own fuel); a ground vehicle / mech: it comes down and you are in that one on touchdown
function airSwitch(p, v) { if (fusOf(p) || p.evoOn) { emit({ k: 'deny', p: p.i, why: fusOf(p) ? '合体中不能换车' : '神兽形态不能换车' }); return; }
  if (VEH[v].fly) { const fk = fuelK(v); if (!((p[fk] != null ? p[fk] : VEH[v].fuel) > 0.5)) { emit({ k: 'deny', p: p.i, why: VEH[v].name + '没油了：进楼里按 F 加油' }); return; }
    p.veh = v; p.mform = 0; p.mtr = 0; p.mfly = false; p.land = false; p.swV = 0; p._jh = null; p.spool = 2; p.alt = Math.max(p.alt || 0, 0.6); if (!vehSeats(p)) for (const q of W.p) if (q.pass === p.i) q.pass = -1;
    emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); emit({ k: 'vswap', p: p.i, v, air: 1 }); return; }
  /* (round 78) a ground vehicle / mech: no more waiting to come down — you drop onto the ground below (or the nearest open spot) already in it */
  let x = p.x, y = p.y; if (!landOK(x, y)) { let b = null; for (let r = 1; r <= 6 && !b; r++) for (let k = 0; k < 16 && !b; k++) { const a = k / 16 * 6.283, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r; if (landOK(qx, qy)) b = [Math.floor(qx) + 0.5, Math.floor(qy) + 0.5]; } if (!b) { p.land = true; p.swV = v; emit({ k: 'vswap', p: p.i, v, air: 0 }); return; } x = b[0]; y = b[1]; }
  const g = skyTop(x, y); p.x = x; p.y = y; p.L = g; p.z = surfZ(x, y, g); p.alt = 0; p.land = false; p.swV = 0; p._jh = null; p.vx *= 0.3; p.vy *= 0.3;
  if (p.mfly) { p.mfly = false; p.mform = 0; p.mtr = 0; } else p.ride = false;
  emit({ k: 'tp', p: p.i, x: r2(x), y: r2(y), l: g, gr: 1 }); emit({ k: 'sfx', n: 'land', x, y, o: p.i }); emit({ k: 'zland', x: r2(x), y: r2(y), z: r2(p.z) });
  doAct(p, 'ride', v); emit({ k: 'vswap', p: p.i, v, air: 2 }); }
function jumpTarget(p, dx, dy) {
  const cx = Math.floor(p.x), cy = Math.floor(p.y), L = p.L, ax = cx + dx, ay = cy + dy, bx = cx + 2 * dx, by = cy + 2 * dy;
  if (!inMap(ax, ay)) return null;
  const vk = vaultKind(W.blk[ci(ax, ay, L)]);
  const land = (x, y) => { if (!inMap(x, y)) return -1; for (let l = L; l >= Math.max(0, L - 2); l--) { if (standable(x, y, l, 'p')) return l; if (!enterable(x, y, l, 'p')) return -1; } return -1; };
  if (!p.ride && armOn(p, AS_SP, 1)) { const c = climbTarget(p, cx, cy, ax, ay, L); if (c) return c; }
  if (vk) {
    if (vk === 2 && L + 1 < ML && (W.blk[ci(ax, ay, L + 1)] || W.slab[ci(ax, ay, L + 1)])) return null; // that wall goes up to the ceiling
    const l2 = land(bx, by); if (l2 >= 0) return { x: bx + 0.5, y: by + 0.5, L: l2, T: vk === 2 ? 0.55 : 0.36, h: vk === 2 ? 0.95 : 0.55, k: vk };
    return null;
  }
  // (round 46) climb up a one-floor terrace edge (dirt / ruin with room on top and no ceiling over you): on foot or in a mech, not in a car
  { const c = climbTarget(p, cx, cy, ax, ay, L); if (c) return c; }
  // a gap: leap one empty tile to the same floor
  if (enterable(ax, ay, L, 'p') && !standable(ax, ay, L, 'p') && standable(bx, by, L, 'p')) return { x: bx + 0.5, y: by + 0.5, L, T: 0.45, h: 0.55, k: 3 };
  return null;
}
function startJump(p, dx, dy, hop) {
  if (p.jmp || p.down || p.dead || p.medT > 0) return false;
  const t = jumpTarget(p, dx, dy);
  if (!t) { if (!hop) return false; p.jmp = { t: 0, T: 0.34, x0: p.x, y0: p.y, x1: p.x + dx * 0.25 * (standable(Math.floor(p.x + dx * 0.6), Math.floor(p.y + dy * 0.6), p.L, 'p') ? 1 : 0), y1: p.y + dy * 0.25 * (standable(Math.floor(p.x + dx * 0.6), Math.floor(p.y + dy * 0.6), p.L, 'p') ? 1 : 0), L: p.L, h: 0.4, k: 0 }; emitLocal('jump'); return true; }
  p.jmp = { t: 0, T: t.T, x0: p.x, y0: p.y, x1: t.x, y1: t.y, L: t.L, h: t.h + Math.max(0, p.L - t.L) * 0.15, k: t.k, up: t.up || 0 };
  emitLocal(t.k === 2 || t.k === 5 ? 'vault' : 'jump'); return true;
}
// where a jump pad throws you: up to BAL.padDist tiles along your walk (else your aim), the highest floor (up to padUp above) with room to land
function padTarget(p) {
  let ax = p.inp.mx, ay = p.inp.my; if (Math.hypot(ax, ay) < 0.3) { ax = Math.cos(p.aim); ay = Math.sin(p.aim); }
  const m = Math.hypot(ax, ay) || 1; ax /= m; ay /= m;
  const roof = p.L + 1 < ML && !!W.slab[ci(Math.floor(p.x), Math.floor(p.y), p.L + 1)], upMax = roof ? 0 : BAL.padUp;
  let best = null;
  for (let d = BAL.padDist; d >= 1.5; d -= 0.5) {
    const x = Math.floor(p.x + ax * d), y = Math.floor(p.y + ay * d); if (!inMap(x, y) || (x === Math.floor(p.x) && y === Math.floor(p.y))) continue;
    for (let l = Math.min(ML - 2, p.L + upMax); l >= Math.max(0, p.L - 2); l--) {
      if (!standable(x, y, l, 'p')) continue;
      const top = roof ? p.L : Math.max(l, p.L) + 1; let clear = true;
      for (let s = 0.5; s < d && clear; s += 0.5) {
        const xx = Math.floor(p.x + ax * s), yy = Math.floor(p.y + ay * s);
        if (roof) { if (!enterable(xx, yy, p.L, 'p')) clear = false; }
        else if (top < ML && (W.slab[ci(xx, yy, top)] || B[W.blk[ci(xx, yy, top)]].P)) clear = false;
      }
      if (clear && (!best || l > best.L)) best = { x: x + 0.5, y: y + 0.5, L: l, d };   // (round 25) the farthest spot on the highest roof in reach
      break;
    }
  }
  return best;
}
function emitLocal(name) { fxEvent({ k: 'sfx', n: name, local: 1 }); }

/* ---------- player actions (host authoritative) ---------- */
const inAirZ = p => airborne(p) ? p.z : p.pass != null && p.pass >= 0 && airborne(W.p[p.pass]) ? W.p[p.pass].z : null; // (round 30) the real height of someone flying (pilot) or sitting behind a pilot
const shoulder = p => { const az = inAirZ(p); return [p.x, p.y, (az != null ? az : pZ(p)) + (p.down ? 0.25 : 0.72)]; };
function stepActions(p, dt) {
  if (p.amF) armFlurry(p); /* (round 81) 千臂乱击 */
  if (p.gone) return;
  const I = p.inp;
  p.fireCD -= dt; p.shoveCD -= dt; p.emptyT -= dt; if (p.bloom) p.bloom = Math.max(0, p.bloom - dt * 2.2); droneTick(p, dt);
  for (let wi = 1; wi < NW; wi++) if (!WPN[wi].inf && p.ammo[wi] > ammoCap(wi)) p.ammo[wi] = ammoCap(wi); // (round 32) backpack: ammo you carry is capped (grows with the upgrade)
  // (round 29) gyrocopter: burns fuel while you're in it; empty → it comes down by itself; touching down gets you out
  if (airborne(p) && p.mform === 1 && !p.evoOn) { // (round 34d) 苍隼 in flight: twice the energy (the other half is the usual mech drain below); low → it comes down; touching down it stands again
    if (!fusOf(p)) p.bat = Math.max(0, (p.bat || 0) - dt); /* (round 43) a fusion's short flight costs nothing extra */
    if (p.bat < 10 && !p.land && !fusOf(p)) { p.land = true; emit({ k: 'deny', p: p.i, why: '苍隼电量低，正在降落' }); }
    const g = skyTop(p.x, p.y); if (p.land && p.z - surfZ(p.x, p.y, g) < 0.08 && landOK(p.x, p.y)) { p.mfly = false; p.land = false; p.L = g; p.z = surfZ(p.x, p.y, g); p.alt = 0; emit({ k: 'sfx', n: 'land', x: p.x, y: p.y, o: p.i }); if (p.swV) { const v = p.swV; p.swV = 0; p.mform = 0; p.mtr = 0; doAct(p, 'ride', v); } }
  } else if (airborne(p)) {
    const fk = fuelK(p.veh), nm = VEH[p.veh].name; p[fk] = Math.max(0, (p[fk] != null ? p[fk] : VEH[p.veh].fuel) - dt * (W.vs === 'duel' ? VS.fuelK : 1)); /* (round 60) planes burn faster in a duel */ /* (round 52) each plane burns its own tank */
    if (p[fk] < BAL.fuelLow && !p._lowF) { p._lowF = 1; emit({ k: 'deny', p: p.i, why: nm + '油快没了（还剩 ' + Math.ceil(p[fk]) + ' 秒），没油会自己降落' }); }
    if (p[fk] <= 0 && !p.land) { p.land = true; emit({ k: 'deny', p: p.i, why: nm + '没油了，正在降落：进楼里按 F 加油' }); }
    const g = skyTop(p.x, p.y); if (p.land && p.z - surfZ(p.x, p.y, g) < 0.08 && landOK(p.x, p.y)) { p.ride = false; p.land = false; p.L = g; p.z = surfZ(p.x, p.y, g); p.alt = 0; emit({ k: 'sfx', n: 'land', x: p.x, y: p.y, o: p.i }); if (p.swV) { const v = p.swV; p.swV = 0; doAct(p, 'ride', v); } }
  } else { p._lowF = p[fuelK(p.veh)] < BAL.fuelLow ? p._lowF : 0; if (p.land) p.land = false; }
  if (p.jheat > 0 && !(p.inp && p.inp.fire && vehGun(p) === 'jet')) { p.jheat = Math.max(0, p.jheat - dt * BAL.jetHeat / BAL.jetCool); if (p.jheat <= 0) p.jhot = false; } /* (round 52) the cannon cools */ if (p.jmcd > 0) p.jmcd = Math.max(0, p.jmcd - dt);
  if (p.mcd > 0) p.mcd = Math.max(0, p.mcd - dt);
  if (!p.ride && (p.mform || p.mtr || p.mfly)) { p.mform = 0; p.mtr = 0; p.mfly = false; } // off the vehicle (got out, knocked down): it is a vehicle again
  if (p.mtr > 0) { p.mtr -= dt; if (p.mtr <= 0) { p.mtr = 0; p.mform = p.mto || 0; if (p.mform && VEH[p.veh] && VEH[p.veh].fly) { const g = skyTop(p.x, p.y); p.L = g; p.z = surfZ(p.x, p.y, g); p.alt = 0; p.land = false; } } } // (round 34b) a gyrocopter that stood up drops to the ground
  if (p.bat == null) p.bat = BAL.mechBat;
  evoStep(p, dt); /* (round 37) */ stepCC(p, dt); /* (round 38g) */
  if (inMech(p)) { // the energy runs down while you're a mech; out of it you fold back into the vehicle
    if (!p.evoOn) p.bat = Math.max(0, p.bat - dt * (W.vs === 'duel' ? VS.batK : 1)); /* (round 60) a duel mech is a burst */ /* (round 37) a beast runs on its 进化 meter instead */
    if (p.bat < BAL.mechLow && !p._lowB) { p._lowB = 1; emit({ k: 'deny', p: p.i, why: '机甲电量低（还剩 ' + Math.ceil(p.bat) + ' 秒），没电会变回载具' }); }
    if (p.bat <= 0) mechEject(p, '机甲没电了，变回载具：电会慢慢充回来，商店里能马上充满');
  } else { if (p.bat >= BAL.mechLow) p._lowB = 0; p.bat = Math.min(BAL.mechBat, p.bat + BAL.batRegen * dt); if (p.mh) for (let v = 1; v < p.mh.length; v++) if (p.mh[v] != null && MECHS[v] && p.mh[v] < MECHS[v].hp) p.mh[v] = Math.min(MECHS[v].hp, p.mh[v] + MECHS[v].hp * BAL.mechRegen * dt * (W.vs === 'duel' ? VS.regenK : 1)); }
  // each gun has its own fire cooldown, and a reload keeps going in the holster (round 18: was one shared timer, swapping cancelled the reload)
  if (!p.cdW) p.cdW = WPN.map(() => 0); if (!p.rlBg) p.rlBg = WPN.map(() => 0);
  if (p.ride && VEH[p.veh] && (inMech(p) ? mechOf(p).noise : VEH[p.veh].noise) && Math.hypot(p.vx, p.vy) > 0.5 && (p.engT = (p.engT || 0) - dt) <= 0) { p.engT = 0.5; noiseAt(p.x, p.y, inMech(p) ? mechOf(p).noise : VEH[p.veh].noise, p.z); } // (round 33) engines are loud in 攻楼 (the bike isn't)
  if (p.ride && VEH[p.veh] && VEH[p.veh].ram && Math.hypot(p.vx, p.vy) > BAL.ramSpd) for (const z of W.zs) { // (round 22) the armoured car shoves zombies aside
    if (z.hp <= 0 || z.L !== p.L || z.hidden || (z.ramT || 0) > W.t) continue;
    const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) || 0.01;
    if (d < p.r + z.r + 0.3 && dx * p.vx + dy * p.vy > 0) { z.ramT = W.t + BAL.ramCD; const k = ZT[z.k].boss || z.k === 'brute' ? 1 : 5; hurtZombie(z, BAL.ramDmg, p, dx / d * k, dy / d * k); if (k > 1) z.stun = Math.max(z.stun || 0, 0.8); emit({ k: 'sfx', n: 'bash', x: z.x, y: z.y }); }
  }
  if (false && !p.down && !p.dead && p.hp < p.maxHp && W.t - (p.hitAt || -9) > 4) /* (round 54) 战甲 removed */ p.hp = Math.min(p.maxHp, p.hp + 3 * dt); /* (round 38l) power pack: heals when you get a breather */
  { const hv = rideVeh(p) || paxVeh(p); if (hv && hv.heal && !p.down && !p.dead && p.hp < p.maxHp && W.t - (p.hitAt || -9) > 3) p.hp = Math.min(p.maxHp, p.hp + hv.heal * dt); } /* (round 36n) the armoured car is a mobile first-aid post */
  if (p.invT > 0) p.invT -= dt;
  for (let k = 0; k < NW; k++) { if (p.cdW[k] > 0) p.cdW[k] -= dt; if (p.rlBg[k] > 0) { p.rlBg[k] -= dt; if (p.rlBg[k] <= 0) { p.rlBg[k] = 0; reloadInto(p, k); } } }
  if (p.dead) return;
  if (p.reloadT > 0) { p.reloadT -= dt; if (p.reloadT <= 0) finishReload(p); }
  if (p.medT > 0) {
    p.medT -= dt;
    if (p.medT <= 0) {
      if (p.selfRev) { p.selfRev = false; if (p.down) { p.down = false; p.hp = 40; emit({ k: 'revive', p: p.i, by: p.i }); } }
      else { p.hp = Math.min(p.maxHp, p.hp + BAL.medHeal); emit({ k: 'sfx', n: 'heal', x: p.x, y: p.y }); if (p._psT > W.t) { p._psT = 0; p._psN = 0; emit({ k: 'kpsn', p: p.i, n: 0, t: 0.01 }); } dotClear(p); } /* (round 76) a medkit clears 尸毒 */
    }
  }
  if (p.down) { p.downT -= dt; if (p.downT <= 0) { p.down = false; p.dead = true; p.reloadT = 0; p.medT = 0; p.ride = false; p.downT = W.phase === 'night' ? BAL.respawnNight : BAL.respawnDay; emit({ k: 'dead', p: p.i, t: p.lives > 0 ? Math.round(p.downT) : -1, n: p.lives || 0 }); checkLose(); return; } }
  const wi = p.down ? 0 : p.wpn, w = WPN[wi];
  p.gcd = (p.gcd || 0) - dt; if (I.fire && vehGun(p) && vehGun(p) !== 'busy') (vehGun(p) === 'cannon' ? tankFire(p) : vehGun(p) === 'mech' ? mechPunch(p) : vehGun(p) === 'jet' ? jetFire(p) : gyroFire(p)); if (W.fus && W.fus.v && W.fus.a === p.i) fuseAI(p, dt, !!I.fire && vehGun(p) === 'mech'); /* (round 40d) the capsule module fires with you */ // (round 30 / 31) the aircraft's chin gun or the tank's cannon fires instead of your gun
  if (p.ride && !inMech(p) && !p.dead && !p.down) armRide(p, dt); /* (round 55) full armour sets on a vehicle */
  if (I.fire && !p.build && (!p.ride || (armFullS(p, AS_MU) && !inMech(p))) && !p.down && p.medT <= 0 && armAux(p)) auxFire(p, wi); /* (round 53) 千臂: the extra arms fire your other guns */
  if (I.fire && !p.build && !vehGun(p) && p.fireCD <= 0 && p.cdW[wi] <= 0 && p.reloadT <= 0 && p.medT <= 0) {
    if (p.mag[wi] > 0) fireWeapon(p, wi);
    else if (w.inf || p.ammo[wi] > 0) startReload(p);
    else if (p.emptyT <= 0) { p.emptyT = 0.5; emit({ k: 'sfx', n: 'empty', x: p.x, y: p.y, o: p.i }); }
  }
  if (!p.dead && p.reloadT <= 0 && p.medT <= 0 && p.mag[wi] <= 0 && w.mag && (w.inf || p.ammo[wi] > 0) && !(p.ride && vehGun(p))) startReload(p); /* (round 38i) an empty magazine reloads by itself, no need to pull the trigger again */
  const tgt = I.use ? useTarget(p) : null;
  if (tgt) {
    const key = tgt.k + tgt.i;
    if (p.useK !== key) { p.useK = key; p.useT = 0; }
    p.useT += dt;
    if (p.useT >= tgt.t) { p.useT = 0; p.useK = ''; completeUse(p, tgt); }
  } else { p.useT = 0; p.useK = ''; }
}
// what the player would interact with: revive > search spot > gather tree/rock
function useTarget(p) {
  if (p.down || p.dead) return null;
  if (!W.vs) for (const q of W.p) if (q !== p && q.down && !q.dead && !q.gone && q.L === p.L && d2(q.x, q.y, p.x, p.y) < 1.5) return { k: 'rev', i: q.i, t: BAL.reviveTime, name: '扶起 ' + q.name };
  if (!W.vs) for (const q of W.p) if (q !== p && q.dead && !q.gone && p.meds > 0 && q.L === p.L && d2(q.x, q.y, p.x, p.y) < 1.6) return { k: 'rez', i: q.i, t: BAL.rezTime, name: '用医疗包救回 ' + q.name };
  const cargo = p.ride && VEH[p.veh] && VEH[p.veh].search, tk = cargo ? BAL.cargoSearch : 1, R = cargo ? 2 : 1;
  let best = null, bd = cargo ? BAL.cargoReach : 1.45;
  const px = Math.floor(p.x), py = Math.floor(p.y);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const x = px + dx, y = py + dy; if (!inMap(x, y)) continue;
    const i = ci(x, y, p.L), b = W.blk[i]; if (!b) continue;
    const d = d2(x + 0.5, y + 0.5, p.x, p.y);
    if (d > bd) continue;
    if (B[b].turret) { const t = turretUse(p, i, b); if (t) { bd = d; best = t; } } // (round 28) every mode
    else if (B[b].obj) { const t = modeUse(p, i, b); if (t) { bd = d; best = t; } }
    else if (B[b].spot) { const S = SPOTS[B[b].spot]; if (S && (S.vanish || !W.srch.has(i))) { bd = d; best = { k: 'spot', i, t: (W.vs === 'duel' ? VS.loot.t : BAL.searchTime) * tk, name: '搜索' + S.name }; } } /* (round 64) a duel: 3× faster */
    else if (GATHER[b] && W.vs !== 'duel') { bd = d; best = { k: 'gather', i, t: GATHER[b].t * tk, name: GATHER[b].name }; }
  }
  if (!p.ride && !p.down && !(best && (best.k === 'revive' || best.k === 'rez'))) { const dead = W.p.find(q => q !== p && q.dead && !q.gone && q.lives > 0); const ix = Math.floor(p.x), iy = Math.floor(p.y); // (round 34d) a teammate is waiting to respawn: inside any building or at the camp you can bring them back right here
    if (dead && (houseInterior(ix, iy) || skyTop(p.x, p.y) > p.L || inCamp(p))) best = { k: 'rezhere', i: -1, t: 3, name: '在这里让 ' + dead.name + ' 复活（' + Math.ceil(dead.downT) + ' 秒后会自己回据点）', who: dead.i }; }
  if (!best && !p.ride && planeLow(p) && skyTop(p.x, p.y) > p.L) best = { k: 'fuel', i: -1, t: BAL.refuelT, name: planeLowName(p) || '给旋翼机加油（' + Math.floor(p.fuel || 0) + '/' + VEH[5].fuel + ' 秒）' }; // (round 29) any roofed room refuels the gyrocopter
  return best;
}
// (round 47) guns and vehicles are no longer sold: a blueprint builds one for every player at once (a vehicle with its starting rounds / shells,
// a gun with a full magazine and some spare ammo). Run every second, so loading, a teammate joining or an unlock anywhere all end the same way.
const GUN_BP = () => CRAFT.filter(c => c.wpn && !START_GUNS.includes(c.wpn)).map(c => c.wpn); /* (round 48) not the starting guns */
function syncBP() { if (!W || !W.p || W.vs === 'duel') return; /* (round 64) a duel: you find your own */ const vk = []; for (let v = 1; v < VEH.length; v++) if (VEH[v] && hasBP(VEH[v].k)) vk.push(v);
  for (const p of W.p) { if (!p || p.gone) continue;
    for (const v of vk) if (!ownsVeh(p, v)) { p.vehs = (p.vehs || 0) | 1 << v; if (!p.veh) p.veh = v; if (VEH[v].fly) p.gam = Math.max(p.gam || 0, BAL.gyroStart); if (VEH[v].gun === 'cannon') p.shl = Math.max(p.shl || 0, BAL.tankStart); }
    for (const k of [...START_GUNS, ...(W.gbp || [])]) if (!p.owned[k]) { /* (round 48) older saves get the crossbow too */ p.owned[k] = 1; p.mag[k] = magCap(k); p.ammo[k] += WPN[k].loot * 2 || 10; } } }
// a search may turn up a gun blueprint (its own odds and pity, cheaper guns sooner) while someone still lacks a gun
function gunBpRoll(p) { const gl = GUN_BP().filter(k => !(W.gbp || []).includes(k) && activeP().some(q => !q.owned[k])); if (!gl.length) return '';
  W.gbN = (W.gbN || 0) + 1; if (!(rand() < BAL.gbpOdds || W.gbN >= BAL.gbpPity)) return ''; W.gbN = 0;
  const wt = gl.map(k => 1 / Math.pow((CRAFT.find(c => c.wpn === k).cost.parts || 10), 1.5)), tot = wt.reduce((a, b) => a + b, 0); let r = rand() * tot, k = gl[gl.length - 1]; for (let i = 0; i < gl.length; i++) { r -= wt[i]; if (r <= 0) { k = gl[i]; break; } }
  (W.gbp = W.gbp || []).push(k); syncBP(); emit({ k: 'bpget', t: 'w', v: k, p: p.i }); return '蓝图·' + WPN[k].name; }
function bpRoll(p) { // (round 38j) which blueprint a lucky search turns up: a vehicle you don't have yet, an upgrade for one of your mechs, or for a gun (yours more likely)
  const sg = isSiege(), haveV = k => sg ? hasBP(k) : W.vbp.includes(k), pend = b => (W.bps || []).filter(x => x === b).length, lock = sg ? [] : VEH.filter(q => q && !W.vbp.includes(q.k)).map(q => q.k); W.bps = W.bps || [];
  const mechs = MIDS.filter(v => haveV(VEH[v].k) && mlvOf(v) + pend('m' + v) < UPG_MAX), guns = WPN.map((w, k) => k).filter(k => wlvOf(k) + pend('g' + k) < UPG_MAX);
  const arms = ARM.map((a, k) => k).filter(k => !armHas(p, k) && !pend('a' + k)); /* (round 38k) armour pieces the finder doesn't wear yet */
  const opts = [], first = lock.length || arms.length; if (lock.length) opts.push(['v', 0.4]); if (arms.length) opts.push(['a', 0.4]); if (mechs.length) opts.push(['m', first ? 0.1 : 0.5]); if (guns.length) opts.push(['g', first ? 0.1 : 0.5]); if (!opts.length) return ''; /* (round 53) vehicles + armour first; upgrades mostly once those are done (guns have their own, earlier roll) */
  let r = rand() * opts.reduce((a, o) => a + o[1], 0), t = opts[0][0]; for (const o of opts) { if (r < o[1]) { t = o[0]; break; } r -= o[1]; }
  if (t === 'v') { const k = lock[Math.floor(rand() * lock.length)]; W.vbp.push(k); syncBP(); emit({ k: 'bpget', t, v: k, p: p.i }); return '蓝图·' + bpName(k); } /* (round 47) built at once */
  if (t === 'a') { const k = arms[Math.floor(rand() * arms.length)], on = armGive(p, k); /* (round 54) one of the 9 pieces: the finder owns it straight away */ emit({ k: 'bpget', t, v: k, p: p.i, on }); return '装甲·' + ARM[k].n; }
  if (t === 'm') { const own = mechs.filter(v => ownsVeh(p, v)), L = own.length && rand() < 0.75 ? own : mechs, v = L[Math.floor(rand() * L.length)]; W.bps.push('m' + v); emit({ k: 'bpget', t, v, p: p.i }); return '蓝图·' + MECHS[v].name + '强化'; }
  const own = guns.filter(k => p.owned[k]), L = own.length && rand() < 0.75 ? own : guns, k = L[Math.floor(rand() * L.length)]; W.bps.push('g' + k); emit({ k: 'bpget', t, v: k, p: p.i }); return '蓝图·' + WPN[k].name + '改装';
}
function completeUse(p, tgt) {
  if (tgt.k === 'rez') { const q = W.p[tgt.i]; if (!q.dead || p.meds <= 0) return; p.meds--; q.dead = false; q.down = false; q.hp = Math.round(q.maxHp * BAL.rezHp); q.medT = 0; q.selfRev = false; emit({ k: 'revive', p: q.i, by: p.i, rez: 1 }); return; }
  if (tgt.k === 'rev') { const q = W.p[tgt.i]; if (!q.down) return; q.down = false; q.hp = 35; q.medT = 0; q.selfRev = false; emit({ k: 'revive', p: q.i, by: p.i }); return; }
  if (tgt.k === 'tur') { turretDone(p, tgt); return; }
  if (tgt.k === 'rezhere') { const q = W.p.find(q => q !== p && q.dead && !q.gone && q.lives > 0); if (q) respawnP(q, p); return; } // (round 34d)
  if (tgt.k === 'fuel') { p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; /* (round 52) both planes */ emit({ k: 'sfx', n: 'reload', x: p.x, y: p.y }); return; } // (round 29)
  if (tgt.k === 'obj') { modeDone(p, tgt); return; }
  const i = tgt.i, x = cx_(i), y = cy_(i), L = cl_(i), wx = x + 0.5, wy = y + 0.5, wz = L * FH + 1;
  const m = (1 + Math.min(40, Math.max(0, radioDist(x, y) - 8)) / BAL.lootFar) * (isSiege() ? SIEGE.loot : 1) * (p.ride && VEH[p.veh] && VEH[p.veh].search ? BAL.cargoLoot : 1); // capped where the old 96-map edge was; 尸城求生 pays double
  if (tgt.k === 'gather') {
    const g = GATHER[W.blk[i]]; if (!g) return;
    const n = Math.round(rand(g.n[0], g.n[1]) * (p.ride && VEH[p.veh] && VEH[p.veh].search ? BAL.cargoLoot : 1)); W.res[g.res] += n;
    setCell(i, 0, W.slab[i], null, W.blk[i] === 22 ? 'chop' : 'mine'); taskAdd('gather');
    emit({ k: 'loot', p: p.i, x: wx, y: wy, z: wz, text: '+' + n + ' ' + RES.find(r => r.k === g.res).name });
    return;
  }
  const S = SPOTS[B[W.blk[i]].spot]; if (!S || (!S.vanish && W.srch.has(i))) return;
  if (W.vs === 'zk' && zkTrapFire(p, i)) { if (S.vanish) setCell(i, 0, W.slab[i], null, 'loot'); else { W.srch.add(i); W.ver++; emit({ k: 'spot', i, v: 1 }); } p._srT = W.t; return; } /* (round 79) the 尸王's trap: no loot, a hand and a wave */
  // containers are gone once searched (new ones turn up at dawn); cars and machines are marked searched
  if (S.vanish) setCell(i, 0, W.slab[i], null, 'loot'); else { W.srch.add(i); W.ver++; emit({ k: 'spot', i, v: 1 }); }
  p._srT = W.t; /* (round 65) 尸王夜袭: the king hears it */
  if (W.vs === 'duel') { duelSearch(p, Object.keys(SPOTS).find(k => SPOTS[k] === S), wx, wy, wz); return; } /* (round 64) */
  taskAdd('search'); if (!inZone(x, y)) taskAdd('far');
  const got = [];
  /* (round 46) fusion capsules no longer turn up in searches: they're made in the shop (商店 → 载具, 'capmake') */
  { const g = gunBpRoll(p); if (g) got.push(g); } /* (round 47) */
  if (upgOn() && (W.vbp || isSiege())) { W.bpN = (W.bpN || 0) + 1; if (rand() < BAL.bpOdds || W.bpN >= BAL.bpPity) { const b = bpRoll(p); if (b) { W.bpN = 0; got.push(b); } } } /* (round 38j) now and then a blueprint */
  for (const k in S.loot) { const [a, b] = S.loot[k]; const n = Math.round(rand(a, b) * m); if (n > 0) { W.res[k] += n; got.push('+' + n + ' ' + RES.find(r => r.k === k).name); } }
  if (S.ammo) { for (const q of activeP()) for (let wi = 1; wi < NW; wi++) if (q.owned[wi] || S.allAmmo) q.ammo[wi] += Math.round(WPN[wi].loot * S.ammo * m * (q.owned[wi] ? 1 : 0.5)); got.push(S.allAmmo ? '各种子弹' : '全队弹药'); }
  const bpk = siegeBlueprint(Object.keys(SPOTS).find(k => SPOTS[k] === S), !!S.bp); if (bpk) got.push(bpk);
  if (S.fuel && activeP().some(q => q.owned[5])) { for (const q of activeP()) if (q.owned[5]) q.ammo[5] += Math.round(S.fuel * m); got.push('燃料'); }
  if (S.med && rand() < S.med && p.meds < BAL.medCap) { p.meds++; got.push('医疗包'); }
  if (S.nade && rand() < S.nade) { const t = rand() < 0.4 ? 1 + Math.floor(rand() * 3) : 0, n = S.nade >= 1 ? 2 : 1;           // (round 24) 4 in 10 finds are a special grenade
    if (gCount(p, t) < gCap(t)) { if (t) p.gn[t - 1] = Math.min(BAL.gnCap, p.gn[t - 1] + n); else p.nades = Math.min(BAL.nadeCap, p.nades + n); got.push(GREN[t].name); } }
  if (!got.length) got.push('什么也没有');
  emit({ k: 'loot', p: p.i, x: wx, y: wy, z: wz, text: got.join('  ') });
}
/* ---------- (round 32) permanent tasks: the counters build up over the whole run, every tier reached is a permanent team upgrade ---------- */
// W.perm[k] = { got, tier }, W.perk[upgrade] = level; W.tasks is just what the panel shows (same shape as the old daily tasks, so the sync and save code stay)
function rollTasks() {
  W.perm = W.perm || {}; W.perk = W.perk || { hp: 0, bag: 0, med: 0, nade: 0, life: 0, upg: 0 };
  const rows = [];
  for (const P of PERM) { const q = W.perm[P.k] || (W.perm[P.k] = { got: 0, tier: 0 }); if (q.tier >= P.need.length) continue; const need = P.need[q.tier]; rows.push({ k: P.k, need, got: Math.min(q.got, need), done: 0, txt: P.name + ' ' + need + (P.need.length > 1 ? '（' + (q.tier + 1) + '/' + P.need.length + '）' : ''), rt: PERK[P.perk][0], f: q.got / need }); }
  rows.sort((x, y) => y.f - x.f); W.tasks = rows; W.tkv++; /* (round 36f) every task still open (the list scrolls) */ // the four closest to done: a taller panel pushed the 准备入夜 button into the middle of the screen
}
function grantPerk(k) {
  W.perk[k] = (W.perk[k] || 0) + 1;
  for (const p of W.p) { if (p.gone) continue;
    if (k === 'hp') { p.maxHp = pMaxHpOf(p); if (!p.dead && !p.down) p.hp = Math.min(p.maxHp, p.hp + PERK.hp[1]); }
    if (k === 'life') p.lives = (p.lives || 0) + 1; }
  if (k === 'upg') W.upg = Math.min(BAL.upgMax, W.upg + 1);
  modeSay('永久提升：' + PERK[k][0], '#9fe0ff', true);
}
function taskAdd(k, n = 1) {
  if (!W || W.demo || W.over || NETROLE === 'guest' || !W.perm) return;
  const P = PERM.find(q => q.k === k); if (!P) return; const q = W.perm[k] || (W.perm[k] = { got: 0, tier: 0 });
  q.got += n; let up = false;
  while (q.tier < P.need.length && q.got >= P.need[q.tier]) { q.tier++; grantPerk(P.perk); up = true; }
  if (up || (W.tkN = (W.tkN || 0) + 1) % 3 === 0) rollTasks(); else { const r = W.tasks.find(t => t.k === k); if (r) { r.got = Math.min(q.got, r.need); W.tkv++; } }
}
function oldDailyTaskAdd(k, n = 1) { /* (before round 32) */
  if (!W || W.demo || W.over || NETROLE === 'guest') return;
  for (const t of W.tasks) {
    if (t.k !== k || t.done) continue;
    t.got = Math.min(t.need, t.got + n); W.tkv++;
    if (t.got >= t.need) { t.done = 1; payTask(t); }
  }
}
function payTask(t) {
  const r = t.rw;
  if (r.res) for (const k in r.res) W.res[k] += r.res[k];
  for (const q of activeP()) {
    if (r.ammo) { for (let wi = 1; wi < NW; wi++) if (q.owned[wi]) q.ammo[wi] += WPN[wi].loot * r.ammo; }
    if (r.med) q.meds = Math.min(BAL.medCap, q.meds + r.med);
    if (r.nade) q.nades = Math.min(BAL.nadeCap, q.nades + r.nade);
  }
  if (r.upg) W.upg = Math.min(BAL.upgMax, W.upg + r.upg);
  emit({ k: 'task', txt: t.txt, rt: t.rt });
}
/* ---------- bloaters: a burst that hurts people, zombies and walls ---------- */
function zBlast(x, y, z) {
  const R = BAL.blastR;
  for (const p of W.p) { if (p.gone || p.dead) continue; const d = Math.hypot(p.x - x, p.y - y, (pZ(p) + 0.5 - z) * 0.8); if (d < R) { const f = 1 - d / R; hurtPlayer(p, BAL.blastDmgP * (0.4 + 0.6 * f) * W.D.dmg); knock(p, (p.x - x) / (d || 1) * 6 * f, (p.y - y) / (d || 1) * 6 * f); } }
  for (const zb of W.zs) { if (zb.hp <= 0) continue; const d = Math.hypot(zb.x - x, zb.y - y); if (d < R && Math.abs(zb.z - z) < 1.5) hurtZombie(zb, 70 * (1 - d / R), null, (zb.x - x) / (d || 1) * 4, (zb.y - y) / (d || 1) * 4); }
  const cx = Math.floor(x), cy = Math.floor(y), L = Math.floor(z / FH);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) for (let l = L - 1; l <= L + 1; l++) {
    const xx = cx + dx, yy = cy + dy, d = Math.hypot(dx, dy); if (!inMap(xx, yy) || l < 0 || l >= ML || d > R) continue;
    const i = ci(xx, yy, l); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, BAL.blastDmgB * (1 - d / (R + 0.6)) * W.D.dmg);
  }
  emit({ k: 'boom', x: r2(x), y: r2(y), z: r2(z), g: 1 });
}
// what turns up between waves / in daylight
function strayKind(n) {
  const r = rand();
  if (n >= 2 && r < 0.08) return 'dog'; if (r < 0.18) return 'crawler'; if (r < 0.26) return 'runner';
  if (n >= 2 && r < 0.31) return 'bloater'; if (n >= 3 && r < 0.34) return 'spitter'; if (n >= 4 && r < 0.37) return 'armored'; return 'walker';
}
/* ---------- daily restock of searchable containers ---------- */
const SPOT_IDS = { crate: 26, rubble: 29, trash: 32, backpack: 33, cabinet: 34, toolbox: 35, milcrate: 36, barrel: 37, ammobox: 54 };
function spotCount() { const c = {}; for (let i = 0; i < NC; i++) { const s = B[W.blk[i]].spot; if (s) c[s] = (c[s] || 0) + 1; } return c; }
function spotFree(x, y, L) {
  if (!inMap(x, y) || L < 0 || L >= ML) return false;
  const i = ci(x, y, L); if (W.blk[i] || !support(x, y, L) || W.tt[y * MW + x] === TT.water) return false;
  if (radioDist(x, y) <= BUILD_R + 1) return false;
  for (const p of W.p) if (Math.floor(p.x) === x && Math.floor(p.y) === y) return false;
  return true;
}
function pickSpot(kind, out) {
  for (let tries = 0; tries < 400; tries++) {
    let x, y, L;
    const indoor = !out && (kind === 'cabinet' || ((kind === 'rubble' || kind === 'toolbox' || kind === 'crate' || kind === 'ammobox') && rand() < 0.4));
    if (indoor) {
      const H = TOWN_HOUSES[Math.floor(rand() * TOWN_HOUSES.length)];
      x = H[0] + 1 + Math.floor(rand() * (H[2] - H[0] - 1)); y = H[1] + 1 + Math.floor(rand() * (H[3] - H[1] - 1));
      L = Math.floor(rand() * Math.max(1, H[4])); if (L > 0 && !W.slab[ci(x, y, L)]) L = gAt(x, y);
      if (kind === 'cabinet' && !DIRS.some(([dx, dy]) => { const b = blkAt(x + dx, y + dy, L); return b === 24 || b === 2 || b === 1; })) continue; // against a wall
    } else {
      x = Math.floor(rand() * MW); y = Math.floor(rand() * MH); L = gAt(x, y);
      const t = W.tt[y * MW + x];
      if (kind === 'trash') { if (t === TT.road || !DIRS.some(([dx, dy]) => inMap(x + dx * 2, y + dy * 2) && (W.tt[(y + dy) * MW + x + dx] === TT.road || W.tt[(y + dy * 2) * MW + x + dx * 2] === TT.road))) continue; }
      else if (t === TT.road) continue;
      if (kind === 'milcrate' && radioDist(x, y) < 34) continue;
      if (kind === 'backpack' && t !== TT.forest && t !== TT.grass && t !== TT.hill && t !== TT.meadow && t !== TT.rocky) continue;
    }
    if (spotFree(x, y, L)) return ci(x, y, L);
  }
  return -1;
}
function restockSpots(initial) {
  const c = spotCount();
  for (const k in SPOT_IDS) {
    let need = Math.max(Math.round((SPOTS[k].n || 0) * AREA_K), (W.spotN && W.spotN[k]) || 0) - (c[k] || 0); // back up to the day-one amount (round 64: ×AREA_K on the bigger maps)
    while (need-- > 0) { const i = pickSpot(k); if (i < 0) break; if (initial) { W.blk[i] = SPOT_IDS[k]; W.bhp[i] = 1; } else setCell(i, SPOT_IDS[k], W.slab[i], null, 'spawn'); }
  }
}
function startReload(p) {
  const wi = p.down ? 0 : p.wpn, w = WPN[wi];
  if (p.reloadT > 0 || p.mag[wi] >= magCap(wi) || (!w.inf && p.ammo[wi] <= 0)) return;
  p.reloadT = w.reload * (armOn(p, AS_FL, 1) ? 0.7 : 1); /* (round 53) 疾光护甲 */ p.reloadW = wi; /* (round 38k) gauntlets */ emit({ k: 'sfx', n: 'reload', x: p.x, y: p.y, o: p.i });
}
function finishReload(p) { reloadInto(p, p.reloadW); }
function reloadInto(p, wi) { const w = WPN[wi], need = magCap(wi) - p.mag[wi], take = w.inf ? need : Math.min(need, p.ammo[wi]); p.mag[wi] += take; if (!w.inf) p.ammo[wi] -= take; }
// aim direction from the shoulder to the aim point (or level along the facing)
function aimDir(p) {
  const [sx, sy, sz] = shoulder(p);
  let tx, ty, tz;
  if (p.aimPt) { tx = p.aimPt.x; ty = p.aimPt.y; tz = p.aimPt.z; } else { tx = sx + Math.cos(p.aim) * 5; ty = sy + Math.sin(p.aim) * 5; tz = sz; }
  let dx = tx - sx, dy = ty - sy, dz = tz - sz; const hl = Math.hypot(dx, dy);
  if (hl < 0.4) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); dz = 0; }
  const L = Math.hypot(dx, dy, dz); return [dx / L, dy / L, dz / L];
}
// (round 53) 千臂装甲: 2 (full set: 3) mechanical arms each hold one of your other guns (best first) and fire it along with you, slower;
// each uses that gun's own magazine and reloads it from your ammo by itself
const AUX_ORDER = [2, 6, 3, 1, 5, 4, 0];
// (round 55) a full set while driving: 蜘蛛 webs the nearest zombie ahead (stuck in place), 疾光 throws chain lightning (3 zombies); 千臂 keeps firing (see auxFire)
function armRide(p, dt) { const live = z => z.hp > 0 && !z.hidden && !z.sleep && Math.abs((z.L || 0) - p.L) <= 2;
  if (armFullS(p, AS_SP)) { p.webCD = (p.webCD || 0) - dt; if (p.webCD <= 0) { const h = Math.hypot(p.vx, p.vy) > 0.5 ? Math.atan2(p.vy, p.vx) : p.aim; let best = null, bd = BAL.spWebR;
      for (const z of W.zs) { if (!live(z)) continue; const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < bd && Math.cos(angDiff(h, Math.atan2(z.y - p.y, z.x - p.x))) > 0.3) { bd = d; best = z; } }
      if (best) { p.webCD = BAL.spWebCd; const big = ZT[best.k].boss || ZT[best.k].kaiju; best.stun = Math.max(best.stun || 0, big ? 0.4 : BAL.spWebStun); hurtZombie(best, 20, p, 0, 0); emit({ k: 'web', o: p.i, e: [r2(p.x), r2(p.y), r2(p.z + 0.8), r2(best.x), r2(best.y), r2(best.z + best.h * 0.5)] }); } else p.webCD = 0.3; } }
  if (armFullS(p, AS_FL)) { p.zapCD = (p.zapCD || 0) - dt; if (p.zapCD <= 0) { const hit = [], pts = [r2(p.x), r2(p.y), r2(p.z + 0.6)]; let cx = p.x, cy = p.y, R = BAL.flZapR;
      for (let n = 0; n < 3; n++) { let best = null, bd = R; for (const z of W.zs) { if (!live(z) || hit.includes(z)) continue; const d = Math.hypot(z.x - cx, z.y - cy); if (d < bd) { bd = d; best = z; } } if (!best) break; hit.push(best); cx = best.x; cy = best.y; R = 3.5; pts.push(r2(best.x), r2(best.y), r2(best.z + best.h * 0.6)); }
      if (hit.length) { p.zapCD = BAL.flZapCd; for (const z of hit) { hurtZombie(z, BAL.flZapDmg * (1 + 0.12 * W.upg), p, 0, 0); z.stun = Math.max(z.stun || 0, 0.25); } emit({ k: 'zap', o: p.i, e: pts }); } else p.zapCD = 0.3; } } }
function auxFire(p, wi) { const n = armAux(p), r = n >= 3 ? 0.7 : 0.5; p.auxRl = p.auxRl || {};
  const L = AUX_ORDER.filter(k => k !== wi && p.owned[k] && (WPN[k].inf || p.mag[k] > 0 || p.ammo[k] > 0)).slice(0, n); p.auxK = L;
  for (const k of L) { const w = WPN[k]; if (p.cdW[k] > 0) continue;
    if (p.mag[k] <= 0) { if (p.auxRl[k] == null) { p.auxRl[k] = W.t + w.reload; continue; } if (W.t < p.auxRl[k]) continue; const need = magCap(k) - p.mag[k], take = w.inf ? need : Math.min(need, p.ammo[k]); p.mag[k] += take; if (!w.inf) p.ammo[k] -= take; delete p.auxRl[k]; continue; }
    fireWeapon(p, k, 1); p.cdW[k] /= r; } }
function fireWeapon(p, wi, aux) { /* (round 60) a duel: which gun hit the other player (its own multiplier); firing ends your respawn cover */
  if (W.vs !== 'duel') return fireWeapon0(p, wi, aux);
  if (p.invT > 0) p.invT = 0;
  PVP_WPN = wi; PVP_AUX = !!aux; try { return fireWeapon0(p, wi, aux); } finally { PVP_WPN = -1; PVP_AUX = false; }
}
function fireWeapon0(p, wi, aux) {
  const w = WPN[wi], rk = rideK(p); if (p.cdW) p.cdW[wi] = w.rate * rk.rate * rofMul(wi) * (armOn(p, AS_MU, 0) ? 0.91 : 1); else p.fireCD = w.rate * rk.rate * rofMul(wi) * (armOn(p, AS_MU, 0) ? 0.91 : 1); /* (round 53) 战术目镜 */ /* (round 38l) gauntlets steady the aim */ /* (round 38i) 快速击发 */ p.mag[wi]--;
  noiseAt(p.x, p.y, SIEGE.gunNoise[w.k] || SIEGE.noiseR, p.z); p._fT = W.t;
  const [sx, sy, sz] = shoulder(p), [ax, ay, az] = aimDir(p);
  const yaw = Math.atan2(ay, ax), pitch = Math.asin(clamp(az, -1, 1)), GL = wlvOf(wi);
  const GS = GUP[GL], mul = (1 + 0.12 * W.upg) * (rideVeh(p) && rideVeh(p).rideDmg || 1), ends = []; /* (round 36n) 骑射: +15% on the bike */
  const cy = Math.cos(yaw), sn = Math.sin(yaw), hands = p.ride ? 1 : GS.d; /* (round 39c) Lv2+: a gun in each hand, side by side (one on a vehicle) */
  const handAt = h => { const o = (h - (hands - 1) / 2) * 0.32, t = rayWorld(sx, sy, sz, -sn * o, cy * o, 0, Math.abs(o) + 0.02, { lean: LEAN }); return t.d >= Math.abs(o) ? [sx - sn * o, sy + cy * o] : [sx, sy]; };
  const T = p.aimPt ? [p.aimPt.x, p.aimPt.y, p.aimPt.z] : [sx + ax * w.range, sy + ay * w.range, sz + az * w.range];
  const aimFrom = (x, y, z) => { const dx = T[0] - x, dy = T[1] - y, dz = T[2] - z, h = Math.hypot(dx, dy) || 1; return [Math.atan2(dy, dx), Math.atan2(dz, h)]; };
  if (w.gl) { // launcher: an explosive shell on a flat arc that bursts on whatever it touches
    const v = 17; for (let h = 0; h < hands; h++) { const [hx, hy] = handAt(h); W.proj.push({ k: 'gl', wa: PVP_AUX ? 1 : 0, ox: p.x, oy: p.y, x: hx + ax * 0.45, y: hy + ay * 0.45, z: sz, vx: Math.cos(pitch) * Math.cos(yaw) * v, vy: Math.cos(pitch) * Math.sin(yaw) * v, vz: Math.sin(pitch) * v + 1.2, o: p.i, t: 2.6, dm: GS.f }); }
    if (GL >= 3 && !p.ride) for (let q = 0; q < 2; q++) { /* (round 39c) 背部火箭巢: two rockets off the back, flying straight at the aim point */
      const bx = p.x - cy * 0.25 + -sn * (q ? 0.18 : -0.18), by = p.y - sn * 0.25 + cy * (q ? 0.18 : -0.18), bz = sz + 0.3, [yq, pq] = aimFrom(bx, by, bz), vr = 21, dd = Math.hypot(T[0] - bx, T[1] - by, T[2] - bz);
      W.proj.push({ k: 'gl', rk: 1, wa: PVP_AUX ? 1 : 0, ox: p.x, oy: p.y, x: bx, y: by, z: bz, vx: Math.cos(pq) * Math.cos(yq + (q ? 0.05 : -0.05)) * vr, vy: Math.cos(pq) * Math.sin(yq + (q ? 0.05 : -0.05)) * vr, vz: Math.sin(pq) * vr, o: p.i, t: Math.min(2.2, dd / vr + 0.05), dm: 0.35, br: 0.75 }); }
    emit({ k: 'shot', o: p.i, w: wi, e: [] }); return;
  }
  if (w.flame) {
    if (GL >= 3 && !p.ride) { /* (round 39c) 长龙火鞭: a 13-tile line of fire; its far end trails behind your aim, so sweeping the aim whips it across a crowd; it leaves the ground burning */
      const dtF = clamp(W.t - (p._fwT || -9), 0, 0.25); p._fwT = W.t; if (p._fwA == null || dtF >= 0.25) p._fwA = yaw; p._fwA = angLerp(p._fwA, yaw, 1 - Math.exp(-dtF * 3.2));
      const N = 10, L = 13, pts = [[sx, sy]]; let px = sx, py = sy;
      for (let k = 1; k <= N; k++) { const u = k / N, a2 = yaw + angDiff(yaw, p._fwA) * u * u, st = L / N, t2 = rayWorld(px, py, sz - 0.2, Math.cos(a2), Math.sin(a2), 0, st, { lean: LEAN }); const g = Math.min(st, t2.d); px += Math.cos(a2) * g; py += Math.sin(a2) * g; pts.push([px, py]); if (g < st - 0.01) break; }
      const hitZ = new Set();
      for (let k = 1; k < pts.length; k++) { const [x1, y1] = pts[k - 1], [x2, y2] = pts[k], vx = x2 - x1, vy = y2 - y1, l2 = vx * vx + vy * vy || 1;
        for (const z of W.zs) { if (z.hp <= 0 || z.hidden || hitZ.has(z) || Math.abs(z.L - p.L) > 1) continue; const u = clamp(((z.x - x1) * vx + (z.y - y1) * vy) / l2, 0, 1); if (Math.hypot(z.x - x1 - vx * u, z.y - y1 - vy * u) > 0.75 + z.r) continue;
          hitZ.add(z); hurtZombie(z, w.dmg * mul * 1.4, p, 0, 0, true); z.burn = Math.max(z.burn || 0, w.burn); z.burnBy = p.i; } }
      if (W.t - (p._fwZ || -9) > 0.35 && pts.length > 3) { p._fwZ = W.t; const k0 = 2 + Math.floor(rand() * (pts.length - 3)), A2 = pts[k0], B2 = pts[Math.min(pts.length - 1, k0 + 2)], gz = surfZ(A2[0], A2[1], p.L);
        (W.evz = W.evz || []).push({ k: 'fire', x: A2[0], y: A2[1], x2: B2[0], y2: B2[1], z: gz, r: 0.8, t: 1.6, o: p.i, m: 0.5 }); emit({ k: 'ezone', zk: 'fire', x: r2(A2[0]), y: r2(A2[1]), x2: r2(B2[0]), y2: r2(B2[1]), z: r2(gz), r: 0.8, t: 1.6 }); }
      modeAreaHit(pts[pts.length >> 1][0], pts[pts.length >> 1][1], 2.5, w.dmg * mul * 0.8);
      emit({ k: 'shot', o: p.i, w: wi, e: [], fl: pts.map(q => [r2(q[0]), r2(q[1])]), fz: r2(sz) }); return;
    }
    // a cone of fire per flamer: everything in front, in range and in sight catches fire
    for (const z of W.zs) {
      if (z.hp <= 0 || Math.abs(z.L - p.L) > 1) continue;
      const dx = z.x - sx, dy = z.y - sy, d = Math.hypot(dx, dy); if (d > w.range + z.r) continue;
      if (Math.abs(angDiff(yaw, Math.atan2(dy, dx))) > w.spread * (hands > 1 ? 1.25 : 1) + z.r / Math.max(d, 0.5)) continue;
      if (!los(sx, sy, sz, z.x, z.y, z.z + z.h * 0.5, LEAN)) continue;
      hurtZombie(z, w.dmg * mul * hands * GS.f, p, 0, 0, true); z.burn = Math.max(z.burn || 0, w.burn); z.burnBy = p.i;
    }
    modeAreaHit(sx + Math.cos(yaw) * w.range * 0.5, sy + Math.sin(yaw) * w.range * 0.5, w.range * 0.5, w.dmg * mul * 0.8);
    emit({ k: 'shot', o: p.i, w: wi, e: [] }); return;
  }
  if (w.bloom) p.bloom = Math.min(2.2, (p.bloom || 0) + w.bloom);
  const sp0 = w.spread * rk.spread * (armOn(p, AS_MU, 2) && !p.ride ? 0.65 : 1) /* (round 53) 稳定腿甲 */ * (p.down ? 1.6 : 1) * (1 + (w.bloom ? p.bloom : 0)) * (p.inp.auto ? p.inp.auto : 1); // auto-aim fires looser
  const rail = GL >= 3 && wi === 3;
  for (let h = 0; h < hands; h++) { const [hx, hy] = handAt(h);
    for (let k = 0; k < w.pellets; k++) {
      const yw = yaw + (rand() - 0.5) * 2 * sp0, pt = pitch + (rand() - 0.5) * sp0;
      if (GL >= 3 && wi === 4) { /* (round 39c) 分裂弩箭: 3.5 tiles out the bolt bursts into five */
        const r = castRound(p, w, hx, hy, sz, yw, pt, mul * GS.f, { lim: 3.5, k }); ends.push(r.e);
        if (r.split) for (let q = 0; q < 5; q++) { const r2_ = castRound(p, w, r.x, r.y, r.z, yw + (q - 2) * 0.2, pt, mul * 0.3, { lim: w.range - 3.5, k: 9 }); r2_.e.push(r2(r.x), r2(r.y), r2(r.z)); ends.push(r2_.e); }
      } else ends.push(castRound(p, w, hx, hy, sz, yw, pt, mul * GS.f, { k: h * w.pellets + k, rail }).e);
    }
  }
  if (GL >= 3 && !p.ride) { /* (round 39c) the final forms that fire alongside you */
    if (wi === 0) for (const sd of [-1, 1]) { const dx0 = p.x - cy * 0.2 - sn * sd * 0.6, dy0 = p.y - sn * 0.2 + cy * sd * 0.6, dz0 = sz + 1.0, [yq, pq] = aimFrom(dx0, dy0, dz0); const r = castRound(p, w, dx0, dy0, dz0, yq + (rand() - 0.5) * 0.03, pq, mul * 0.3, { k: 9 }); r.e.push(r2(dx0), r2(dy0), r2(dz0)); ends.push(r.e); }
    if (wi === 1 || wi === 2) { const ox = p.x - sn * 0.28 - cy * 0.05, oy = p.y + cy * 0.28 - sn * 0.05, oz = sz + 0.42, [yq, pq] = aimFrom(ox, oy, oz);
      const n = wi === 1 ? w.pellets : 1; for (let k = 0; k < n; k++) { const r = castRound(p, w, ox, oy, oz, yq + (rand() - 0.5) * 2 * (wi === 1 ? sp0 * 1.6 : sp0 * 0.6), pq + (rand() - 0.5) * sp0 * 0.5, mul * (wi === 1 ? 0.4 : 0.45), { k: 9, kick: wi === 1 ? 2 : 1 }); r.e.push(r2(ox), r2(oy), r2(oz)); ends.push(r.e); } }
  }
  emit({ k: 'shot', o: p.i, w: wi, e: ends, ...(rail ? { rl: 1 } : {}) });
}
// (round 39c) one round along a ray: walls, zombies (pierce / headshots / riot gear / falloff), then the tracer end [x, y, z, wall]
function castRound(p, w, sx, sy, sz, yw, pt, dm, o) {
  const dx = Math.cos(pt) * Math.cos(yw), dy = Math.cos(pt) * Math.sin(yw), dz = Math.sin(pt), R = o.lim || w.range;
  const wall = rayWorld(sx, sy, sz, dx, dy, dz, R, { lean: LEAN });
  const hits = [];
  for (const z of W.zs) { if (z.hp <= 0) continue; const d = rayBox(sx, sy, sz, dx, dy, dz, z.x - z.r, z.y - z.r, z.z, z.r * 2, z.r * 2, z.h, wall.d); if (d >= 0) hits.push([d, z]); }
  hits.sort((a, b) => a[0] - b[0]);
  let left = o.rail ? 99 : w.pierce || 1, endD = wall.d, hz = 0;
  for (const [d, z] of hits) {
    if (left <= 0) break;
    const hzv = sz + dz * d, head = hzv > z.z + z.h * 0.76;
    let dmg = w.dmg * dm * (head ? (w.hs || BAL.headshot) : 1);
    if (w.falloff) dmg *= d < 3 ? 1 : Math.max(0.35, 1 - (d - 3) / (w.range - 3) * 0.65); // shotgun: brutal up close
    let armor = false;
    if (ZT[z.k].armor && !o.rail && !(w.pierce >= 3) && Math.cos(angDiff(z.face, Math.atan2(-dy, -dx))) > 0.2) { dmg *= zArm(z); armor = true; } // riot gear: only piercing shots or a flank get through
    const heavy = z.k === 'boss' ? 6 : z.k === 'brute' ? 3 : z.k === 'armored' ? 2 : 1, kk = w.kick * (o.kick || 1);
    hurtZombie(z, dmg, p, dx * kk / heavy, dy * kk / heavy);
    if (w.stun && !armor) z.stun = Math.max(z.stun || 0, w.stun / heavy);
    if (w.pin) z.stun = Math.max(z.stun || 0, w.pin / (heavy > 2 ? 3 : 1));
    if (o.k < 3 || head) emit({ k: 'hit', x: r2(sx + dx * d), y: r2(sy + dy * d), z: r2(hzv), h: head ? 1 : 0, g: z.k === 'spitter' || z.k === 'bloater' ? 1 : 0, a: armor ? 1 : 0 });
    left--; endD = d; hz = 1;
  }
  if (left > 0 || !hz) { endD = wall.d; if (wall.i >= 0 && W.blk[wall.i] === 44) modeHit(wall.i, w.dmg * dm * (w.falloff ? 0.7 : 1)); if (wall.i >= 0 && redBarrel(wall.i)) barrelBoom(wall.i, p); }
  const x = sx + dx * endD, y = sy + dy * endD, z = sz + dz * endD;
  return { e: [r2(x), r2(y), r2(z), !hz && wall.i >= 0 ? 1 : 0], x, y, z, split: o.lim && !hz && wall.i < 0 };
}
// (round 39c) 悬浮无人机: when you hold fire with the Lv3 pistol out the drones keep shooting the nearest zombie they can see
function droneTick(p, dt) {
  if (p.wpn !== 0 || wlvOf(0) < 3 || p.ride || p.down || p.dead || p.build || W.t - (p._fT || -9) < 0.6) return;
  p._drT = (p._drT || 0) - dt; if (p._drT > 0) return; p._drT = 0.45;
  const sd = (p._drS = -(p._drS || 1)), cy = Math.cos(p.aim), sn = Math.sin(p.aim), [sx, sy, sz] = shoulder(p), dx0 = p.x - cy * 0.2 - sn * sd * 0.6, dy0 = p.y - sn * 0.2 + cy * sd * 0.6, dz0 = sz + 1.0;
  let best = null, bd = 9; for (const z of W.zs) { if (z.hp <= 0 || z.hidden || Math.abs(z.L - p.L) > 1) continue; const d = Math.hypot(z.x - dx0, z.y - dy0); if (d < bd && los(dx0, dy0, dz0, z.x, z.y, z.z + z.h * 0.6, 0)) { bd = d; best = z; } }
  if (!best) return; const tz = best.z + best.h * 0.6, yq = Math.atan2(best.y - dy0, best.x - dx0), pq = Math.atan2(tz - dz0, bd);
  const r = castRound(p, WPN[0], dx0, dy0, dz0, yq, pq, (1 + 0.12 * W.upg) * 0.3, { k: 9 }); r.e.push(r2(dx0), r2(dy0), r2(dz0)); emit({ k: 'shot', o: p.i, w: 0, e: [r.e], dr: 1 });
}
function hurtZombie(z, dmg, p, kx, ky, quiet) {
  if (z.pv != null) { pvpHurt(z, dmg, p, kx, ky); return; } /* (round 59) a duel stand-in: the hit goes to the player */
  if (z.hp <= 0 || z.hidden) return;
  if (dmg > 0 && p && p.i != null && W.fus) fuseWingHit(p); /* (round 43) */
  if (dmg > 0) { if (p && p.i != null && inMech(p)) dmg *= BAL.mechDmg * MUP[mlvOf(p.veh)].d * (W.fus && fusOf(p) ? (W.fus.same ? FUS.sameDm : FUS.dm) : 1); /* (round 40) fused ×1.2 / same kind ×1.35 */ else if (isBig(z)) dmg *= BAL.bigHp; } /* (round 38g) */
  if (dmg > 0 && z.riseT > W.t) dmg *= VS.zk.day.trap.riseTaken; /* (round 86) half out of the ground */
  if (dmg > 0 && z.kbT > W.t) dmg *= VS.zk.sk[7].taken; /* (round 68) 尸潮狂化 */ if (dmg > 0 && z.shdT > W.t) dmg *= 0.3; /* (round 79) a possessed zombie's 护盾 */ if (dmg > 0 && z.ev) dmg *= EVK.taken[z.ev] * (z.k === 'runner' && z.ev >= 3 && z.spr > 0 ? STG.runner.taken : 1); /* (round 79) 强化; (round 80) a runner III mid-sprint */
  if (dmg > 0 && z.ctl != null) { dmg *= zkTaken(z, p); dmg = zkGuardShare(z, dmg, p); zkHitFx(z, dmg, p); } /* (round 78) the shooter sees the number */ /* (round 60) the 尸王: mechs hurt it less, daylight more; (round 67) its 尸卫 take a share */
  if (dmg > 0 && z.k === 'garg') { if (z.gst > 0) dmg *= BAL.gargOpen; else if (!z.at) { dmg *= BAL.gargStone; if (W.t - (z.clkT || 0) > 0.3) { z.clkT = W.t; emit({ k: 'zstone', x: r2(z.x), y: r2(z.y), z: r2(z.z + 0.5) }); } } } /* (round 41) a gargoyle is stone while it circles, soft while it is stuck after a slam */
  if (dmg > 0 && z.xpT > 0) dmg *= BAL.xposeMul; /* (round 36l) 破绽: an opening doubles the damage */ if (dmg > 0 && z.ks && z.kt === 1) z.ks.dm = (z.ks.dm || 0) + dmg; if (dmg > 0 && z.es) z.es.dm = (z.es.dm || 0) + dmg;
  if (dmg > 0 && W.wardens && W.wardens.length) { const w = shieldFor(z, p); if (w) { // (round 35) inside a 护盾者's bubble: the bubble takes it first
    const a = Math.min(w.sh, dmg); w.sh -= a; dmg -= a; if (kx || ky) { kx *= 0.3; ky *= 0.3; }
    if (!(W.shFx > W.t)) { W.shFx = W.t + 0.12; emit({ k: 'elx', a: 'shhit', id: w.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + z.h * 0.6) }); }
    if (w.sh <= 0) { w.sh = 0; w.shT = ZT.warden.elite.cd; emit({ k: 'elx', a: 'break', id: w.id, x: r2(w.x), y: r2(w.y), z: r2(w.z) }); zExpose(w, 2.0, 'break'); } /* (round 36l) a broken bubble leaves it open */
    if (dmg <= 0) return; } }
  if (z.ck && dmg > 0) { z.ck = 0; z.ckT = 3; emit({ k: 'elx', a: 'reveal', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); } // (round 35) a hit shows the 隐身者
  if (z.sleep) { if (dmg >= z.hp) z.sleep = 0; else siegeWake(z); } // killed in its sleep: nobody else hears it
  z.hp -= dmg; if (!quiet) z.hitT = 0.12;
  if (kx || ky) { z.kbx = (z.kbx || 0) + kx; z.kby = (z.kby || 0) + ky; }
  if (z.hp <= 0) killZombie(z, p);
}
let KSRC = '';
function killZombie(z, p) {
  z.hp = 0; W.kills++; if (p) p.kills++; if (z.mins && z.mins.length) for (const o of W.zs) if (o.hp > 0 && z.mins.includes(o.id)) { o.mins = null; killZombie(o, null); } /* (round 36l) the ones a 唤尸者 raised drop with it */ if (p && inMech(p)) p.bat = Math.min(BAL.mechBat, (p.bat || 0) + 1.5); if (p) evoGainKill(p, z); /* (round 38i) any kill feeds the 进化 meter */ // (round 36) a mech recharges a little on every kill
  taskAdd('kill'); if (ZT[z.k].boss || ZT[z.k].elite || z.k === 'brute' || z.k === 'armored') taskAdd('elite'); if (KSRC === 'nade') taskAdd('nade'); // (round 32) permanent task counters
  if (ZT[z.k].blast) zBlast(z.x, z.y, z.z + 0.5);
  lsKill(z, p); if (z.ev) stgDie(z); /* (round 80) a little health back; walker III / bloater II poison clouds */
  emit({ k: 'zdie', x: r2(z.x), y: r2(z.y), z: r2(z.z), t: z.k, f: r2(z.face), id: z.id, gz: ZT[z.k].fly ? r2(skyTop(z.x, z.y) * FH) : undefined }); // (round 35) gz: where a shot bird lands
  if (ZT[z.k].elite) { W.res.parts += 6; W.res.steel += 4; for (const q of activeP()) { const t = Math.floor(rand() * 3); q.gn = q.gn || [0, 0, 0]; if (q.gn[t] < BAL.gnCap) q.gn[t]++; } emit({ k: 'loot', p: -1, x: z.x, y: z.y, z: z.z + z.h, text: '能力者倒下：+6 零件 +4 钢材 +1 特殊手雷' }); } // (round 35)
  else if (ZT[z.k].kaiju) { W.res.parts += 20; W.res.steel += 12; emit({ k: 'loot', p: -1, x: z.x, y: z.y, z: z.z + z.h, text: '+20 零件 +12 钢材' }); } // (round 34)
  else if (rand() < (z.k === 'boss' ? 1 : z.k === 'brute' ? 0.6 : 0.07)) { const n = z.k === 'boss' ? 15 : z.k === 'brute' ? 3 : 1; W.res.parts += n; emit({ k: 'loot', p: -1, x: z.x, y: z.y, z: z.z + z.h, text: '+' + n + ' 零件' }); }
}
function hurtPlayer(p, dmg, src) {
  const sa = src && src.x != null ? r2(Math.atan2(src.y - p.y, src.x - p.x)) : undefined, sm = src && src.k && ZT[src.k] ? 1 : 0; /* (round 42) where the hit came from, and whether it was a zombie's claws — for the claw marks */
  if (p.gone || p.dead || (p.invT || 0) > 0) return; // invT: just respawned
  if (src && src.sq && W.vs === 'zk') zkMark(p); /* (round 88) a night squad's zombie: the 猎印 */
  if (src && src.ev) dmg *= EVK.dmg[src.ev]; /* (round 79) a 强化 zombie hits harder */
  if (src && src.kmin && W.vs === 'zk') { dmg *= VS.zk.minDmg * (W.phase === 'night' ? VS.zk.minDmgN : VS.zk.minDmgD); /* (round 89) and ×0.8 by day */ if (!inMech(p)) zkPoison(p); } if (src && src.kbT > W.t) dmg *= VS.zk.sk[7].dmg; /* (round 68) 尸潮狂化 */ if (p.ai && W.vs === 'zk' && !p.zk) dmg *= aiK().svT * (W.phase === 'night' ? aiK().svTN : 1); /* (round 89) and less again at night */ /* (round 69) */ /* (round 65) the king's own zombies bite hard; (round 67) and poison: slower */
  if (sm && !inMech(p)) dmg *= 1 + BAL.gear.dmg * gearG(); /* (round 58) armour pressure: zombies hit people harder (mechs have their own control system) */
  if (p.vulT > W.t) dmg *= STG.spitter.vul.k; /* (round 80) corroded by a spitter III */ if (!inMech(p) && !p.ride && !p.down && armDodge(p) && !(src && src.dot) && (src || W.vs !== 'duel') && rand() < armDodge(p) * (PVP_HULL ? VS.dodgeK : 1)) { /* (round 61) the ring / burning can't be dodged */ /* (round 60) halved against a player */ emit({ k: 'dodge', x: r2(p.x), y: r2(p.y), z: r2(p.z) }); return; } /* (round 53) 疾光: dodged */
  if (src && src.k && ZT[src.k] && (ZT[src.k].kaiju || ZT[src.k].elite) && !inMech(p)) dmg *= BAL.bigFoot; // (round 36) kaiju / 能力者 hit people on foot softer (they're tuned against mechs)
  if (W.phase === 'day' && src && src.k && ZT[src.k]) dmg *= BAL.day.dmg; // (round 36b) softer bites by day
  if (DBG && DBG.god) return;
  if (p.evoOn && inMech(p)) { if (p.spinT > 0) return; if (p.veh === 1 && rand() < 0.35) { emit({ k: 'dodge', p: p.i, x: r2(p.x), y: r2(p.y), z: r2(p.z) }); return; } } /* (round 37) 玄龟 spinning: untouchable; 青蛇: slips away */
  for (const q of W.p) if (q !== p && q.evoOn && q.veh === 4 && inMech(q) && !q.gone && !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < BAL.evoAura) { dmg *= BAL.evoAuraMul; break; } /* (round 37) 玄甲 aura */
  if (fusOf(p) && inMech(p)) { fuseHurt(p, dmg, src); return; } /* (round 40) a fused mech: the pooled hull takes it, the pilots are sealed in */
  if (inMech(p)) { // (round 34b) the hull takes the hit (by how armoured that mech is); a little still gets through to you; at zero it falls back into a vehicle
    const M = mechOf(p); p.mh = p.mh || []; p.mh[p.veh] = Math.max(0, mhpOf(p) - dmg * (PVP_HULL || 1) * M.armor / BAL.mechTough / MUP[mlvOf(p.veh)].t * (p.ccBrk > 0 ? 1.25 : 1)); emit({ k: 'phurt', p: p.i, d: 0, a: sa, m: sm });
    if (p.mh[p.veh] <= 0) { mechEject(p, M.name + '的装甲被打穿了，变回载具：装甲会慢慢恢复' + (W.vs === 'duel' ? '' : '，商店里能马上修好')); duelCoreBreak(p); }
    dmg *= p.evoOn ? BAL.evoPass : BAL.mechPass; if (dmg < 0.5) return;
  }
  dmg *= armDmgMul(p) * (false && src && src.k && ZT[src.k] && (ZT[src.k].kaiju || ZT[src.k].elite) ? 0.85 : 1); /* (round 38k/l) body armour; the full set shrugs off big hitters a bit more */
  if (W.vs === 'duel' && p.ride && !inMech(p) && VS.vehArm[p.veh]) dmg *= VS.vehArm[p.veh]; /* (round 64) a duel: every vehicle shields its rider some (armoured car ×0.5, tank ×0.4) */
  else if (p.ride && VEH[p.veh] && VEH[p.veh].armor) dmg *= src && src.ctl != null && W.vs === 'zk' ? Math.max(VS.zk.vehMin, VEH[p.veh].armor) : VEH[p.veh].armor; /* (round 64) the king's claws get through an armoured car / tank more */                                   // (round 22) inside the armoured car
  else if (paxVeh(p) && paxVeh(p).armor && paxVeh(p).port) dmg *= paxVeh(p).armor; /* (round 36n) the armoured car's back seat is inside the armour too */
  { const bv = rideVeh(p); if (bv && bv.dodge && !(src && src.dot) && Math.hypot(p.vx || 0, p.vy || 0) > 1.5 && rand() < bv.dodge * (PVP_HULL ? VS.bikeDodgeK : 1)) { emit({ k: 'dodge', p: p.i, x: r2(p.x), y: r2(p.y), z: r2(p.z) }); return; } } /* (round 36n) 自行车 闪避 */
  if (src && p.shield && p.melee === 1 && !p.down && !p.ride && Math.cos(angDiff(p.aim, Math.atan2(src.y - p.y, src.x - p.x))) > BAL.shieldCos) { // riot shield out: hits from the front lose half
    dmg *= 1 - BAL.shieldBlock; emit({ k: 'sfx', n: 'clank', x: p.x, y: p.y });
  }
  if (p.down) { p.downT -= dmg * 0.18; p.hurtT = 0.3; emit({ k: 'phurt', p: p.i, d: 1, a: sa, m: sm }); return; }
  p.hp -= dmg; p.hurtT = 0.3; p.hitAt = W.t; emit({ k: 'phurt', p: p.i, d: Math.round(dmg), a: sa, m: sm });
  if (p.hp <= 0 && W.vs) { vsDown(p, src); return; } /* (round 59) versus: no lying down waiting for a teammate */
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.ride = false; p.pass = -1; for (const q of W.p) if (q.pass === p.i) q.pass = -1; if (W.phase === 'night') W.clean = false; p.downT = activeP().length > 1 ? BAL.downTime : BAL.soloDownTime; p.reloadT = 0; p.medT = 0; p.build = false; emit({ k: 'down', p: p.i }); checkLose(); }
}
function knock(p, kx, ky) { if (false && !inMech(p)) { kx *= 0.5; ky *= 0.5; } /* (round 38k) pauldrons */ if ((p.i === ME || p.ai) && NETROLE !== 'guest') { p.kbx += kx; p.kby += ky; } else emit({ k: 'kb', p: p.i, x: r2(kx), y: r2(ky) }); }
// a teammate on a motorbike with the back seat free, close enough to climb on
const vehSeats = d => !!(VEH[d.veh] && VEH[d.veh].seats);
const ownsVeh = (p, v) => !!((p.vehs || 0) >> v & 1) || (!p.vehs && v >= 1 && p.veh === v); // vehs = owned bitmask; a bare veh (older state) counts as owned
function pillionFor(p) { if (W.vs) return null; return W.p.find(d => d !== p && d.ride && vehSeats(d) && !d.dead && !d.down && !d.gone && (airborne(d) ? Math.abs(d.z - (p.z != null ? p.z : pZ(p))) < 2 : Math.abs(d.L - p.L) <= 1) && Math.hypot(d.x - p.x, d.y - p.y) < 2.6 && !W.p.some(q => q.pass === d.i)) || null; } // (round 26) 1.8 → 2.6 tiles, a step up/down is fine
// (round 24) how many times each player may come back: difficulty, plus a bit more in the long modes
function livesFor(diff, mode) { return (BAL.lives[diff] != null ? BAL.lives[diff] : BAL.lives.normal) + (mode === 'classic' || mode === 'siege' ? BAL.livesLong : 0); }
function respawnP(p, at) {
  if (!(p.lives > 0)) return; p.lives--;
  let x = W.radio.x - 0.5 + p.i * 2, y = W.radio.y + 0.5, L = gAt(W.radio.x, W.radio.y);
  if (at) { // (round 34d) a teammate brought you back where they stand (in a building / at the camp): the free tile next to them
    let spot = null; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const cx = Math.floor(at.x) + dx, cy = Math.floor(at.y) + dy; if (inMap(cx, cy) && standable(cx, cy, at.L, 'p') && (dx || dy)) { spot = [cx + 0.5, cy + 0.5]; break; } }
    const [sx, sy] = spot || [at.x, at.y]; p.dead = false; p.down = false; p.downT = 0; p.invT = BAL.respawnInv; p.hp = Math.round(p.maxHp * BAL.respawnHp); p.x = sx; p.y = sy; p.L = at.L; p.z = surfZ(sx, sy, at.L); p.vx = p.vy = 0;
    emit({ k: 'tp', p: p.i, x: p.x, y: p.y, l: p.L }); emit({ k: 'respawn', p: p.i, near: at.i }); return;
  }
  // (round 24) back at the base (the camp / start point), on the nearest free tile; was next to a living teammate
  let bx = W.radio.x, by = W.radio.y, done = false; if (W.vs === 'zk') { const s = zkBackSpot(p); if (s) { bx = s[0]; by = s[1]; } } /* (round 89) away from the king */
  for (let r = 1; r <= 6 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inMap(bx + dx, by + dy)) continue; const l = gAt(bx + dx, by + dy); if (!standable(bx + dx, by + dy, l, 'p') || W.zs.some(z => z.hp > 0 && Math.hypot(z.x - bx - dx - 0.5, z.y - by - dy - 0.5) < 1.2)) continue; x = bx + dx + 0.5; y = by + dy + 0.5; L = l; done = true; }
  const mate = null;
  p.dead = false; p.down = false; p.downT = 0; p.invT = BAL.respawnInv; p.hp = Math.round(p.maxHp * BAL.respawnHp); p.x = x; p.y = y; p.L = L; p.z = surfZ(x, y, L); p.vx = p.vy = 0;
  emit({ k: 'tp', p: p.i, x: p.x, y: p.y, l: p.L }); emit({ k: 'respawn', p: p.i, near: mate ? mate.i : -1 });
  for (const z of W.zs) { if (z.hp <= 0 || z.L !== p.L) continue; const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d < 4) { z.kbx += dx / (d || 1) * 9; z.kby += dy / (d || 1) * 9; z.stun = Math.max(z.stun || 0, 1.5); } } // (round 34d) a shockwave clears the spot you come back on
}
function checkLose() {
  if (W.over || W.vs) return; /* (round 59) versus modes decide their own ends */
  const act = activeP(); if (!act.length) return;
  if (act.some(standingP)) return;
  if (act.some(p => p.down && (p.meds > 0 || p.selfRev || p.lives > 0))) return;
  if (act.some(p => p.dead && p.lives > 0)) return;                                       // (round 24) somebody will respawn at the base
  endGame('lose', act.length > 1 ? '所有人都倒下了' : '你倒下了');
}
function endGame(kind, why, w) {
  if (W.over || W.demo) return;
  W.over = kind; W.phase = kind; W.overW = w == null ? -1 : w; /* (round 89) a duel's winner, for the top bar */
  lsSet('best', Math.max(lsGet('best', 0), kind === 'win' ? W.night : W.night - 1));
  const mt = Math.round(W.t - ((W.obj && W.obj.t0) || 0)), bk = 'bestT_' + W.mode, pb = kind === 'win' && !W.vs && (!lsGet(bk, 0) || mt < lsGet(bk, 0)); if (pb) lsSet(bk, mt); /* (round 89) each mode's fastest win */
  if (NETROLE !== 'guest' && (kind === 'win' || W.vs)) clearSave(); // (round 51) won: the run is over; lost: the last save stays so you can go back to it; (round 78) a finished versus match can't be continued
  emit({ k: 'over', v: kind, why, w: w == null ? -1 : w, vs: W.vs || '', kp: W.kp, sc: W.vs === 'duel' ? W.obj.sc : undefined, dm: W.vs === 'duel' ? W.obj.dm.map(Math.round) : undefined, st: W.vs === 'zk' ? W.obj.st : undefined, dn: W.vs === 'zk' ? W.obj.downs : undefined, kk: W.vs === 'zk' ? W.obj.kills : undefined, n: W.night, kills: W.kills, pk: W.p.map(p => p.kills), built: W.stats.built, mode: W.mode, mt, pb: pb ? 1 : 0, mp: (() => { const h = modeHud(); return h && h.p != null ? Math.round(clamp(h.p, 0, 1) * 100) : undefined; })(), ms: W.vs ? undefined : modeEndStats() });
}

/* ---------- discrete actions ---------- */
function doAct(p, a, v) { /* (round 59) versus: the king's skills; no fusing, building or shopping in a duel; a duel player's action can hit the other player */
  if (a === 'zk') return zkAct(p, v);
  if (W && W.vs === 'duel' && ['fuse', 'fswap', 'build', 'demo', 'craft', 'buymax', 'buyall', 'capmake', 'pad'].includes(a)) { emit({ k: 'deny', p: p.i, why: a === 'fuse' || a === 'fswap' ? '对战模式不能合体' : a === 'build' || a === 'demo' ? '对战模式不能建造' : '对战模式没有商店：倒下复活时枪和弹药会补满' }); return; }
  if (W && W.vs === 'duel' && a === 'xform' && v !== 'veh' && v !== 'evo' && p.ride && !inMech(p) && !p.mtr && MECHS[p.veh] && !duelCore(p)) { emit({ k: 'deny', p: p.i, why: '变机甲要「机甲核心」：只在空投补给里有' }); return; } /* (round 64) */
  if (W && W.vs === 'duel' && PVP_CTX === -1) return pvpWrap(p.i, () => { PVP_KNIFE = a === 'knife' || a === 'amel'; try { return doAct0(p, a, v); } finally { PVP_KNIFE = false; } });
  return doAct0(p, a, v);
}
function doAct0(p, a, v) {
  if (!W || W.over || p.gone || p.dead) return;
  switch (a) {
    case 'ride': if (!p.down && !p.dead) {
      if (p.pass != null && p.pass >= 0) { const d = W.p[p.pass]; if (airborne(d) && d.z - surfZ(d.x, d.y, skyTop(d.x, d.y)) > 0.5) { emit({ k: 'deny', p: p.i, why: '在天上不能跳下去：等驾驶员降落（落地后自动下来）' }); break; } p.pass = -1; offSeat(p, d); emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); break; }     // hop off the back
      if (airborne(p) && v >= 1 && v !== p.veh && ownsVeh(p, v)) { airSwitch(p, v); break; } /* (round 56) picking another vehicle / mech in the air */
      if (airborne(p)) { if (!p.land) { p.land = true; p.swV = 0; emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); } break; } // (round 29) in the air: T / F brings it down, you get out on touchdown
      if (v >= 1 && ownsVeh(p, v)) { if (VEH[v].fly && !flyOK(p, v)) break; if (VEH[v].outdoor && skyTop(p.x, p.y) > p.L) { emit({ k: 'deny', p: p.i, why: VEH[v].name + '太大，只能在室外开' }); break; } p.land = false; p.veh = v; p.ride = true; p.build = false; if (!vehSeats(p)) for (const q of W.p) if (q.pass === p.i) q.pass = -1; emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); break; }
      const d = pillionFor(p);
      if (d && !p.ride) { p.pass = d.i; p.build = false; emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); emit({ k: 'pillion', p: p.i, d: d.i }); break; } // get on behind a teammate
      if (!ownsVeh(p, p.veh)) p.veh = [4, 2, 3, 1, 5, 7, 6].find(k => ownsVeh(p, k)) || 0;
      if (p.veh && !p.ride && VEH[p.veh].fly && !flyOK(p, p.veh)) break;
      if (p.veh && !p.ride && VEH[p.veh].outdoor && skyTop(p.x, p.y) > p.L) { emit({ k: 'deny', p: p.i, why: VEH[p.veh].name + '太大，只能在室外开' }); break; }
      if (p.veh) { p.land = false; p.ride = !p.ride; p.mform = 0; p.mtr = 0; if (p.ride) p.build = false; else for (const q of W.p) if (q.pass === p.i) q.pass = -1; emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); }
    } break;
    case 'reload': if (!p.down) startReload(p); else if (p.mag[0] < magCap(0)) { p.reloadT = WPN[0].reload; p.reloadW = 0; } break;
    case 'wpn': if (!p.down && v >= 0 && v < NW && p.owned[v] && p.wpn !== v) {
      if (!p.rlBg) p.rlBg = WPN.map(() => 0); const o = p.wpn, ow = WPN[o];
      if (p.reloadT > 0 && p.reloadW === o) p.rlBg[o] = p.reloadT;                                    // the reload you started carries on in the holster
      else if (p.mag[o] < magCap(o) && (ow.inf || p.ammo[o] > 0)) p.rlBg[o] = ow.reload;               // (round 33) any gun that isn't full reloads itself in the holster while you use the other
      p.wpn = v; p.reloadT = 0; if (p.rlBg[v] > 0) { p.reloadT = p.rlBg[v]; p.reloadW = v; p.rlBg[v] = 0; } // back to a gun that was reloading: pick up where it was
      else if (p.mag[v] === 0) startReload(p);                                                       // (round 33) drew an empty gun: it starts reloading at once
      p.fireCD = Math.max(p.fireCD, 0.2); emit({ k: 'sfx', n: 'swap', x: p.x, y: p.y, o: p.i }); } break;
    case 'amel': armMelee(p, v); break; /* (round 81) a full armour set's close-in move */
    case 'knife': if (p.melee === 1 && p.shield) bash(p, v); else knife(p, typeof v === 'number' ? v : -1); break;
    case 'melee': p.melee = v === 1 && p.shield ? 1 : 0; break;
    case 'nade': if (inMech(p)) { const fr = fusRole(p); if (fr === 'g' || (fr === 'd' && W.fus.v)) fuseSkill(p, v); /* (round 40d) alone, you fire the combined skill yourself */ else if (fr === 'd') emit({ k: 'deny', p: p.i, why: '合体中大招归炮手放：按 K 换手' }); else mechSkill(p, v); } else if (p.ride && VEH[p.veh] && VEH[p.veh].jet) jetMissiles(p, v); /* (round 52) */ else throwNade(p, v); break;
    case 'fuse': fuseAct(p); break; /* (round 40) */
    case 'fusno': { const R = W.fusReq; if (R && R.to === p.i) { W.fusReq = null; emit({ k: 'deny', p: R.from, why: (p.name || '队友') + ' 拒绝了合体' }); } break; } /* (round 42b) */
    case 'fswap': fuseSwap(p); break; // (round 34) in a mech the grenade key is its skill
    case 'med':
      if (p.medT > 0 || p.meds <= 0) break;
      if (p.down) { p.meds--; p.medT = 3; p.selfRev = true; emit({ k: 'sfx', n: 'med', x: p.x, y: p.y }); }
      else if (p.hp < p.maxHp) { p.meds--; p.medT = BAL.healTime; emit({ k: 'sfx', n: 'med', x: p.x, y: p.y }); }
      break;
    case 'ready': p.ready = !!v; checkReady(); break;
    case 'craft': doCraft(p, v); break;
    case 'armset': { const st = v == null ? -1 : v | 0; if (st >= 0 && !(st < ASETS.length && [0, 1, 2].every(sl => armHas(p, st * 3 + sl)))) break; p.armW = [st, st, st]; /* (round 54) a complete set is worn as one */
      emit({ k: 'armw', p: p.i, s: -1, set: st, full: st >= 0 ? 1 : 0 }); break; }
    case 'armw': { const sl = v && v.s | 0, st = v && v.set != null ? v.set | 0 : -1; if (!(sl >= 0 && sl < 3)) break; if (st >= 0 && !armHas(p, st * 3 + sl)) break; p.armW = p.armW || [-1, -1, -1]; p.armW[sl] = st; /* (round 53) pick which set you wear in a slot */
      { const hp0 = p.maxHp; p.maxHp = pMaxHpOf(p); p.hp = p.maxHp > hp0 ? Math.min(p.maxHp, p.hp) : Math.min(p.hp, p.maxHp); } emit({ k: 'armw', p: p.i, s: sl, set: st, full: st >= 0 && armFullS(p, st) ? 1 : 0 }); break; }
    case 'buymax': { if (!canCraft(p)) { emit({ k: 'deny', p: p.i, why: '进到任何建筑里（或回营地）才能逛商店' }); break; } const id = String(v || ''); if (!(id.startsWith('cap') || BUY_ALL.includes(id))) break; /* (round 50) one row's 买满 */
      const r = buyAll(p, false, [id]); emit({ k: 'buyall', p: p.i, got: r.got, sp: r.spent, short: r.short ? 1 : 0, one: 1 }); break; }
    case 'buyall': { if (!canCraft(p)) { emit({ k: 'deny', p: p.i, why: '进到任何建筑里（或回营地）才能逛商店' }); break; } const r = buyAll(p); emit({ k: 'buyall', p: p.i, got: r.got, sp: r.spent, short: r.short ? 1 : 0 }); break; } /* (round 48) */
    case 'build': if (!RETIRED.includes(+v.b)) doBuild(p, v.x, v.y, v.l, v.b, v.d); break; /* (round 39) retired kinds can't be built */
    case 'demo': doDemolish(p, v.x, v.y, v.l); break;
    case 'crush': if (inMech(p) && typeof v === 'number' && v >= 0 && v < NC && MECH_CRUSH.has(W.blk[v]) && !(W.mine && W.mine.has(v)) && Math.hypot(cx_(v) + 0.5 - p.x, cy_(v) + 0.5 - p.y) < 2.6) { const r = B[W.blk[v]].res, g = GATHER[W.blk[v]]; if (p.veh === 3 && g) { mechScar(v, null, null, BAL.workerRegrow); const n = Math.max(1, Math.round(rand(g.n[0], g.n[1]) * BAL.workerGather)); W.res[g.res] += n; taskAdd('gather'); emit({ k: 'loot', p: p.i, x: cx_(v) + 0.5, y: cy_(v) + 0.5, z: cl_(v) * FH + 1, text: '+' + n + ' ' + RES.find(q => q.k === g.res).name }); setCell(v, 0, W.slab[v], null, 'mine'); } /* (round 36) 工蜂's passive: what it flattens is gathered (and so doesn't grow back) */ else { mechScar(v); setCell(v, 0, W.slab[v], null, 'brk'); if (r && rand() < 0.5) W.res[r] = (W.res[r] || 0) + 1; } emit({ k: 'sfx', n: 'bash', x: cx_(v) + 0.5, y: cy_(v) + 0.5 }); } break; // (round 34d) a mech flattens what is in its way
    case 'capmake': { const k = v | 0; /* (round 46) make a fusion capsule of a mech you own (solo only) */
      const why = !CAPIDS.includes(k) || !ownsVeh(p, k) ? '先造出这台机甲，才能合成它的胶囊' : capCount(k) >= BAL.capMax ? MECHS[k].name + '胶囊最多带 ' + BAL.capMax + ' 个' : !affordable(W.res, BAL.capCost) ? '材料不足' : '';
      if (why) { emit({ k: 'deny', p: p.i, why }); break; } for (const r in BAL.capCost) W.res[r] -= BAL.capCost[r]; (W.bps = W.bps || []).push('c' + k); emit({ k: 'bpget', t: 'c', v: k, p: p.i, made: 1 }); break; }
    case 'bpinst': { const b = (W.bps || [])[v | 0]; if (!b) break; const t = b[0], k = +b.slice(1); if (t === 'c') { W.bps.splice(v | 0, 1); W.bps.unshift(b); break; } /* (round 40d) a capsule: use this one next */ if (t === 'a') { if (armHas(p, k)) { emit({ k: 'deny', p: p.i, why: '你已经有' + ARM[k].n + '了：让队友来装' }); break; } const c = armCost(); if (!affordable(W.res, c)) { emit({ k: 'deny', p: p.i, why: '材料不足' }); break; } for (const r in c) W.res[r] -= c[r]; W.bps.splice(v | 0, 1); p.arm = (p.arm || 0) | 1 << k; p.armW = p.armW || [-1, -1, -1]; p.armW[ARM[k].slot] = ARM[k].set; /* (round 53) a new piece goes straight on */ { const hp0 = p.maxHp; p.maxHp = pMaxHpOf(p); if (p.maxHp > hp0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp - hp0); else p.hp = Math.min(p.hp, p.maxHp); } emit({ k: 'bpuse', p: p.i, t, v: k, full: armFullS(p, ARM[k].set) ? 1 : 0 }); break; } /* (round 38k) armour: worn by whoever installs it */
      const lv = t === 'm' ? mlvOf(k) : wlvOf(k), c = t === 'm' ? mlvCost(lv) : gunCost(lv); /* (round 38j) install a found upgrade blueprint with materials */
      if (lv >= UPG_MAX) { W.bps.splice(v | 0, 1); break; } if (!affordable(W.res, c)) { emit({ k: 'deny', p: p.i, why: '材料不足' }); break; } for (const r in c) W.res[r] -= c[r]; W.bps.splice(v | 0, 1);
      if (t === 'm') W.mlv[k] = lv + 1; else W.wlv[k] = lv + 1; emit({ k: 'bpuse', p: p.i, t, v: k, lv: lv + 1 }); } break;
    case 'xform': { if (p.mtr > 0) break; if (fusOf(p)) { fuseSplit(fusOf(p), (p.name || '队友') + ' 解除了合体'); break; } /* (round 40) X while fused: split */ /* (round 38j) hold X: evolve (mech, full meter) / straight back to the vehicle (beast); tap X: vehicle ↔ mech, beast → mech */
      if (v === 'evo' || v === 'veh') { if (p.evoOn) { devolve(p); startXform(p, 0); } else if (p.mform === 1 && v === 'evo') { if ((p.evo || 0) >= 100 && EVO[p.veh]) evolve(p); else emit({ k: 'deny', p: p.i, why: '进化槽还没满（' + Math.floor(p.evo || 0) + '%）：杀丧尸攒满 100% 后长按 X 进化' }); } else if (p.mform === 1) { startXform(p, 0); } break; }
      if (p.evoOn) { devolve(p); break; }
      const to = p.mform === 1 ? 0 : 1, why = xformDeny(p, to); if (why) emit({ k: 'deny', p: p.i, why }); else startXform(p, to); } break; // (round 34b)
    case 'vdef': if (v >= 1 && ownsVeh(p, v) && p.ride && v !== p.veh && (p.mform === 1 || p.mtr > 0)) { emit({ k: 'deny', p: p.i, why: '先变回载具再换车' }); break; } if (v >= 1 && ownsVeh(p, v) && p.ride && VEH[v].outdoor && v !== p.veh && skyTop(p.x, p.y) > p.L) { emit({ k: 'deny', p: p.i, why: VEH[v].name + '太大，只能在室外开' }); break; } if (v >= 1 && ownsVeh(p, v) && p.ride && airborne(p) && v !== p.veh) { airSwitch(p, v); break; } /* (round 56) */ if (v >= 1 && ownsVeh(p, v) && p.ride && VEH[v].fly && v !== p.veh) { emit({ k: 'deny', p: p.i, why: '先下车，再坐' + VEH[v].name + '起飞' }); break; } if (v >= 1 && ownsVeh(p, v)) { p.veh = v; if (p.ride && !vehSeats(p)) for (const q of W.p) if (q.pass === p.i) q.pass = -1; } break; // pick the default vehicle (switches the one you're on too)
    case 'pad': if (v && inMap(v.x, v.y) && v.l >= 0 && v.l < ML) { const i = ci(v.x, v.y, v.l); if (W.blk[i] === 56) { setCell(i, 0, W.slab[i], null, 'demo'); emit({ k: 'sfx', n: 'jump', x: v.x + 0.5, y: v.y + 0.5 }); } } break;
    case 'mode': p.build = !!v; break;
  }
}
/* ---------- knife: auto-targets the best zombie within reach, lunges onto it and slashes ---------- */
// dir: the way you're facing / walking; a zombie must be in sight, on (about) your level and within knifeRange
function knifeTarget(p, dir) {
  const [sx, sy, sz] = shoulder(p), f = dir != null ? dir : p.aim; let best = null, bs = 1e9;
  for (const z of tgtZs()) { /* (round 59) a duel: the other player too */
    if (z.hp <= 0 || Math.abs(z.z - p.z) > 0.9) continue;
    const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d > BAL.knifeRange + z.r) continue;
    const score = d + Math.abs(angDiff(f, Math.atan2(dy, dx))) * 0.6;
    if (score < bs && los(sx, sy, sz, z.x, z.y, z.z + z.h * 0.5, 0)) { bs = score; best = z; }
  }
  return best;
}
// (round 23) riot shield bash: shove everything in front of you back and stun it (dir = where the client faced)
function bash(p, dir) {
  if (p.down || p.build || p.medT > 0 || (p.knCDh || 0) > W.t) return;
  p.knCDh = W.t + BAL.bashCD * 0.8; p.knT = 0.3;
  const f = dir && dir.a != null ? +dir.a : p.aim, [sx, sy, sz] = shoulder(p); p.aim = f;
  const hit = W.zs.filter(z => z.hp > 0 && !z.hidden && Math.abs(z.z - p.z) < 0.9).map(z => ({ z, dx: z.x - p.x, dy: z.y - p.y })).map(o => (o.d = Math.hypot(o.dx, o.dy) || 0.01, o))
    .filter(o => o.d < BAL.bashR + o.z.r && (o.d < p.r + o.z.r + 0.1 || Math.cos(angDiff(f, Math.atan2(o.dy, o.dx))) > BAL.bashCos) && los(sx, sy, sz, o.z.x, o.z.y, o.z.z + o.z.h * 0.5, 0))
    .sort((a, b) => a.d - b.d).slice(0, BAL.bashMax);
  for (const { z, dx, dy, d } of hit) {
    const heavy = ZT[z.k].boss ? 0.15 : z.k === 'brute' ? 0.35 : 1;
    z.stun = Math.max(z.stun || 0, BAL.bashStun * Math.max(heavy, 0.4)); if (z.sleep) siegeWake && siegeWake(z);
    hurtZombie(z, BAL.bashDmg * (1 + 0.1 * W.upg), p, dx / d * BAL.bashKB * heavy, dy / d * BAL.bashKB * heavy);
  }
  if (hit.length) taskAdd('shove', hit.length);
  emit({ k: 'sbash', p: p.i, n: hit.length, x: r2(p.x + Math.cos(f) * 0.8), y: r2(p.y + Math.sin(f) * 0.8), z: r2(p.z + 0.9) });
}
function knife(p, zid) {
  if (p.down || p.build || p.medT > 0 || (p.knCDh || 0) > W.t) return;
  p.knCDh = W.t + BAL.knifeCD * 0.8; p.knT = 0.28;
  // the client picked the target and lunged; trust it if it's still in reach (a little slack for lag), else pick here
  let z = zid >= 0 ? W.zs.find(q => q.id === zid && q.hp > 0) : null;
  if (z && Math.hypot(z.x - p.x, z.y - p.y) > BAL.knifeRange + BAL.knifeLunge * 0.6 + z.r) z = null;
  if (!z) { z = knifeTarget(p); if (z && Math.hypot(z.x - p.x, z.y - p.y) > z.r + p.r + 0.9) z = null; } // no lunge happened: only what's in arm's reach
  if (!z) { modeAreaHit(p.x + Math.cos(p.aim), p.y + Math.sin(p.aim), 0.9, BAL.knifeDmg * 1.3); emit({ k: 'knife', p: p.i, n: 0 }); return; }
  const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) || 1;
  const back = Math.cos(angDiff(z.face || 0, Math.atan2(-dy, -dx))) < -0.2;          // it was facing away from you
  const heavy = z.k === 'boss' ? 0 : z.k === 'brute' ? 0.25 : 1;
  let dmg = BAL.knifeDmg * (1 + 0.12 * W.upg) * (back ? BAL.knifeBack : 1);
  if (ZT[z.k].armor && !back) dmg *= zArm(z);                                     // riot gear: go round the back
  if (z.sleep && !ZT[z.k].boss) dmg = z.hp + 1;                                          // 尸城求生: a sleeper dies to one quiet stab
  z.stun = Math.max(z.stun || 0, 0.4 * Math.max(heavy, 0.3));
  hurtZombie(z, dmg, p, dx / d * BAL.knifeKB * heavy, dy / d * BAL.knifeKB * heavy);
  taskAdd('shove', 1);
  emit({ k: 'knife', p: p.i, n: 1, x: r2(z.x), y: r2(z.y), z: r2(z.z + z.h * 0.6), b: back ? 1 : 0, g: z.k === 'spitter' ? 1 : 0 });
}
// (round 23) v = {x, y, z}: where it should land (the player picked it, or the auto pick for the biggest bunch); else along the aim
function throwNade(p, v) {
  const t = v && v.t >= 1 && v.t <= 3 ? v.t | 0 : 0;                                     // (round 24) grenade type
  if (p.down || gCount(p, t) <= 0) return;
  if (t) p.gn[t - 1]--; else p.nades--;
  if (v && v.x != null) { p.aim = Math.atan2(v.y - p.y, v.x - p.x); p.aimPt = { x: v.x, y: v.y, z: v.z != null ? v.z : surfZ(v.x, v.y, gAt(Math.floor(v.x), Math.floor(v.y))) }; }
  const [sx, sy, sz] = shoulder(p), [ax, ay] = aimDir(p);
  let dist = p.aimPt ? Math.min(BAL.nadeRange, d2(p.aimPt.x, p.aimPt.y, sx, sy)) : 6; dist = Math.max(2, dist);
  const T = 0.95 + dist * 0.035, g = 14; // (round 34d) a higher lob (apex ~2.4 at 6 m) so a low wall or a rock doesn't knock it back (was 0.75 + 0.03 d)
  W.proj.push({ k: 'nade', x: sx, y: sy, z: sz, vx: Math.cos(Math.atan2(ay, ax)) * dist / T, vy: Math.sin(Math.atan2(ay, ax)) * dist / T, vz: g * T / 2 + ((p.aimPt ? p.aimPt.z - 0.5 : sz - 0.72) - sz) / T, t: Math.min(BAL.nadeFuse, T + BAL.nadeLand), o: p.i, gt: t });
  emit({ k: 'sfx', n: 'throw', x: p.x, y: p.y });
}
function checkReady() {
  if (W.phase !== 'day') return;
  const act = activeP().filter(p => !p.dead);
  if (act.length && act.every(p => p.ready) && W.clock > 4) { W.clock = 4; say('全员就绪，夜晚提前到来', '#ffcf6b'); }
}
function nearBench(p) { return !p.down && p.L === gAt(W.bench.x, W.bench.y) && d2(p.x, p.y, W.bench.x + 0.5, W.bench.y + 0.5) < 2.2; }
// crafting / buying works at the camp bench or anywhere inside a building (round 18)
// (round 34d) two players share what they've built: every vehicle and every gun (and the riot shield) one of you has, the other has too (ammo stays your own)
function teamShare() {
  const ps = W.p.filter(p => !p.gone); if (ps.length < 2) return; let vehs = 0, sh = 0; const own = WPN.map(() => 0);
  for (const p of ps) { vehs |= p.vehs || 0; if (p.shield) sh = 1; p.owned.forEach((o, k) => { if (o) own[k] = 1; }); }
  for (const p of ps) { p.vehs = vehs; if (sh) p.shield = 1; own.forEach((o, k) => { if (o && !p.owned[k]) { p.owned[k] = 1; p.mag[k] = p.mag[k] || magCap(k); if (!WPN[k].inf) p.ammo[k] = Math.max(p.ammo[k] || 0, WPN[k].loot * 2 || 10); } }); if (!p.veh && vehs) p.veh = [4, 2, 3, 1, 5, 6].find(k => vehs >> k & 1) || 0; }
}
function canCraft(p) { return !(W && W.vs === 'duel') && !p.down && !p.dead && (nearBench(p) || houseInterior(Math.floor(p.x), Math.floor(p.y)) || inCamp(p)); }
const inCamp = p => Math.abs(p.x - W.radio.x - 0.5) <= 6.5 && Math.abs(p.y - W.radio.y - 0.5) <= 5.5;
function craftBlocked(p, c) {
  if (c.bp && !hasBP(c.bp)) return '需要蓝图';
  if (c.veh && ownsVeh(p, c.veh)) return '已拥有';
  if ((c.mfix || c.mbat) && inMech(p)) return '先变回载具';
  if ((c.mfix || c.mbat) && !(p.vehs & VMASK)) return '没有载具';
  if (c.mfix && MIDS.every(v => !ownsVeh(p, v) || mhpOf(p, v) >= MECHS[v].hp - 1)) return '装甲完好';
  if (c.mbat && (p.bat || 0) >= BAL.mechBat - 0.5) return '电是满的';
  if (c.shield && p.shield) return '已拥有';
  if (c.wpn && p.owned[c.wpn]) return '已拥有';
  if (c.ammo && !p.owned[c.ammo[0]]) return '没有这把枪';
  if (c.ammo && p.ammo[c.ammo[0]] >= ammoCap(c.ammo[0])) return '背包满了'; // (round 32)
  if (c.gam && !ownsVeh(p, 5)) return '没有旋翼机'; if (c.fuel && !ownsVeh(p, 5) && !ownsVeh(p, 7)) return '没有飞机';
  if (c.shl && !ownsVeh(p, 6)) return '没有坦克';
  if (c.shl && (p.shl || 0) >= BAL.tankCap) return '已满';
  if (c.fuel && airborne(p)) return '先落地';
  if (c.fuel && !planeLow(p, 0.5)) return '油是满的';
  if (c.gam && (p.gam || 0) >= BAL.gyroCap) return '已满';
  if (c.nade && gCount(p, c.gt || 0) >= gCap(c.gt || 0)) return '已满';
  if (c.med && p.meds >= BAL.medCap) return '已满';
  if (c.upg && W.upg >= BAL.upgMax) return '已满级';
  if (!affordable(W.res, c.cost)) return '材料不足';
  return '';
}
function doCraft(p, id) {
  const c = CRAFT.find(c => c.id === id); if (!c || !canCraft(p) || craftBlocked(p, c)) return;
  applyCraft(p, c); emit({ k: 'craft', p: p.i, id, name: c.name });
}
// (round 48) 一键买满: every consumable you can use, one of each per pass (so short materials are spread around), until all are full or nothing is affordable.
// dry = a plan on copies (the button shows what it would cost); otherwise it buys and reports once
const BUY_ALL = ['med', 'nade', 'gslow', 'gsmoke', 'gblast', 'shells', 'rounds', 'slugs', 'bolts', 'fuel', 'shells40', 'gfuel', 'gammo', 'tshell', 'mfix', 'mbat'];
// (round 50) ids: just these (a row's 买满); 'cap<k>' = fusion capsules of mech k
function buyAll(p, dry, ids) { const res0 = W.res, bps0 = W.bps; let q = p; if (dry) { W.res = Object.assign({}, W.res); W.bps = (W.bps || []).slice(); q = Object.assign({}, p, { ammo: p.ammo.slice(), mag: p.mag.slice(), owned: p.owned.slice(), gn: (p.gn || [0, 0, 0]).slice(), mh: (p.mh || []).slice() }); }
  const got = {}, spent = {}; let short = false, more = true, guard = 0;
  try { while (more && guard++ < 300) { more = false; for (const id of ids || BUY_ALL) {
      if (id.startsWith('cap')) { const k = +id.slice(3); if (!ownsVeh(q, k) || capCount(k) >= BAL.capMax) continue; if (!affordable(W.res, BAL.capCost)) { short = true; continue; }
        for (const r in BAL.capCost) { W.res[r] -= BAL.capCost[r]; spent[r] = (spent[r] || 0) + BAL.capCost[r]; } (W.bps = W.bps || []).push('c' + k); got[id] = (got[id] || 0) + 1; more = true; continue; }
      const c = CRAFT.find(x => x.id === id); if (!c) continue; const why = craftBlocked(q, c); if (why === '材料不足') { short = true; continue; } if (why) continue;
      applyCraft(q, c); got[id] = (got[id] || 0) + 1; for (const k in c.cost) spent[k] = (spent[k] || 0) + c.cost[k]; more = true; } } }
  finally { if (dry) { W.res = res0; W.bps = bps0; } }
  return { got, spent, short }; }
function applyCraft(p, c) {
  for (const k in c.cost) W.res[k] -= c.cost[k];
  if (c.wpn) { p.owned[c.wpn] = 1; p.mag[c.wpn] = magCap(c.wpn); p.ammo[c.wpn] += WPN[c.wpn].loot * 2 || 10; p.wpn = c.wpn; }
  if (c.ammo) p.ammo[c.ammo[0]] += c.ammo[1];
  if (c.nade) { const t = c.gt || 0; if (t) { p.gn = p.gn || [0, 0, 0]; p.gn[t - 1] = Math.min(BAL.gnCap, p.gn[t - 1] + c.nade); } else p.nades = Math.min(BAL.nadeCap, p.nades + c.nade); }
  if (c.med) p.meds = Math.min(BAL.medCap, p.meds + 1);
  if (c.upg) W.upg++;
  if (c.gam) p.gam = Math.min(BAL.gyroCap, (p.gam || 0) + c.gam);
  if (c.fuel) { p.fuel = VEH[5].fuel; p.jfuel = VEH[7].fuel; }
  if (c.shl) p.shl = Math.min(BAL.tankCap, (p.shl || 0) + c.shl);
  if (c.mfix) p.mh = [];
  if (c.mbat) p.bat = BAL.mechBat;
  if (c.veh) { p.vehs = (p.vehs || 0) | 1 << c.veh; p.veh = c.veh; if (VEH[c.veh].fly) p.gam = Math.max(p.gam || 0, BAL.gyroStart); if (VEH[c.veh].gun === 'cannon') p.shl = Math.max(p.shl || 0, BAL.tankStart); }                  // (round 22) it becomes your default: T gets on
  if (c.shield) { p.shield = 1; p.melee = 1; }
}
function inReach(p, x, y, L) { return !p.down && Math.hypot(p.x - x - 0.5, p.y - y - 0.5, (pZ(p) - L * FH) * 0.8) <= BAL.pReach; }
function repairCost(Bb, frac) { const c = {}; for (const k in Bb.cost) c[k] = Math.max(1, Math.ceil(Bb.cost[k] * frac)); return c; }
function doBuild(p, x, y, L, id, dir) {
  if (!inMap(x, y) || L < 0 || L >= ML || !inReach(p, x, y, L) || !B[id] || !B[id].cost) return;
  const i = ci(x, y, L), Bi = B[id];
  // repair what is there
  const cur = Bi.slab ? W.slab[i] : W.blk[i];
  if (cur && B[cur].cost) {
    const hpNow = Bi.slab ? W.shp[i] : W.bhp[i], miss = 1 - hpNow / B[cur].hp; if (miss <= 0.02) return;
    const cost = repairCost(B[cur], miss);
    if (!affordable(W.res, cost)) return emit({ k: 'deny', p: p.i, why: '材料不足' });
    for (const k in cost) W.res[k] -= cost[k];
    if (Bi.slab) W.shp[i] = B[cur].hp; else W.bhp[i] = B[cur].hp;
    W.dirty.add(i); emit({ k: 'repair', i, p: p.i }); return;
  }
  const why = canPlace(x, y, L, id, dir);
  if (why) return emit({ k: 'deny', p: p.i, why });
  if (!affordable(W.res, Bi.cost)) return emit({ k: 'deny', p: p.i, why: '材料不足' });
  for (const k in Bi.cost) W.res[k] -= Bi.cost[k];
  if (Bi.slab) setCell(i, W.blk[i] === 23 ? 0 : W.blk[i], id, null, 'build');
  else { if (W.blk[i] && W.srch) W.srch.delete(i); setCell(i, id, W.slab[i], Bi.stairs ? (dir & 3) : null, 'build'); } // (round 25) gear may replace a bush / searched spot
  W.stats.built++; taskAdd('build'); if (L >= 2) taskAdd('high'); (W.mine = W.mine || new Set()).add(i); // (round 32) cells players built on (for the dawn re-occupation)
  recomputeStab();
}
function doDemolish(p, x, y, L) {
  if (!inMap(x, y) || L < 0 || L >= ML || !inReach(p, x, y, L)) return;
  const i = ci(x, y, L), b = W.blk[i], s = W.slab[i];
  if (!(modeDef().anyBuild || inZone(x, y) || (b && B[b].any))) return;
  let Bb, frac;
  if (b && B[b].cost) { Bb = B[b]; frac = W.bhp[i] / Bb.hp; setCell(i, 0, s, null, 'demo'); }
  else if (s && B[s].cost) { Bb = B[s]; frac = W.shp[i] / Bb.hp; const water = L === 0 && ttAt(x, y) === TT.water; setCell(i, water ? 23 : b, 0, null, 'demo'); }
  else return;
  for (const k in Bb.cost) W.res[k] += Math.floor(Bb.cost[k] * BAL.refund * frac);
  collapseCheck();
}

/* ---------- phases & waves ---------- */
function edgeSpawns(RX = W.radio.x, RY = W.radio.y, D = 27, toPlayers = false) {
  // zombies come out of the wilds on a square ring around the radio (or round the survivors in 尸城求生), or the map edge if that is closer
  const out = { 0: [], 1: [], 2: [], 3: [] }; // by side: 0 east, 1 south, 2 west, 3 north
  const F = toPlayers ? W.ff.pw : W.ff.rw;
  const add = (x, y, side) => { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); const L = gAt(x, y); if (standable(x, y, L, 'z') && F[ci(x, y, L)] < Infinity && !houseInterior(x, y)) out[side].push([x, y, L]); };
  for (let k = -D; k <= D; k++) { add(RX + D, RY + k, 0); add(RX + k, RY + D, 1); add(RX - D, RY + k, 2); add(RX + k, RY - D, 3); }
  return out;
}
function startNight() {
  W.night++; W.phase = 'night'; W.nightT = 0; W.clean = true;
  if (modeDef().ring) { updateFields(0, true); W.edges = siegeEdges(); }
  W.p.forEach(p => p.ready = false);
  const n = W.night, blood = isBlood(n), D = W.D;
  const gp = gearG(), GX = BAL.gear, ext = gp >= GX.extra ? 1 : 0; /* (round 58) armour pressure */
  const count = Math.round(BAL.nightSpawn(BAL.lvN(n)) * D.n * (blood ? BAL.bloodMul : 1) * (1 + GX.n * gp) * (W.vs === 'zk' ? VS.zk.nat : 1) * (W.mode === 'nests' && W.obj.nests ? 1 + 0.05 * W.obj.nests.filter(q => q.alive).length : 1)); /* (round 59) the king brings the rest; (round 89) every nest still standing adds 5% */ // (round 34b) climbs every night
  // (round 18: every kind arrives 1-2 nights earlier; night 1 already has runners)
  // (round 21) every kind can turn up from night 1-2, rarely at first and more each night
  const wts = { walker: 10, crawler: 1.4, runner: 1 + n * 0.4, dog: 0.35 + n * 0.1, bloater: 0.4 + n * 0.08, climber: 0.35 + n * 0.18,
    spitter: n >= 2 ? 0.3 + n * 0.14 : 0, screamer: n >= 2 ? 0.2 + n * 0.05 : 0, brute: n >= 2 ? (0.15 + n * 0.07) * (blood ? 2 : 1) : 0, armored: n >= 3 ? 0.3 + n * 0.09 : 0 };
  for (const k2 in wts) if (k2 !== 'walker' && k2 !== 'crawler') wts[k2] *= 1 + GX.sp * gp; /* (round 58) more of the special ones */
  const tot = Object.values(wts).reduce((a, b) => a + b, 0), dur = BAL.spawnDur(n), q = [];
  const sides = [0, 1, 2, 3].filter(s => W.edges[s].length);
  for (let k = sides.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [sides[k], sides[j]] = [sides[j], sides[k]]; }
  const front = blood ? sides : sides.slice(0, Math.min(sides.length, n < 2 ? 1 : n < 4 ? 2 : 3)); // (was 1 side before night 3, then 2)
  const PACK = { walker: [5, 9], crawler: [3, 5], runner: [3, 5], dog: [3, 3], climber: [2, 4], bloater: [1, 2], spitter: [1, 2], screamer: [1, 1], brute: [1, 1], armored: [2, 3] };
  for (let k = 0; k < count;) {
    let r = rand() * tot, type = 'walker';
    for (const key in wts) { r -= wts[key]; if (r <= 0) { type = key; break; } }
    const [a, b] = PACK[type] || [1, 1], size = Math.min(type === 'dog' ? 3 : count - k, a + Math.floor(rand() * (b - a + 1)));
    const frac = k / count, burst = Math.floor(frac * 6) / 6;
    const t0 = (frac < 0.25 ? frac * 12 : lerp(burst, frac, 0.55) * dur) + rand() * 2.5, side = front[Math.floor(rand() * front.length)]; // a quarter rushes in at once
    // a herd: comes out of the wilds in roughly the same stretch of the edge over a few seconds, mostly one kind with a few others mixed in;
    // each keeps its own pace, the herd just loosely keeps together on the way (stepZombies: stragglers hurry, leaders hang back)
    const L = W.edges[side] || [], at = L.length ? Math.floor(rand() * L.length) : -1, g = W.gid = (W.gid || 0) + 1;
    for (let j = 0; j < size; j++) {
      let kk = type; if (type !== 'dog' && j > 0 && rand() < 0.25) { let r2 = rand() * tot; for (const key in wts) { r2 -= wts[key]; if (r2 <= 0) { kk = key === 'dog' ? 'walker' : key; break; } } }
      const off = Math.round((rand() + rand() + rand() - 1.5) * 3);
      q.push({ t: t0 + j * 0.5 + rand() * 1.2, k: kk, side, at: at < 0 ? -1 : clamp(at + off, 0, L.length - 1), f: 0, g });
    }
    k += type === 'dog' ? 1 : size;
  }
  if (blood) q.push({ t: dur * 0.55, k: 'boss', side: front[0] });
  // (round 35) flocks of crows from night 2 (bats too from night 4), one 能力者 elite from night 3 (one more every 3 nights, at most 4)
  if (n >= 2) for (let f = 0, nf = Math.min(5, 1 + Math.floor((n - 2) / 2)) + ext; f < nf; f++) { const bat = n >= 4 && rand() < 0.45, k = bat ? 'bat' : 'crow', sz = bat ? 3 + Math.floor(rand() * 3) : 4 + Math.floor(rand() * 4), side = front[Math.floor(rand() * front.length)], E = W.edges[side] || [], at = E.length ? Math.floor(rand() * E.length) : -1, t0 = dur * (0.15 + rand() * 0.7), fk = W.gid = (W.gid || 0) + 1; for (let j = 0; j < sz; j++) q.push({ t: t0 + j * 0.25, k, side, at, f: 0, fk }); if (n >= 3 && !bat && rand() < 0.6) for (let j = 0, nv = n >= 7 ? 2 : 1; j < nv; j++) q.push({ t: t0 + 0.4 + j * 0.5, k: 'vult', side, at, f: 0, fk }); }
  /* (round 41) the ranged flyers: archers ride with the flocks from night 3, jellies drift in from night 4, a gargoyle from night 5 (two from night 10) */
  if (n >= 3) for (let f = 0, nf = Math.min(3, 1 + Math.floor((n - 3) / 3)) + ext; f < nf; f++) { const side = front[Math.floor(rand() * front.length)], E = W.edges[side] || [], at = E.length ? Math.floor(rand() * E.length) : -1, t0 = dur * (0.15 + rand() * 0.7), fk = W.gid = (W.gid || 0) + 1, na = n >= 6 ? 2 : 1; for (let j = 0; j < na; j++) q.push({ t: t0 + j * 0.6, k: 'archer', side, at, f: 0, fk }); }
  if (n >= 4) for (let f = 0, nf = n >= 8 ? 2 : 1; f < nf; f++) { const side = front[Math.floor(rand() * front.length)], E = W.edges[side] || [], at = E.length ? Math.floor(rand() * E.length) : -1, t0 = dur * (0.2 + rand() * 0.65), fk = W.gid = (W.gid || 0) + 1; for (let j = 0; j < 2; j++) q.push({ t: t0 + j * 0.8, k: 'jelly', side, at, f: 0, fk }); }
  if (n >= 5) for (let f = 0, nf = n >= 10 ? 2 : 1; f < nf; f++) q.push({ t: dur * (0.3 + rand() * 0.5), k: 'garg', side: front[f % front.length], f: 0, fk: W.gid = (W.gid || 0) + 1 }); /* (round 36l) 尸鹫 bombers ride with crow flocks from night 3 */
  const mx = W.p.some(q => !q.gone && q.vehs) ? 1 : 0; /* (round 38g) once someone has a vehicle (so a mech), one more 能力者 from night 6 */
  if (n >= 3) for (let e = 0, ne = Math.min(4 + mx, 1 + Math.floor((n - 3) / 3) + (n >= 6 ? mx : 0)); e < ne + ext; e++) q.push({ t: dur * (0.25 + rand() * 0.55), k: ELITES[Math.floor(rand() * ELITES.length)], side: front[e % front.length] });
  if (KAIJU_ON && n >= 5 && n % 2 === 1) for (let k = 0; k < (n >= 11 ? 2 : 1); k++) q.push({ t: dur * (0.35 + k * 0.3), k: (n >= 7 ? ['kjaw', 'ktail', 'kdig', 'kwing'] : ['kjaw', 'ktail', 'kdig'])[Math.floor(rand() * (n >= 7 ? 4 : 3))], side: front[k % front.length], km: n >= 11 ? BAL.kaijuPair : 1 }); // (round 34) a kaiju every other night from night 5 (two from night 11)
  q.sort((a, b) => a.t - b.t);
  W.spawnQ = q;
  const names = ['东', '南', '西', '北'];
  modeNight(n);
  emit({ k: 'night', n, gp: Math.round(gp * 100), lv: BAL.nightLv(n), up: n > 1 && BAL.nightLv(n) > BAL.nightLv(n - 1) ? 1 : 0, blood: blood ? 1 : 0, count: q.length, from: front.map(s => names[s]).join('、') });
}
// (round 35) what a mech flattened (rocks, bushes, fences, trees…) grows / gets put back at dawn, unless something now stands there
function mechScar(i, b, d, ch) { (W.scar = W.scar || []).push([i, b != null ? b : W.blk[i], d != null ? d : W.bdir[i], ch == null ? 1 : ch]); if (W.scar.length > 3000) W.scar.shift(); }
function scarRegrow() {
  if (!W.scar || !W.scar.length) return; let n = 0;
  for (const [i, b, d, ch] of W.scar) { if (W.blk[i] || ch < 1 && rand() >= ch) continue; /* (round 36b) what 工蜂 gathered comes back 60% of the time */ const x = cx_(i) + 0.5, y = cy_(i) + 0.5, L = cl_(i);
    if (W.p.some(p => !p.gone && p.L === L && Math.abs(p.x - x) < 0.9 && Math.abs(p.y - y) < 0.9) || W.zs.some(z => z.L === L && Math.abs(z.x - x) < 0.8 && Math.abs(z.y - y) < 0.8)) continue;
    setCell(i, b, W.slab[i], d, 'grow'); n++; }
  W.scar = [];
}
function dawn() {
  scarRegrow();
  if (W.clean && W.night > 0) taskAdd('clean');
  if (W.mode === 'classic' && W.night >= BAL.nights && !W.endless) return endGame('win', '救援直升机到了');
  W.phase = 'day'; W.dayLen = W.clock = BAL.dayFor(W.night + 1); // (round 34b) days get shorter
  rollTasks();
  if (modeDef().morning) modeSafe('morning', () => modeDef().morning(W.night)); /* (round 89) a mode's morning events */
  setTimeout(() => saveGame(true, true), 0); // autosave every morning (round 45: and the teammate gets a copy)
  for (const i of [...W.srch]) { const S = SPOTS[B[W.blk[i]].spot]; if (!S || rand() < (S.refill || 1)) { W.srch.delete(i); emit({ k: 'spot', i, v: 0 }); } }
  W.ver++; restockSpots(false);
  for (const p of activeP()) {
    p.ready = false;
    if (p.dead) respawnP(p);
    else if (p.down) { p.down = false; p.hp = 30; }
  }
  emit({ k: 'dawn', n: W.night });
}
let SPAWN_RAW = false;
function spawnZombie(k, side, at, f, g) {
  const Z = ZT[k], n = Math.max(1, W.night), D = W.D;
  const list = W.edges[side] && W.edges[side].length ? W.edges[side] : W.edges[0];
  let [x, y, L] = list[at != null && at >= 0 && at < list.length ? at : Math.floor(rand() * list.length)];
  if (g) { const o = Math.round(rand() * 4 - 2), nx = x + Math.sign(W.radio.x - x) * o, ny = y + Math.sign(W.radio.y - y) * o, nL = inMap(nx, ny) ? gAt(nx, ny) : -1; if (nL >= 0 && standable(nx, ny, nL, 'z') && W.ff.rw[ci(nx, ny, nL)] < Infinity) { x = nx; y = ny; L = nL; } } // a herd is a crowd, not a queue
  const hpM = (Z.kaiju ? 1 + BAL.kaijuHpPer * (BAL.lvN(n) - 1) : BAL.hpMul(BAL.lvN(n))) * D.hp * (k === 'boss' ? 1 + n / 10 : 1) * (activeP().length > 1 ? 1.15 : 1) * (isBig({ k }) ? BAL.bigHp : 1) * (Z.kaiju ? 1 : 1 + BAL.gear.hp * gearG()); /* (round 58) armour pressure: tougher (not the kaiju); (round 36l) kaiju grow half as fast; (round 38g/h) 怪兽 ×BAL.bigHp */
  const z = { id: W.zid++, k, x: x + 0.5, y: y + 0.5, L, z: L * FH, r: Z.r, h: Z.h, hp: Z.hp * hpM, max: Z.hp * hpM, spd: Z.spd * BAL.spdMul(BAL.lvN(n)) * (f || (0.85 + rand() * 0.3)) * (1 + BAL.gear.spd * gearG()), face: 0, cd: rand(), st: 'walk', stun: 0, kbx: 0, kby: 0, hitT: 0, atk: 0, anim: rand() * 6, seed: (rand() * 1e6) | 0, spitT: 1 + rand() * 2, climbT: 0 };
  if (Z.fly) z.z += Z.fly.alt; // (round 35) a flyer comes in already up in the air
  if (Z.elite) { z.eCD = 2 + rand() * 2; if (Z.elite.k === 'shield') z.sh = z.shMax = z.max * 0.6; if (Z.elite.k === 'cloak') z.ck = 1; }
  z.evB = SPAWN_RAW || W.vs === 'duel' || Z.kaiju || Z.boss ? 0 : zEvRoll(n); /* (round 90c) SPAWN_RAW: a save putting its own zombies back */ if (z.evB) zEvSet(z, z.evB); /* (round 79) a stage from the night */
  if (Z.elite && Z.elite.k === 'shield') z.sh = z.shMax = z.max * 0.6 * (z.evB ? STG.warden.sh : 1); /* (round 80b) a staged 护盾者's bubble */
  W.zs.push(z);
  return z;
}
/* (round 79) 强化 stages. The base stage by night (in every mode; armour pressure pushes it a little); zEvSet rescales health / speed to a stage */
function zEvRoll(n) { const N = EVK.night, g = 1 + 0.5 * gearG(), r = rand(); if (r < clamp((n - N.iii0) / N.iiiS, 0, N.iiiMax) * g) return 3; if (r < clamp((n - N.ii0) / N.iiS, 0, N.iiMax) * g) return 2; if (r < clamp((n - N.i0) / N.iS, 0, N.iMax) * g) return 1; return 0; }
function zEvSet(z, ev) { ev = clamp(ev | 0, 0, 3); const was = z.ev || 0; if (ev === was) return; const k = EVK.hp[ev] / EVK.hp[was]; z.max *= k; z.hp *= k; z.spd = (z.spd || 0) * EVK.spd[ev] / EVK.spd[was]; z.ev = ev; }
const zEvWant = z => Math.min(3, (z.evB || 0) + (z.kbT > W.t ? 1 : 0) + (z.scrB > W.t ? 1 : 0) + (z.pos ? 1 : 0)); /* summon / night + 狂化 + 尖叫 + possessed */
function stepPhase(dt) {
  if (W.over) return;
  if (W.vs === 'duel') return; /* (round 59) a duel: no day and night (the mode respawns people) */
  for (const p of activeP()) if (p.dead && p.lives > 0 && (p.downT -= dt) <= 0) respawnP(p); // (round 24) the dead come back at the base after 20 s while they have respawns left (solo too)
  if (W.phase === 'day') {
    W.clock -= dt; W.strayT -= dt;
    if (W.strayT <= 0 && W.night >= 1) { W.strayT = BAL.dayStragglerCD; if (W.zs.length < BAL.dayStragglers) spawnZombie(strayKind(W.night), Math.floor(rand() * 4)); }
    if (W.clock <= 0) startNight();
  } else if (W.phase === 'night') {
    W.nightT += dt;
    let awake = 0; for (const z of W.zs) if (!z.sleep) awake++;
    while (W.spawnQ.length && W.spawnQ[0].t <= W.nightT && awake++ < BAL.zCap()) { const s = W.spawnQ.shift(); const z = spawnZombie(s.k, s.side, s.at, s.f, s.g); if (s.km) { z.hp *= s.km; z.max *= s.km; } if (s.g) z.g = s.g; if (s.fk) z.fk = s.fk; if (ZT[s.k].elite) say('能力者出现：' + ZT[s.k].name + '——' + ZT[s.k].elite.tip, ZT[s.k].elite.col); }
    const minT = BAL.nightMin(W.night);
    // after the horde, small groups keep coming until the night has run its minimum length
    if (!W.spawnQ.length && W.nightT < minT) {
      W.strayT -= dt;
      if (W.strayT <= 0) { W.strayT = BAL.nightTrickleCD; if (W.zs.filter(z => !z.sleep && !z.mz).length < BAL.nightTrickleMax) { const n = W.night; for (let k = 0; k < 1 + (rand() < 0.5 ? 1 : 0); k++) spawnZombie(strayKind(n), Math.floor(rand() * 4)); } }
    }
    if (modeDef().timed) { if (W.nightT >= minT && !modeDef().dawn()) dawn(); return; } // 尸城求生: the sun comes up on time
    const wz = W.zs.filter(z => !z.mz && !(z.nest != null && W.nightT > minT + 30)); // a nest that keeps hatching can't keep the night going for ever
    if (!W.spawnQ.length && wz.length && wz.length <= 3 && W.nightT > Math.max(BAL.spawnDur(W.night) + 240, minT + 60)) { wz.forEach(z => { z.hp = 0; }); W.zs = W.zs.filter(z => z.mz); say('残余的丧尸散去了'); }
    if (!W.spawnQ.length && !wz.length && W.nightT >= minT) dawn();
  }
}

/* ---------- projectiles ---------- */
function floorUnder(x, y, z) { const cx = Math.floor(x), cy = Math.floor(y); for (let L = Math.min(ML - 1, Math.floor(z / FH)); L >= 0; L--) if (support(cx, cy, L) || solidFor(blkAt(cx, cy, L - 1), 'b')) return L * FH; return 0; }
function stepProj(dt) {
  for (const b of W.proj) {
    if (!b.rk && b.k !== 'arrow') b.vz -= (b.k === 'acid' || b.k === 'goo' ? 10 : b.k === 'gl' ? 7 : 14) * dt; /* (round 39c) rockets fly straight; (round 41) so do arrows */
    if (b.k === 'gl') {
      b.t -= dt;
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, nz = b.z + b.vz * dt, cx = Math.floor(nx), cy = Math.floor(ny);
      const hb = blkAt(cx, cy, Math.floor(nz / FH)), port = hb && B[hb].cost && b.ox != null && Math.hypot(nx - b.ox, ny - b.oy) < PORT + 0.4;
      let boom = b.t <= 0 || !inMap(cx, cy) || (solidFor(hb, 'b') && !port) || nz <= floorUnder(nx, ny, b.z + 0.05);
      if (!boom) for (const z of W.zs) if (z.hp > 0 && d2(z.x, z.y, nx, ny) < z.r + 0.2 && nz > z.z - 0.1 && nz < z.z + z.h + 0.15) { boom = true; break; }
      if (!boom && W.vs === 'duel' && pvpTouch(b.o, nx, ny, nz)) boom = true; /* (round 59) */
      if (boom) { b.dead = true; const pa = PVP_AUX, pw = PVP_WPN; PVP_AUX = !!b.wa; PVP_WPN = 6; /* (round 64) a 千臂 launcher's shell counts as an extra gun's */ try { explode(b.x, b.y, Math.max(b.z, floorUnder(b.x, b.y, b.z + 0.05)) + 0.15, W.p[b.o], WPN[6].blastR * (b.br || 1), WPN[6].dmg * (b.dm || 1)); } finally { PVP_AUX = pa; PVP_WPN = pw; } } else { b.x = nx; b.y = ny; b.z = nz; }
    } else if (b.k === 'nade') {
      b.t -= dt;
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, nz = b.z + b.vz * dt;
      const L = Math.floor(b.z / FH);
      if (nadeStop(blkAt(Math.floor(nx), Math.floor(b.y), L), b.z - L * FH)) b.vx *= -0.4; else b.x = nx;
      if (nadeStop(blkAt(Math.floor(b.x), Math.floor(ny), L), b.z - L * FH)) b.vy *= -0.4; else b.y = ny;
      const fz = floorUnder(b.x, b.y, b.z + 0.01);
      if (nz <= fz && b.vz < 0) { b.z = fz; b.vz *= -0.25; b.vx *= 0.4; b.vy *= 0.4; if (Math.abs(b.vz) > 1.5) emit({ k: 'sfx', n: 'clink', x: b.x, y: b.y }); } else b.z = nz;
      if (b.t <= 0) { b.dead = true; if (b.gt) gSpecial(b.gt, b.x, b.y, b.z + 0.2, W.p[b.o]); else explode(b.x, b.y, b.z + 0.2, W.p[b.o]); }
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const x = Math.floor(b.x), y = Math.floor(b.y), L = Math.floor(b.z / FH), blk = blkAt(x, y, L);
      let hit = false; const arw = b.k === 'arrow', goo = b.k === 'goo'; if (arw) { b.t -= dt; if (b.t <= 0) hit = true; } /* (round 41) arrows (straight, from the 尸翼弓手) and goo globs (from the 腐液水母) */
      if (solidFor(blk, 'b') || b.z <= floorUnder(b.x, b.y, b.z + 0.3) + 0.02) { if (inMap(x, y) && L >= 0 && L < ML && !arw && !goo) damageCell(ci(x, y, L), 9 * W.D.dmg); hit = true; }
      for (const p of W.p) if (!hit && (standingP(p) || p.down) && d2(p.x, p.y, b.x, b.y) < p.r + (arw ? 0.1 : 0.15) + (inMech(p) ? 0.35 : 0) && b.z > p.z - 0.1 && b.z < p.z + (inMech(p) ? 3 : p.h) + 0.1) { hit = true;
        if (arw && p.shield && p.melee === 1 && !p.down && !p.ride && Math.cos(angDiff(p.aim, Math.atan2(-b.vy, -b.vx))) > BAL.shieldCos) { emit({ k: 'sfx', n: 'clank', x: p.x, y: p.y }); emit({ k: 'zblock', x: r2(b.x), y: r2(b.y), z: r2(b.z) }); break; } /* a riot shield held up stops an arrow dead */
        if (arw) { hurtPlayer(p, (b.dm || 14) * W.D.dmg, b); if (!inMech(p)) { if (b.fi) dotAdd(p, 1, STG.archer.fire); const sp = Math.hypot(b.vx, b.vy) || 1; if (b.pin === 2 ? !ccTry(p, STG.archer.pin) : b.pin === 1) knock(p, b.vx / sp * STG.archer.kb, b.vy / sp * STG.archer.kb); } } /* (round 80b) fire arrows; a pinning one (a token) or a shove */ else if (goo) { hurtPlayer(p, (b.dm || 6) * W.D.dmg, b); if (inMech(p)) mechCC(p, 'slw', 1.5, 0.45); } /* (round 80) no slow on a person: only the puddle it leaves */
        else { hurtPlayer(p, 11 * W.D.dmg, b); mechCC(p, 'slw', 2, 0.4); if (b.vul && !inMech(p)) { p.vulT = W.t + STG.spitter.vul.T; emit({ k: 'pvul', p: p.i, t: STG.spitter.vul.T, x: r2(p.x), y: r2(p.y), z: r2(p.z) }); } } /* (round 38g) acid gums up the joints */ break; }
      if (hit || b.z < -2) { b.dead = true; if (b.pool) acidPool(b.x, b.y); if (b.pk != null) zoneAdd(b.x, b.y, floorUnder(b.x, b.y, b.z + 0.3), b.pk, b.pr || 1, b.pt || 4); /* (round 80) a staged spitter / bloater: an acid pool */ if (goo) gooPuddle(b.x, b.y, floorUnder(b.x, b.y, b.z + 0.3), b.ev); if (arw) emit({ k: 'arrowhit', x: r2(b.x), y: r2(b.y), z: r2(b.z) }); else if (!goo) emit({ k: 'acid', x: r2(b.x), y: r2(b.y), z: r2(b.z) }); }
    }
  }
  W.proj = W.proj.filter(b => !b.dead);
}
// (round 24) the special grenades: a slow field or a smoke cloud (W.cz, ticked here, sent to guests), or a blast that throws zombies aside
function gSpecial(t, x, y, z, p) { if (W.vs === 'duel' && PVP_CTX === -1 && t === 3) return pvpWrap(p && p.i != null ? p.i : -2, () => gSpecial(t, x, y, z, p)); /* (round 61) the 爆破 grenade reaches the other player too */
  noiseAt(x, y, t === 3 ? SIEGE.boomR : 6, z);
  if (t === 3) { eliteCounter(x, y, BAL.blastR, true);
    for (const zb of W.zs) { if (zb.hp <= 0) continue; const dx = zb.x - x, dy = zb.y - y, d = Math.hypot(dx, dy, (zb.z + zb.h / 2 - z) * 0.8); if (d > BAL.blastR + zb.r) continue;
      const f = 1 - Math.max(0, d - zb.r) / BAL.blastR, heavy = ZT[zb.k].boss ? 0.2 : zb.k === 'brute' ? 0.45 : 1, n = Math.hypot(dx, dy) || 1;
      zb.stun = Math.max(zb.stun || 0, (0.5 + BAL.blastStun * f) * Math.max(heavy, 0.5)); if (zb.chg || zb.slam) { zb.chg = zb.slam = null; }
      hurtZombie(zb, BAL.blastDmg * (0.5 + 0.5 * f), p, dx / n * BAL.blastKB * (0.45 + 0.55 * f) * heavy, dy / n * BAL.blastKB * (0.45 + 0.55 * f) * heavy); }
    emit({ k: 'boom', x: r2(x), y: r2(y), z: r2(z), r: BAL.blastR, b: 1 }); return;
  }
  (W.cz = W.cz || []).push({ k: t, x: r2(x), y: r2(y), z: r2(Math.max(0, z - 0.2)), r: t === 1 ? BAL.slowR : BAL.smokeR, t: t === 1 ? BAL.slowT : BAL.smokeT });
  emit({ k: 'sfx', n: t === 1 ? 'acid' : 'throw', x, y });
}
// which clouds a point is in: bit 1 = slow field, bit 2 = smoke
function cloudAt(x, y, z) { let m = 0; for (const c of W.cz || []) if (c.k !== 6 && Math.abs(z - c.z) < 1.6 && Math.hypot(x - c.x, y - c.y) < c.r) m |= c.k === 1 || c.k === 4 || c.k === 5 ? 1 : 2; return m; } /* (round 37) k 4 = 毒雾: slows like the slow field (its damage is in stepEvoWorld) */
function explode(x, y, z, p, R, dmg) { if (W.vs === 'duel' && PVP_CTX === -1) return pvpWrap(p && p.i != null ? p.i : -2, () => explode0(x, y, z, p, R, dmg)); return explode0(x, y, z, p, R, dmg); } /* (round 59) a blast in a duel reaches the other player */
function explode0(x, y, z, p, R = BAL.nadeR, dmg = BAL.nadeDmg) {
  KSRC = 'nade'; eliteCounter(x, y, R, false);
  for (const zb of W.zs) {
    if (zb.hp <= 0) continue;
    const d = Math.hypot(zb.x - x, zb.y - y, (zb.z + zb.h / 2 - z) * 0.8);
    if (d < R + zb.r) { const f = 1 - Math.max(0, d - zb.r) / R, Zt = ZT[zb.k], tough = Zt.boss || Zt.kaiju || zb.k === 'boss' ? 0.6 : 1; hurtZombie(zb, dmg * (BAL.nadeMin + (1 - BAL.nadeMin) * f) * (1 + 0.08 * W.upg) * tough, p, (zb.x - x) / (d || 1) * 5 * f, (zb.y - y) / (d || 1) * 5 * f); }
  }
  KSRC = '';
  modeAreaHit(x, y, R, dmg * 0.8); noiseAt(x, y, SIEGE.boomR, z);
  emit({ k: 'boom', x: r2(x), y: r2(y), z: r2(z), r: R });
  const cx = Math.floor(x), cy = Math.floor(y), L0 = Math.floor(z / FH), rr = Math.ceil(R);
  for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) for (let l = L0 - 1; l <= L0 + 1; l++) { const xx = cx + dx, yy = cy + dy; if (!inMap(xx, yy) || l < 0 || l >= ML || Math.hypot(dx, dy) > R) continue; const i = ci(xx, yy, l); if (redBarrel(i)) barrelBoom(i, p); }
}
// red oil barrels: shoot one (or blow it up) and it goes up in a ball of fire
const redBarrel = i => W.blk[i] === 37 && Math.floor(hash2(cx_(i) * 3 + cl_(i), cy_(i) * 7) * 3) === 0;
function barrelBoom(i, p) {
  if (W.blk[i] !== 37) return;
  const x = cx_(i) + 0.5, y = cy_(i) + 0.5, z = cl_(i) * FH + 0.4;
  setCell(i, 0, W.slab[i], null, 'boom');
  explode(x, y, z, p, BAL.barrelR, BAL.barrelDmg);
  for (const zb of W.zs) if (zb.hp > 0 && Math.hypot(zb.x - x, zb.y - y) < BAL.barrelR && Math.abs(zb.z - z) < 1.6) { zb.burn = Math.max(zb.burn || 0, BAL.barrelBurn); if (p) zb.burnBy = p.i; }
}

/* ---------- one host/solo tick ---------- */
function simStep(dt) {
  W.t += dt;
  if (W.ai != null) aiTick(dt); /* (round 69) the computer's player sets its inputs */
  for (const p of W.p) { if (p.gone) { if (p.zk && (p.i === ME || p.ai)) kingMove(p, dt); continue; } if (p.i === ME || p.ai) stepMove(p, dt); if (W.vs === 'duel') pvpWrap(p.i, () => stepActions(p, dt)); else stepActions(p, dt); } /* (round 59) the king moves itself; a duel: the other player stands in W.zs while yours act */
  fuseStep(dt); /* (round 40) */ gooStep(dt); /* (round 41) */ sboomStep(dt); whirlStep(dt); /* (round 43) */ W.sbT = (W.sbT || 0) - dt; if (W.sbT <= 0) { W.sbT = 1; syncBP(); } /* (round 47) blueprints → everyone's guns and vehicles */
  if (!W.over) {
    stepPhase(dt);
    updateFields(dt);
    stepZombies(dt); stepDrones(dt); stepEvoWorld(dt); /* (round 36n) 浮游炮; (round 37) poison */
    stepProj(dt);
    if (W.cz && W.cz.length) { for (const c of W.cz) c.t -= dt; W.cz = W.cz.filter(c => c.t > 0); }
    modeTick(dt); turretTick(dt); stepDelayed(dt); if ((W.shareT = (W.shareT || 0) - dt) <= 0) { W.shareT = 1; teamShare(); }
    checkLose();
  }
}
