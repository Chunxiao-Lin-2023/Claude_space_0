/* ================= (round 80) drawing what the 强化 stages do: ground zones, the hold ring, burrow mounds, damage over time on people, the wind-up marks ================= */
const SD = {}, _sc = new THREE.Color(), _sc2 = new THREE.Color(), _q2 = new THREE.Quaternion(), _za = new THREE.Vector3(0, 0, 1);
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
  SD.mound = inst(stgClodGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 36, true); /* (round 86b) heaved soil with clods and stones */
  SD.aura = inst(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false }), 400, false); // the 强化 stage: a glow on the ground at its feet
  SD.auraR = inst(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), 40, false);
  SD.root = inst(stgHandGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 96, true); // (round 86b) hands out of the ground: forearm, palm, curled fingers
}
/* (round 86b) the pieces drawn for a trap and for holds: vertex-coloured, no flat markers */
function stgVC(g, col, jit) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), C = new THREE.Color(col);
  for (let k = 0; k < n; k += 3) { const v = 1 + (Math.random() - 0.5) * (jit || 0.18); for (let j = 0; j < 3; j++) { c[(k + j) * 3] = C.r * v; c[(k + j) * 3 + 1] = C.g * v; c[(k + j) * 3 + 2] = C.b * v; } }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
// a hand reaching out of the ground: forearm, palm, four curled fingers and a thumb, fingers curling toward local +x (about 0.5 tall)
function stgHandGeo() { const sk = '#a3ad8c', kn = '#8d9878', sl = '#3d3630', P = [];
  P.push(stgVC(new THREE.CylinderGeometry(0.068, 0.06, 0.1, 7).translate(0, 0.03, 0), sl, 0.3)); // a torn sleeve where it comes out of the ground
  P.push(stgVC(new THREE.CylinderGeometry(0.036, 0.046, 0.3, 7).translate(0, 0.17, 0), kn));
  P.push(stgVC(new THREE.BoxGeometry(0.075, 0.13, 0.12).translate(0.01, 0.38, 0), sk));
  for (let f = 0; f < 4; f++) { const z = -0.045 + f * 0.03, L1 = 0.085 + (f === 1 || f === 2 ? 0.02 : 0), sp = (f - 1.5) * 0.12;
    P.push(stgVC(new THREE.BoxGeometry(0.024, L1, 0.022).translate(0, L1 / 2, 0).rotateX(sp).rotateZ(-0.45).translate(0.02, 0.44, z), sk));
    P.push(stgVC(new THREE.BoxGeometry(0.02, 0.07, 0.02).translate(0, 0.035, 0).rotateX(sp).rotateZ(-1.45).translate(0.02 + Math.sin(0.45) * L1, 0.44 + Math.cos(0.45) * L1, z + Math.sin(sp) * L1), kn)); }
  P.push(stgVC(new THREE.BoxGeometry(0.026, 0.08, 0.024).translate(0, 0.04, 0).rotateX(-0.8).rotateZ(-0.35).translate(0.03, 0.35, 0.065), sk));
  return THREE.mergeGeometries(P, false); }
// heaved soil: a lumpy low heap with clods and a few stones (about 1 wide)
function stgClodGeo() { const P = [], h = new THREE.DodecahedronGeometry(0.5, 1); { const a = h.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), n = 0.85 + 0.3 * hash2(Math.round(x * 40) + 99, Math.round(z * 40) + Math.round(y * 40) * 7); a.setXYZ(k, x * n, Math.max(-0.05, y * n * 0.42), z * n); } }
  P.push(stgVC(h, '#4a3524', 0.3));
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + 0.4, r = 0.25 + 0.28 * hash2(k, 5), s = 0.06 + 0.07 * hash2(k, 9); P.push(stgVC(new THREE.DodecahedronGeometry(s, 0).translate(Math.cos(a) * r, 0.12 + 0.1 * (1 - r), Math.sin(a) * r), k % 3 ? '#5a4330' : '#77736a', 0.25)); }
  return THREE.mergeGeometries(P, false); }
