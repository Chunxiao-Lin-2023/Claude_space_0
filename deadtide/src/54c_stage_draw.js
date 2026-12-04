/* ================= (round 80) drawing what the 强化 stages do: ground zones, the hold ring, burrow mounds, damage over time on people, the wind-up marks ================= */
const SD = {}, _sc = new THREE.Color(), _sc2 = new THREE.Color();
/* (round 80) a staged zombie's skin leans toward its stage colour (I a little, III a lot) */
function stgTint(c, ev, base) { if (!c) return base; _sc2.set(base).lerp(_sc.set(c), 0.16 + 0.11 * (ev || 1)); return '#' + _sc2.getHexString(); }
function stgScene() {
  // an uneven splat (not a clean disc) so a puddle reads as something spilled
  const sp = new THREE.CircleGeometry(1, 18); { const a = sp.attributes.position; for (let k = 1; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), r = 0.82 + hash2(k, 3) * 0.3; a.setXY(k, x * r, y * r); } } sp.rotateX(-Math.PI / 2);
  SD.zone = inst(sp, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 72, false);
  SD.edge = inst(new THREE.RingGeometry(0.9, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), 72, false);
  // the hold ring at a zombie's feet: a chain of links
  const ln = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ln.push(new THREE.TorusGeometry(0.075, 0.022, 4, 8).rotateY(-a + (k % 2 ? Math.PI / 2 : 0)).rotateX(k % 2 ? 0 : Math.PI / 2).translate(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)); }
  SD.tok = inst(THREE.mergeGeometries(ln.map(g => g.index ? g.toNonIndexed() : g), false), new THREE.MeshBasicMaterial({ color: '#7ae8ff' }), 24, false);
  SD.mound = inst(new THREE.IcosahedronGeometry(0.5, 1).scale(1.1, 0.42, 1.1), lam('#ffffff'), 36, true);
  SD.aura = inst(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false }), 400, false); // the 强化 stage: a glow on the ground at its feet
  SD.auraR = inst(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), 40, false);
  SD.root = inst(new THREE.ConeGeometry(0.05, 0.42, 4).translate(0, 0.21, 0), lam('#ffffff'), 64, false); // grey hands / roots round a held person
  SD.crack = inst(new THREE.BoxGeometry(1, 0.03, 0.09), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 220, false); // (round 86) a trap cracking the ground open
}
/* (round 86) a trap's cracking ring: the middle and the ring outside the gaps crack (dark → glowing red as it nears the burst); mounds where the zombies will come up; the gaps stay plain ground */
function stgTrapDraw(dt) { let nc = 0, nm = 0; const L = RND.trw || []; RND.trw = L.filter(q => W.t < q.tE + 0.3);
  for (const q of RND.trw) { const f = clamp((W.t - q.t0) / Math.max(0.1, q.tE - q.t0), 0, 1), hot = W.t > q.tE ? 1 : f, col = _sc.set('#3a1006').lerp(_sc2.set('#ff3a14'), hot * hot * (0.75 + 0.25 * Math.sin(W.t * 30))).getHexString(), c = '#' + col, gz = q.z + 0.04;
    const sh = (x, y, a, len) => { if (nc < 220) setInst(SD.crack, nc++, x, gz, y, -a, len, 1, 1, c); };
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + q.sd, r = q.core * (0.35 + 0.6 * hash2(k, q.sd * 7 | 0)) * (0.4 + 0.6 * f); sh(q.x + Math.cos(a) * r * 0.5, q.y + Math.sin(a) * r * 0.5, a, r); }
    for (let s = 0; s < 8; s++) { if (q.gaps.includes(s)) continue; for (let j = 0; j < 4; j++) { const a = (s - 0.5 + (j + 0.5) / 4) / 8 * 6.283, rr = q.R + (hash2(s * 5 + j, 3) - 0.5) * q.band * 0.8; sh(q.x + Math.cos(a) * rr, q.y + Math.sin(a) * rr, a + Math.PI / 2, 0.75 * (0.5 + 0.5 * f)); }
      const a = s / 8 * 6.283; sh(q.x + Math.cos(a) * q.R, q.y + Math.sin(a) * q.R, a, q.band * 1.6 * (0.4 + 0.6 * f)); }
    if (W.t < q.tE) for (const m of q.m) { if (nm < 12) setInst(SD.mound, 24 + nm++, m[0], m[2] + 0.04, m[1], q.sd + nm, 0.5 + 0.6 * f, 0.6 + 0.9 * f, 0.5 + 0.6 * f, '#5a4430'); if (Math.random() < dt * 10) addP({ x: m[0] + frnd(-0.3, 0.3), y: m[1] + frnd(-0.3, 0.3), z: m[2] + 0.1, vx: frnd(-0.6, 0.6), vy: frnd(-0.6, 0.6), vz: frnd(0.8, 1.8), col: '#6a5236', s: 0.07, life: 0.4, floor: m[2] }); } }
  SD.crack.count = nc; SD.crack.instanceMatrix.needsUpdate = true; if (SD.crack.instanceColor) SD.crack.instanceColor.needsUpdate = true; return nm; }
