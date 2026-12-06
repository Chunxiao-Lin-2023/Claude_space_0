/* ================= save / continue =================
   (round 27) Save slots in localStorage (deadtide.save, deadtide.save2 … deadtide.save5; 5 since round 30); a new game takes an empty slot, so it never
   silently overwrites an old run. Written automatically every dawn, from the pause menu, and when the page is hidden or
   closed (solo / host only). The map itself is regenerated from the seed; what changed (blocks, floors, hp, facing) is
   stored as run-length-encoded byte arrays, plus resources, players, the clock, tasks and any zombies on the field. */
const SAVE_V = 2; // bump when the map size or layout changes: older saves are ignored
// byte RLE with varint run lengths: [value, len...]
function rleEnc(u8) {
  const out = []; let i = 0;
  while (i < u8.length) {
    const v = u8[i]; let n = 1; while (i + n < u8.length && u8[i + n] === v) n++;
    out.push(v); let m = n; while (m >= 128) { out.push((m & 127) | 128); m >>>= 7; } out.push(m); i += n;
  }
  return Uint8Array.from(out);
}
function rleDec(src, len) {
  const out = new Uint8Array(len); let i = 0, o = 0;
  while (i < src.length && o < len) { const v = src[i++]; let n = 0, s = 0, b; do { b = src[i++]; n |= (b & 127) << s; s += 7; } while (b & 128); out.fill(v, o, Math.min(len, o + n)); o += n; }
  return out;
}
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const hpPack = f => { const u = new Uint16Array(f.length); for (let i = 0; i < f.length; i++) u[i] = Math.max(0, Math.min(65535, Math.round(f[i]))); return new Uint8Array(u.buffer); };
const hpUnpack = (u8, f) => { const u = new Uint16Array(u8.buffer, u8.byteOffset, f.length); for (let i = 0; i < f.length; i++) f[i] = u[i]; };
// (round 64) the 480 maps: a save keeps only the cells that differ from the freshly generated map (W0G, kept by newWorld), as
// [gap, block, floor, facing, block hp, floor hp] × n. A full byte dump would be ~4× bigger than before and fill localStorage.
function worldDiff() { const o = []; let last = -1; const B0 = W0G.blk, S0 = W0G.slab, D0 = W0G.bdir, H0 = W0G.bhp, J0 = W0G.shp;
  for (let i = 0; i < NC; i++) { if (W.blk[i] === B0[i] && W.slab[i] === S0[i] && W.bdir[i] === D0[i] && Math.round(W.bhp[i]) === Math.round(H0[i]) && Math.round(W.shp[i]) === Math.round(J0[i])) continue;
    o.push(i - last, W.blk[i], W.slab[i], W.bdir[i], Math.round(W.bhp[i]), Math.round(W.shp[i])); last = i; }
  return o; }
/* (round 90c) the zombies: every own field that is a number / string / boolean (not the _caches), as rows under one key list */
const zSaveOk = z => z.hp > 0 && z.pv == null && z.k !== 'zking'; /* (round 78) not the duel stand-ins, not the king (saved on its own) */
function zSavePack() { const L = W.zs.filter(zSaveOk).slice(0, 900), keys = []; const at = {};
  for (const z of L) for (const k in z) { if (k[0] === '_' || k in at) continue; const v = z[k], t = typeof v; if (t === 'number' || t === 'string' || t === 'boolean') { at[k] = keys.length; keys.push(k); } }
  const rows = L.map(z => keys.map(k => { const v = z[k]; return typeof v === 'number' ? (isFinite(v) ? Math.round(v * 1e4) / 1e4 : null) : typeof v === 'string' || typeof v === 'boolean' ? v : null; }));
  return { zf: keys, zv: rows, zid: W.zid }; }
