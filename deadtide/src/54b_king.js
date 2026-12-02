/* ================= (round 72) the 尸王's five forms: 尸王 / 恶狼 / 毒蛇 / 毒蛙 / 尸蝠 =================
   One king per match, so each form is a plain THREE.Group built once (like the kaiju) and only the current one is shown.
   Model frame: facing +x, y up, z to the side. Inputs: W.obj.kf (the form), z.atk (an attack swing), z._spd (from movement),
   the charge / burrow / cloak flags. */
const KF = { g: null, forms: [], cur: -1, puffT: -9 };
/* (round 73) the models follow Chinese mythic beasts: 尸王 = 饕餮 (bronze taotie mask, ox horns, tusks), 恶狼 = 天狗 (fire mane and tail, cloud-treading paws),
   毒蛇 = 相柳 (three horned, whiskered heads on one serpent body), 毒蛙 = 金蟾 (three legs, a coin in its mouth, the Big Dipper glowing on its back),
   尸蝠 = 鬼车 (three-headed ghost bird: bat wings fringed with ghost fire, long tail plumes). */
function kfMats(skin, dark, glowC, o) {
  o = o || {}; const m = (c, x) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, x || {}));
  const add = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  return { skin: m(skin), dark: m(dark), bone: m(o.bone || '#e2d6bc'), claw: m('#1c1619'), gold: m(o.gold || '#c89a3a', { emissive: o.goldE || '#3a2400' }), patina: m('#4f8a74', { emissive: '#0e2018' }),
    belly: m(o.belly || '#8a7a6a'), mark: m(glowC, { emissive: glowC, emissiveIntensity: 0.55 }), cloud: m('#ece6f4', { emissive: '#3a3448' }),
    glow: new THREE.MeshBasicMaterial({ color: glowC }), aura: add(glowC, 0.35), fire: add(glowC, 0.7), core: add(o.core || '#fff2c0', 0.55), memb: m(o.memb || dark, { side: THREE.DoubleSide }) };
}
/* a tapered tube along a curve: horns, necks, whiskers, tail plumes */
function kfTube(pts, r0, r1, seg, rad) {
  seg = seg || 10; rad = rad || 6; const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(c, seg, 1, rad, false), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const ctr = c.getPointAt(i / seg), r = lerp(r0, r1, i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(P, k).sub(ctr).multiplyScalar(r).add(ctr); P.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
/* a flickering flame tongue (outer glow + hot core), base at the anchor; rz tilts it back */
function kfFl(J, par, r, h, M, x, y, z, rz, rx) {
  const q = kjGrp(par, x, y, z); q.rotation.set(rx || 0, 0, rz || 0);
  kjPart(q, new THREE.ConeGeometry(r, h, 5).translate(0, h / 2, 0), M.fire, 0, 0, 0); kjPart(q, new THREE.ConeGeometry(r * 0.5, h * 0.6, 4).translate(0, h * 0.3, 0), M.core, 0, 0, 0);
  q.userData.ph = J.flames.length * 1.93; J.flames.push(q); return q;
}
/* a 祥云 cloud curl: a big open spiral with a small one inside (lies in the x-y plane; turn it with ry) */
function kfCurl(par, r, mat, x, y, z, rx, ry, rz) {
  const q = kjGrp(par, x, y, z); q.rotation.set(rx || 0, ry || 0, rz || 0);
  kjPart(q, new THREE.TorusGeometry(r, r * 0.2, 4, 12, Math.PI * 1.5), mat, 0, 0, 0); kjPart(q, new THREE.TorusGeometry(r * 0.48, r * 0.16, 4, 9, Math.PI * 1.3), mat, r * 0.12, -r * 0.1, 0, 0, 0, 1.2); return q;
}
/* the taotie mask in bronze (faces +x): bulging eyes ringed by spirals, a nose ridge, horn curls, fangs */
function kfMask(par, s, M, x, y, z) {
  const q = kjGrp(par, x, y, z); q.scale.setScalar(s);
  kjPart(q, new THREE.CylinderGeometry(0.42, 0.38, 0.07, 8).rotateZ(Math.PI / 2), M.gold, 0, 0, 0); kjPart(q, new THREE.TorusGeometry(0.4, 0.035, 4, 16).rotateY(Math.PI / 2), M.patina, 0.03, 0, 0);
  for (const s2 of [-1, 1]) { kjPart(q, new THREE.SphereGeometry(0.075, 8, 6), M.dark, 0.05, 0.08, s2 * 0.15); kjPart(q, new THREE.SphereGeometry(0.035, 6, 4), M.glow, 0.11, 0.08, s2 * 0.15);
    kfCurl(q, 0.11, M.patina, 0.05, 0.08, s2 * 0.15, 0, Math.PI / 2, s2 > 0 ? 0 : Math.PI); kfCurl(q, 0.09, M.gold, 0.06, 0.25, s2 * 0.22, 0, Math.PI / 2, s2 > 0 ? 2.2 : 0.9);
    kjPart(q, new THREE.ConeGeometry(0.03, 0.12, 4).rotateZ(Math.PI), M.bone, 0.06, -0.25, s2 * 0.09); }
  kjPart(q, new THREE.BoxGeometry(0.05, 0.26, 0.06), M.gold, 0.05, -0.03, 0); kjPart(q, new THREE.BoxGeometry(0.05, 0.04, 0.3), M.patina, 0.05, -0.17, 0);
  return q;
}
const kfTail = (par, x, y, n, r0, len, M, J) => { let p = par, px = x, py = y; const segs = []; for (let i = 0; i < n; i++) { const s = kjGrp(p, px, py, 0); kjPart(s, kjBlob(r0 * (1 - i / (n + 1)), 1.7, 1, 1, 21 + i), i % 2 ? M.skin : M.dark, -len * 0.5, 0, 0); segs.push(s); p = s; px = -len; py = 0; } return segs; };
function mkKingForm(f) {
  const g = new THREE.Group(), J = { f, legs: [], segs: [], wings: [], heads: [], flames: [], plumes: [], mats: null };
  if (f === 0) { // 尸王 as 饕餮: a hunched, horned beast-lord in bronze, the taotie mask on its chest, flame mane down its back
    const M = J.mats = kfMats('#6a4a80', '#33224a', '#d27aff', { core: '#ffe0ff' });
    const body = kjGrp(g, 0, 0, 0); J.body = body;
    for (const s of [-1, 1]) { /* digitigrade beast legs: thigh forward, shin back, a clawed foot with a bronze anklet */
      const hip = kjGrp(body, -0.1, 1.32, s * 0.38); kjPart(hip, kjBlob(0.24, 1.1, 2.2, 1.1, 3), M.skin, 0.08, -0.28, 0);
      const kn = kjGrp(hip, 0.16, -0.62, 0); kjPart(kn, kjBlob(0.15, 1, 2.6, 1, 5), M.dark, -0.1, -0.28, 0);
      const ft = kjGrp(kn, -0.2, -0.58, 0); kjPart(ft, new THREE.TorusGeometry(0.13, 0.04, 4, 10).rotateX(Math.PI / 2), M.gold, 0, 0.06, 0); kfCurl(ft, 0.1, M.patina, 0, 0.1, s * 0.15, 0, 0, 0);
      kjPart(ft, kjBlob(0.13, 2.4, 0.7, 1.3, 6), M.dark, 0.2, -0.02, 0); for (let c = -1; c <= 1; c++) kjPart(ft, new THREE.ConeGeometry(0.05, 0.26, 4).rotateZ(-Math.PI / 2 - 0.25), M.claw, 0.5, -0.04, c * 0.1);
      kjPart(ft, new THREE.ConeGeometry(0.04, 0.2, 4).rotateZ(Math.PI / 2 + 0.3), M.claw, -0.16, 0, 0); J.legs.push({ hip, kn, ft, s }); }
    const tor = kjGrp(body, 0, 1.35, 0); J.tor = tor; tor.rotation.z = -0.3;
    kjPart(tor, kjBlob(0.6, 1.0, 1.3, 1.35, 7), M.skin, 0, 0.55, 0); kjPart(tor, kjBlob(0.44, 0.85, 0.8, 1.15, 8), M.dark, 0.1, 0.02, 0);
    kfMask(tor, 1.05, M, 0.5, 0.62, 0); /* the bronze taotie on its chest */
    kjPart(tor, new THREE.TorusGeometry(0.62, 0.06, 4, 16).rotateX(Math.PI / 2).scale(0.85, 1, 1.1), M.gold, 0, 0.12, 0); /* bronze girdle */
    for (let i = 0; i < 5; i++) kjPart(tor, new THREE.BoxGeometry(0.08, 0.5 - i * 0.04, 0.16), i % 2 ? M.gold : M.patina, 0.42 - i * 0.02, -0.25, (i - 2) * 0.2, (i - 2) * 0.15, 0, 0); /* tassets */
    J.mane = kjGrp(tor, -0.42, 0.95, 0); for (let i = 0; i < 7; i++) { kjPart(J.mane, new THREE.ConeGeometry(0.08, 0.42 - i * 0.03, 5), M.dark, -0.02 + i * 0.03, 0.15 - i * 0.2, 0, 0, 0, 1.0 + i * 0.07); for (const s of [-1, 1]) if (i < 6) kfFl(J, J.mane, 0.07, 0.5 - i * 0.04, M, -0.04, 0.12 - i * 0.2, s * 0.16, 1.1 + i * 0.06, s * 0.35); }
    J.arms = []; for (const s of [-1, 1]) { const sh = kjGrp(tor, 0.15, 1.0, s * 0.66);
      kjPart(sh, new THREE.SphereGeometry(0.3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.9, 1.1), M.gold, 0, 0.04, 0); kfCurl(sh, 0.16, M.patina, 0.02, 0.14, s * 0.26, Math.PI / 2 * 0, 0, 0);
      for (let k = 0; k < 3; k++) kjPart(sh, new THREE.ConeGeometry(0.06, 0.36 - k * 0.06, 5), M.bone, -0.1 + k * 0.1, 0.24, s * 0.1, s * (0.5 + k * 0.15), 0, 0.4);
      const up = kjGrp(sh, 0, -0.08, s * 0.05); kjPart(up, kjBlob(0.17, 1, 2.8, 1, 11), M.skin, 0, -0.36, 0); const fo = kjGrp(up, 0, -0.76, 0); kjPart(fo, kjBlob(0.14, 1, 3, 1, 13), M.dark, 0, -0.36, 0);
      kjPart(fo, new THREE.CylinderGeometry(0.16, 0.18, 0.28, 8), M.gold, 0, -0.5, 0); kjPart(fo, new THREE.TorusGeometry(0.17, 0.03, 4, 10).rotateX(Math.PI / 2), M.patina, 0, -0.38, 0);
      const hd = kjGrp(fo, 0, -0.8, 0); kjPart(hd, kjBlob(0.15, 1.3, 0.85, 1.2, 15), M.skin, 0.04, 0, 0);
      for (let c = 0; c < 3; c++) kjPart(hd, kfTube([[0, 0, 0], [0.06, -0.22, 0], [0.22, -0.4, 0], [0.4, -0.44, 0]], 0.05, 0.006, 8, 5), M.claw, 0.1, -0.06, (c - 1) * 0.1, (c - 1) * 0.35, 0, 0); kjPart(hd, kfTube([[0, 0, 0], [-0.05, -0.15, 0], [0.05, -0.3, 0]], 0.04, 0.006, 5, 4), M.claw, 0.02, -0.04, -s * 0.12, 0, 0, 0); J.arms.push({ sh, up, fo, hd, s }); }
    const nk = kjGrp(tor, 0.36, 1.12, 0); J.neck = nk; kjPart(nk, kjBlob(0.26, 1.2, 1, 1.2, 16), M.skin, 0.08, 0.02, 0);
    const hd = kjGrp(nk, 0.22, 0.14, 0); J.head = hd;
    kjPart(hd, kjBlob(0.3, 1.15, 0.9, 1.15, 17), M.skin, 0.02, 0.08, 0); kjPart(hd, new THREE.BoxGeometry(0.3, 0.2, 0.42), M.dark, 0.22, -0.02, 0); /* skull and broad muzzle */
    kjPart(hd, new THREE.BoxGeometry(0.16, 0.08, 0.56), M.gold, 0.2, 0.2, 0, 0, 0, -0.2); /* bronze brow */
    for (const s of [-1, 1]) { kjPart(hd, new THREE.TorusGeometry(0.075, 0.025, 4, 10).rotateY(Math.PI / 2), M.gold, 0.3, 0.12, s * 0.15); kjPart(hd, new THREE.SphereGeometry(0.06, 6, 4), M.glow, 0.3, 0.12, s * 0.15); kjPart(hd, new THREE.SphereGeometry(0.13, 6, 4), M.aura, 0.32, 0.12, s * 0.15);
      kjPart(hd, kfTube([[0, 0.22, s * 0.18], [-0.05, 0.36, s * 0.48], [0.08, 0.62, s * 0.72], [0.34, 0.82, s * 0.7], [0.5, 0.86, s * 0.56]], 0.09, 0.012, 12, 6), M.bone, 0, 0, 0); /* great ox horns */
      kjPart(hd, kfTube([[-0.1, 0.12, s * 0.22], [-0.3, 0.2, s * 0.38], [-0.46, 0.1, s * 0.4]], 0.05, 0.01, 6, 5), M.bone, 0, 0, 0);
      kfCurl(hd, 0.1, M.patina, 0.08, -0.02, s * 0.3, 0, 0, 0); }
    J.jaw = kjGrp(hd, 0.12, -0.12, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.4, 0.1, 0.44), M.dark, 0.12, -0.04, 0);
    for (const s of [-1, 1]) kjPart(J.jaw, new THREE.ConeGeometry(0.045, 0.24, 5).rotateZ(-0.25), M.bone, 0.28, 0.1, s * 0.18); /* tusks */
    for (let t = 0; t < 5; t++) kjPart(J.jaw, new THREE.ConeGeometry(0.022, 0.08, 4), M.bone, 0.3, 0.03, (t - 2) * 0.06); for (let t = 0; t < 6; t++) kjPart(hd, new THREE.ConeGeometry(0.022, 0.09, 4).rotateZ(Math.PI), M.bone, 0.36, -0.13, (t - 2.5) * 0.06);
    const cr = kjGrp(hd, -0.02, 0.36, 0); kjPart(cr, new THREE.CylinderGeometry(0.2, 0.22, 0.1, 8, 1, true), M.gold, 0, 0, 0); for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.45; kjPart(cr, new THREE.ConeGeometry(0.04, 0.2 + (k === 2 ? 0.1 : 0), 4), M.gold, Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2); }
    kjPart(cr, new THREE.OctahedronGeometry(0.06), M.glow, 0.2, 0.08, 0); kfFl(J, cr, 0.05, 0.3, M, 0.17, 0.1, 0, 0.2);
    J.tail = kjGrp(body, -0.45, 1.25, 0); kjPart(J.tail, kfTube([[0, 0, 0], [-0.4, -0.2, 0], [-0.8, -0.35, 0], [-1.15, -0.25, 0]], 0.14, 0.03, 10, 6), M.dark, 0, 0, 0); kfFl(J, J.tail, 0.08, 0.4, M, -1.12, -0.26, 0, 1.3);
    J.aura = kjPart(g, new THREE.CircleGeometry(1.3, 24).rotateX(-Math.PI / 2), M.aura, 0, 0.05, 0);
  } else if (f === 1) { // 恶狼 as 天狗: a lean fire hound, a mane and a tail of flame, red fire markings, cloud curls at its paws
    const M = J.mats = kfMats('#5a4652', '#2e2228', '#ff5a24', { core: '#ffd070' });
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0.95, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.4, 1.35, 1.15, 1.0, 5), M.skin, 0.42, 0.04, 0); kjPart(tor, kjBlob(0.3, 1.7, 0.85, 0.9, 6), M.dark, -0.28, 0.06, 0); kjPart(tor, kjBlob(0.31, 1.1, 1.05, 1.05, 4), M.skin, -0.66, 0.04, 0);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) kjPart(tor, new THREE.BoxGeometry(0.07, 0.36, 0.03), M.mark, 0.25 - i * 0.28, 0.02, s * 0.36, s * 0.15, 0, 0.5); /* fire markings */
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; kfFl(J, tor, 0.09, 0.55 - Math.abs(a) * 0.08, M, 0.58 - Math.abs(a) * 0.05, 0.3 + Math.cos(a) * 0.1, Math.sin(a) * 0.32, 1.15, a * 0.6); } /* flaming mane */
    for (let i = 0; i < 5; i++) kfFl(J, tor, 0.05, 0.26, M, 0.05 - i * 0.2, 0.34, 0, 1.25); /* flame ridge down the back */
    const nk = kjGrp(tor, 0.78, 0.2, 0); J.neck = nk; nk.rotation.z = 0.25; kjPart(nk, kjBlob(0.22, 1.5, 1, 1, 8), M.skin, 0.15, 0, 0);
    const hd = kjGrp(nk, 0.42, 0.05, 0); hd.scale.setScalar(1.2); J.head = hd; kjPart(hd, kjBlob(0.2, 1.25, 0.95, 1.0, 9), M.skin, 0.03, 0.04, 0);
    kjPart(hd, new THREE.CylinderGeometry(0.06, 0.12, 0.36, 6).rotateZ(-Math.PI / 2), M.dark, 0.32, 0.0, 0); kjPart(hd, new THREE.SphereGeometry(0.05, 6, 4), M.claw, 0.5, 0.01, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.ConeGeometry(0.07, 0.3, 4), M.dark, -0.04, 0.28, s * 0.11, s * 0.2, 0, 0.3); kjPart(hd, new THREE.ConeGeometry(0.035, 0.16, 4), M.mark, -0.02, 0.27, s * 0.11, s * 0.2, 0, 0.3);
      kjPart(hd, kfTube([[0.02, 0.14, s * 0.08], [-0.15, 0.26, s * 0.14], [-0.34, 0.24, s * 0.16]], 0.035, 0.008, 6, 5), M.bone, 0, 0, 0); /* small swept horns */
      kjPart(hd, new THREE.SphereGeometry(0.035, 6, 4), M.glow, 0.17, 0.1, s * 0.09); kjPart(hd, new THREE.SphereGeometry(0.08, 6, 4), M.aura, 0.17, 0.1, s * 0.09);
      kjPart(hd, new THREE.BoxGeometry(0.16, 0.02, 0.02), M.mark, 0.12, 0.13, s * 0.1, 0, s * 0.2, 0.25); }
    J.jaw = kjGrp(hd, 0.14, -0.08, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.32, 0.06, 0.13), M.dark, 0.16, -0.02, 0); for (let t = 0; t < 4; t++) for (const s of [-1, 1]) kjPart(J.jaw, new THREE.ConeGeometry(0.014, 0.07, 4), M.bone, 0.05 + t * 0.08, 0.03, s * 0.05);
    for (const s of [-1, 1]) kjPart(hd, new THREE.ConeGeometry(0.02, 0.12, 4).rotateZ(Math.PI), M.bone, 0.38, -0.07, s * 0.05);
    for (const [sx, s] of [[0.55, -1], [0.55, 1], [-0.66, -1], [-0.66, 1]]) { const hip = kjGrp(tor, sx, -0.05, s * 0.24); kjPart(hip, kjBlob(0.12, 1, 2.5, 1, 11), M.skin, 0, -0.22, 0); const kn = kjGrp(hip, 0, -0.45, 0); kjPart(kn, kjBlob(0.07, 1, 3, 1, 13), M.dark, 0, -0.2, 0);
      const ft = kjGrp(kn, 0, -0.42, 0); kjPart(ft, new THREE.BoxGeometry(0.17, 0.07, 0.12), M.dark, 0.05, 0, 0); for (let c = -1; c <= 1; c++) kjPart(ft, new THREE.ConeGeometry(0.018, 0.08, 4).rotateZ(-Math.PI / 2), M.claw, 0.15, -0.01, c * 0.035);
      kfCurl(ft, 0.1, M.cloud, -0.04, 0.06, s * 0.08, 0, 0, Math.PI * 0.6); kjPart(ft, new THREE.IcosahedronGeometry(0.09, 0).scale(1.4, 0.5, 1), M.cloud, -0.08, -0.03, 0); J.legs.push({ hip, kn, ft, s, front: sx > 0 }); }
    J.segs = kfTail(tor, -0.95, 0.15, 5, 0.12, 0.22, M, J); J.segs.forEach((s, i) => kfFl(J, s, 0.07 + i * 0.012, 0.28 + i * 0.05, M, -0.12, 0.04, 0, 1.3));
    J.aura = kjPart(g, new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.05, 0);
  } else if (f === 2) { // 毒蛇 as 相柳: a long scaled serpent with three horned, whiskered heads, a fin ridge, poison dripping from the fangs
    const M = J.mats = kfMats('#3a6e44', '#1c3a26', '#9dff4a', { belly: '#b8c07a', bone: '#cfe0a0', core: '#eaffc0' });
    const body = kjGrp(g, 0, 0, 0); J.body = body;
    for (let i = 0; i < 13; i++) { const s = kjGrp(body, -i * 0.29, 0.2, 0); const r = 0.21 * (1 - i / 15) + 0.04; kjPart(s, kjBlob(r, 1.5, 0.85, 1, 31 + i), i % 2 ? M.skin : M.dark, 0, 0, 0); kjPart(s, kjBlob(r * 0.8, 1.6, 0.5, 1.05, 41 + i), M.belly, 0, -r * 0.4, 0);
      kjPart(s, new THREE.ConeGeometry(0.04, 0.12 + r * 0.5, 4), M.bone, 0, r * 0.75, 0, 0, 0, 0.6); if (i % 3 === 1) for (const z2 of [-1, 1]) kjPart(s, new THREE.SphereGeometry(0.035, 5, 4), M.glow, 0, r * 0.35, z2 * r * 0.8);
      if (i === 12) kjPart(s, new THREE.ConeGeometry(0.05, 0.3, 5).rotateZ(Math.PI / 2), M.bone, -0.2, 0, 0); J.segs.push(s); }
    const base = kjGrp(body, 0.12, 0.28, 0); J.base = base;
    for (const k of [0, -1, 1]) { const L = k ? 0.62 : 0.8, sc = k ? 1.0 : 1.2; const ng = kjGrp(base, 0, 0, k * 0.12); ng.rotation.x = k * 0.85; ng.rotation.z = k ? 0.2 : -0.05;
      kjPart(ng, kfTube([[0, 0, 0], [0.12, L * 0.5, 0], [0.06, L * 0.85, 0], [0.2, L, 0]], 0.15 * sc, 0.1 * sc, 10, 7), k % 2 ? M.dark : M.skin, 0, 0, 0);
      for (let q = 0; q < 3; q++) kjPart(ng, new THREE.ConeGeometry(0.03, 0.1, 4), M.bone, -0.06 + q * 0.04, 0.15 + q * L * 0.25, 0, 0, 0, 0.7);
      const hd = kjGrp(ng, 0.22, L, 0); hd.scale.setScalar(sc); kjPart(hd, kjBlob(0.16, 1.75, 0.75, 1.1, 53 + k), M.dark, 0.12, 0, 0); kjPart(hd, new THREE.BoxGeometry(0.2, 0.05, 0.16), M.skin, 0.18, 0.06, 0);
      for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.035, 6, 4), M.glow, 0.2, 0.07, s * 0.1); kjPart(hd, new THREE.SphereGeometry(0.08, 6, 4), M.aura, 0.2, 0.07, s * 0.1);
        kjPart(hd, kfTube([[0.04, 0.08, s * 0.07], [-0.12, 0.17, s * 0.12], [-0.3, 0.16, s * 0.14]], 0.035, 0.006, 6, 5), M.bone, 0, 0, 0); /* horns */
        kjPart(hd, kfTube([[0.3, -0.02, s * 0.06], [0.36, -0.08, s * 0.16], [0.26, -0.22, s * 0.24], [0.12, -0.3, s * 0.22]], 0.014, 0.004, 8, 4), M.mark, 0, 0, 0); /* whiskers */
        kjPart(hd, new THREE.ConeGeometry(0.022, 0.15, 4).rotateZ(Math.PI), M.bone, 0.32, -0.1, s * 0.055); kjPart(hd, new THREE.SphereGeometry(0.022, 5, 4), M.glow, 0.32, -0.2, s * 0.055); }
      const jaw = kjGrp(hd, 0.1, -0.06, 0); kjPart(jaw, new THREE.BoxGeometry(0.28, 0.05, 0.19), M.belly, 0.12, -0.02, 0);
      for (let q = 0; q < 3; q++) kjPart(hd, new THREE.ConeGeometry(0.025, 0.14 - q * 0.03, 4), M.skin, -0.02 - q * 0.07, 0.11 - q * 0.01, 0, 0, 0, 0.9); /* crest fin */
      J.heads.push({ ng, hd, jaw, k, rx: ng.rotation.x, rz: ng.rotation.z }); }
    J.neck = J.heads[0].ng; J.head = J.heads[0].hd; J.jaw = J.heads[0].jaw;
    J.aura = kjPart(g, new THREE.CircleGeometry(0.8, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.04, 0);
  } else if (f === 3) { // 毒蛙 as 金蟾: a squat golden toad on three legs, a bronze coin in its mouth, the Big Dipper glowing on its back
    const M = J.mats = kfMats('#b08a2e', '#5c4416', '#c6ff3a', { belly: '#e4d6a0', gold: '#d8b048', goldE: '#4a3000' });
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0.55, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.62, 1.25, 0.8, 1.3, 61), M.skin, 0, 0.1, 0); kjPart(tor, kjBlob(0.48, 1.1, 0.58, 1.12, 62), M.belly, 0.2, -0.12, 0);
    for (let i = 0; i < 14; i++) { const a = hash2(i, 7) * 6.28, b = 0.3 + hash2(i, 3) * 0.6; kjPart(tor, new THREE.IcosahedronGeometry(0.04 + hash2(i, 9) * 0.04, 0), M.dark, Math.cos(a) * 0.6 * b - 0.05, 0.38 + (1 - b) * 0.12, Math.sin(a) * 0.7 * b); }
    const dip = [[0.32, -0.22], [0.3, 0.08], [0.06, 0.12], [0.06, -0.2], [-0.18, 0.22], [-0.4, 0.32], [-0.58, 0.24]]; /* 北斗七星 */
    dip.forEach(([x, zz], i) => { const y = 0.1 + 0.62 * 0.8 * Math.sqrt(Math.max(0.05, 1 - (x / 0.78) ** 2 - (zz / 0.8) ** 2)); kjPart(tor, new THREE.IcosahedronGeometry(0.07, 0), M.glow, x, y, zz); kjPart(tor, new THREE.SphereGeometry(0.13, 6, 4), M.aura, x, y + 0.02, zz); });
    for (let i = 0; i < dip.length - 1; i++) { const [x0, z0] = dip[i], [x1, z1] = dip[i + 1], y0 = 0.1 + 0.5 * Math.sqrt(Math.max(0.05, 1 - (x0 / 0.78) ** 2 - (z0 / 0.8) ** 2)), y1 = 0.1 + 0.5 * Math.sqrt(Math.max(0.05, 1 - (x1 / 0.78) ** 2 - (z1 / 0.8) ** 2));
      kjPart(tor, kfTube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2], [x1, y1, z1]], 0.012, 0.012, 3, 4), M.mark, 0, 0, 0); }
    const hd = kjGrp(tor, 0.55, 0.25, 0); J.head = hd; kjPart(hd, kjBlob(0.4, 1.15, 0.55, 1.35, 63), M.skin, 0.1, 0, 0);
    for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.14, 8, 6), M.gold, 0.05, 0.22, s * 0.3); kjPart(hd, new THREE.TorusGeometry(0.11, 0.03, 4, 10).rotateY(Math.PI / 2 - s * 0.4), M.dark, 0.13, 0.25, s * 0.32);
      kjPart(hd, new THREE.SphereGeometry(0.075, 6, 4), M.glow, 0.15, 0.25, s * 0.32); kjPart(hd, new THREE.SphereGeometry(0.15, 6, 4), M.aura, 0.15, 0.25, s * 0.32);
      kfCurl(hd, 0.12, M.gold, 0.12, -0.02, s * 0.5, 0, 0, s > 0 ? 0.3 : 0.3); }
    for (let k = -1; k <= 1; k++) kjPart(hd, new THREE.ConeGeometry(0.05, 0.14 + (k ? 0 : 0.06), 5), M.gold, -0.02, 0.25, k * 0.12); /* little crown ridge */
    J.jaw = kjGrp(hd, 0.05, -0.1, 0); kjPart(J.jaw, new THREE.BoxGeometry(0.5, 0.08, 0.7), M.dark, 0.18, -0.03, 0);
    const coin = kjGrp(J.jaw, 0.44, 0.04, 0); J.coin = coin; kjPart(coin, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14).rotateZ(Math.PI / 2), M.gold, 0, 0, 0); kjPart(coin, new THREE.TorusGeometry(0.16, 0.018, 4, 14).rotateY(Math.PI / 2), M.patina, 0.02, 0, 0);
    kjPart(coin, new THREE.BoxGeometry(0.06, 0.07, 0.07), M.claw, 0, 0, 0); for (const [yy, zz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) kjPart(coin, new THREE.BoxGeometry(0.05, 0.03, 0.03), M.patina, 0.02, yy, zz);
    J.tongue = kjPart(hd, new THREE.CylinderGeometry(0.06, 0.08, 1, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), lam('#e0506a'), 0.3, -0.08, 0); J.tongue.visible = false;
    { const hip = kjGrp(tor, -0.55, -0.05, 0); kjPart(hip, kjBlob(0.26, 1.6, 1, 1.1, 65), M.skin, 0.05, -0.1, 0); const kn = kjGrp(hip, 0.25, -0.2, 0); kjPart(kn, kjBlob(0.15, 1.8, 0.8, 1, 66), M.dark, -0.2, -0.1, 0);
      const ft = kjGrp(kn, -0.12, -0.24, 0); for (let c = -1; c <= 1; c++) kjPart(ft, new THREE.BoxGeometry(0.32, 0.04, 0.08), M.dark, -0.12, 0, c * 0.11, 0, c * 0.4, 0); J.legs.push({ hip, kn, ft, s: 0, back: 1 }); } /* the single hind leg */
    for (const s of [-1, 1]) { const sh = kjGrp(tor, 0.4, -0.05, s * 0.45); kjPart(sh, kjBlob(0.09, 1, 2.6, 1, 67), M.skin, 0, -0.2, 0); kjPart(sh, new THREE.TorusGeometry(0.08, 0.02, 4, 8).rotateX(Math.PI / 2), M.gold, 0, -0.32, 0);
      for (let c = -1; c <= 1; c++) kjPart(sh, new THREE.BoxGeometry(0.18, 0.04, 0.05), M.dark, 0.1, -0.42, c * 0.07, 0, c * 0.4, 0); J.legs.push({ hip: sh, s, front: 1 }); }
    J.aura = kjPart(g, new THREE.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2), M.aura, 0, 0.04, 0);
  } else { // 尸蝠 as 鬼车: a three-headed ghost bird; bat wings fringed with blue ghost fire, glowing veins, long trailing tail plumes
    const M = J.mats = kfMats('#3a3460', '#1a1734', '#5ae0ff', { bone: '#d6d2e6', core: '#e0faff', memb: '#3a2c66' });
    const body = kjGrp(g, 0, 0, 0); J.body = body; const tor = kjGrp(body, 0, 0, 0); J.tor = tor;
    kjPart(tor, kjBlob(0.4, 1.5, 1, 1.1, 71), M.skin, 0, 0, 0); kjPart(tor, kjBlob(0.25, 1.1, 1, 1, 72), M.dark, -0.12, -0.15, 0);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) kjPart(tor, new THREE.ConeGeometry(0.07, 0.24, 4), M.dark, 0.3 - i * 0.12, -0.12 - (i % 2) * 0.05, s * 0.14, s * 0.4, 0, Math.PI * 0.62); /* breast feathers */
    for (const k of [0, -1, 1]) { const ng = kjGrp(tor, 0.4, 0.08, k * 0.12); ng.rotation.y = -k * 0.55; const L = k ? 0.42 : 0.55;
      kjPart(ng, kfTube([[0, 0, 0], [L * 0.45, 0.18, 0], [L, 0.2, 0]], 0.12, 0.07, 8, 6), M.skin, 0, 0, 0);
      const hd = kjGrp(ng, L + 0.04, 0.22, 0); if (k) hd.scale.setScalar(0.85); kjPart(hd, kjBlob(0.14, 1.2, 1, 1, 73 + k), M.dark, 0, 0, 0);
      kjPart(hd, new THREE.ConeGeometry(0.06, 0.26, 5).rotateZ(-Math.PI / 2), M.bone, 0.24, -0.02, 0); kjPart(hd, new THREE.ConeGeometry(0.03, 0.09, 4).rotateZ(Math.PI), M.bone, 0.33, -0.07, 0); /* hooked beak */
      for (const s of [-1, 1]) { kjPart(hd, new THREE.SphereGeometry(0.032, 6, 4), M.glow, 0.09, 0.05, s * 0.08); kjPart(hd, new THREE.SphereGeometry(0.075, 6, 4), M.aura, 0.09, 0.05, s * 0.08); }
      for (let q = 0; q < 3; q++) kfFl(J, hd, 0.035, 0.3 - q * 0.05, M, -0.06 - q * 0.04, 0.1, (q - 1) * 0.05, 1.2 + q * 0.12); /* ghost-fire crest */
      const jaw = kjGrp(hd, 0.12, -0.06, 0); kjPart(jaw, new THREE.ConeGeometry(0.035, 0.18, 4).rotateZ(-Math.PI / 2), M.bone, 0.08, 0, 0);
      J.heads.push({ ng, hd, jaw, k, ry: ng.rotation.y }); }
    J.head = J.heads[0].hd; J.jaw = J.heads[0].jaw;
    for (const s of [-1, 1]) { const w = kjGrp(tor, 0.1, 0.12, s * 0.25); const arm = kjGrp(w, 0, 0, 0); kjPart(arm, new THREE.CylinderGeometry(0.04, 0.03, 1, 5).rotateX(Math.PI / 2).translate(0, 0, s * 0.5), M.dark, 0, 0, 0);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.15, s * 1.0); sh.lineTo(-0.5, s * 1.75); sh.lineTo(-0.72, s * 1.3); sh.lineTo(-0.95, s * 0.95); sh.lineTo(-0.8, s * 0.45); sh.lineTo(-0.5, 0); sh.lineTo(0, 0);
      kjPart(arm, new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2), M.memb, 0, 0, 0);
      for (const [x1, z1] of [[-0.5, 1.75], [-0.72, 1.3], [-0.95, 0.95], [-0.8, 0.45]]) { kjPart(arm, kfTube([[0, 0.01, s * 1.0], [x1 * 0.5, 0.02, s * (1 + (z1 - 1) * 0.5)], [x1, 0.01, s * z1]], 0.022, 0.008, 4, 4), M.bone, 0, 0, 0);
        kjPart(arm, kfTube([[0, 0.025, s * 1.0], [x1 * 0.5, 0.03, s * (1 + (z1 - 1) * 0.5)], [x1, 0.025, s * z1]], 0.008, 0.004, 4, 3), M.glow, 0, 0, 0); } /* bony fingers with glowing veins */
      for (const [x1, z1, h] of [[-0.48, 0.1, 0.3], [-0.72, 0.45, 0.38], [-0.88, 0.8, 0.42], [-0.86, 1.1, 0.36], [-0.65, 1.42, 0.3]]) kfFl(J, arm, 0.06, h, M, x1, 0, s * z1, Math.PI / 2 - 0.15); /* ghost-fire trailing edge */
      J.wings.push({ w, s }); }
    for (const k of [0, -1, 1]) { const pl = kjGrp(tor, -0.45, 0.02, k * 0.08); pl.rotation.y = k * 0.25; kjPart(pl, kfTube([[0, 0, 0], [-0.5, -0.05, 0], [-1.0, 0.05, 0], [-1.5 + (k ? 0.25 : 0), -0.05, 0]], 0.06, 0.012, 10, 5), k ? M.dark : M.skin, 0, 0, 0);
      kfFl(J, pl, 0.07, 0.35, M, -1.45 + (k ? 0.25 : 0), -0.05, 0, Math.PI / 2); kjPart(pl, new THREE.SphereGeometry(0.06, 6, 4), M.glow, -1.0, 0.05, 0); J.plumes.push(pl); } /* long tail plumes */
    for (const s of [-1, 1]) { const lg = kjGrp(tor, -0.2, -0.3, s * 0.12); kjPart(lg, new THREE.CylinderGeometry(0.035, 0.02, 0.45, 4).translate(0, -0.22, 0), M.dark, 0, 0, 0); for (let c = -1; c <= 1; c++) kjPart(lg, new THREE.ConeGeometry(0.02, 0.14, 4).rotateZ(Math.PI * 0.8), M.claw, 0.04, -0.47, c * 0.035); J.legs.push({ hip: lg, s }); }
    J.shadow = kjPart(g, new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.04, 0);
  }
  for (const k in J.mats) { const m = J.mats[k]; m.userData.op = m.opacity; m.userData.tr = m.transparent; }
  g.userData.J = J; g.visible = false; return g;
}
const KF_SCALE = [1.3, 1.25, 1.2, 1.25, 1.3];
/* cloaked: every material fades (the glow and fire too, so a hidden snake gives nothing away) */
function kfSetAlpha(J, a) { if (J._a === a) return; J._a = a; for (const k in J.mats) { const m = J.mats[k], tr = a < 0.99 || m.userData.tr; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m.userData.op * a; if (m.type === 'MeshLambertMaterial') m.depthWrite = !tr; } }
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
  if (z.atk > (z._la || 0) + 0.05) z._arm = (z._arm | 0) ^ 1; z._la = z.atk; /* a new swing: the other arm (or head) takes it */
  const u = 1 - atk, fire = chg || O.shd > W.t ? 1.6 : 1; /* u: 0 → 1 through a swing */
  J.flames.forEach(q => { const k = Math.sin(t * 13 + q.userData.ph), k2 = Math.sin(t * 7.3 + q.userData.ph * 1.7); q.scale.set(1 - k * 0.12, fire * (1 + k * 0.22 + k2 * 0.1), 1 - k * 0.12); });
  if (f === 0) {
    J.legs.forEach((L, n) => { const o = n * Math.PI, a = Math.sin(ph + o) * 0.45 * amp; L.hip.rotation.z = a; L.kn.rotation.z = -(0.1 + Math.max(0, Math.cos(ph + o)) * 0.55 * amp); L.ft.rotation.z = -a * 0.5; });
    J.body.position.y = Math.abs(Math.sin(ph)) * 0.06 * amp - atk * 0.08; J.tor.rotation.z = -0.3 - swing * 0.22 + (chg ? -0.3 : 0); J.tor.rotation.y = atk > 0 ? (z._arm ? -1 : 1) * (u < 0.3 ? -0.25 : 0.3) * swing : 0;
    J.arms.forEach((A, n) => { const side = A.s, act = atk > 0 && n === (z._arm | 0); let rz, rx, fz;
      if (act) { if (u < 0.3) { const k = ease(u / 0.3); rz = lerp(0.45, 2.5, k); rx = side * lerp(0.3, 0.75, k); fz = lerp(0.9, 1.2, k); } else { const k = 1 - Math.pow(1 - (u - 0.3) / 0.7, 3); rz = lerp(2.5, -0.15, k); rx = side * lerp(0.75, -0.3, k); fz = lerp(1.2, 0.15, k); } }
      else { rz = 0.45 + Math.sin(ph + n * Math.PI) * 0.3 * amp + Math.sin(t * 1.7 + n) * 0.06; rx = side * 0.3; fz = 0.9 + Math.sin(t * 2.1 + n) * 0.08; }
      if (O.shd > W.t && !act) { rz = 1.6; rx = side * 1.1; fz = 0.4; } /* roaring: arms flung wide */
      A.up.rotation.z = rz; A.up.rotation.x = rx; A.fo.rotation.z = fz; A.hd.rotation.z = act ? -0.3 : 0.15; });
    J.jaw.rotation.z = -(0.08 + atk * 0.4 + (O.shd > W.t ? 0.55 : 0)); J.neck.rotation.z = Math.sin(t * 1.3) * 0.05 + atk * 0.2 + (O.shd > W.t ? 0.35 : 0);
    J.mane.rotation.z = amp * 0.2 + Math.sin(t * 2.4) * 0.05; J.tail.rotation.y = Math.sin(t * 2 + ph * 0.5) * 0.35; J.tail.rotation.z = -0.1 + amp * 0.15;
  } else if (f === 1) {
    const gal = ph * 1.2; J.legs.forEach(L => { const o = L.front ? 0 : Math.PI * 0.6, a = Math.sin(gal + o + (L.s > 0 ? 0.3 : 0)) * 0.7 * amp; L.hip.rotation.z = a; L.kn.rotation.z = -(0.25 + Math.max(0, Math.cos(gal + o)) * 0.7 * amp) * (L.front ? -1 : 1); });
    J.body.position.y = Math.abs(Math.sin(gal)) * 0.12 * amp + (chg ? 0.05 : 0) + swing * 0.12; J.tor.rotation.z = Math.sin(gal) * 0.08 * amp + (chg ? -0.08 : 0) - swing * 0.12;
    J.neck.rotation.z = 0.25 - swing * 0.45 + (chg ? -0.25 : 0); J.jaw.rotation.z = -(swing * 0.75 + (chg ? 0.35 : 0)); J.segs.forEach((s, i) => { s.rotation.y = Math.sin(t * 8 - i) * 0.2 * (0.3 + amp); s.rotation.z = 0.3 - i * 0.04 - amp * 0.05; });
  } else if (f === 2) {
    J.segs.forEach((s, i) => { s.position.z = Math.sin(ph * 1.6 - i * 0.75) * 0.22 * (0.4 + amp); s.position.y = 0.2; }); J.base.position.z = J.segs[0].position.z;
    J.heads.forEach((H, n) => { const act = atk > 0 && (H.k === 0 || n === 1 + (z._arm | 0)), sw = act ? swing : 0;
      H.ng.rotation.z = H.rz + Math.sin(t * 2.2 + n * 2.1) * 0.12 - sw * 0.9; H.ng.rotation.x = H.rx + Math.sin(t * 1.7 + n * 1.3) * 0.12; H.hd.rotation.z = sw * 0.45 + Math.sin(t * 2.6 + n) * 0.06; H.jaw.rotation.z = -sw * 0.9 - (Math.sin(t * 1.1 + n * 2) > 0.85 ? 0.3 : 0); });
  } else if (f === 3) {
    const hop = amp > 0.15 ? Math.abs(Math.sin(ph * 0.9)) : 0; J.body.position.y = hop * 0.45; J.legs.forEach(L => { if (L.back) { L.hip.rotation.z = -0.5 + hop * 0.9; L.kn.rotation.z = 0.9 - hop * 1.2; } else L.hip.rotation.z = 0.2 - hop * 0.4; });
    J.tor.scale.set(1, 1 + Math.sin(t * 3) * 0.05, 1); J.jaw.rotation.z = -atk * 0.6; J.tongue.visible = atk > 0.05; J.tongue.scale.set(Math.max(0.01, swing * 6), 1, 1); J.coin.rotation.x = Math.sin(t * 2.5) * 0.25; J.coin.visible = atk < 0.05;
  } else {
    const fl = Math.sin(t * (amp > 0.2 ? 11 : 7)); J.wings.forEach(W2 => { W2.w.rotation.x = W2.s * (0.15 + fl * 0.7); }); J.body.position.y = Math.sin(t * 7) * 0.08; J.tor.rotation.z = -amp * 0.2 - swing * 0.6;
    J.heads.forEach((H, n) => { H.ng.rotation.y = H.ry + Math.sin(t * 2.3 + n * 2) * 0.15; H.ng.rotation.z = Math.sin(t * 3.1 + n) * 0.1 - swing * 0.4; H.jaw.rotation.z = -(swing * 0.5 + (Math.sin(t * 1.4 + n * 2.3) > 0.8 ? 0.35 : 0)); });
    J.plumes.forEach((q, n) => { q.rotation.z = Math.sin(t * 4 - n) * 0.12 + amp * 0.1; q.rotation.x = Math.sin(t * 3 + n * 2) * 0.15; });
    J.legs.forEach(L => { L.hip.rotation.z = 0.3 + swing * 0.8; });
    if (J.shadow) { J.shadow.position.y = -(z.z - surfZ(z.x, z.y, z.L)) / s0 + 0.04; J.shadow.material.opacity = 0.3 * cl; }
  }
}
function kingSweep() { if (KF.g && W && !(W.t - (KF.seen || -99) < 0.15)) KF.g.visible = false; }
