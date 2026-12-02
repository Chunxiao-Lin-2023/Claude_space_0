/* ================= networking (PeerJS, host authoritative, 2 players) ================= */
const inArtifact = () => !!window.__ARTIFACT__ || /(^|\.)(claudeusercontent\.com|claude\.ai|claude\.site)$/.test(location.hostname);
const PEER_SRC = ['https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'];
const PEER_OPTS = QS.get('peerhost') ? { host: QS.get('peerhost'), port: +(QS.get('peerport') || 9000), path: QS.get('peerpath') || '/', secure: QS.get('peersecure') === '1' } : {};
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
const NET = { peer: null, code: '', ctl: null, snap: null, gctl: null, gsnap: null, guestName: '', hostName: '', ready: false, seen: 0, sT: 0, iT: 0, inN: 0, lastT: 0, diff: 'normal' };
function loadPeer() { return new Promise((res, rej) => { if (window.Peer) return res(); let i = 0; const next = () => { if (i >= PEER_SRC.length) return rej(new Error('load')); const sc = document.createElement('script'); sc.src = PEER_SRC[i++]; sc.onload = () => window.Peer ? res() : next(); sc.onerror = next; document.head.appendChild(sc); }; next(); }); }
const linkUp = () => NETROLE === 'host' ? !!(NET.gctl && NET.gctl.open) : NETROLE === 'guest' ? !!(NET.ctl && NET.ctl.open) : NETROLE === 'solo';
/* (round 45) WebRTC drops a message over its size limit (Safari / iPad 64 KB, Chrome 256 KB) without a word — the world a room from a save sends
   was 80–210 KB, so a teammate often got the freshly generated map instead. Anything over NET_CHUNK goes as numbered pieces on the reliable channel. */
const NET_CHUNK = 15000; let NET_CID = 0;
function sendRaw(c, o) { try { if (!c || !c.open) return; const js = JSON.stringify(o); if (js.length <= (c.label === 'snap' ? 60000 : NET_CHUNK)) { c.send(js); return; } /* snapshots up to 60 KB still go whole on the fast channel */
  const ctl = NETROLE === 'host' ? NET.gctl : NET.ctl, ch = ctl && ctl.open ? ctl : c, id = ++NET_CID, n = Math.ceil(js.length / NET_CHUNK); /* pieces only on the ordered, reliable channel */
  for (let i = 0; i < n; i++) ch.send(JSON.stringify({ t: 'chk', id, i, n, d: js.slice(i * NET_CHUNK, (i + 1) * NET_CHUNK) })); } catch (e) { console.warn('send failed', e); } }