// the trap's cracked ground: one decal per trap, drawn on a canvas — jagged branching fissures round the ring (not across the gaps) and a
// star fracture in the middle, a dark rim with a bright core (tinted dark red → glowing as it nears the burst, cooling after), the soil darkened round them
function stgTrapCracks(q) { let sd = (q.sd * 1e4) | 0; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, C = [], ext = q.R + q.band + 0.5;
  const walk = (x, y, a, len, w, depth, bend) => { const pts = [[x, y]]; let L = 0; while (L < len) { const st = 0.12 + rnd() * 0.14; a += (rnd() - 0.5) * 0.9 + (bend || 0) * st; x += Math.cos(a) * st; y += Math.sin(a) * st; L += st; pts.push([x, y]);
      if (depth < 1 && rnd() < 0.07) C.push(walk(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6), len * (0.15 + rnd() * 0.2), w * 0.6, depth + 1)); }
    return { pts, w }; };
  const gapA = q.gaps.map(g => g / 8 * Math.PI * 2), inGap = a => gapA.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < Math.PI / 8 + 0.03);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + rnd() * 0.7; C.push(walk(0, 0, a, q.core * (0.7 + rnd() * 0.3), 0.9, 0)); }
  for (let s = 0; s < 8; s++) { if (q.gaps.includes(s)) continue; const a0 = (s - 0.5) / 8 * 6.283, a1 = (s + 0.5) / 8 * 6.283;
    { const rr = q.R + (rnd() - 0.5) * 0.3, a = a0 + 0.04 + rnd() * 0.05; C.push(walk(Math.cos(a) * rr, Math.sin(a) * rr, a + Math.PI / 2, (a1 - a0) * rr * 0.97, 1, 0, 1 / rr)); }
    if (rnd() < 0.7) { const rr = q.R + (rnd() < 0.5 ? -1 : 1) * q.band * 0.55, a = a0 + (0.15 + rnd() * 0.3) * (a1 - a0); C.push(walk(Math.cos(a) * rr, Math.sin(a) * rr, a + Math.PI / 2, (a1 - a0) * rr * (0.3 + rnd() * 0.3), 0.7, 1, 1 / rr)); }
    { const a = a0 + (0.35 + rnd() * 0.3) * (a1 - a0), r0 = q.R - q.band * 0.75; C.push(walk(Math.cos(a) * r0, Math.sin(a) * r0, a + (rnd() - 0.5) * 0.3, q.band * (1.1 + rnd() * 0.4), 0.6, 1)); } }
  for (const c of C) c.pts = c.pts.filter(([x, y]) => Math.hypot(x, y) < q.core + 0.3 || !inGap(Math.atan2(y, x))).filter(([x, y]) => Math.hypot(x, y) < ext);
  const N = 512, ppu = N / (ext * 2), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(ext * 2, ext * 2).rotateX(-Math.PI / 2), mat);
  mesh.position.set(q.x, q.z + 0.035, q.y); mesh.renderOrder = 2; SCN.add(mesh);
  return { C, cv, g, tex, mat, mesh, ppu, N, drawn: -1 }; }
function stgTrapPaint(q, f) { const D = q.dc, g = D.g, N = D.N, P = D.ppu, X = v => N / 2 + v * P; g.clearRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
  // the soil round the cracks darkens (soft, uneven)
  for (const c of D.C) { const n = Math.max(2, Math.ceil(c.pts.length * f)); g.strokeStyle = 'rgba(30,18,9,0.12)'; g.lineWidth = (8 + 6 * c.w) * c.w; g.beginPath(); c.pts.slice(0, n).forEach(([x, y], i) => i ? g.lineTo(X(x), X(y)) : g.moveTo(X(x), X(y))); g.stroke(); }
  for (const pass of [0, 1]) for (const c of D.C) { const n = Math.max(2, Math.ceil(c.pts.length * f)), pts = c.pts.slice(0, n);
    for (let i = 1; i < pts.length; i++) { const t = 1 - i / c.pts.length; g.strokeStyle = pass ? 'rgba(255,236,210,0.9)' : 'rgba(16,9,5,0.9)'; g.lineWidth = pass ? (0.4 + 1.0 * t) * c.w : (1.6 + 2.6 * t) * c.w;
      g.beginPath(); g.moveTo(X(pts[i - 1][0]), X(pts[i - 1][1])); g.lineTo(X(pts[i][0]), X(pts[i][1])); g.stroke(); } }
  D.tex.needsUpdate = true; }
function stgTrapDraw(dt) { let nm = 0; const C = VS.zk.day.trap, L = RND.trw || [];
  RND.trw = L.filter(q => { const keep = W.t < (q.burst != null ? q.burst : q.tE) + C.hold + 0.6; if (!keep && q.dc) { SCN.remove(q.dc.mesh); q.dc.mesh.geometry.dispose(); q.dc.mat.dispose(); q.dc.tex.dispose(); } return keep; });
  for (const q of RND.trw) { if (!q.dc) q.dc = stgTrapCracks(q); const tb = q.burst != null ? q.burst : q.tE, f = clamp((W.t - q.t0) / Math.max(0.1, tb - q.t0), 0, 1), st = W.t < tb ? Math.min(1, 0.15 + Math.floor(f * 6) / 6) : 1;
    if (st !== q.dc.drawn) { stgTrapPaint(q, st); q.dc.drawn = st; }
    const after = W.t - tb, M = q.dc.mat;
    if (after < 0) M.color.set('#7a2010').lerp(_sc2.set('#ff5a1e'), f * f * (0.8 + 0.2 * Math.sin(W.t * 26))); else M.color.set('#ff7a30').lerp(_sc2.set('#40261a'), Math.min(1, after / 0.8));
    M.opacity = after < 0 ? 0.55 + 0.45 * Math.min(1, f * 2) : Math.max(0, 1 - Math.max(0, after - C.hold) / 0.6);
    if (after < 0 && Math.random() < dt * 30 * f) { const c = q.dc.C[(Math.random() * q.dc.C.length) | 0], pt = c.pts[(Math.random() * c.pts.length) | 0]; if (pt) addP({ x: q.x + pt[0], y: q.y + pt[1], z: q.z + 0.05, vx: frnd(-0.4, 0.4), vy: frnd(-0.4, 0.4), vz: frnd(0.4, 1.4), g: -2, col: Math.random() < 0.3 ? '#ff7a3a' : '#5a4430', s: frnd(0.03, 0.06), life: 0.5, floor: q.z }); }
    if (after < 0) for (const m of q.m) { if (nm < 12) setInst(SD.mound, 24 + nm++, m[0], m[2] + 0.02, m[1], q.sd * 3 + nm, 0.55 + 0.5 * f, 0.4 + 0.9 * f, 0.55 + 0.5 * f, '#ffffff'); if (Math.random() < dt * 8) addP({ x: m[0] + frnd(-0.3, 0.3), y: m[1] + frnd(-0.3, 0.3), z: m[2] + 0.15, vx: frnd(-0.5, 0.5), vy: frnd(-0.5, 0.5), vz: frnd(0.6, 1.5), g: -3, col: '#4a3524', s: frnd(0.04, 0.08), life: 0.5, floor: m[2] }); } }
  return nm; }