function stgDraw(dt) {
  if (!SD.zone) stgScene();
  let nz = 0, ne = 0; const vl = typeof VIEW !== 'undefined' && VIEW.L != null ? VIEW.L : 9;
  for (const q of W.goo || []) { if (nz >= 72) break; const Zn = STG.zone[q.k || 0], f = Math.min(1, q.t * 1.5), r = q.r * f;
    if (Zn.gas) { setInst(SD.edge, ne++, q.x, q.z + 0.07, q.y, 0, r, 1, r, Zn.col); if (Math.random() < dt * 9 * q.r) addP({ x: q.x + frnd(-q.r, q.r) * 0.7, y: q.y + frnd(-q.r, q.r) * 0.7, z: q.z + 0.2, vx: frnd(-0.2, 0.2), vy: frnd(-0.2, 0.2), vz: frnd(0.15, 0.4), g: -0.05, col: Math.random() < 0.5 ? '#6adf5a' : '#4aa83a', s: frnd(0.25, 0.4), life: 1.6, smoke: 1 }); continue; }
    if (Zn.fire && Math.random() < dt * 14 * q.r) addP({ x: q.x + frnd(-q.r, q.r) * 0.6, y: q.y + frnd(-q.r, q.r) * 0.6, z: q.z + 0.05, vx: frnd(-0.2, 0.2), vy: frnd(-0.2, 0.2), vz: frnd(1, 2), g: -0.4, col: Math.random() < 0.5 ? '#ffb030' : '#ff5a1a', s: frnd(0.08, 0.16), life: 0.5 });
    setInst(SD.zone, nz++, q.x, q.z + 0.04 + (q.k || 0) * 0.003, q.y, (q.x * 7 + q.y * 3) % 6.28, r, 1, r, Zn.col);
    if (Zn.slow < 1 && q.g !== 'tr' && ne < 72) setInst(SD.edge, ne++, q.x, q.z + 0.05, q.y, 0, r, 1, r, Zn.col); }
  let nt = 0, nm = 0, na = 0;
  /* (round 80) the stage on the ground stays quiet so tells and zones read first: no ring for I (its tint and eyes show it), a thin ring at
     the feet for II, a pulsing one for III, purple when possessed; only the 20 nearest you */
  { const me = W.p[ME] || { x: CAM.tx, y: CAM.ty }, st = [];
    for (const z of W.zs) if (((z.ev || 0) >= 2 || z.pos || z.posF) && !(ZT[z.k] && ZT[z.k].fly) && !z.hidden && !z.bur && !z.ck && !z.ckF && zSeen(z) && (z.L == null || z.L <= vl)) st.push([Math.hypot(z.x - me.x, z.y - me.y), z]);
    st.sort((a, b) => a[0] - b[0]);
    for (const [, z] of st.slice(0, 20)) { const ev = z.ev || 0, T = ZT[z.k] || {}, gz = T.fly ? skyTop(z.x, z.y) * FH : z.z, fl = ev >= 3 ? 1 + 0.1 * Math.sin(W.t * 9 + z.id) : 1, r = (T.fly ? 0.42 : Math.max(0.32, (z.r || 0.3) * 1.15)) * fl;
      setInst(SD.auraR, na++, z.x, gz + 0.05, z.y, 0, r, 1, r, z.pos || z.posF ? '#c87aff' : EVK.col[ev]); } }
  for (const z of W.zs) {
    if (z.bur && nm < 24) { setInst(SD.mound, nm++, z.x, z.z + 0.05, z.y, W.t * 2, 1, 0.8 + Math.sin(W.t * 14) * 0.15, 1, '#6a5236'); if (Math.random() < dt * 16) addP({ x: z.x + frnd(-0.4, 0.4), y: z.y + frnd(-0.4, 0.4), z: z.z + 0.1, vx: frnd(-1, 1), vy: frnd(-1, 1), vz: frnd(1, 2.4), col: Math.random() < 0.5 ? '#6a5236' : '#4a3a28', s: frnd(0.06, 0.12), life: 0.6, floor: z.z }); continue; }
    if (z.tok && !z.hidden && nt < 24 && zSeen(z) && (z.L == null || z.L <= vl)) { const s = (z.r || 0.3) * 1.8; setInst(SD.tok, nt++, z.x, z.z + 0.08, z.y, W.t * 1.4, s, 1, s, z.tk ? '#ff7a5a' : '#7ae8ff'); }
  }
  let nr = 0;
  for (const p of W.p) { if (p.gone || p.dead) continue; const px = p.rx != null ? p.rx : p.x, py = p.ry != null ? p.ry : p.y, pz = p.zv != null ? p.zv : p.z;
    if (p._grabT > W.t && nr < 60) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + W.t, f = Math.min(1, (p._grabT - W.t) * 4); tmpV.set(px + Math.cos(a) * 0.36, pz, py + Math.sin(a) * 0.36); tmpQ.setFromAxisAngle(_xa, 0); _e.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); tmpQ.setFromEuler(_e); tmpS.set(1, f, 1); _m2.compose(tmpV, tmpQ, tmpS); SD.root.setMatrixAt(nr, _m2); SD.root.setColorAt(nr, tmpC.set('#5a5048')); nr++; }
    const D = p.dot || p.dotV; if (D && !p.down) for (let k = 0; k < 3; k++) if (D[k] > W.t && Math.random() < dt * 10) addP({ x: px + frnd(-0.2, 0.2), y: py + frnd(-0.2, 0.2), z: pz + frnd(0.3, 1.2), vx: frnd(-0.2, 0.2), vy: frnd(-0.2, 0.2), vz: k === 2 ? -0.5 : frnd(0.5, 1.2), g: k === 2 ? 6 : -0.3, col: STG.dot.col[k], s: k === 1 ? 0.1 : 0.07, life: 0.6, smoke: k === 0 ? 1 : 0 });
  }
  const ntm = stgTrapDraw(dt); /* (round 86) */
  SD.zone.count = nz; SD.edge.count = ne; SD.tok.count = nt; SD.mound.count = ntm ? 24 + ntm : nm; if (ntm) for (let k = nm; k < 24; k++) setInst(SD.mound, k, 0, -99, 0, 0, 0.001, 0.001, 0.001, '#000000'); SD.root.count = nr; SD.aura.count = 0; SD.auraR.count = na;
  for (const m of [SD.zone, SD.edge, SD.tok, SD.mound, SD.root, SD.aura, SD.auraR]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  SD.edge.material.opacity = 0.45 + Math.sin(W.t * 4) * 0.15;
}
/* the events */
function stgFx(e) {
  const me = e.p === ME;
  switch (e.k) {
    case 'pdot': { const q = W.p[e.p]; if (!q) break; const was = q.dotV ? q.dotV.map(t => t > W.t) : [0, 0, 0]; q.dotV = e.d.map(t => t > 0 ? W.t + t : 0);
      if (me) for (let k = 0; k < 3; k++) if (e.d[k] > 0 && !was[k]) RND.floats.push({ x: q.x, y: q.y, z: q.z + 1.8, text: STG.dot.name[k], col: STG.dot.col[k], t: 0 });
      if (me && e.d.some(t => t > 0) && thr('dotTip', 40)) uiMsg('身上有持续伤害（中毒 / 着火 / 流血）：几秒就消，打药能马上清掉', '#9aff7a'); break; }
    case 'proot': { const q = W.p[e.p]; if (q) q._grabT = W.t + e.t; if (me && W.p[ME]) { W.p[ME].vx = W.p[ME].vy = 0; RND.floats.push({ x: e.x, y: e.y, z: e.z + 1.9, text: '被抓住 ' + e.t + ' 秒', col: '#c8c0b0', t: 0 }); shake(e.x, e.y, 0.2); if (thr('rootTip', 60)) uiMsg('被丧尸抓住了：一下就松开，之后 3 秒不会再被抓。脚下有锁链光圈的丧尸才会抓人', '#7ae8ff'); }
      sfx('flesh', e.x, e.y); for (let k = 0; k < 6; k++) addP({ x: e.x + frnd(-0.3, 0.3), y: e.y + frnd(-0.3, 0.3), z: e.z + 0.05, vx: frnd(-0.8, 0.8), vy: frnd(-0.8, 0.8), vz: frnd(0.6, 1.6), col: '#5a4a38', s: 0.08, life: 0.5, floor: e.z }); break; }
    case 'trapw': { (RND.trw = RND.trw || []).push({ x: e.x, y: e.y, z: e.z, R: e.R, core: e.core, band: e.band, gaps: e.gaps, m: e.m, t0: W.t, tE: W.t + e.t, sd: Math.random() * 6.283 }); sfx('smash', e.x, e.y);
      if (me && W.p[ME]) { W.p[ME]._twT = W.t + e.t; shake(e.x, e.y, 0.25); RND.floats.push({ x: e.x, y: e.y, z: e.z + 2, text: '地面裂开！从缺口跑出去', col: '#ff8a5a', t: 0 }); if (thr('trapwTip', 90)) uiMsg('尸王的陷阱：裂开的一圈和中间会伸出手抓人，没裂开的缺口能跑出去；刚钻出来的丧尸 0.6 秒不能咬、挨打更疼', '#ff8a5a'); }
      for (let k = 0; k < 14; k++) addP({ x: e.x + frnd(-0.5, 0.5), y: e.y + frnd(-0.5, 0.5), z: e.z + 0.05, vx: frnd(-1.5, 1.5), vy: frnd(-1.5, 1.5), vz: frnd(0.6, 2), col: '#6a5236', s: 0.08, life: 0.6, floor: e.z }); break; }
    case 'trape': { const set = new Set(e.ids || []); for (const z of W.zs) if (set.has(z.id)) z.riseT = W.t + e.t; RND.trw = (RND.trw || []).map(q => Math.hypot(q.x - e.x, q.y - e.y) < 0.5 ? Object.assign(q, { tE: Math.min(q.tE, W.t) }) : q);
      shake(e.x, e.y, 0.35); for (let k = 0; k < 24; k++) { const a = Math.random() * 6.283, r = 3 * Math.sqrt(Math.random()); addP({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, z: e.z + 0.05, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: frnd(1.5, 3.5), col: '#5a4430', s: 0.1, life: 0.7, floor: e.z }); } break; }
    case 'lsteal': if (me) RND.floats.push({ x: e.x + frnd(-0.3, 0.3), y: e.y, z: e.z + 1.6, text: '+' + e.d, col: '#6aff8a', t: 0 }); break;
    case 'pvul': if (me) { RND.floats.push({ x: e.x, y: e.y, z: e.z + 1.9, text: '腐蚀：受伤 +15%', col: '#d8ff3a', t: 0 }); if (thr('vulTip', 60)) uiMsg('被强化 Ⅲ 的喷吐者直接喷中：4 秒内受伤加 15%', '#d8ff3a'); } break;
    case 'scone': { const zz = e.z; for (const r of [1.5, 3, 4.5]) for (let k = -2; k <= 2; k++) { const a = e.a + k * 0.38, x = e.x + Math.cos(a) * r * (e.r / 6), y = e.y + Math.sin(a) * r * (e.r / 6); fxAdd({ kind: 'disc', x, y, z: zz + 0.06, s0: 0.2, s1: 0.45 + r * 0.12, life: e.t, col: '#ff6ad0', op: 0.35 }); } sfx('scream', e.x, e.y); break; }
    case 'aweb': { RND.tracers.push({ x: e.x0, y: e.y0, z: e.z0, x2: e.x, y2: e.y, z2: e.z, t: 0, life: 0.35, w: 0.05, col: [0.95, 0.95, 1] }); RND.tracers.push({ x: e.x0, y: e.y0, z: e.z0 - 0.05, x2: e.x, y2: e.y, z2: e.z - 0.05, t: 0, life: 0.25, w: 0.02, col: [1, 0.5, 0.65] }); if (e.h) { fxFlash(e.x, e.y, e.z, 0.6, '#ffffff'); for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-1, 1), vy: frnd(-1, 1), vz: frnd(0, 1), g: 2, col: '#f0f0ff', s: 0.05, life: 0.5 }); } sfx('ewhip', e.x, e.y); sfx('thunk', e.x, e.y); break; } /* (round 81) */
    case 'apull': if (e.p === ME && W.p[ME] && NETROLE === 'guest') amPull(W.p[ME], e.dx, e.dy); break;
    case 'amcd': if (me) { const q = W.p[ME]; q.knCD = performance.now() + e.t * 1000; q.amCDc = q.knCD; RND.floats.push({ x: q.x, y: q.y, z: q.z + 2, text: '冷却返还', col: '#ffe14a', t: 0 }); } break;
    case 'amel': { const q = W.p[e.p]; if (e.s === 1) { fxSlash(e.x, e.y, e.z, q ? q.aim : 0, 1.3, '#ffe14a', { roll: 0.5, life: 0.2 }); fxFlash(e.x, e.y, e.z, 0.7, '#ffe14a'); sfx('mslash', e.x, e.y); if (e.kill) sfx('head', e.x, e.y); } else if (e.s === 2) sfx('mswing', e.x, e.y); break; }
    case 'amhit': { fxSlash(e.x + frnd(-0.4, 0.4), e.y + frnd(-0.4, 0.4), e.z + frnd(-0.3, 0.3), e.a + frnd(-0.8, 0.8), 1.0, '#ff8a3a', { roll: frnd(-1.2, 1.2), life: 0.12 }); if (e.n) sfx('flesh', e.x, e.y); else if (e.i % 2) sfx('slash', e.x, e.y); break; }
    case 'sgas': if (e.f) fxShock(e.x, e.y, e.z, e.r, '#ff7a2a'); else { fxShock(e.x, e.y, e.z, e.r, '#6adf5a'); for (let k = 0; k < 14; k++) addP({ x: e.x + frnd(-0.5, 0.5), y: e.y + frnd(-0.5, 0.5), z: e.z + 0.4, vx: frnd(-1.4, 1.4), vy: frnd(-1.4, 1.4), vz: frnd(0.2, 0.8), g: -0.05, col: k % 2 ? '#6adf5a' : '#3a8a2a', s: frnd(0.3, 0.45), life: 1.4, smoke: 1 }); } sfx('acid', e.x, e.y); break;
  }
}
/* 强化 parts on a zombie's body and its wind-up poses (called from rigZombie) */
const STG_LOOK = { pust: { walker: '#8aff5a', spitter: '#d8ff3a', bloater: '#ffb84a', screamer: '#ff8ad8', crawler: '#9ac83a' } };
function stgArm(z, zk, sg, a) { // a = { ap, ar, el, hsz, hand }; the pose of each arm in a wind-up, and stage claws
  const tk = z.tk || 0, ev = z.ev || 0;
  if ((zk === 'crawler' || zk === 'climber') && ev >= 2) a.hsz *= 1.45;
  if (zk === 'brute' && ev >= 2) { a.hand = 'fist'; a.hsz = Math.max(a.hsz, sg > 0 ? 1.55 : 1.3); }
  if (!tk) return;
  if (tk === 1 && zk === 'walker') { a.ap = 1.55 + Math.sin(W.t * 18) * 0.06; a.ar = 0.35; a.el = 0.05; }        // arms out to grab
  else if (tk === 1 && zk === 'crawler') { if (sg > 0) { a.ap = 2.9; a.el = 0; a.ar = 0.2; } }                 // one hand up from the ground
  else if (tk === 2) { a.ap = 1.3; a.ar = 1.35; a.el = 0.1; }                                                      // brute: arms spread wide
  else if (tk === 3) { a.ap = 2.4; a.ar = 1.0; a.el = 0.2; }                                                       // screamer: arms back, chest out
  else if (tk === 5 && sg < 0) { a.ap = 0.5; a.ar = 0.05; a.el = 0.1; }                                           // armored: the shield arm down to the ground
  else if (tk === 6 || tk === 7) { a.ap = 2.9; a.ar = 0.3; a.el = 0.3; }                                          // boss: both arms up (a boulder / a stamp)
}
function stgParts(z, zk, tor, head, Bd, skin, corpse) { // pustules, sacs, spikes, a bigger shield; flashing in a wind-up
  const ev = z.ev || 0, tk = z.tk || 0; if (corpse || !ev) return;
  const pc = STG_LOOK.pust[zk];
  if (pc && (zk !== 'crawler' || ev >= 2)) { const s = (zk === 'bloater' ? 1.75 : zk === 'spitter' ? 1.15 : 0.62) * (1 + ev * 0.08), fl = tk === 4 ? (Math.sin(W.t * 30) > 0 ? '#ff3a2a' : '#ffe0a0') : ev >= 3 && zk === 'bloater' ? '#ff5a3a' : pc;
    zput('pust', J(ZM[7], tor, zk === 'bloater' ? 0.1 : 0.04, zk === 'bloater' ? 0.2 : 0.2, 0, 0, 0, 0), s * (tk === 4 ? 1.25 : 1), s, s * (tk === 4 ? 1.25 : 1), fl); }
  if ((zk === 'spitter' || zk === 'screamer') && ev >= (zk === 'spitter' ? 1 : 2)) { const sw = (zk === 'screamer' ? 0.42 : 0.5) * (ev >= 3 ? 1.3 : 1) * (tk === 3 ? 1.5 + Math.sin(W.t * 26) * 0.12 : 1 + Math.sin(W.t * 4) * 0.08); zput('belly', J(ZM[11], tor, 0.12 * Bd.tw, 0.44 * Bd.th, 0, 0, 0, 0), sw, sw * 0.8, sw, zk === 'screamer' ? '#d88ab8' : '#b8d84a'); } /* a throat sac */
  if (zk === 'walker' && ev >= 3) zput('belly', J(ZM[11], tor, -0.12, 0.26, 0, 0, 0, 0), 0.7, 0.8, 0.7, '#7ac85a'); /* a gas sac on the back */
  if (zk === 'bloater' && tk === 4) zput('belly', J(ZM[11], tor, 0.1, 0.2, 0, 0, 0, 0), 2.1 + Math.sin(W.t * 30) * 0.1, 2, 2.1, '#d86a4a'); /* swelling up */
  if (ev >= 3 && (zk === 'crawler' || zk === 'climber' || zk === 'runner' || zk === 'brute' || zk === 'boss' || zk === 'walker')) zput('spikes', tor, Bd.tw * (zk === 'brute' || zk === 'boss' ? 1.15 : 0.8), Bd.th * 0.9, Bd.tw * 0.8, zk === 'crawler' ? '#6a5236' : '#e8dcc0'); /* bone spikes */
  if (zk === 'runner' && ev >= 2) zput('helmet', J(ZM[11], tor, 0.02, 0.42 * Bd.th, 0, 0, 0, -0.3), 0.75, 0.6, 1.1, '#e8dcc0'); /* a bony ram plate over the shoulders */
}