function zSaveUnpack(S) { let mx = 0; SPAWN_RAW = true; try { for (const r of S.zv || []) { const o = {}; S.zf.forEach((k, j) => { if (r[j] != null) o[k] = r[j]; }); if (!ZT[o.k]) continue; const z = spawnZombie(o.k, 0); Object.assign(z, o); if (z.z == null) z.z = surfZ(z.x, z.y, z.L); mx = Math.max(mx, z.id | 0); } } /* the ids are the saved ones: the objective's references (boss, possessed) still hold */ finally { SPAWN_RAW = false; } W.zid = Math.max(S.zid || 0, mx + 1); }
/* (round 90c) a player's lasting effects: on a vehicle, burning / bleeding / 尸毒, the 猎印, just thrown off, i-frames, the duel's shield */
function pSaveFx(p) { return { ride: p.ride && p.veh ? 1 : 0, dot: p.dot ? p.dot.map(r2) : null, psT: p._psT || 0, psN: p._psN || 0, kMk: p._kMk || 0, offT: p._offT || 0, invT: p.invT || 0, sh: p.shield ? 1 : 0, mf: p.ride && p.mform === 1 ? 1 : 0, grab: p._grabT || 0, gc: p._grabCol || '', cc: p.ccImm || 0, tw: p._twT || 0, vul: p.vulT || 0 }; }
function pLoadFx(p, F) { if (!F) return; if (F.ride && VEH[p.veh] && !VEH[p.veh].fly) { p.ride = true; p.pass = -1; if (F.mf && MECHS[p.veh]) p.mform = 1; } /* on the ground, on its vehicle (or in its mech); a flyer was put down on what's below */ if (F.dot) p.dot = F.dot.slice(); p._psT = F.psT || 0; p._psN = F.psN || 0; p._kMk = F.kMk || 0; if (p._kMk > W.t) p._kMkV = p._kMk; p._offT = F.offT || 0; p.invT = F.invT || 0; if (F.sh && W.vs === 'duel') { p.shield = 1; } if (F.grab > W.t) { p._grabT = F.grab; p._grabCol = F.gc || ''; } p.ccImm = F.cc || 0; p._twT = F.tw || 0; p.vulT = F.vul || 0; }
function canSave() { return W && !W.demo && !W.over && STATE.mode === 'play' && NETROLE !== 'guest'; } /* (round 78) versus matches are saved too (round 59 didn't) */
function saveGame(quiet, share) {
  if (!canSave()) return false;
  { const me = W.p[ME]; if (me && (me.down || me.dead) && !W.p.some(q => q && !q.gone && !q.down && !q.dead && q !== me && NETROLE !== 'solo')) { if (!quiet) toast('倒地 / 阵亡时不存档：上一次的存档留着，可以读回去', '#ffd27a'); return false; } } /* (round 51) */ if (!W.rid) W.rid = ((Math.random() * 2 ** 31) >>> 0).toString(36) + Date.now().toString(36); /* (round 45) a run id: the teammate's copy of this run goes back into the same slot */
  const S = {
    v: SAVE_V, rid: W.rid, mw: MW, at: Date.now(), vs: W.vs || '', kp: W.kp, goal: W.obj && W.obj.goal || 0, king: W.vs === 'zk' && zkKing() ? (z => ({ x: +z.x.toFixed(2), y: +z.y.toFixed(2), L: z.L, hp: Math.round(z.hp), max: Math.round(z.max) }))(zkKing()) : null, /* (round 78) versus */ name: W.saveName || '', mode: W.mode, map: W.map, obj: W.obj, seed: W.seed, diff: W.diff, night: W.night, phase: W.phase, clock: W.clock, dayLen: W.dayLen, nightT: W.nightT,
    res: W.res, upg: W.upg, bp: { vbp: W.vbp || null, gbp: W.gbp || [], gn: W.gbN || 0, n: W.bpN || 0, mlv: W.mlv || null, wlv: W.wlv || null, bps: W.bps || [] }, /* (round 38i/j) */ kills: W.kills, stats: W.stats, endless: W.endless, clean: W.clean, tasks: W.tasks, srch: [...W.srch], spotN: W.spotN, t: W.t,
    p: W.p.map(p => ({ name: p.name, uid: p.uid || '', ai: p.ai ? 1 : 0, zk: p.zk ? 1 : 0, /* (round 78) */ x: p.x, y: p.y, L: inAirZ(p) != null ? skyTop(p.x, p.y) : p.L, /* (round 31) saved in flight: put them on what is below */ hp: p.hp, dead: p.dead, wpn: p.wpn, owned: p.owned, mag: p.mag, ammo: p.ammo, meds: p.meds, nades: p.nades, kills: p.kills, veh: p.veh || 0, vehs: p.vehs || 0, shield: p.shield ? 1 : 0, melee: p.melee || 0, gn: p.gn || [0, 0, 0], lives: p.lives || 0, fuel: p.fuel != null ? +p.fuel.toFixed(1) : 60, jfuel: p.jfuel != null ? +p.jfuel.toFixed(1) : 45, /* (round 52) */ gam: p.gam || 0, shl: p.shl || 0, mh: (p.mh || []).map(h => h == null ? null : Math.round(h)), bat: +(p.bat != null ? p.bat : BAL.mechBat).toFixed(1), evo: Math.round(p.evo || 0), arm: p.arm || 0, armW: p.armW || [-1, -1, -1], armV: p.armV || 2, fx: pSaveFx(p) /* (round 90c) */ })).concat(W.p.length < 2 && W.p2keep ? [W.p2keep] : []), /* (round 34) a two-player save played on alone still keeps the teammate's kit */
    ...zSavePack(), /* (round 90c) every zombie field (强化 stage, speed, squad, ids …), up to 900; was 10 fields of 300 */ strayT: W.strayT, cz: W.cz || [], goo: W.goo || [], tq: W.tq || [], /* (round 86) the 尸王's traps about to spring */ /* (round 90c) smoke / swamps / puddles */
    q: W.spawnQ.slice(0, 500).map(s => [+s.t.toFixed(2), s.k, s.side, s.at == null ? -1 : s.at, s.f ? +s.f.toFixed(2) : 0, s.g || 0]), gid: W.gid || 0,
    g: W0G ? { d: worldDiff() } : [rleEnc(W.blk), rleEnc(W.slab), rleEnc(W.bdir), rleEnc(hpPack(W.bhp)), rleEnc(hpPack(W.shp))].map(b64e), /* (round 64) */
    perm: W.perm || null, perk: W.perk || null, mine: W.mine ? [...W.mine].filter(i => W.blk[i] || W.slab[i]) : [], // (round 32)
  };
  if (!SLOT) SLOT = freeSlot() || oldestSlot();
  try { localStorage.setItem(SKEY + slotKey(SLOT), JSON.stringify(S)); }
  catch (e) { if (!quiet) toast('存档失败：浏览器存储空间不够', '#ff8a7a'); return false; }
  if (!quiet) toast('已存档（存档 ' + SLOT + '）· ' + saveLabel(S), '#7dff8a');
  if (share && NETROLE === 'host' && NET.gctl && NET.gctl.open) netSendCtl({ t: 'savecopy', S }); /* (round 45) the teammate keeps a copy, so either of you can open the next room from it */
  return true;
}
// (round 45) the teammate's copy: into the slot that already holds this run, else an empty one (never over another run)
function keepSaveCopy(S) { if (!S || S.v !== SAVE_V || !S.g) return; let n = 0; for (let k = 1; k <= NSLOT; k++) { const q = loadSlot(k); if (q && q.rid && q.rid === S.rid) { n = k; break; } } const first = !n; if (!n) n = freeSlot();
  if (!n) { if (!NET.copyWarn) { NET.copyWarn = 1; uiMsg('你的 5 个存档位都满了，这局没在你这台设备上存副本', '#ffb35a'); } return; }
  try { localStorage.setItem(SKEY + slotKey(n), JSON.stringify(S)); } catch (e) { return; } if (first) uiMsg('这局也存了一份在你的设备上（存档 ' + n + '）：下次你也可以用它开房间，装备跟着名字走', '#7dff8a'); }