/* (round 86b) hands out of the ground: round a held person, and in a burst trap's cracked ground while it still clutches */
function stgHands(nr) { const C = VS.zk.day.trap, put = (x, y, z, a, s, lean, col) => { if (nr >= 96) return; const th = Math.PI - a; tmpQ.setFromAxisAngle(UPV, th); _q2.setFromAxisAngle(_za, -lean); tmpQ.multiply(_q2); tmpV.set(x, z, y); tmpS.set(s, s, s); _m2.compose(tmpV, tmpQ, tmpS); SD.root.setMatrixAt(nr, _m2); SD.root.setColorAt(nr, tmpC.set(col || '#ffffff')); nr++; };
  for (const q of RND.trw || []) { if (q.burst == null) continue; const af = W.t - q.burst, life = C.hold; if (af > life + 0.3) continue; const up = Math.min(1, af / 0.25) * Math.min(1, Math.max(0, (life + 0.3 - af) / 0.5));
    for (let s = 0; s < 8; s++) { if (q.gaps.includes(s)) continue; for (let j = 0; j < 1; j++) { const a = (s - 0.3 + j * 0.6) / 8 * 6.283 + (hash2(s, j + q.sd * 10 | 0) - 0.5) * 0.3, r = q.R + (hash2(j, s + 3) - 0.5) * q.band, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r;
      put(x, y, q.z - 0.8 * (1 - up), Math.atan2(y - q.y, x - q.x) + Math.PI + Math.sin(W.t * 7 + s * 3 + j) * 0.5, 1.5 + 0.3 * hash2(s, j), 0.25 + 0.2 * Math.sin(W.t * 9 + s + j * 2), '#ffffff'); } }
    for (let k = 0; k < 2; k++) { const a = k / 2 * 6.283 + q.sd, r = q.core * 0.6, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r; put(x, y, q.z - 0.8 * (1 - up), a + Math.PI, 1.5, 0.3 + 0.2 * Math.sin(W.t * 8 + k), '#ffffff'); } }
  return nr; }
/* (round 87) the king under the ground leaves no mark on the survivor's screen; now and then an evil eye opens in the sky over them and stares
   down for a few seconds (this screen only: it says nothing about where the king is or what it is doing) */