// put the pieces back together; returns the whole message when the last one is in
const NET_PARTS = {};
function netUnchunk(m) { const P = NET_PARTS[m.id] || (NET_PARTS[m.id] = { n: m.n, got: 0, a: [] }); if (P.a[m.i] == null) { P.a[m.i] = m.d; P.got++; } if (P.got < P.n) return null; delete NET_PARTS[m.id]; return JSON.parse(P.a.join('')); }
function netSendCtl(o) { sendRaw(NETROLE === 'host' ? NET.gctl : NET.ctl, o); }
function netSendFast(o) { const c = NETROLE === 'host' ? (NET.gsnap && NET.gsnap.open ? NET.gsnap : NET.gctl) : (NET.snap && NET.snap.open ? NET.snap : NET.ctl); sendRaw(c, o); }
function netLeave() {
  try { netSendCtl({ t: 'bye' }); } catch (e) { } NET.peerV = null; /* (round 45) */
  try { NET.peer && NET.peer.destroy(); } catch (e) { }
  Object.assign(NET, { peer: null, code: '', ctl: null, snap: null, gctl: null, gsnap: null, guestName: '', ready: false });
  NETROLE = null;
}
addEventListener('pagehide', () => { try { netSendCtl({ t: 'bye' }); } catch (e) { } });
/* ---------- host ---------- */
async function netHost() {
  netLeave(); NETROLE = 'host'; showScreen('lobby'); lobbyUI('正在创建房间…');
  try { await loadPeer(); } catch (e) { NETROLE = null; lobbyUI('联机组件加载失败，请检查网络'); return; }
  const open = tries => {
    const code = genCode(), peer = new Peer('deadtide-' + code, PEER_OPTS); NET.peer = peer; NET.code = code;
    peer.on('open', () => lobbyUI(''));
    peer.on('error', err => { if (err.type === 'unavailable-id' && tries < 4) { try { peer.destroy(); } catch (e) { } open(tries + 1); } else if (!linkUp()) lobbyUI('房间出错（' + err.type + '）'); });
    peer.on('disconnected', () => { if (NET.peer === peer && !peer.destroyed) try { peer.reconnect(); } catch (e) { } });
    peer.on('connection', conn => {
      if (conn.label === 'snap') { if (NET.gctl && conn.peer === NET.gctl.peer) { NET.gsnap = conn; conn.on('data', d => { try { hostRecv(JSON.parse(d)); } catch (e) { } }); } else conn.close(); return; }
      if ((NET.gctl && NET.gctl.open) || STATE.mode === 'play') { conn.on('open', () => { conn.send(JSON.stringify({ t: 'busy' })); setTimeout(() => conn.close(), 300); }); return; }
      NET.gctl = conn;
      conn.on('open', () => { NET.seen = performance.now(); });
      conn.on('data', d => { try { hostRecv(JSON.parse(d)); } catch (e) { console.error(e); } });
      conn.on('close', () => { if (NET.gctl === conn) guestGone(); });
    });
  };
  open(0);
}
function hostRecv(m) {
  if (m.t === 'chk') { const w = netUnchunk(m); if (w) hostRecv(w); return; } /* (round 45) */
  NET.seen = performance.now();
  switch (m.t) {
    case 'hello': NET.guestName = (m.name || '队友').slice(0, 10); NET.peerV = m.v || '旧版本'; NET.ready = false; sendLobby(); lobbyUI(); sfx('ready'); return;
    case 'bye': guestGone(); return;
    case 'ready': NET.ready = !!m.v; sendLobby(); lobbyUI(); return;
  }
  if (!W || STATE.mode !== 'play' || !W.p[1]) return;
  const p = W.p[1];
  if (m.t === 'i') {
    if (m.n < (p.inSeq || 0)) return; p.inSeq = m.n;
    p.jz = m.jz || 0; p.c6 = !!m.c6; if (m.bn != null) p.blN = m.bn; /* (round 57) the guest's jump / wall-crawl height and blinks */
    if (!p.dead && !(p._tpT > W.t && Math.hypot(m.x - p.x, m.y - p.y) > 2)) { p.x = m.x; p.y = m.y; p.L = m.l; p.vx = m.vx; p.vy = m.vy; p.z = airborne(p) && m.fz ? m.fz : inAirZ(p) != null ? inAirZ(p) : surfZ(p.x, p.y, p.L); }
    p.aim = m.a; p.anim = m.an; p.sel = m.sel || 1; p.aimPt = m.ap ? { x: m.ap[0], y: m.ap[1], z: m.ap[2], auto: m.ap[3] ? 1 : 0 } : null; /* (round 36k) auto = the guest's touch auto-aim picked it */
    p.inp.fire = m.f; p.inp.use = m.u; p.build = !!m.b; p.inp.auto = m.au || 0;
  } else if (m.t === 'act') doAct(p, m.a, m.v);
}
function guestGone() {
  NET.gctl = null; NET.gsnap = null; NET.guestName = ''; NET.ready = false;
  if (STATE.mode === 'play' && W && W.p[1]) { W.p[1].gone = true; W.p[1].down = false; uiMsg(W.vs ? '对手断开了连接' : '队友断开了连接，你可以继续单人守夜', '#ff6b5a'); if (W.vs && !W.over) endGame(W.vs === 'zk' && W.kp === 0 ? 'lose' : 'win', '对手断开了连接', 0); } /* (round 59) */
  lobbyUI();
}
function sendLobby() { const n = SET.hostFrom || 0, S = n ? loadSlot(n) : null; /* (round 45) a room from a save: the teammate sees the save's settings */
  netSendCtl({ t: 'lobby', v: BUILD_TAG, ready: NET.ready, host: SET.name || '房主', code: NET.code, diff: S ? S.diff : SET.diff, kp: SET.kp == null ? 1 : +SET.kp, goal: SET.goal || 5, mode: S ? S.mode || 'classic' : SET.mode || 'classic', map: S ? S.map || 'town' : SET.map || '', fromLbl: S ? '房主用存档开的房间：' + saveLabel(S) + (S.p && S.p.some(q => q && q.name === NET.guestName) ? '。你在这个存档里的装备会还给你' : '') : '' }); }
