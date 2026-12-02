/* ================= (round 72) the 尸王's five forms: 尸王 / 恶狼 / 毒蛇 / 毒蛙 / 尸蝠 =================
   One king per match, so each form is a plain THREE.Group built once (like the kaiju) and only the current one is shown.
   Model frame: facing +x, y up, z to the side. Inputs: W.obj.kf (the form), z.atk (an attack swing), z._spd (from movement),
   the charge / burrow / cloak flags. */
const KF = { g: null, forms: [], cur: -1, puffT: -9 };
function kfMats(skin, dark, glowC) {
  const m = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {}));
  return { skin: m(skin), dark: m(dark), bone: m('#e2d6bc'), claw: m('#231c22'), gold: m('#e8b93a', { emissive: '#5a3a00' }), glow: new THREE.MeshBasicMaterial({ color: glowC }),
    aura: new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }), memb: m(dark, { side: THREE.DoubleSide }) };
}
const kfTail = (par, x, y, n, r0, len, M, J) => { let p = par, px = x, py = y; const segs = []; for (let i = 0; i < n; i++) { const s = kjGrp(p, px, py, 0); kjPart(s, kjBlob(r0 * (1 - i / (n + 1)), 1.7, 1, 1, 21 + i), i % 2 ? M.skin : M.dark, -len * 0.5, 0, 0); segs.push(s); p = s; px = -len; py = 0; } return segs; };
function mkKingForm(f) {
  const g = new THREE.Group(), J = { f, legs: [], segs: [], wings: [], mats: null };
  if (f === 0) { // 尸王: a hunched, towering corpse-lord: bone spikes, a ragged cape, huge three-talon hands, a gold crown
    const M = J.mats = kfMats('#6a4a80', '#3c2850', '#d27aff');
    const body = kjGrp(g, 0, 0, 0); J.body = body;
    for (const s of [-1, 1]) { const hip = kjGrp(body, -0.05, 1.25, s * 0.32); kjPart(hip, kjBlob(0.2, 1, 2.6, 1, 3), M.skin, 0, -0.32, 0); const kn = kjGrp(hip, 0.05, -0.68, 0); kjPart(kn, kjBlob(0.15, 1, 2.8, 1, 5), M.dark, 0, -0.3, 0); const ft = kjGrp(kn, 0, -0.62, 0); kjPart(ft, new THREE.BoxGeometry(0.42, 0.12, 0.22), M.dark, 0.1, -0.02, 0); for (let c = -1; c <= 1; c++) kjPart(ft, new THREE.ConeGeometry(0.04, 0.18, 4).rotateZ(-Math.PI / 2), M.claw, 0.36, -0.03, c * 0.08); J.legs.push({ hip, kn, ft, s }); }
    const tor = kjGrp(body, 0, 1.35, 0); J.tor = tor; tor.rotation.z = -0.35;
    kjPart(tor, kjBlob(0.55, 1.05, 1.35, 1.25, 7), M.skin, 0, 0.55, 0); kjPart(tor, kjBlob(0.4, 0.8, 0.9, 1.1, 8), M.dark, 0.12, 0.05, 0);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) kjPart(tor, new THREE.TorusGeometry(0.28 - i * 0.02, 0.025, 4, 10, Math.PI * 0.8), M.bone, 0.28, 0.65 - i * 0.15, s * 0.05, 0, s * 1.2, 0); /* ribs showing through */
    for (let i = 0; i < 6; i++) kjPart(tor, new THREE.ConeGeometry(0.07, 0.38 - i * 0.03, 5), M.bone, -0.42 + i * 0.03, 0.95 - i * 0.14, 0, 0, 0, 0.9 + i * 0.08); /* spine spikes */
    const cape = kjGrp(tor, -0.42, 0.9, 0); J.cape = cape; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.28; kjPart(cape, new THREE.BoxGeometry(0.05, 1.2 + (i % 3) * 0.22, 0.24), M.dark, -0.04, -0.55, Math.sin(a) * 0.62, Math.cos(a) * 0.15, a * 0.25, 0); }
    J.arms = []; for (const s of [-1, 1]) { const sh = kjGrp(tor, 0.15, 0.95, s * 0.62); kjPart(sh, kjBlob(0.26, 1.2, 1, 1.2, 9), M.skin, 0, 0, 0); for (let k = 0; k < 3; k++) kjPart(sh, new THREE.ConeGeometry(0.06, 0.32, 5), M.bone, -0.05 + k * 0.08, 0.2, s * 0.08, s * (0.4 + k * 0.2), 0, -0.3);
      const up = kjGrp(sh, 0, -0.05, s * 0.05); kjPart(up, kjBlob(0.14, 1, 3.2, 1, 11), M.skin, 0, -0.38, 0); const fo = kjGrp(up, 0, -0.78, 0); kjPart(fo, kjBlob(0.12, 1, 3.4, 1, 13), M.dark, 0, -0.38, 0);
      const hd = kjGrp(fo, 0, -0.8, 0); kjPart(hd, kjBlob(0.16, 1.3, 0.8, 1.2, 15), M.skin, 0.04, 0, 0); for (let c = -1; c <= 1; c++) kjPart(hd, new THREE.ConeGeometry(0.045, 0.5, 5).rotateZ(Math.PI * 0.95), M.claw, 0.12, -0.22, c * 0.1, 0, 0, -0.35); J.arms.push({ sh, up, fo, s }); }
    const nk = kjGrp(tor, 0.32, 1.12, 0); J.neck = nk; const hd = kjGrp(nk, 0.18, 0.12, 0); J.head = hd;
    kjPart(hd, kjBlob(0.25, 1.15, 1, 0.95, 17), M.skin, 0.05, 0.08, 0); J.jaw = kjGrp(hd, 0.12, -0.06, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.3, 0.08, 0.3), M.dark, 0.08, -0.04, 0); for (let t = 0; t < 5; t++) kjPart(J.jaw, new THREE.ConeGeometry(0.02, 0.08, 4), M.bone, 0.18, 0.02, (t - 2) * 0.05);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.05, 6, 4), M.glow, 0.25, 0.15, s * 0.1); kjPart(hd, new THREE.SphereGeometry(0.11, 6, 4), M.aura, 0.25, 0.15, s * 0.1); }
    const cr = kjGrp(hd, 0.02, 0.32, 0); kjPart(cr, new THREE.CylinderGeometry(0.22, 0.2, 0.08, 10, 1, true), M.gold, 0, 0, 0); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; kjPart(cr, new THREE.ConeGeometry(0.04, 0.2, 4), M.gold, Math.cos(a) * 0.21, 0.12, Math.sin(a) * 0.21); }
    J.aura = kjPart(g, new THREE.CircleGeometry(1.3, 24).rotateX(-Math.PI / 2), M.aura, 0, 0.05, 0);
  } else if (f === 1) { // 恶狼: a gaunt dire wolf, ribs and spine showing, glowing eyes, a long snout
    const M = J.mats = kfMats('#4e4660', '#2a2436', '#ff5ad2');
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0.95, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.38, 2.2, 0.95, 0.95, 5), M.skin, 0, 0, 0); kjPart(tor, kjBlob(0.3, 1.1, 1.05, 1, 6), M.dark, 0.5, 0.05, 0);
    for (let i = 0; i < 7; i++) kjPart(tor, new THREE.ConeGeometry(0.045, 0.22 - Math.abs(i - 2) * 0.02, 4), M.bone, 0.55 - i * 0.18, 0.36, 0, 0, 0, 0.5);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) kjPart(tor, new THREE.BoxGeometry(0.05, 0.3, 0.03), M.bone, 0.25 - i * 0.12, -0.08, s * 0.32, s * 0.25, 0, 0);
    const nk = kjGrp(tor, 0.78, 0.18, 0); J.neck = nk; nk.rotation.z = 0.25; kjPart(nk, kjBlob(0.22, 1.5, 1, 1, 8), M.skin, 0.15, 0, 0);
    const hd = kjGrp(nk, 0.42, 0.05, 0); J.head = hd; kjPart(hd, kjBlob(0.2, 1.3, 0.9, 0.95, 9), M.skin, 0.05, 0.03, 0); kjPart(hd, new THREE.BoxGeometry(0.36, 0.13, 0.17), M.dark, 0.3, 0.0, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.ConeGeometry(0.07, 0.24, 4), M.dark, -0.04, 0.24, s * 0.1, s * 0.2, 0, -0.3); kjPart(hd, new THREE.SphereGeometry(0.035, 6, 4), M.glow, 0.17, 0.09, s * 0.09); kjPart(hd, new THREE.SphereGeometry(0.08, 6, 4), M.aura, 0.17, 0.09, s * 0.09); }
    J.jaw = kjGrp(hd, 0.12, -0.08, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.34, 0.06, 0.14), M.dark, 0.17, -0.02, 0); for (let t = 0; t < 4; t++) for (const s of [-1, 1]) kjPart(J.jaw, new THREE.ConeGeometry(0.014, 0.07, 4), M.bone, 0.06 + t * 0.08, 0.03, s * 0.05);
    for (const [sx, s] of [[0.62, -1], [0.62, 1], [-0.62, -1], [-0.62, 1]]) { const hip = kjGrp(tor, sx, -0.05, s * 0.24); kjPart(hip, kjBlob(0.11, 1, 2.6, 1, 11), M.skin, 0, -0.22, 0); const kn = kjGrp(hip, 0, -0.45, 0); kjPart(kn, kjBlob(0.07, 1, 3, 1, 13), M.dark, 0, -0.2, 0); const ft = kjGrp(kn, 0, -0.42, 0); kjPart(ft, new THREE.BoxGeometry(0.16, 0.06, 0.11), M.dark, 0.05, 0, 0); for (let c = -1; c <= 1; c++) kjPart(ft, new THREE.ConeGeometry(0.018, 0.08, 4).rotateZ(-Math.PI / 2), M.claw, 0.15, -0.01, c * 0.035); J.legs.push({ hip, kn, ft, s, front: sx > 0 }); }
    J.segs = kfTail(tor, -1.0, 0.15, 4, 0.12, 0.22, M, J);
    J.aura = kjPart(g, new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.05, 0);
  } else if (f === 2) { // 毒蛇: a long scaled serpent; the head rides up with a hood, fangs dripping green
    const M = J.mats = kfMats('#3f6a48', '#1f3a2a', '#9dff4a');
    const body = kjGrp(g, 0, 0, 0); J.body = body;
    for (let i = 0; i < 12; i++) { const s = kjGrp(body, -i * 0.3, 0.2, 0); const r = 0.2 * (1 - i / 14) + 0.04; kjPart(s, kjBlob(r, 1.5, 0.85, 1, 31 + i), i % 2 ? M.skin : M.dark, 0, 0, 0); if (i % 2 === 0) kjPart(s, new THREE.ConeGeometry(0.035, 0.12, 4), M.bone, 0, r * 0.8, 0); J.segs.push(s); }
    const nk = kjGrp(body, 0.25, 0.35, 0); J.neck = nk; kjPart(nk, kjBlob(0.17, 1, 1.8, 1, 51), M.skin, 0, 0.15, 0);
    const hood = kjGrp(nk, -0.02, 0.4, 0); kjPart(hood, new THREE.CircleGeometry(0.34, 12).scale(0.7, 1, 1).rotateY(Math.PI / 2), M.memb, -0.04, 0, 0); J.hood = hood;
    const hd = kjGrp(nk, 0.08, 0.5, 0); J.head = hd; kjPart(hd, kjBlob(0.17, 1.6, 0.75, 1.15, 53), M.dark, 0.12, 0, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.035, 6, 4), M.glow, 0.2, 0.07, s * 0.1); kjPart(hd, new THREE.SphereGeometry(0.08, 6, 4), M.aura, 0.2, 0.07, s * 0.1); }
    J.jaw = kjGrp(hd, 0.1, -0.06, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.28, 0.05, 0.2), M.skin, 0.12, -0.02, 0); for (const s of [-1, 1]) kjPart(hd, new THREE.ConeGeometry(0.025, 0.16, 4).rotateZ(Math.PI), M.bone, 0.3, -0.1, s * 0.06);
    J.aura = kjPart(g, new THREE.CircleGeometry(0.8, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.04, 0);
  } else if (f === 3) { // 毒蛙: a bloated toad: glowing pustules, bulging eyes, big hind legs, a long tongue
    const M = J.mats = kfMats('#5a7a3a', '#2c4220', '#c6ff3a');
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0.55, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.6, 1.3, 0.85, 1.25, 61), M.skin, 0, 0.1, 0); kjPart(tor, kjBlob(0.45, 1.1, 0.6, 1.1, 62), lam('#c8c08a'), 0.2, -0.12, 0);
    for (let i = 0; i < 9; i++) { const a = hash2(i, 7) * 6.28, b = 0.2 + hash2(i, 3) * 0.8; kjPart(tor, new THREE.IcosahedronGeometry(0.06 + hash2(i, 9) * 0.05, 0), M.glow, Math.cos(a) * 0.45 - 0.1, 0.35 + b * 0.25, Math.sin(a) * 0.55); }
    const hd = kjGrp(tor, 0.55, 0.25, 0); J.head = hd; kjPart(hd, kjBlob(0.38, 1.2, 0.55, 1.35, 63), M.skin, 0.1, 0, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.13, 8, 6), M.dark, 0.05, 0.22, s * 0.3); kjPart(hd, new THREE.SphereGeometry(0.075, 6, 4), M.glow, 0.13, 0.25, s * 0.32); kjPart(hd, new THREE.SphereGeometry(0.15, 6, 4), M.aura, 0.13, 0.25, s * 0.32); }
    J.jaw = kjGrp(hd, 0.05, -0.1, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.5, 0.08, 0.7), M.dark, 0.18, -0.03, 0);
    J.tongue = kjPart(hd, new THREE.CylinderGeometry(0.06, 0.08, 1, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), lam('#e0506a'), 0.3, -0.08, 0); J.tongue.visible = false;
    for (const s of [-1, 1]) { const hip = kjGrp(tor, -0.4, -0.1, s * 0.5); kjPart(hip, kjBlob(0.22, 1.6, 1, 1, 65), M.skin, 0.1, -0.1, 0); const kn = kjGrp(hip, 0.35, -0.2, s * 0.05); kjPart(kn, kjBlob(0.13, 1.8, 0.8, 1, 66), M.dark, -0.2, -0.1, 0); const ft = kjGrp(kn, -0.1, -0.22, 0); kjPart(ft, new THREE.BoxGeometry(0.4, 0.05, 0.28), M.dark, 0.15, 0, 0); J.legs.push({ hip, kn, ft, s, back: 1 }); }
    for (const s of [-1, 1]) { const sh = kjGrp(tor, 0.4, -0.05, s * 0.45); kjPart(sh, kjBlob(0.08, 1, 2.6, 1, 67), M.skin, 0, -0.2, 0); kjPart(sh, new THREE.BoxGeometry(0.2, 0.04, 0.2), M.dark, 0.06, -0.42, 0); J.legs.push({ hip: sh, s, front: 1 }); }
    J.aura = kjPart(g, new THREE.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.04, 0);
  } else { // 尸蝠: a huge bat: torn membrane wings, a skull face, glowing eyes, dangling clawed feet
    const M = J.mats = kfMats('#4a3a52', '#241a2a', '#ff6a5a');
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.34, 1.5, 1, 1, 71), M.skin, 0, 0, 0); kjPart(tor, kjBlob(0.24, 1, 1, 1, 72), M.dark, -0.1, -0.15, 0);
    const hd = kjGrp(tor, 0.48, 0.12, 0); J.head = hd; kjPart(hd, kjBlob(0.2, 1.1, 1, 1, 73), lam('#cfc4ae'), 0.05, 0, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.ConeGeometry(0.08, 0.34, 4), M.dark, -0.04, 0.26, s * 0.12, s * 0.25, 0, -0.15); kjPart(hd, new THREE.SphereGeometry(0.04, 6, 4), M.glow, 0.2, 0.05, s * 0.08); kjPart(hd, new THREE.SphereGeometry(0.09, 6, 4), M.aura, 0.2, 0.05, s * 0.08); }
    J.jaw = kjGrp(hd, 0.12, -0.1, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.16, 0.05, 0.14), M.dark, 0.05, 0, 0); for (const s of [-1, 1]) kjPart(J.jaw, new THREE.ConeGeometry(0.02, 0.09, 4), M.bone, 0.1, 0.05, s * 0.04);
    for (const s of [-1, 1]) { const w = kjGrp(tor, 0.1, 0.12, s * 0.25); const arm = kjGrp(w, 0, 0, 0); kjPart(arm, new THREE.CylinderGeometry(0.035, 0.03, 1, 5).rotateX(Math.PI / 2).translate(0, 0, s * 0.5), M.dark, 0, 0, 0);
      const tip = kjGrp(arm, 0, 0, s * 1.0); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.15, s * 1.0); sh.lineTo(-0.5, s * 1.7); sh.lineTo(-0.7, s * 1.25); sh.lineTo(-0.9, s * 0.9); sh.lineTo(-0.75, s * 0.4); sh.lineTo(-0.5, 0); sh.lineTo(0, 0);
      kjPart(arm, new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2), M.memb, 0, 0, 0); for (let k = 0; k < 3; k++) kjPart(tip, new THREE.CylinderGeometry(0.02, 0.012, 0.9, 4).rotateX(Math.PI / 2).translate(0, 0, s * 0.4), M.dark, -0.2 * k, 0, 0, 0, -0.5 * k * s, 0);
      J.wings.push({ w, s }); }
    for (const s of [-1, 1]) { const lg = kjGrp(tor, -0.2, -0.3, s * 0.12); kjPart(lg, new THREE.CylinderGeometry(0.03, 0.02, 0.45, 4).translate(0, -0.22, 0), M.dark, 0, 0, 0); for (let c = -1; c <= 1; c++) kjPart(lg, new THREE.ConeGeometry(0.018, 0.12, 4).rotateZ(Math.PI * 0.8), M.claw, 0.04, -0.47, c * 0.03); J.legs.push({ hip: lg, s }); }
    J.shadow = kjPart(g, new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.04, 0);
  }
  for (const k in J.mats) { const m = J.mats[k]; if (m.type === 'MeshLambertMaterial') m.userData.op = 1; }
  g.userData.J = J; g.visible = false; return g;
}
const KF_SCALE = [1.35, 1.25, 1.2, 1.25, 1.3];
function kfSetAlpha(J, a) { for (const k in J.mats) { const m = J.mats[k]; if (m.type !== 'MeshLambertMaterial') continue; const tr = a < 0.99; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; m.depthWrite = !tr; } }
// every frame, for the live king (drawZombies hands it over)
function drawKing(z, corpse, dt) {
  if (corpse) return; /* the king's body just goes (it comes back far away) */
  if (!KF.g) { KF.g = new THREE.Group(); SCN.add(KF.g); for (let f = 0; f < 5; f++) { const m = mkKingForm(f); KF.forms.push(m); KF.g.add(m); } }
  KF.seen = W.t; const O = W.obj || {}, f = clamp(O.kf | 0, 0, 4), mine = typeof zkMe === 'function' && zkMe();
  if (KF.cur !== f) { if (KF.cur >= 0) KF.puffT = W.t; KF.cur = f; KF.forms.forEach((m, i) => m.visible = i === f); }
  const g = KF.forms[f], J = g.userData.J, kp = W.p[W.kp] || {};
  if (z._f == null) { z._f = z.face || 0; z._px = z.x; z._py = z.y; z._spd = 0; z._ph = 0; }
  const sp = dt > 0 ? Math.min(14, Math.hypot(z.x - z._px, z.y - z._py) / dt) : 0; z._px = z.x; z._py = z.y; z._spd = lerp(z._spd, sp, Math.min(1, dt * 8)); z._f = angLerp(z._f, z.face || 0, Math.min(1, dt * 10)); z._ph += dt * (1.5 + z._spd * 1.4);
  const amp = clamp(z._spd / 3, 0, 1.4), ph = z._ph, t = W.t, atk = z.atk > 0 ? clamp(z.atk / 0.45, 0, 1) : 0, swing = Math.sin((1 - atk) * Math.PI), chg = !!kp.kChg;
  KF.g.visible = true; KF.g.position.set(z.x, z.z, z.y); KF.g.rotation.set(0, -z._f, 0);
  const cl = (z.ck || z.ckF) ? (mine ? 0.35 : 0.12) : 1; kfSetAlpha(J, cl); /* cloaked: faint on your own screen, a shimmer on theirs (beyond 5 cells it isn't drawn at all — vsReveal / zSeen) */
  const s0 = KF_SCALE[f] * (W.t - KF.puffT < 0.25 ? 0.6 + (W.t - KF.puffT) * 1.6 : 1) * (z.hitT > 0 ? 1.04 : 1); g.scale.setScalar(s0);
  if (J.aura) { J.aura.material.opacity = (O.shd > W.t ? 0.6 : 0.22 + 0.1 * Math.sin(t * 4)) * cl; J.aura.scale.setScalar(O.shd > W.t ? 1.5 + 0.1 * Math.sin(t * 9) : 1); }
  if (f === 0) {
    J.legs.forEach((L, n) => { const o = n * Math.PI, a = Math.sin(ph + o) * 0.45 * amp; L.hip.rotation.z = a; L.kn.rotation.z = -(0.15 + Math.max(0, Math.cos(ph + o)) * 0.6 * amp); L.ft.rotation.z = -a * 0.4; });
    J.body.position.y = Math.abs(Math.sin(ph)) * 0.05 * amp; J.tor.rotation.z = -0.35 - atk * 0.25 + (chg ? -0.3 : 0);
    J.arms.forEach((A, n) => { const side = n ? 1 : -1, sw = n === ((Math.floor(t * 1.6) % 2)) ? swing : swing * 0.4; A.up.rotation.z = -0.3 + Math.sin(ph + n * Math.PI) * 0.35 * amp - sw * 1.9; A.up.rotation.x = side * (0.25 + sw * 0.5); A.fo.rotation.z = -0.5 - sw * 0.6; });
    J.jaw.rotation.z = -(0.08 + atk * 0.4 + (O.shd > W.t ? 0.45 : 0)); J.neck.rotation.z = Math.sin(t * 1.3) * 0.05 + atk * 0.2; J.cape.rotation.z = 0.15 + amp * 0.25 + Math.sin(t * 2.4) * 0.04;
  } else if (f === 1) {
    const gal = ph * 1.2; J.legs.forEach(L => { const o = L.front ? 0 : Math.PI * 0.6, a = Math.sin(gal + o + (L.s > 0 ? 0.3 : 0)) * 0.7 * amp; L.hip.rotation.z = a; L.kn.rotation.z = -(0.25 + Math.max(0, Math.cos(gal + o)) * 0.7 * amp) * (L.front ? -1 : 1); });
    J.body.position.y = Math.abs(Math.sin(gal)) * 0.12 * amp + (chg ? 0.05 : 0); J.tor.rotation.z = Math.sin(gal) * 0.08 * amp + (chg ? -0.08 : 0);
    J.neck.rotation.z = 0.25 - atk * 0.3 + (chg ? -0.25 : 0); J.jaw.rotation.z = -(atk * 0.7 + (chg ? 0.35 : 0)); J.segs.forEach((s, i) => { s.rotation.y = Math.sin(t * 8 - i) * 0.2 * (0.3 + amp); s.rotation.z = 0.25 - i * 0.05; });
  } else if (f === 2) {
    J.segs.forEach((s, i) => { s.position.z = Math.sin(ph * 1.6 - i * 0.75) * 0.22 * (0.4 + amp); s.position.y = 0.2; }); J.neck.position.z = J.segs[0].position.z;
    J.neck.rotation.z = -atk * 0.9 + Math.sin(t * 2) * 0.05; J.hood.scale.setScalar(1 + atk * 0.5); J.jaw.rotation.z = -atk * 0.9; J.head.rotation.z = atk * 0.5;
  } else if (f === 3) {
    const hop = amp > 0.15 ? Math.abs(Math.sin(ph * 0.9)) : 0; J.body.position.y = hop * 0.45; J.legs.forEach(L => { if (L.back) { L.hip.rotation.z = -0.5 + hop * 0.9; L.kn.rotation.z = 0.9 - hop * 1.2; } else L.hip.rotation.z = 0.2 - hop * 0.4; });
    J.tor.scale.set(1, 1 + Math.sin(t * 3) * 0.05, 1); J.jaw.rotation.z = -atk * 0.6; J.tongue.visible = atk > 0.05; J.tongue.scale.set(Math.max(0.01, swing * 6), 1, 1);
  } else {
    const fl = Math.sin(t * (amp > 0.2 ? 11 : 7)); J.wings.forEach(W2 => { W2.w.rotation.x = W2.s * (0.15 + fl * 0.7); }); J.body.position.y = Math.sin(t * 7) * 0.08; J.tor.rotation.z = -amp * 0.2 - atk * 0.6; J.jaw.rotation.z = -atk * 0.6;
    J.legs.forEach(L => { L.hip.rotation.z = 0.3 + atk * 0.8; });
    if (J.shadow) { J.shadow.position.y = -(z.z - surfZ(z.x, z.y, z.L)) / s0 + 0.04; J.shadow.material.opacity = 0.3 * cl; }
  }
}
function kingSweep() { if (KF.g && W && !(W.t - (KF.seen || -99) < 0.15)) KF.g.visible = false; }