const EYE = { W: 320, H: 200, cx: 160, cy: 106, A: 116, B: 48 };
function stgEyeMake(sc, delay, side, up) { const R = Math.random, { W: EW, H: EH, cx, cy, A, B } = EYE;
  const cv = document.createElement('canvas'); cv.width = EW; cv.height = EH; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }) /* in the sky: nothing covers it */, sp = new THREE.Sprite(mat); sp.renderOrder = 9; sp.visible = false; SCN.add(sp);
  // the smoke it opens in (drawn once): soft dark blobs round the eye, a few red embers, a dark heart
  const au = document.createElement('canvas'); au.width = EW; au.height = EH; const ag = au.getContext('2d');
  const blob = (x, y, s, c) => { s = Math.min(s, x - 2, EW - 2 - x, y - 2, EH - 2 - y); if (s < 6) return; const gr = ag.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); ag.fillStyle = gr; ag.fillRect(x - s, y - s, 2 * s, 2 * s); };
  ag.save(); ag.translate(cx, cy); ag.scale(1, 0.56); { const gr = ag.createRadialGradient(0, 0, 0, 0, 0, 150); gr.addColorStop(0, 'rgba(12,0,10,0.85)'); gr.addColorStop(0.6, 'rgba(18,2,16,0.5)'); gr.addColorStop(1, 'rgba(18,2,16,0)'); ag.fillStyle = gr; ag.fillRect(-160, -180, 320, 360); } ag.restore();
  for (let k = 0; k < 34; k++) { const a = R() * 6.283, rr = 0.6 + 0.45 * R(); blob(cx + Math.cos(a) * A * rr, cy + Math.sin(a) * 66 * rr, 22 + R() * 30, 'rgba(22,4,20,0.62)'); }
  for (let k = 0; k < 7; k++) { let a = k / 7 * 6.283 + R() * 0.6, x = cx + Math.cos(a) * A * 0.85, y = cy + Math.sin(a) * 52, s = 22, cu = (R() - 0.5) * 0.7; /* wisps curling off */
    for (let j = 0; j < 9 && s > 4; j++) { blob(x, y, s, 'rgba(26,6,24,0.5)'); a += cu; x += Math.cos(a) * s * 0.55; y += Math.sin(a) * s * 0.35; s *= 0.84; } }
  for (let k = 0; k < 7; k++) { const a = R() * 6.283, rr = 0.75 + 0.3 * R(); blob(cx + Math.cos(a) * A * rr, cy + Math.sin(a) * 58 * rr, 8 + R() * 12, 'rgba(210,30,60,0.3)'); }
  // veins from the corners and the rims in toward the iris (eyeball units: x × A, y × B)
  const veins = []; for (let k = 0; k < 18; k++) { const a = (k % 2 ? 0 : Math.PI) + (R() - 0.5) * 2.2, pts = []; let x = Math.cos(a) * (0.9 + 0.1 * R()), y = Math.sin(a) * (0.95 + 0.2 * R());
    for (let j = 0; j < 6; j++) { pts.push([x, y]); x *= 0.84 - 0.04 * R(); y = y * 0.84 + (R() - 0.5) * 0.18; } veins.push({ pts, w: 0.8 + R() * 1.6, br: R() < 0.6 ? 1 + ((R() * 3) | 0) : -1 }); }
  const fib = []; for (let k = 0; k < 70; k++) fib.push({ a: R() * 6.283, l: R(), d: R() < 0.5 });
  return { cv, g, tex, mat, sp, au, veins, fib, sc, d: delay, side, up, t: 0, bT: 2.5 + R() * 0.9, px: 0, py: 0.6, sx: 0, sy: 0, sT: 0, snd: 0, x: null };
}
// o: how open (0-1), au: the smoke (0-1), (px, py): where it looks (-1..1, down is +), sl: the slit's width (× the iris)
function stgEyePaint(e, o, au, px, py, sl) { const g = e.g, { W: EW, H: EH, cx, cy, A, B } = EYE; g.clearRect(0, 0, EW, EH);
  if (au > 0) { g.save(); g.globalAlpha = au; g.translate(cx, cy); g.rotate(Math.sin(e.t * 0.9) * 0.04); g.scale(1 + 0.04 * Math.sin(e.t * 1.7), 1 + 0.06 * Math.cos(e.t * 1.3)); g.drawImage(e.au, -cx, -cy); g.restore(); }
  if (o > 0.02) { const ub = B * o, P = [[cx - A, cy + 6], [cx - A * 0.5, cy - ub * 1.55], [cx + A * 0.3, cy - ub * 1.45], [cx + A, cy - 8]], Q = [[cx + A * 0.45, cy + ub * 1.2], [cx - A * 0.45, cy + ub * 1.25]];
    const lid = () => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]); g.bezierCurveTo(Q[0][0], Q[0][1], Q[1][0], Q[1][1], P[0][0], P[0][1]); g.closePath(); };
    g.save(); g.globalAlpha = Math.min(1, au * 1.4); lid(); g.shadowColor = 'rgba(255,30,60,0.95)'; g.shadowBlur = 34 * o; g.fillStyle = '#2a0008'; g.fill(); g.fill(); g.restore();
    g.save(); lid(); g.clip();
    { g.save(); g.translate(cx, cy + 4); g.scale(1, 0.55); const sg = g.createRadialGradient(0, 0, 4, 0, 0, A * 1.02); sg.addColorStop(0, '#f2e3bd'); sg.addColorStop(0.42, '#dcbd86'); sg.addColorStop(0.72, '#a2633a'); sg.addColorStop(0.9, '#561c12'); sg.addColorStop(1, '#260806'); g.fillStyle = sg; g.fillRect(-A - 10, -B * 4, 2 * A + 20, B * 8); g.restore(); }
    g.lineCap = g.lineJoin = 'round';
    for (const v of e.veins) { g.strokeStyle = 'rgba(150,12,26,0.7)'; g.lineWidth = v.w; g.beginPath(); v.pts.forEach(([x, y], i) => i ? g.lineTo(cx + x * A, cy + y * B) : g.moveTo(cx + x * A, cy + y * B)); g.stroke();
      if (v.br > 0) { const [x, y] = v.pts[v.br]; g.lineWidth = v.w * 0.6; g.beginPath(); g.moveTo(cx + x * A, cy + y * B); g.lineTo(cx + x * A * 0.86, cy + (y + (y > 0 ? -0.22 : 0.22)) * B); g.stroke(); } }
    const ri = B * 0.98, ix = cx + px * A * 0.3, iy = cy + py * B * 0.36;
    { const ig = g.createRadialGradient(ix, iy, 0, ix, iy, ri); ig.addColorStop(0, '#fff4b0'); ig.addColorStop(0.2, '#ffc23a'); ig.addColorStop(0.46, '#ee4e1c'); ig.addColorStop(0.76, '#8a0c1c'); ig.addColorStop(0.93, '#2e020a'); ig.addColorStop(1, '#140004'); g.fillStyle = ig; g.beginPath(); g.arc(ix, iy, ri, 0, 6.283); g.fill(); }
    for (const f of e.fib) { const c = Math.cos(f.a), s = Math.sin(f.a), r0 = ri * 0.22, r1 = ri * (0.5 + 0.42 * f.l); g.strokeStyle = f.d ? 'rgba(70,0,10,0.42)' : 'rgba(255,214,120,0.3)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ix + c * r0, iy + s * r0); g.lineTo(ix + c * r1, iy + s * r1); g.stroke(); }
    { const pg = g.createRadialGradient(ix, iy, 0, ix, iy, ri * 0.5); pg.addColorStop(0, 'rgba(255,240,170,0.55)'); pg.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = pg; g.fillRect(ix - ri, iy - ri, ri * 2, ri * 2); }
    g.fillStyle = '#040002'; g.beginPath(); g.ellipse(ix, iy, Math.max(1.5, ri * sl), ri * 0.88, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,110,40,0.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(ix - ri * 0.38, iy - ri * 0.44, ri * 0.13, ri * 0.08, -0.5, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(ix + ri * 0.3, iy + ri * 0.22, ri * 0.05, 0, 6.283); g.fill();
    { const lg = g.createLinearGradient(0, cy - ub * 1.25, 0, cy - ub * 0.05); lg.addColorStop(0, 'rgba(22,0,4,0.9)'); lg.addColorStop(1, 'rgba(22,0,4,0)'); g.fillStyle = lg; g.fillRect(0, 0, EW, EH);
      const bg = g.createLinearGradient(0, cy + ub * 1.0, 0, cy + ub * 0.55); bg.addColorStop(0, 'rgba(110,14,20,0.55)'); bg.addColorStop(1, 'rgba(110,14,20,0)'); g.fillStyle = bg; g.fillRect(0, 0, EW, EH); }
    g.fillStyle = 'rgba(150,36,48,0.85)'; g.beginPath(); g.ellipse(cx - A * 0.92, cy + 5, 9, 6 * o + 1, 0.1, 0, 6.283); g.fill();
    g.restore();
    // the lids: a dark rim, a fold above, a bag below
    g.lineCap = 'round';
    g.strokeStyle = '#14030a'; g.lineWidth = 7; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]); g.stroke();
    g.strokeStyle = '#1e060c'; g.lineWidth = 4; g.beginPath(); g.moveTo(P[3][0], P[3][1]); g.bezierCurveTo(Q[0][0], Q[0][1], Q[1][0], Q[1][1], P[0][0], P[0][1]); g.stroke();
    g.strokeStyle = 'rgba(120,40,56,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P[0][0] + 8, P[0][1] - 6); g.bezierCurveTo(P[1][0], P[1][1] - 7, P[2][0], P[2][1] - 7, P[3][0] - 6, P[3][1] - 6); g.stroke();
    g.strokeStyle = 'rgba(30,6,14,0.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - A * 0.8, cy - 4 - 6 * o); g.bezierCurveTo(cx - A * 0.4, cy - ub * 1.55 - 22, cx + A * 0.3, cy - ub * 1.45 - 20, cx + A * 0.92, cy - 18 - 4 * o); g.stroke();
    g.strokeStyle = 'rgba(30,6,14,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - A * 0.6, cy + ub * 0.95 + 12); g.bezierCurveTo(cx - A * 0.2, cy + ub * 1.2 + 16, cx + A * 0.3, cy + ub * 1.15 + 14, cx + A * 0.62, cy + ub * 0.75 + 10); g.stroke();
  }
  e.tex.needsUpdate = true; }