function hostStart() {
  if (!NET.gctl || !NET.gctl.open) return;
  const S = SET.hostFrom ? loadSlot(SET.hostFrom) : null; // (round 32) open the room from a save
  if (S) return hostFromSave(S, SET.hostFrom);
  if (!(MODES[SET.mode] && MODES[SET.mode].vs)) { const n = newRunSlot(t => (typeof TK !== 'undefined' ? TK.toast(t, 4500) : titleStatus(t))); if (!n) return; SLOT = n; } // (round 27) the host saves into an empty slot; (round 59) a versus match isn't saved
  const seed = (Math.random() * 1e9) | 0, names = [SET.name || '房主', NET.guestName || '队友'];
  const mode = MODES[SET.mode] ? SET.mode : 'classic', map = MAPS[SET.map] ? SET.map : MODES[mode].map;
  const kp = SET.kp == null ? 1 : +SET.kp, goal = SET.goal || 5; netSendCtl({ t: 'start', seed, names, diff: SET.diff, mode, map, kp, goal }); NET.obv = NET.tkv = -1; /* (round 45) leftovers from the last game could match and hold back the objective / tasks */
  startGame(seed, names, SET.diff, 0, mode, map, kp, goal); verWarn();
}
// (round 32) co-op from a save: same seed / mode / map / difficulty, the host loads it, the teammate gets the built world and their saved gear back (or starts fresh next to the host)
function hostFromSave(S, n) {
  const names = [SET.name || '房主', NET.guestName || '队友'], mode = S.mode || 'classic', map = S.map || 'town';
  netSendCtl({ t: 'start', seed: S.seed, names, diff: S.diff, mode, map });
  startGame(S.seed, names, S.diff, 0, mode, map); SLOT = n; NET.obv = NET.tkv = -1; /* (round 45) */
  try { applySave(S); } catch (e) { console.error(e); toast('存档读取失败', '#ff8a7a'); return; }
  const g = W.p[1], h = W.p[0], P = kitOf(S, g && g.name, kitOf(S, h.name).i).P; /* (round 45) the teammate's own kit, by name */
  if (g) { if (P) Object.assign(g, { arm: P.arm || 0, armW: P.armW || [-1, -1, -1], armV: P.armV || 0, hp: P.dead ? BAL.pMaxHp * 0.5 : P.hp, wpn: P.wpn, owned: P.owned, mag: P.mag, ammo: P.ammo, meds: P.meds, nades: P.nades, kills: P.kills, veh: P.veh || 0, vehs: P.vehs || 0, shield: P.shield ? 1 : 0, melee: P.shield ? P.melee || 0 : 0, gn: P.gn || [0, 0, 0], lives: P.lives != null ? P.lives : livesFor(W.diff, W.mode), fuel: P.fuel != null ? P.fuel : 60, gam: P.gam || 0, shl: P.shl || 0, vehs: (P.vehs || 0) & 127, mh: P.mh || [], bat: P.bat != null ? P.bat : BAL.mechBat, evo: Math.min(BAL.evoCap, P.evo || 0) }); if (P) { armMigrate(g); g.maxHp = pMaxHpOf(g); } /* (round 53) */ if (g.veh === 7 && !(P && P.jfuel != null)) g.veh = [4, 2, 3, 1, 5, 6].find(k => g.vehs >> k & 1) || 0; /* (round 52) 7 is the fighter now */ /* (round 45) the teammate's 神兽 progress was left behind */
    for (const k of ['owned', 'mag', 'ammo']) while (g[k].length < NW) g[k].push(0);
    const lo = S.mw !== MW ? MOFF - (S.mw - MW0) / 2 : 0, px = P ? P.x + lo : 0, py = P ? P.y + lo : 0; /* (round 33) an old 160×160 save (round 64: or 240) */
    const at = P && P.L <= skyTop(px, py) ? [px, py, P.L] : [h.x + 1, h.y + 0.5, h.L]; g.x = at[0]; g.y = at[1]; g.L = at[2]; g.z = surfZ(g.x, g.y, g.L); g.maxHp = pMaxHpOf(g); }
  netSendCtl({ t: 'wsync', g: S.g, leg: S.mw !== MW ? S.mw : 0, srch: [...W.srch], me: g ? [g.x, g.y, g.L] : null, label: saveLabel(S) });
  banner('继续 · 存档 ' + n, saveLabel(S) + ' · 双人', '#ffe7b0'); verWarn();
}
function verWarn() { const t = typeof verMismatch === 'function' ? verMismatch() : ''; if (t) { uiMsg(t, '#ffb35a'); setTimeout(() => { if (verMismatch()) uiMsg(t, '#ffb35a'); }, 9000); } } /* (round 45) once at the start, once more a bit later */
const ZI = ZKEYS;
function pFlags(p) { return (p.down ? 1 : 0) | (p.dead ? 2 : 0) | (p.gone ? 4 : 0) | (p.build ? 32 : 0) | (p.ready ? 64 : 0) | (p.selfRev ? 128 : 0) | (p.ride ? 256 : 0) | ((p.veh || 0) << 9) | ((p.pass != null && p.pass >= 0 ? p.pass + 1 : 0) << 12) | (p.land ? 1 << 15 : 0); } // (round 29) bit 15: the gyrocopter is coming down // veh: 3 bits (round 22: four vehicles)
function makeSnap() {
  const P = p => [r2(p.x), r2(p.y), p.L, r2(p.vx), r2(p.vy), r2(p.aim), Math.ceil(p.hp), pFlags(p), Math.round(p.downT * 10) / 10, p.wpn, p.mag.join(','), p.ammo.join(','), p.owned.join(''), p.nades, p.meds, Math.round(p.useT * 100), Math.round(p.medT * 10) / 10, Math.round(p.reloadT * 10) / 10, p.kills, Math.round(p.anim * 10) / 10, p.sel, p.aimPt ? [r2(p.aimPt.x), r2(p.aimPt.y), r2(p.aimPt.z)] : 0, p.vehs || 0, p.shield ? 1 : 0, p.melee || 0, p.gn || [0, 0, 0], p.lives || 0, Math.round((p.fuel || 0) * 10) / 10, airborne(p) ? r2(p.z) : 0, p.gam || 0, p.shl || 0, p.vehs & VMASK ? [p.mform || 0, Math.round((p.mtr || 0) * 10) / 10, MIDS.map(v => p.mh && p.mh[v] != null ? Math.round(p.mh[v]) : -1), Math.round((p.bat || 0) * 10) / 10, Math.round((p.mcd || 0) * 10) / 10, Math.round(p.evo || 0), (p.evoOn ? 1 : 0) | (p.spinT > 0 ? 2 : 0) | (p.rageT > 0 ? 4 : 0) | (p.rebT > 0 ? 8 : 0), (p.ccStg > 0 ? 1 : 0) | (p.ccSlw > 0 ? 2 : 0) | (p.ccBrk > 0 ? 4 : 0) | (Math.min(3, p.ccLat || 0) << 3)] : 0, p.arm || 0, Math.round((p.jfuel || 0) * 10) / 10, (p.jhot ? 1 : 0) | (p.jmcd > 0 ? Math.ceil(p.jmcd) << 1 : 0), p.armW ? (p.armW[0] + 1) | (p.armW[1] + 1) << 3 | (p.armW[2] + 1) << 6 : 0, p.blN || 0, r2(p.jz || 0), (p.jmp && p.jmp.k === 6) || p.c6 ? 1 : 0]; /* (round 53) worn armour sets; (round 57) blink count, jump height, wall-crawling */ /* (round 52) fighter: fuel, cannon hot, missile reload; (round 38k) armour bits; (round 37) 进化 meter + beast flags; (round 38g) control on the mech */
  const z = []; for (const q of W.zs) z.push(q.id, ZI.indexOf(q.k), Math.round(q.x * 100), Math.round(q.y * 100), q.L, Math.round(q.z * 100), Math.round(q.face * 100), Math.ceil(q.hp / q.max * 100), (q.climbing ? 1 : 0) | (q.atk > 0 ? 2 : 0) | (q.hitT > 0 ? 4 : 0) | (q.moving ? 8 : 0) | (q.burn > 0 ? 16 : 0) | (q.scr > 0 ? 32 : 0) | (q.rage > 0 ? 64 : 0) | (q.hidden ? 128 : 0) | (q.sleep ? 256 : 0) | ((q.aw || 0) > 0.15 ? 512 : 0) | ((q.tl || 0) << 10) | ((q.kt || 0) << 12) | (q.kc ? 16384 : 0) | (q.sh > 0 ? 32768 : 0) | (q.ck ? 65536 : 0) | (q.kbT > W.t ? 131072 : 0)); /* (round 68) bit 17: 尸潮狂化 */ // (round 35) bit 15: a 护盾者's bubble is up, bit 16: cloaked; kt also carries a flyer's dive / an elite's skill // tl (round 23): brute tells, 2 bits; kt / kc (round 34): kaiju skill state
  const pr = []; for (const b of W.proj) pr.push(b.k === 'nade' ? (b.gt ? 2 + b.gt : 0) : b.k === 'gl' ? (b.rk ? 9 : 2) : b.k === 'arrow' ? 10 : b.k === 'goo' ? 11 : 1, /* (round 41) arrows 10, goo 11 */ r2(b.x), r2(b.y), r2(b.z), r2(b.vx), r2(b.vy), r2(b.vz));
  const d = []; for (const i of W.dirty) d.push(i, Math.round(W.bhp[i]), Math.round(W.shp[i])); W.dirty.clear();
  return { t: 's', T: r2(W.t), ph: W.phase, cl: Math.round(W.clock * 10) / 10, dl: W.dayLen, n: W.night, nt: Math.round(W.nightT), tk: NET.tkv === W.tkv && (NET.tkN = (NET.tkN || 0) + 1) % 12 ? 0 : (NET.tkv = W.tkv, W.tasks.map(t => [t.k, t.need, t.got, t.done, t.txt, t.rt])), res: RES.map(r => W.res[r.k]), u: W.upg, k: W.kills, p: W.p.map(P), z, pr, d, sl: W.spawnQ.length, cz: (W.cz || []).map(c => [c.k, c.x, c.y, c.z, c.r, r2(c.t)]), ob: NET.obv === W.obv ? 0 : (NET.obv = W.obv, W.obj), pk: W.perk || 0, go: (W.goo || []).map(q => [q.x, q.y, q.z, q.r, Math.round(q.t * 10) / 10]), /* (round 41) goo puddles */ fu: W.fus ? [W.fus.a, W.fus.b, W.fus.kb, W.fus.kp, W.fus.d, Math.round(W.fus.hp), W.fus.max, r2(W.fus.cd), W.fus.same, W.fus.v ? 1 : 0, Math.round(W.fus.left || 0), r2(W.fus.ga || 0), Math.round((W.fus.wg || 0) * 100), W.fus.fly ? r2(W.fus.fly.T - W.fus.fly.t) : W.fus.uFly ? r2(W.fus.uFly.T - W.fus.uFly.t) : 0, /* (round 43) a flight from the combo or an ultimate */ W.fus.shOut > W.t ? r2(W.fus.shOut - W.t) : 0, W.fus.lockT > W.t ? r2(W.fus.lockT - W.t) : 0 /* (round 47) assembling: held still */] : 0, /* (round 40) ; (round 40d) capsule flag, time left, the module's aim */ bp: [W.vbp ? vbpMask() : -1, (W.mlv || []).join(''), (W.wlv || []).join(''), (W.bps || []).join(','), (W.gbp || []).join('')] }; /* (round 38i) blueprints; (round 47) gun blueprints */ // (round 32) permanent upgrades (the caps read them)
}
function hostNetTick(dt) {
  if (!NET.gctl || !NET.gctl.open) return;
  if (performance.now() - NET.seen > 9000) { try { NET.gctl.close(); } catch (e) { } guestGone(); return; }
  NET.sT -= dt;
  if (NET.sT <= 0) { const js = JSON.stringify(makeSnap()); NET.sT = js.length > 24000 ? 1 / 15 : 1 / 20; try { const c = NET.gsnap && NET.gsnap.open ? NET.gsnap : NET.gctl; if (c && c.open) c.send(js); } catch (e) { } }
}
/* ---------- guest ---------- */
async function netJoin(code) {
  code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 4) { titleStatus('房间码是 4 位'); return; }
  netLeave(); NETROLE = 'guest'; titleStatus('正在连接…');
  try { await loadPeer(); } catch (e) { NETROLE = null; titleStatus('联机组件加载失败，请检查网络'); return; }
  const peer = new Peer(PEER_OPTS); NET.peer = peer; NET.code = code;
  peer.on('error', err => { if (!linkUp()) { titleStatus(err.type === 'peer-unavailable' ? '找不到这个房间' : '连接失败（' + err.type + '）'); NETROLE = null; } });
  peer.on('open', () => {
    const ctl = peer.connect('deadtide-' + code, { label: 'ctl', reliable: true, serialization: 'raw' }); NET.ctl = ctl;
    ctl.on('open', () => {
      NET.seen = performance.now(); sendRaw(ctl, { t: 'hello', name: SET.name || '', v: BUILD_TAG }); /* (round 45) the version, so an old cached page shows up */
      const sn = peer.connect('deadtide-' + code, { label: 'snap', reliable: false, serialization: 'raw' }); NET.snap = sn;
      sn.on('data', d => { try { guestRecv(JSON.parse(d)); } catch (e) { } });
      titleStatus(''); showScreen('lobby'); lobbyUI();
    });
    ctl.on('data', d => { try { guestRecv(JSON.parse(d)); } catch (e) { console.error(e); } });
    ctl.on('close', () => { if (NET.ctl === ctl) hostGone(); });
  });
}
function hostGone() { const was = STATE.mode; netLeave(); if (was === 'play' || was === 'lobby') { W = null; showScreen('title'); titleStatus('房主断开了连接'); } }
function guestRecv(m) {
  NET.seen = performance.now();
  if (m.t === 'chk') { const w = netUnchunk(m); if (w) guestRecv(w); return; } /* (round 45) */
  switch (m.t) {
    case 'busy': titleStatus('房间已满或已经开始'); netLeave(); showScreen('title'); return;
    case 'bye': hostGone(); return;
    case 'lobby': NET.peerV = m.v || '旧版本'; NET.fromLbl = m.fromLbl || ''; NET.ready = m.ready; NET.hostName = m.host; NET.diff = m.diff; NET.mode = m.mode; NET.map = m.map; NET.kp = m.kp == null ? 1 : m.kp; NET.goal = m.goal || 5; lobbyUI(); return;
    case 'start': startGame(m.seed, m.names, m.diff, 1, m.mode, m.map, m.kp, m.goal); verWarn(); return;
    case 'wsync': if (W) { applyWorld(m.g, m.leg === 1 ? MW0 : m.leg || 0); W.srch = new Set(m.srch || []); const me = W.p[ME]; if (me && m.me) { me.x = m.me[0]; me.y = m.me[1]; me.L = m.me[2]; me.z = surfZ(me.x, me.y, me.L); me.zv = me.z; CAM.tx = me.x; CAM.ty = me.y; } banner('继续存档', m.label || '', '#ffe7b0'); } return; // (round 32) the host opened the room from a save
    case 'toLobby': backToLobby(); return;
    case 'savecopy': keepSaveCopy(m.S); return; /* (round 45) */
    case 'ev': if (W && m.e.q > (W.rq || 0)) { W.rq = m.e.q; fxEvent(m.e); } return; // own counter: local emits on the guest never swallow host events
    case 's': if (W && STATE.mode === 'play') applySnap(m); return;
  }
}
function applySnap(s) {
  if (s.T < NET.lastT - 5) return; NET.lastT = s.T;
  W.t = s.T; W.phase = s.ph; W.clock = s.cl; W.dayLen = s.dl; W.night = s.n; W.upg = s.u; W.kills = s.k;
  W.nightT = s.nt || 0;
  if (s.ob) { W.obj = s.ob; W.obv = (W.obv || 0) + 1; }
  if (s.pk) W.perk = s.pk;
  if (s.tk) { W.tasks = s.tk.map(a => ({ k: a[0], need: a[1], got: a[2], done: a[3], txt: a[4], rt: a[5] })); W.tkv++; }
  RES.forEach((r, i) => W.res[r.k] = s.res[i]); W.spawnLeft = s.sl;
  W.goo = (s.go || []).map(q => ({ x: q[0], y: q[1], z: q[2], r: q[3], t: q[4] })); /* (round 41) */
  W.fus = s.fu ? { a: s.fu[0], b: s.fu[1], kb: s.fu[2], kp: s.fu[3], d: s.fu[4], g: s.fu[9] ? -1 : s.fu[4] === s.fu[0] ? s.fu[1] : s.fu[0], hp: s.fu[5], max: s.fu[6], cd: s.fu[7], same: s.fu[8], v: s.fu[9] || 0, left: s.fu[10] || 0, ga: s.fu[11] || 0, wg: (s.fu[12] || 0) / 100, flyL: s.fu[13] || 0, shOut: s.fu[14] ? W.t + s.fu[14] : 0, lockT: s.fu[15] ? W.t + s.fu[15] : 0 } : null; /* (round 43) wing meter, flight left, shield out */ /* (round 40) */
  if (s.bp) { W.vbp = s.bp[0] < 0 ? null : VEH.filter((q, i) => q && s.bp[0] >> i & 1).map(q => q.k); W.mlv = String(s.bp[1] || '').split('').map(Number); W.wlv = String(s.bp[2] || '').split('').map(Number); W.bps = s.bp[3] ? s.bp[3].split(',') : []; W.gbp = String(s.bp[4] || '').split('').filter(Boolean).map(Number); } /* (round 38i/j); (round 47) */
  s.p.forEach((a, i) => {
    const p = W.p[i]; if (!p) return;
    const [x, y, L, vx, vy, aim, hp, fl, downT, wpn, mag, ammo, owned, nades, meds, useT, medT, reloadT, kills, anim, sel, ap, vehs, shield, melee, gn, lives, fuel, fz, gam, shl, mc, arm, jf, jh, aw, bn, jzv, c6] = a; if (W.p[i] && aw != null) W.p[i].armW = [(aw & 7) - 1, (aw >> 3 & 7) - 1, (aw >> 6 & 7) - 1]; if (W.p[i] && jf != null) { W.p[i].jfuel = jf; W.p[i].jhot = !!(jh & 1); W.p[i].jmcd = jh >> 1; } /* (round 52) */ if (arm != null && W.p[i]) { W.p[i].arm = arm; W.p[i].maxHp = pMaxHpOf(W.p[i]); } /* (round 38k) */
    const mine = i === ME;
    p.hp = hp; p.down = !!(fl & 1); p.dead = !!(fl & 2); p.gone = !!(fl & 4); p.downT = downT; p.selfRev = !!(fl & 128); p.ride = !!(fl & 256); p.veh = (fl >> 9) & 7; p.pass = ((fl >> 12) & 7) - 1; p.land = !!(fl & 32768); p.fuel = fuel || 0; p.fz = fz || 0; p.gam = gam || 0; p.shl = shl || 0; if (mc) { p.mform = mc[0]; p.mtr = mc[1]; p.mh = [null].concat(mc[2].map(h => h < 0 ? null : h)); p.bat = mc[3]; p.mcd = mc[4]; p.evo = mc[5] || 0; p.evoOn = !!(mc[6] & 1); p.spinT = mc[6] & 2 ? 1 : 0; p.rageT = mc[6] & 4 ? 1 : 0; p.rebT = mc[6] & 8 ? 1 : 0; const cc = mc[7] || 0; p.ccStg = cc & 1 ? 1 : 0; p.ccSlw = cc & 2 ? 1 : 0; p.ccBrk = cc & 4 ? 1 : 0; p.ccLat = (cc >> 3) & 3; } // (round 34b) mech form, transform timer, hulls, energy, skill cooldown
    p.mag = mag.split(',').map(Number); p.ammo = ammo.split(',').map(Number); p.owned = owned.split('').map(Number);
    p.nades = nades; p.meds = meds; p.vehs = vehs || 0; p.shield = shield ? 1 : 0; p.gn = gn || [0, 0, 0]; p.lives = lives || 0; if (p.i !== ME || !(UI.meleeT > performance.now())) p.melee = melee || 0; p.useT = useT / 100; p.medT = medT; p.reloadT = reloadT; p.kills = kills; p.ready = !!(fl & 64);
    if (!mine && bn != null) { if (p._bn != null && bn !== p._bn) { p.x = x; p.y = y; } p._bn = bn; p.jz = p.rjz = jzv || 0; p.c6 = !!c6; } /* (round 57) a teammate's blink jumps on this screen too (not smoothed into a slide), and their wall-crawl height */
    if (!mine) { p.tx = x; p.ty = y; p.L = L; p.vx = vx; p.vy = vy; p.aim = aim; p.build = !!(fl & 32); p.wpn = wpn; p.anim = anim; p.sel = sel; p.aimPt = ap ? { x: ap[0], y: ap[1], z: ap[2] } : null; if (p.x == null || d2(p.x, p.y, x, y) > 4) { p.x = x; p.y = y; } }
    else if (performance.now() > (p.wpnLock || 0)) p.wpn = wpn;
  });
  const old = new Map(); for (const z of W.zs) old.set(z.id, z);
  const zs = [];
  for (let k = 0; k < s.z.length; k += 9) {
    const id = s.z[k], key = ZI[s.z[k + 1]], T = ZT[key];
    let z = old.get(id);
    if (!z) z = { id, k: key, x: s.z[k + 2] / 100, y: s.z[k + 3] / 100, z: s.z[k + 5] / 100, r: T.r, h: T.h, face: 0, hp: 100, max: 100, anim: Math.random() * 6, seed: id * 7, hitT: 0, atk: 0 };
    z.tx = s.z[k + 2] / 100; z.ty = s.z[k + 3] / 100; z.L = s.z[k + 4]; z.tz = s.z[k + 5] / 100; z.face = s.z[k + 6] / 100; z.hp = s.z[k + 7]; z.max = 100;
    const b = s.z[k + 8]; z.climbing = b & 1 ? {} : null; if (b & 2) z.atk = 0.3; if (b & 4) z.hitT = 0.12; z.moving = !!(b & 8); z.burnF = !!(b & 16); z.scr = b & 32 ? 0.6 : 0; z.sleepF = !!(b & 256); z.awF = !!(b & 512); z.tl = (b >> 10) & 3; z.kt = (b >> 12) & 3; z.kc = !!(b & 16384); z.shF = !!(b & 32768); z.ckF = !!(b & 65536); z.kbF = !!(b & 131072); z.rageF = !!(b & 64); z.hidden = !!(b & 128);
    zs.push(z);
  }
  W.zs = zs;
  W.cz = (s.cz || []).map(a => ({ k: a[0], x: a[1], y: a[2], z: a[3], r: a[4], t: a[5] }));
  W.proj = []; for (let k = 0; k < s.pr.length; k += 7) W.proj.push({ rk: s.pr[k] === 9 ? 1 : 0, gt: s.pr[k] >= 3 && s.pr[k] < 9 ? s.pr[k] - 2 : 0, k: s.pr[k] === 9 ? 'gl' : s.pr[k] === 10 ? 'arrow' : s.pr[k] === 11 ? 'goo' : ['nade', 'acid', 'gl', 'nade', 'nade', 'nade'][s.pr[k]], x: s.pr[k + 1], y: s.pr[k + 2], z: s.pr[k + 3], vx: s.pr[k + 4], vy: s.pr[k + 5], vz: s.pr[k + 6] });
  for (let k = 0; k < s.d.length; k += 3) { const i = s.d[k]; if (W.blk[i]) W.bhp[i] = s.d[k + 1]; if (W.slab[i]) W.shp[i] = s.d[k + 2]; W.ver++; }
}
function guestNetTick(dt) {
  if (!NET.ctl || !NET.ctl.open || !W) return;
  if (performance.now() - NET.seen > 9000) { hostGone(); return; }
  if (W.stabDirty) { W.stabDirty = false; recomputeStab(); }
  for (const p of W.p) if (p.i !== ME && p.tx != null) { const k = Math.min(1, dt * 14); p.x = lerp(p.x, p.tx + p.vx * 0.03, k); p.y = lerp(p.y, p.ty + p.vy * 0.03, k); p.z = airborne(p) && p.fz ? lerp(p.z || p.fz, p.fz, k) : inAirZ(p) != null ? inAirZ(p) : surfZ(p.x, p.y, p.L); }
  for (const z of W.zs) { z.anim += dt; z.hitT -= dt; z.atk -= dt; if (z.tx != null) { const k = Math.min(1, dt * 10); z.x = lerp(z.x, z.tx, k); z.y = lerp(z.y, z.ty, k); z.z = lerp(z.z, z.tz, k); } }
  if (zkMe()) { const z = zkKing(), me = W.p[ME]; if (z) { z.x = z.tx = me.x; z.y = z.ty = me.y; z.L = me.L; z.z = z.tz = surfZ(me.x, me.y, me.L) + (me.jz || 0); z.face = me.aim; } } /* (round 59) your own king: where you moved it */
  for (const b of W.proj) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 12 * dt; }
  NET.iT -= dt;
  if (NET.iT <= 0) {
    NET.iT = 1 / 30; const p = W.p[ME], i = p.inp;
    netSendFast({ t: 'i', n: ++NET.inN, x: r3(p.x), y: r3(p.y), l: p.L, vx: r2(p.vx), vy: r2(p.vy), a: r2(p.aim), ap: p.aimPt ? (p.aimPt.auto ? [r2(p.aimPt.x), r2(p.aimPt.y), r2(p.aimPt.z), 1] : [r2(p.aimPt.x), r2(p.aimPt.y), r2(p.aimPt.z)]) : 0, an: Math.round(p.anim * 10) / 10, f: i.fire, u: i.use, b: p.build ? 1 : 0, sel: p.sel, au: i.auto || 0, fz: airborne(p) ? r2(p.z) : 0, jz: r2(p.jz || 0), c6: p.jmp && p.jmp.k === 6 ? 1 : 0, bn: p.blN || 0 }); /* (round 57) */
  }
}
function guestPredictFire(dt) {
  const p = W.p[ME]; if (p.zk) return; /* (round 59) */ if (!p.lfW) p.lfW = WPN.map(() => 0); for (let k = 0; k < NW; k++) p.lfW[k] -= dt;
  if (p.reloadVis > 0) p.reloadVis -= dt;
  const wi = p.down ? 0 : p.wpn, w = WPN[wi];
  if (!p.inp.fire || p.build || p.dead || p.lfW[p.down ? 0 : p.wpn] > 0 || p.reloadT > 0 || p.reloadVis > 0 || p.medT > 0 || p.mag[wi] <= 0) return;
  if (wlvOf(wi) >= 2) return; /* (round 39c) dual / final-form guns: the host's shot event draws it */
  p.lfW[wi] = w.rate * rideK(p).rate; p.mag[wi]--;
  if (w.flame || w.gl) { shotFx(ME, wi, []); return; }
  const [sx, sy, sz] = shoulder(p), [ax, ay, az] = aimDir(p), ends = [];
  const yaw = Math.atan2(ay, ax), pitch = Math.asin(clamp(az, -1, 1));
  for (let k = 0; k < w.pellets; k++) {
    const yw = yaw + (Math.random() - 0.5) * 2 * w.spread, pt = pitch + (Math.random() - 0.5) * w.spread;
    const dx = Math.cos(pt) * Math.cos(yw), dy = Math.cos(pt) * Math.sin(yw), dz = Math.sin(pt);
    const wall = rayWorld(sx, sy, sz, dx, dy, dz, w.range, { lean: LEAN }); let d = wall.d, hz = 0;
    if (!w.pierce) for (const z of aimZs()) { const e = rayBox(sx, sy, sz, dx, dy, dz, z.x - z.r, z.y - z.r, z.z, z.r * 2, z.r * 2, z.h, d); if (e >= 0 && e < d) { d = e; hz = 1; } }
    ends.push([sx + dx * d, sy + dy * d, sz + dz * d, !hz && wall.i >= 0 ? 1 : 0]);
  }
  shotFx(ME, wi, ends);
}