// (round 78) whose kit is whose: by device id (so a new name doesn't matter), then by name, then whatever is left — so the two of you can swap who hosts
function seatMap(S, people) { const L = S.p || [], used = new Set(), m = people.map(() => -1);
  const pass = f => people.forEach((q, i) => { if (m[i] >= 0 || !q) return; const j = L.findIndex((P, k) => P && !used.has(k) && f(P, q)); if (j >= 0) { m[i] = j; used.add(j); } });
  pass((P, q) => !!(q.uid && P.uid && P.uid === q.uid)); pass((P, q) => !!(q.name && P.name === q.name && !P.uid)); pass((P, q) => !!(q.name && P.name === q.name)); pass(() => true); return m; }
const seatPeople = () => W.p.map(p => ({ uid: p.uid || '', name: p.name }));
const NSLOT = 5; let SLOT = 0; // (round 30) 3 → 5 slots                                   // the slot this run saves into (0 = not chosen yet)
const slotKey = n => n > 1 ? 'save' + n : 'save';
// (round 34d) give a save slot your own name (kept when the game saves into it again)
function renameSave(n, name) { try { const k = SKEY + slotKey(n), raw = localStorage.getItem(k); if (!raw) return; const S = JSON.parse(raw); S.name = String(name || '').slice(0, 20); localStorage.setItem(k, JSON.stringify(S)); if (SLOT === n && W) W.saveName = S.name; } catch (e) { } }
const saveMwOk = s => s.mw === MW || s.mw === MW0 || s.mw === 240;
function loadSlot(n) { const s = lsGet(slotKey(n), null); return s && s.v === SAVE_V && s.g && saveMwOk(s) ? s : null; } // (round 33) saves from the 160×160 maps still load (moved into the middle); (round 64) so do the 240 ones (their middle 160)
function latestSlot() { let b = 0, t = -1; for (let n = 1; n <= NSLOT; n++) { const s = loadSlot(n); if (s && (s.at || 0) > t) { t = s.at || 0; b = n; } } return b; }
function freeSlot() { for (let n = 1; n <= NSLOT; n++) if (!loadSlot(n)) return n; return 0; }
function oldestSlot() { let b = 1, t = Infinity; for (let n = 1; n <= NSLOT; n++) { const s = loadSlot(n); const a = s ? s.at || 0 : -1; if (a < t) { t = a; b = n; } } return b; }
function loadSave(n) { n = n || latestSlot(); return n ? loadSlot(n) : null; }   // no slot given: the most recent run
function clearSave(n) { n = n || SLOT; if (!n) return; try { localStorage.removeItem(SKEY + slotKey(n)); } catch (e) { } } // no slot yet: nothing of this run was saved
// pick the slot for a new run: an empty one; all full → the oldest, but only after a second press (returns 0 on the first)
let slotArm = 0;
function newRunSlot(warn) {
  const f = freeSlot(); if (f) { slotArm = 0; return f; }
  const o = oldestSlot(); if (slotArm && Date.now() - slotArm < 4500) { slotArm = 0; return o; }
  slotArm = Date.now(); warn(NSLOT + ' 个存档位都满了：再点一次会覆盖最早的存档（存档 ' + o + '：' + saveLabel(loadSlot(o)) + '）。不想覆盖就先去「存档」里删掉一个'); return 0;
}
function saveLabel(s) { return (MODES[s.mode] && s.mode !== 'classic' ? MODES[s.mode].name + ' · ' : '') + (MAPS[s.map] ? MAPS[s.map].name + ' · ' : '') + (s.vs === 'duel' && s.obj && s.obj.sc ? '比分 ' + s.obj.sc.join(' : ') + ' · ' + Math.floor((s.t || 0) / 60) + ' 分钟' : s.phase === 'night' ? '第 ' + s.night + ' 夜' : '第 ' + (s.night + 1) + ' 天') + ' · ' + ({ easy: '简单', normal: '普通', hard: '困难' }[s.diff] || ''); }
function continueGame(n) {
  n = n || latestSlot(); const S = n && loadSlot(n); if (!S) return;
  audioInit(); netLeave(); NETROLE = 'solo'; SLOT = n;
  const vs = MODES[S.mode] && MODES[S.mode].vs, L = S.p || [];
  if (vs) { /* (round 78) a versus save: you take your seat, the computer the other one */ const m = seatMap(S, [{ uid: SET.uid, name: SET.name }, { uid: '', name: '' }]), kp = vs === 'zk' ? (m[0] === S.kp ? 0 : 1) : 0, P0 = L[m[0]] || {}, P1 = L[m[1]] || {};
    startGame(S.seed, [SET.name || P0.name || '幸存者', P1.name || '电脑'], S.diff, 0, S.mode, S.map || 'town', kp, S.goal || 5); W.ai = 1; W.p[1].ai = 1; W.p[0].uid = SET.uid; W.p[1].uid = P1.uid || '';
    try { applySave(S, m); } catch (e) { console.error(e); toast('存档读取失败，已开始新的一局', '#ff8a7a'); return; }
    TIPS.forEach(clearTimeout); TIPS = []; banner('继续 · 存档 ' + n, saveLabel(S) + ' · 对电脑', '#ffe7b0'); return; }
  const m0 = seatMap(S, [{ uid: SET.uid, name: SET.name }]), P0 = L[m0[0]]; /* (round 45 / 78) a copy from a teammate: carry on with your own kit */
  startGame(S.seed, [SET.name || (P0 && P0.name) || '幸存者'], S.diff, 0, S.mode || 'classic', S.map || 'town'); W.p[0].uid = SET.uid;
  try { applySave(S, m0); } catch (e) { console.error(e); toast('存档读取失败，已开始新的一局', '#ff8a7a'); return; }
  TIPS.forEach(clearTimeout); TIPS = [];
  banner('继续 · 存档 ' + n, saveLabel(S), '#ffe7b0');
}
// (round 32) the world part of a save: blocks, floors, facing, hp (also sent to a teammate when the host opens a room from a save)
// (round 33) a cell index from an older, smaller save → the same cell on this map: its classic 160×160 middle lands on ours (round 64: from a 240 save
// only that middle is kept, its old outskirts give way to the new ones). LEGW = the old map's width while an old save is being read.
let LEGW = MW0; const legShift = () => MOFF - (LEGW - MW0) / 2;
const legIdx = i => { const n = LEGW * LEGW, L = Math.floor(i / n), q = i % n, sh = legShift(); return ci(q % LEGW + sh, Math.floor(q / LEGW) + sh, L); };
const legIn = i => { const n = LEGW * LEGW, q = i % n, o = (LEGW - MW0) / 2, x = q % LEGW - o, y = Math.floor(q / LEGW) - o; return x >= 0 && y >= 0 && x < MW0 && y < MW0; };
function applyWorld(gs, legacy) {
  if (gs && gs.d) { /* (round 64) the diff against the generated map */ W.blk.set(W0G.blk); W.slab.set(W0G.slab); W.bdir.set(W0G.bdir); W.bhp.set(W0G.bhp); W.shp.set(W0G.shp);
    const d = gs.d; let i = -1; for (let k = 0; k + 5 < d.length; k += 6) { i += d[k]; if (i < 0 || i >= NC) break; W.blk[i] = d[k + 1]; W.slab[i] = d[k + 2]; W.bdir[i] = d[k + 3]; W.bhp[i] = d[k + 4]; W.shp[i] = d[k + 5]; } }
  else { const g = gs.map(b64d);
  if (!legacy) { W.blk.set(rleDec(g[0], NC)); W.slab.set(rleDec(g[1], NC)); W.bdir.set(rleDec(g[2], NC)); hpUnpack(rleDec(g[3], NC * 2), W.bhp); hpUnpack(rleDec(g[4], NC * 2), W.shp); }
  else { // the old world's middle goes into the middle; the new outskirts stay as generated
    LEGW = legacy > 1 ? legacy : MW0; const NC0 = LEGW * LEGW * ML;
    const b = rleDec(g[0], NC0), s = rleDec(g[1], NC0), d = rleDec(g[2], NC0), h = new Float32Array(NC0), h2 = new Float32Array(NC0); hpUnpack(rleDec(g[3], NC0 * 2), h); hpUnpack(rleDec(g[4], NC0 * 2), h2);
    for (let i = 0; i < NC0; i++) { if (!legIn(i)) continue; const j = legIdx(i); W.blk[j] = b[i]; W.slab[j] = s[i]; W.bdir[j] = d[i]; W.bhp[j] = h[i]; W.shp[j] = h2[i]; } } }
  for (let i = 0; i < NC; i++) if (W.blk[i] && B[W.blk[i]].tmp) { W.blk[i] = 0; W.bhp[i] = 0; } /* (round 80) the zombies' short-lived walls don't outlast a reload */
  recomputeStab(); W.navDirty = true; W.ver++; W.dirty = new Set();
}
// shift everything with a position or a cell index inside an old save's objective data
function legObj(o) { if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) { o.forEach(legObj); return o; }
  if (typeof o.x === 'number' && typeof o.y === 'number') { o.x += legShift(); o.y += legShift(); } if (typeof o.ci === 'number') o.ci = legIdx(o.ci);
  for (const k of ['tam', 'tamB']) if (o[k] && typeof o[k] === 'object') { const m = {}; for (const i in o[k]) m[legIdx(+i)] = o[k][i]; o[k] = m; }
  for (const k in o) if (k !== 'tam' && k !== 'tamB' && o[k] && typeof o[k] === 'object') legObj(o[k]); return o; }