function stgEyeTick(dt) { const me = W.p[ME], C = VS.zk.day.eye, L = RND.eyes || (RND.eyes = []);
  const on = !!(C && me && W.vs === 'zk' && !W.over && !me.zk && !me.gone && !me.dead && zkLat() && W.phase !== 'night');
  if (!on) RND.eyeOn = 0; else { if (!RND.eyeOn) { RND.eyeOn = 1; RND.eyeT = frnd(C.first[0], C.first[1]); }
    if ((RND.eyeT -= dt) <= 0) { RND.eyeT = frnd(C.every[0], C.every[1]); L.push(stgEyeMake(1, 0, 0, 0)); if (Math.random() < C.pair) { L.push(stgEyeMake(0.5, 0.55, -1, -0.6)); L.push(stgEyeMake(0.5, 0.9, 1, -0.4)); }
      if (thr('eyeTip', 900)) uiMsg('被盯着……白天尸王在地下：你看不到它在哪，它却一直看得见你', '#c87aff'); } }
  if (!L.length) return;
  const k = clamp(CAM.zoom / 9, 0.6, 1.8), yaw = CAM.yaw, rx = Math.cos(yaw), ry = -Math.sin(yaw);
  RND.eyes = L.filter(e => { e.t += dt; let T = e.t - e.d;
    if ((!on || !me) && T < 4.4) { e.d = e.t - (T < 0.7 ? 5 : 4.4); T = e.t - e.d; } /* the king came up / night fell: it shuts now */
    if (T > 5.7 || !me) { SCN.remove(e.sp); e.mat.dispose(); e.tex.dispose(); return false; }
    if (T < 0) return true;
    const hx = me.rx != null ? me.rx : me.x, hy = me.ry != null ? me.ry : me.y, hz = me.zv != null ? me.zv : me.z, sd = e.side * 3.4 * k, tx = hx + rx * sd, ty = hy + ry * sd, tz = hz + (3.9 + e.up) * k; /* clear of your head, below the top panel */
    if (e.x == null) { e.x = tx; e.y = ty; e.z = tz; } else { const f = Math.min(1, dt * 1.6); e.x += (tx - e.x) * f; e.y += (ty - e.y) * f; e.z += (tz - e.z) * f; } /* it drifts after you */
    const w = 4.4 * k * e.sc; e.sp.scale.set(w, w * EYE.H / EYE.W, 1); e.sp.position.set(e.x, e.z, e.y); e.sp.visible = true;
    const au = Math.min(1, T / 0.7) * Math.max(0, Math.min(1, (5.7 - T) / 0.7)), eo = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
    let o = T < 0.7 ? 0 : T < 1.5 ? eo((T - 0.7) / 0.8) : T < 4.4 ? 1 : T < 5 ? 1 - ((T - 4.4) / 0.6) ** 2 : 0;
    if (T > e.bT && T < e.bT + 0.26) o *= 1 - 0.95 * Math.sin((T - e.bT) / 0.26 * Math.PI); /* one slow blink */
    if ((e.sT -= dt) <= 0) { e.sT = frnd(0.5, 1.1); e.sx = frnd(-0.25, 0.25); e.sy = frnd(-0.12, 0.12); } /* small darting looks, always back to you */
    const a = w2s(e.x, e.y, e.z), b = w2s(hx, hy, hz + 1.2), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, lx = clamp(dx / dl * 0.9 + e.sx, -0.9, 0.9), ly = clamp(dy / dl * 0.8 + e.sy, -0.6, 0.85), fp = Math.min(1, dt * 7);
    e.px += (lx - e.px) * fp; e.py += (ly - e.py) * fp;
    const sl = 0.4 - 0.29 * clamp((T - 1.1) / 1.0, 0, 1) + (T > e.bT + 0.26 && T < e.bT + 0.8 ? 0.06 : 0);
    stgEyePaint(e, o, au, e.px, e.py, sl);
    if (e.sc === 1 && !e.snd && T > 0.55) { e.snd = 1; sfx('gaze'); }
    if (T > 4.6 && T < 5.6 && Math.random() < dt * 9 * e.sc) { const s = frnd(-0.4, 0.4) * w; addP({ x: e.x + rx * s, y: e.y + ry * s, z: e.z + frnd(-0.2, 0.2) * w * 0.6, vx: rx * s * 0.3, vy: ry * s * 0.3, vz: frnd(0.1, 0.4), g: -0.05, col: Math.random() < 0.7 ? '#2a0c26' : '#6a1838', s: frnd(0.16, 0.28) * k * e.sc, life: frnd(0.9, 1.3), smoke: 1, floor: -99 }); } /* it breaks up into smoke */
    return true; }); }
/* (round 88) the king's swamp (腐沼 / 尸潭, W.cz kind 6): a painted patch of sludge on the ground — a ragged edge, scum, bubbles —
   bubbling as it lasts and fading as it dries (it was a flat blue disc with a rim) */
function stgSwampMake(c) { const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = Math.random, m = N / 2, rr = m * 0.9;
  const pts = []; const ph = [R() * 6, R() * 6, R() * 6]; for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, f = 0.84 + 0.07 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 5 + ph[1]) + 0.04 * Math.sin(a * 9 + ph[2]); pts.push([m + Math.cos(a) * rr * f, m + Math.sin(a) * rr * f]); }
  const blob = () => { g.beginPath(); for (let k = 0; k <= pts.length; k++) { const p = pts[k % pts.length], q = pts[(k + 1) % pts.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!k) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); } g.closePath(); };
  g.save(); blob(); g.clip();
  { const gr = g.createRadialGradient(m, m, 4, m, m, rr); gr.addColorStop(0, 'rgba(22,30,12,0.95)'); gr.addColorStop(0.55, 'rgba(34,44,18,0.93)'); gr.addColorStop(0.85, 'rgba(52,54,24,0.85)'); gr.addColorStop(1, 'rgba(70,62,30,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, N, N); }
  for (let k = 0; k < 22; k++) { const a = R() * 6.283, d = R() * rr * 0.8, x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, s = 6 + R() * 18, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(104,124,46,0.42)'); gr.addColorStop(1, 'rgba(104,124,46,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); } /* scum */
  for (let k = 0; k < 9; k++) { const a = R() * 6.283, d = R() * rr * 0.75, x = m + Math.cos(a) * d, y = m + Math.sin(a) * d; g.strokeStyle = 'rgba(16,20,8,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 10 + R() * 14, 5 + R() * 6, R() * 3, 0, 6.283); g.stroke(); } /* slow ripples */
  for (let k = 0; k < 26; k++) { const a = R() * 6.283, d = R() * rr * 0.82, x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, s = 1.5 + R() * 4.5; g.fillStyle = 'rgba(10,14,6,0.7)'; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(170,190,96,0.55)'; g.lineWidth = 1; g.beginPath(); g.arc(x - s * 0.15, y - s * 0.15, s, 3.6, 5.6); g.stroke(); } /* bubbles */
  g.restore(); blob(); g.strokeStyle = 'rgba(26,30,12,0.55)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = 'rgba(120,128,60,0.3)'; g.lineWidth = 2; g.stroke(); /* a wet dark rim */
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat); mesh.renderOrder = 2; SCN.add(mesh);
  return { tex, mat, mesh }; }
function stgSwampDraw(dt) { const L = RND.swp || (RND.swp = []); for (const s of L) s.seen = 0;
  for (const c of W.cz || []) { if (c.k !== 6) continue; const key = c.x.toFixed(1) + ',' + c.y.toFixed(1) + ',' + c.r; let s = L.find(q => q.key === key); if (!s) { s = Object.assign(stgSwampMake(c), { key, t0: W.t }); L.push(s); }
    s.seen = 1; const grow = Math.min(1, (W.t - s.t0) / 0.5), fade = clamp(c.t / 1.2, 0, 1), r = c.r * (0.6 + 0.4 * grow); s.mesh.position.set(c.x, c.z + 0.05, c.y); s.mesh.scale.set(r, 1, r); s.mat.opacity = fade;
    if (Math.random() < dt * 5 * c.r * fade) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r * 0.8; addP({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, z: c.z + 0.08, vx: frnd(-0.1, 0.1), vy: frnd(-0.1, 0.1), vz: frnd(0.4, 0.9), g: 2.5, col: Math.random() < 0.6 ? '#4a5a26' : '#8a9a4a', s: frnd(0.04, 0.08), life: 0.35, floor: c.z }); } /* bubbles popping */
    if (Math.random() < dt * 1.2 * c.r * fade) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r * 0.7; addP({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, z: c.z + 0.15, vx: 0, vy: 0, vz: frnd(0.15, 0.35), g: -0.05, col: '#3a4a22', s: frnd(0.2, 0.32), life: 1.4, smoke: 1 }); } } /* a little foul vapour */
  RND.swp = L.filter(s => { if (s.seen) return true; SCN.remove(s.mesh); s.mesh.geometry.dispose(); s.mat.dispose(); s.tex.dispose(); return false; }); }