function applySave(S, seats) { /* (round 78) seats[i] = which saved player W.p[i] is (seatMap) */
  const leg = S.mw !== MW ? S.mw : 0; // (round 33) an old 160×160 save; (round 64) or a 240 one
  if (leg) { LEGW = leg; const sh = legShift(); S = JSON.parse(JSON.stringify(S)); S.srch = (S.srch || []).map(legIdx); S.mine = (S.mine || []).map(legIdx); for (const z of S.zs || []) { z[1] += sh; z[2] += sh; } for (const P of S.p || []) { P.x += sh; P.y += sh; } legObj(S.obj); }
  applyWorld(S.g, leg);
  const map = seats || seatMap(S, seatPeople()), SL = S.p || [], left = SL.map((P, k) => k).filter(k => SL[k] && !SL[k].zk && !map.includes(k));
  W.p2keep = W.p.length < 2 && left.length ? JSON.parse(JSON.stringify(SL[left[0]])) : null; // (round 34) the teammate's kit stays in the save even when you carry on alone
  W.saveName = S.name || ''; W.rid = S.rid || null; W.perm = S.perm || null; W.perk = S.perk || null; W.mine = new Set(S.mine || []);
  Object.assign(W, { night: S.night, phase: S.phase, clock: S.clock, dayLen: S.dayLen, nightT: S.nightT || 0, res: S.res, upg: Math.max(S.upg || 0, BAL.upgStart), kills: S.kills, stats: S.stats, endless: !!S.endless, clean: S.clean !== false, tasks: S.tasks || [], t: S.t || 0 });
  W.vbp = S.bp && S.bp.vbp ? S.bp.vbp.slice() : VEH.filter(Boolean).map(q => q.k); W.bpN = S.bp ? S.bp.n || 0 : 0; W.gbp = S.bp && S.bp.gbp ? S.bp.gbp.slice() : []; W.gbN = S.bp ? S.bp.gn || 0 : 0; /* (round 47) */ W.mlv = S.bp && S.bp.mlv ? S.bp.mlv.map(x => Math.min(UPG_MAX, x)) : [0, 0, 0, 0, 0, 0, 0]; W.wlv = S.bp && S.bp.wlv ? S.bp.wlv.slice() : WPN.map(() => 0); W.bps = S.bp && S.bp.bps ? armBpMigrate(S.bp.bps, S.p && S.p[0] && S.p[0].armV) : []; /* (round 54) armour blueprints renumbered */ /* (round 38i/j) older saves: every vehicle unlocked */
  W.srch = new Set(S.srch || []); W.spotN = S.spotN || null; if (!W.spotN) { W.spotN = spotCount(); for (const k in W.spotN) W.spotN[k] = Math.round(W.spotN[k] * 2); } W.tkv++; W.rng = mulberry((S.seed ^ (S.night * 7919) ^ (S.at & 0xffff)) >>> 0);
  W.p.forEach((p, i) => { const P = SL[map[i]]; if (!P || p.zk || P.zk) return; /* (round 78) everyone gets their own kit back; the king's seat keeps what the mode gave it */
  { Object.assign(p, { x: P.x, y: P.y, L: P.L, hp: P.dead ? BAL.pMaxHp * 0.5 : P.hp, wpn: P.wpn, owned: P.owned, mag: P.mag, ammo: P.ammo, meds: P.meds, nades: P.nades, kills: P.kills, veh: P.veh || 0, vehs: P.vehs != null ? P.vehs : (P.veh ? 1 << P.veh : 0), shield: 0, melee: 0, /* (round 36f) no more riot shield */ gn: P.gn || [0, 0, 0], lives: P.lives != null ? P.lives : livesFor(W.diff, W.mode), fuel: P.fuel != null ? P.fuel : 60, jfuel: P.jfuel != null ? P.jfuel : VEH[7].fuel, gam: P.gam || 0, shl: P.shl || 0, mh: P.mh || [], bat: P.bat != null ? P.bat : BAL.mechBat, evo: Math.min(BAL.evoCap, P.evo || 0), arm: P.arm || 0, armW: P.armW || [-1, -1, -1], armV: P.armV || 0 }); armMigrate(p); p.maxHp = pMaxHpOf(p); pLoadFx(p, P.fx); /* (round 90c) */ /* (round 53) six old 战甲 pieces → the new three */ if (P.jfuel == null) { p.vehs &= 127; if (p.veh === 7) p.veh = [4, 2, 3, 1, 5, 6].find(k => p.vehs >> k & 1) || 0; } /* (round 52) bit 7 is the fighter now: only saves from before it had a stray bit there */ p.dead = false; /* (round 34b) the stand-alone mech of 34a became the vehicles' second stage */ p.down = false; } // (round 22) vehs = owned bitmask; older saves only knew the best one
  // older saves may have fewer weapons
  for (const k of ['owned', 'mag', 'ammo']) while (p[k].length < NW) p[k].push(0);
  if (i > 0 && !(p.L <= skyTop(p.x, p.y))) { const h = W.p[0]; p.x = h.x + 1; p.y = h.y + 0.5; p.L = h.L; } /* (round 32) nowhere to stand: next to the host */
  p.z = pZ(p); p.zv = p.z; });
  { const me = W.p[ME] || W.p[0]; CAM.tx = me.x; CAM.ty = me.y; }
  if (S.obj) { W.obj = S.obj; W.obv++; if (W.vs && map[0] === 1 && map[1] === 0) for (const k of ['sc', 'dm', 'sk', 'mc', 'rv', 'lk', 'ns']) { const a = W.obj[k]; if (Array.isArray(a)) { const t = a[0]; a[0] = a[1]; a[1] = t; } } } /* (round 78) the seats swapped: so do the per-player tallies */
  const K = W.vs === 'zk' ? W.zs.find(z => z.k === 'zking') : null; /* (round 78) the king the mode just made */
  W.zs = []; if (S.zf) zSaveUnpack(S); else for (const [k, x, y, L, hp, max, mz, g, sl, occ] of S.zs || []) { if (!ZT[k]) continue; const z = spawnZombie(k, 0); Object.assign(z, { x, y, L, hp, max }); if (g) z.g = g; if (sl) z.sleep = 1; if (occ != null && occ >= 0) z.occ = occ; z.z = surfZ(x, y, L); if (mz || ZT[k].boss) z.mz = 1; if (ZT[k].boss && W.obj && W.obj.curK === k) W.obj.cur = z.id; }
  if (K && S.king) { Object.assign(K, { x: S.king.x, y: S.king.y, L: S.king.L, hp: S.king.hp, max: S.king.max }); K.z = surfZ(K.x, K.y, K.L); K.ctl = W.kp; K.id = W.zid++; /* (round 90c) not one of the saved ids */ K.hidden = W.obj && (W.obj.dg || W.obj.lat && !(W.obj.suT > W.t)) ? 1 : 0; /* (round 90b) the new game's first day hid it */ W.zs.push(K); const kp = W.p[W.kp]; if (kp) { kp.x = K.x; kp.y = K.y; kp.L = K.L; kp.z = K.z; } if (W.obj) W.obj.lastHp = K.hp; } /* (round 78) dead when saved: it comes back on its timer */
  W.spawnQ = (S.q || []).map(([t, k, side, at, f, g]) => ({ t, k, side, at: at == null ? -1 : at, f: f || 0, g: g || 0 })); W.gid = S.gid || 0; if (S.strayT != null) W.strayT = S.strayT; W.cz = (S.cz || []).map(c => Object.assign({}, c)); W.goo = (S.goo || []).map(c => Object.assign({}, c)); W.tq = (S.tq || []).map(c => JSON.parse(JSON.stringify(c))); /* (round 90c) */
  recomputeStab(); W.navDirty = true; W.ver++; W.dirty = new Set(); updateFields(0, true); W.edges = edgeSpawns();
  rollTasks(); for (const q of W.p) q.maxHp = pMaxHpOf(q); { const pend = (W.bps || []).filter(b => b[0] === 'a'); W.bps = (W.bps || []).filter(b => b[0] !== 'a'); for (const b of pend) { const k = +b.slice(1), q = W.p.find(q => !armHas(q, k)); if (q) armGive(q, k); } } /* (round 54) armour blueprints left in the shop: given out */ // (round 32) permanent tasks / upgrades carry on
}
// autosave when the page goes away (tab switch, app switch, closing)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveGame(true); });
window.addEventListener('pagehide', () => saveGame(true));