function stgDraw(dt) {
  if (!SD.zone) stgScene();
  let nz = 0, ne = 0; const vl = typeof VIEW !== 'undefined' && VIEW.L != null ? VIEW.L : 9;
  for (const q of W.goo || []) { if (nz >= 72) break; if (q.k === 5) continue; /* (round 86b) drawn as the trap's cracked ground */ const Zn = STG.zone[q.k || 0], f = Math.min(1, q.t * 1.5), r = q.r * f;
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
    if (z.bur && nm < 24) { setInst(SD.mound, nm++, z.x, z.z + 0.02, z.y, W.t * 2, 1, 0.8 + Math.sin(W.t * 14) * 0.15, 1, '#ffffff'); if (Math.random() < dt * 16) addP({ x: z.x + frnd(-0.4, 0.4), y: z.y + frnd(-0.4, 0.4), z: z.z + 0.1, vx: frnd(-1, 1), vy: frnd(-1, 1), vz: frnd(1, 2.4), col: Math.random() < 0.5 ? '#6a5236' : '#4a3a28', s: frnd(0.06, 0.12), life: 0.6, floor: z.z }); continue; }
    if (z.tok && !z.hidden && nt < 24 && zSeen(z) && (z.L == null || z.L <= vl)) { const s = (z.r || 0.3) * 1.8; setInst(SD.tok, nt++, z.x, z.z + 0.08, z.y, W.t * 1.4, s, 1, s, z.tk ? '#ff7a5a' : '#7ae8ff'); }
  }
  let nr = 0;
  for (const p of W.p) { if (p.gone || p.dead) continue; const px = p.rx != null ? p.rx : p.x, py = p.ry != null ? p.ry : p.y, pz = p.zv != null ? p.zv : p.z;
    if (p._grabT > W.t && nr < 90) { const f = Math.min(1, (p._grabT - W.t) * 4); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + p.i * 0.7 + 0.4, x = px + Math.cos(a) * 0.34, y = py + Math.sin(a) * 0.34; tmpQ.setFromAxisAngle(UPV, Math.PI - a); _q2.setFromAxisAngle(_za, -(0.55 + 0.1 * Math.sin(W.t * 11 + k))); tmpQ.multiply(_q2); tmpV.set(x, pz - 0.7 * (1 - f), y); tmpS.set(1.4, 1.4, 1.4); _m2.compose(tmpV, tmpQ, tmpS); SD.root.setMatrixAt(nr, _m2); SD.root.setColorAt(nr, tmpC.set('#ffffff')); nr++; } } /* (round 86b) hands gripping the ankles */
    if (p._kMkV > W.t && !p.down) { const f = Math.min(1, (p._kMkV - W.t) / 0.6); if (Math.random() < dt * 70 * f) addP({ x: px + frnd(-0.32, 0.32), y: py + frnd(-0.32, 0.32), z: pz + frnd(0.1, 1.6), vx: frnd(-0.2, 0.2), vy: frnd(-0.2, 0.2), vz: frnd(0.6, 1.3), g: -0.3, col: Math.random() < 0.5 ? '#4a1468' : '#7a32b0', s: frnd(0.16, 0.28), life: 0.9, smoke: 1 }); if (Math.random() < dt * 26 * f) addP({ x: px + frnd(-0.3, 0.3), y: py + frnd(-0.3, 0.3), z: pz + frnd(0.4, 1.7), vx: frnd(-0.3, 0.3), vy: frnd(-0.3, 0.3), vz: frnd(0.8, 1.6), g: -0.5, col: '#d89aff', s: frnd(0.03, 0.05), life: 0.6 }); } /* (round 88) 猎印: violet smoke and sparks coming off them */
    const D = p.dot || p.dotV; if (D && !p.down) for (let k = 0; k < 3; k++) if (D[k] > W.t && Math.random() < dt * 10) addP({ x: px + frnd(-0.2, 0.2), y: py + frnd(-0.2, 0.2), z: pz + frnd(0.3, 1.2), vx: frnd(-0.2, 0.2), vy: frnd(-0.2, 0.2), vz: k === 2 ? -0.5 : frnd(0.5, 1.2), g: k === 2 ? 6 : -0.3, col: STG.dot.col[k], s: k === 1 ? 0.1 : 0.07, life: 0.6, smoke: k === 0 ? 1 : 0 });
  }
  const ntm = stgTrapDraw(dt); /* (round 86) */
  nr = stgHands(nr); /* (round 86b) */
  SD.zone.count = nz; SD.edge.count = ne; SD.tok.count = nt; SD.mound.count = ntm ? 24 + ntm : nm; if (ntm) for (let k = nm; k < 24; k++) setInst(SD.mound, k, 0, -99, 0, 0, 0.001, 0.001, 0.001, '#000000'); SD.root.count = nr; SD.aura.count = 0; SD.auraR.count = na;
  for (const m of [SD.zone, SD.edge, SD.tok, SD.mound, SD.root, SD.aura, SD.auraR]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  SD.edge.material.opacity = 0.45 + Math.sin(W.t * 4) * 0.15;
  stgEyeTick(dt); /* (round 87) */
  stgSwampDraw(dt); /* (round 88) */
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
      if (me && W.p[ME]) { W.p[ME]._twT = W.t + e.t; shake(e.x, e.y, 0.25); if (thr('trapwTip', 90)) uiMsg('尸王的陷阱：裂开的一圈和中间会伸出手抓人，没裂开的缺口能跑出去；刚钻出来的丧尸 0.6 秒不能咬、挨打更疼', '#ff8a5a'); }
      for (let k = 0; k < 14; k++) addP({ x: e.x + frnd(-0.5, 0.5), y: e.y + frnd(-0.5, 0.5), z: e.z + 0.05, vx: frnd(-1.5, 1.5), vy: frnd(-1.5, 1.5), vz: frnd(0.6, 2), col: '#6a5236', s: 0.08, life: 0.6, floor: e.z }); break; }
    case 'kmark': { const q = W.p[e.p]; if (q) q._kMkV = W.t + e.t; /* (round 88) 猎印 */
      if (!(e.t > 0)) break; /* (round 90) used up */ if (e.p === ME && thr('kmarkTip', 120)) uiMsg('被尸王的小队咬中，身上冒紫烟：' + e.t + ' 秒内尸王跑得更快、能从更远扑到你身上（只扑一次）——赶紧拉开距离', '#c87aff');
      else if (typeof zkMe === 'function' && zkMe() && thr('kmarkTipK', 120)) uiMsg('小队咬中了幸存者（猎印 ' + e.t + ' 秒）：你移速 ×' + VS.zk.mark.spd + '，瞄着他，跃斩 / 扑咬 / 窜咬 / 俯冲够得最远、直接扑到他身上，毒舌自动勾他——只有一次出手，之后停顿 ' + VS.zk.mark.rest + ' 秒', '#c87aff'); break; }
    case 'trape': { const set = new Set(e.ids || []); for (const z of W.zs) if (set.has(z.id)) z.riseT = W.t + e.t; for (const q of RND.trw || []) if (Math.hypot(q.x - e.x, q.y - e.y) < 0.5 && q.burst == null) q.burst = W.t; /* (round 86b) the cracks flare and cool; hands clutch */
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
