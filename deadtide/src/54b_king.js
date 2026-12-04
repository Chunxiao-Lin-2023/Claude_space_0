/* ================= (round 72) the 尸王's five forms: 尸王 / 恶狼 / 毒蛇 / 毒蛙 / 尸蝠 =================
   (round 74) rebuilt the way the 神兽 are (59_evo_draw): each body is sculpted once from signed-distance shapes (bxSculpt, surface nets,
   cached in BX.geo) and skinned to a few bones (bxSkin), so it bends in one piece; PBR materials with vertex colours and a pulsing
   'glow' attribute; horns, whiskers, claws and flames are tapered strands (bxStrand); the 相柳's body and necks are tubes re-laid every frame (bxTube).
   The beasts: 尸王 = 饕餮 (ox horns, tusks, a bronze taotie mask), 恶狼 = 天狗 (a hound of fire), 毒蛇 = 相柳 (three heads on one serpent),
   毒蛙 = 金蟾 (three legs, a coin in its mouth, the Big Dipper on its back), 尸蝠 = 鬼车 (a three-headed ghost bird).
   Model frame: facing +x, y up, z to the side. One king per match: each form is built when first shown, the rest a moment later. */
const KF = { g: null, forms: [], cur: -1, puffT: -9 };
const kfFlame = (a, b) => t => bxMix3(bxC(a), bxC(b), Math.pow(t, 1.1));
const kfM = (geo, mat, par, x, y, z, rx, ry, rz) => { const m = bxMesh(geo, mat, par, x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); return m; };

/* ---------- 饕餮 (the 尸王 itself): a hunched, horned beast-lord, a bronze taotie mask on its chest, purple cracks glowing through its hide ---------- */
const KB0 = [['root', -1, [0, 1.35, 0]], ['chest', 0, [0.1, 1.95, 0]], ['neck', 1, [0.42, 2.42, 0]], ['head', 2, [0.62, 2.6, 0]], ['jaw', 3, [0.74, 2.5, 0]],
  ['shL', 1, [0.22, 2.28, 0.6]], ['elL', 5, [0.42, 1.66, 0.74]], ['haL', 6, [0.58, 1.12, 0.78]], ['shR', 1, [0.22, 2.28, -0.6]], ['elR', 8, [0.42, 1.66, -0.74]], ['haR', 9, [0.58, 1.12, -0.78]],
  ['hpL', 0, [-0.05, 1.28, 0.34]], ['knL', 11, [0.2, 0.74, 0.38]], ['anL', 12, [-0.12, 0.24, 0.38]], ['hpR', 0, [-0.05, 1.28, -0.34]], ['knR', 14, [0.2, 0.74, -0.38]], ['anR', 15, [-0.12, 0.24, -0.38]], ['tail', 0, [-0.38, 1.25, 0]]];
function kfGeo0() {
  if (BX.geo.kf0) return BX.geo.kf0;
  const P1 = bxC('#4a2e5e'), P0 = bxC('#1e1228'), PH = bxC('#8a5cae'), BL = bxC('#6e4a7a'), CL = bxC('#140c18');
  const pr = [bxE(0, [-0.05, 1.32, 0], [0.4, 0.3, 0.44]), bxE(1, [0.02, 1.75, 0], [0.45, 0.45, 0.5], 0.15), bxE(1, [0.14, 2.12, 0], [0.52, 0.42, 0.68], 0.15), bxE(1, [-0.12, 2.28, 0], [0.42, 0.32, 0.52], 0.14),
    bxCap(2, [0.3, 2.36, 0], [0.58, 2.6, 0], 0.25, 0.19, 0.1), bxE(3, [0.66, 2.66, 0], [0.27, 0.22, 0.25], 0.08), bxE(3, [0.9, 2.6, 0], [0.17, 0.12, 0.19], 0.07), bxE(3, [0.82, 2.76, 0], [0.13, 0.06, 0.26], 0.04),
    bxE(4, [0.86, 2.46, 0], [0.21, 0.075, 0.2], 0.03), bxCap(17, [-0.3, 1.3, 0], [-0.95, 0.95, 0], 0.15, 0.05, 0.08)];
  for (const s of [1, -1]) { const b = s > 0 ? 0 : 3, l = s > 0 ? 0 : 3;
    pr.push(bxE(1, [0.12, 2.42, s * 0.3], [0.24, 0.14, 0.22], 0.1), bxE(3, [0.72, 2.58, s * 0.2], [0.12, 0.1, 0.09], 0.05));
    pr.push(bxE(5 + b, [0.2, 2.32, s * 0.6], [0.27, 0.24, 0.25], 0.12), bxCap(5 + b, [0.22, 2.28, s * 0.6], [0.42, 1.66, s * 0.74], 0.22, 0.16, 0.1), bxE(6 + b, [0.5, 1.42, s * 0.76], [0.15, 0.24, 0.15], 0.06),
      bxCap(6 + b, [0.42, 1.66, s * 0.74], [0.58, 1.12, s * 0.78], 0.16, 0.13, 0.06), bxE(7 + b, [0.64, 1.02, s * 0.79], [0.14, 0.12, 0.13], 0.05));
    pr.push(bxCap(11 + l, [-0.05, 1.3, s * 0.34], [0.2, 0.74, s * 0.38], 0.26, 0.17, 0.12), bxE(12 + l, [0.1, 0.56, s * 0.38], [0.13, 0.2, 0.12], 0.06), bxCap(12 + l, [0.2, 0.74, s * 0.38], [-0.12, 0.24, s * 0.38], 0.15, 0.1, 0.06),
      bxCap(13 + l, [-0.12, 0.24, s * 0.38], [0.24, 0.07, s * 0.38], 0.1, 0.08, 0.05), bxE(13 + l, [0.27, 0.07, s * 0.38], [0.13, 0.06, 0.15], 0.04)); }
  const crack = (x, y, z) => y > 0.9 && y < 2.5 ? 1 - bxSS(0.0, 0.045, Math.abs(bxNoise(x * 4.2, y * 4.2, z * 4.2))) : 0;
  const body = bxSculpt({ h: 0.042, prims: pr, bones: KB0.length, sig: 0.06,
    cuts: [{ f: (x, y) => y, k: 0.02 }, { f: (x, y, z) => Math.hypot(x - 0.86, y - 2.69, Math.abs(z) - 0.13) - 0.055, k: 0.015 }],
    detail: (x, y, z) => 0.014 * bxNoise(x * 8, y * 8, z * 8) + 0.006 * bxNoise(x * 24, y * 24, z * 24) - 0.01 * crack(x, y, z),
    color: (x, y, z, nx, ny) => { const n = bxNoise(x * 5, y * 6, z * 5); let c = bxMix3(P1, P0, bxSS(-0.2, 0.6, n) * 0.6 + bxSS(1.0, 0.2, y) * 0.4);
      c = bxMix3(c, PH, 0.35 * bxSS(0.3, 0.9, ny)); if (nx > 0.35 && y > 1.45 && y < 2.3 && Math.abs(z) < 0.45) c = bxMix3(c, BL, 0.5); /* the chest and belly, paler */
      if (x > 1.0 || (y < 0.14 && x > 0.15)) c = bxMix3(c, CL, 0.6); const k = crack(x, y, z); return k > 0.3 ? bxMix3(c, bxC('#e8a8ff'), k) : c; },
    glow: (x, y, z) => crack(x, y, z) });
  const mask = bxSculpt({ h: 0.014, prims: (() => { const P = [bxE(0, [0, 0, 0], [0.05, 0.3, 0.42]), bxCap(0, [0.04, 0.22, 0], [0.06, -0.14, 0], 0.04, 0.03, 0.03)];
      for (const s of [1, -1]) { P.push(bxSph(0, [0.05, 0.07, s * 0.15], 0.075, 0.03)); for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI * 1.6 + 0.4, r = 0.13 - k * 0.006; P.push(bxSph(0, [0.03, 0.07 + Math.sin(a) * r, s * (0.15 + Math.cos(a) * r)], 0.022, 0.02)); }
        for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI * 1.3, r = 0.1; P.push(bxSph(0, [0.035, 0.24 + Math.sin(a) * r * 0.6, s * (0.28 - Math.cos(a) * r)], 0.02, 0.02)); } } return P; })(),
    color: (x, y, z, nx) => { const n = bxNoise(x * 30, y * 30, z * 30); return nx < 0.55 || n > 0.35 ? bxMix3(bxC('#3f7a66'), bxC('#6aa890'), bxSS(0.2, 0.8, n)) : bxMix3(bxC('#a8782c'), bxC('#e8c070'), bxSS(-0.4, 0.6, n)); },
    glow: (x, y, z) => Math.hypot(y - 0.07, Math.abs(z) - 0.15) < 0.035 && x > 0.08 ? 1 : 0 });
  const pauld = bxSculpt({ h: 0.02, prims: [bxE(0, [0, 0, 0], [0.32, 0.22, 0.3])], cuts: [{ f: (x, y, z) => bxEll(x, y + 0.04, z, 0.28, 0.2, 0.26), k: 0.01 }, { f: (x, y) => y + 0.02, k: 0.01 }],
    detail: (x, y, z) => -0.012 * (1 - bxSS(0, 0.02, Math.abs(Math.sin(Math.atan2(z, x) * 3 + y * 9) * 0.06))),
    color: (x, y, z) => { const n = bxNoise(x * 20, y * 20, z * 20); return n > 0.4 ? bxC('#4f8a74') : Math.abs(y - 0.06) < 0.018 ? bxC('#e8c070') : bxC('#a8782c'); } });
  const horn = [], tusk = [], claw = [], mane = [], tailF = [];
  for (const s of [1, -1]) { horn.push(bxStrand([[0.62, 2.8, s * 0.18], [0.56, 2.96, s * 0.46], [0.7, 3.24, s * 0.7], [0.96, 3.44, s * 0.68], [1.12, 3.5, s * 0.52]], 0.1, 0.008, 8, 22, t => bxMix3(bxC('#e8dcc0'), bxC('#5a4a40'), Math.pow(t, 1.5))));
    horn.push(bxStrand([[0.5, 2.72, s * 0.22], [0.3, 2.82, s * 0.4], [0.14, 2.72, s * 0.44]], 0.05, 0.006, 6, 10, t => bxMix3(bxC('#d8ccb0'), bxC('#4a3a30'), t)));
    tusk.push(bxStrand([[0.98, 2.46, s * 0.16], [1.06, 2.56, s * 0.2], [1.06, 2.7, s * 0.22]], 0.04, 0.005, 6, 8)); }
  for (const s of [1, -1]) { const one = []; for (let c = -1; c <= 1; c++) one.push(bxStrand([[0.7, 1.02, s * 0.79 + c * 0.075], [0.82, 0.96, s * 0.79 + c * 0.09], [0.86, 0.82, s * 0.8 + c * 0.1], [0.8, 0.7, s * 0.8 + c * 0.1]], 0.04, 0.004, 6, 10));
    one.push(bxStrand([[0.62, 1.02, s * 0.67], [0.68, 0.92, s * 0.62], [0.66, 0.84, s * 0.6]], 0.035, 0.004, 5, 6)); claw.push(bxMerge(one)); }
  const fl = kfFlame('#5a1a9a', '#f0c0ff');
  for (let k = 0; k < 11; k++) { const x = 0.3 - k * 0.07, y = 2.5 - k * 0.12, L = 0.5 - k * 0.025; for (const s of [-1, 0, 1]) { if (s && k > 8) continue;
    mane.push(bxStrand([[x - 0.1, y, s * 0.13], [x - 0.1 - L * 0.4, y + L * 0.45, s * 0.2], [x - 0.12 - L * 0.95, y + L * 0.5 + 0.05 * Math.sin(k), s * 0.26]], 0.06, 0.003, 6, 10, fl)); } }
  for (let k = 0; k < 5; k++) { const a = (k / 4 - 0.5) * 1.8; tailF.push(bxStrand([[-0.92, 0.96, 0], [-1.1, 0.98 + Math.cos(a) * 0.1, Math.sin(a) * 0.1], [-1.32, 1.06 + Math.cos(a) * 0.15, Math.sin(a) * 0.2]], 0.06, 0.003, 6, 8, fl)); }
  return BX.geo.kf0 = { body, mask, pauld, horn: bxMerge(horn), tusk: bxMerge(tusk), clawL: claw[0], clawR: claw[1], mane: bxMerge(mane), tailF: bxMerge(tailF) };
}
function kfMk0() {
  const g = new THREE.Group(), U = { f: 0 }; g.userData = U; const GG = kfGeo0();
  const hide = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.45 }), '#d27aff'); U.hideM = hide;
  const S = bxSkin(GG.body, hide, KB0); U.B = S.B; g.add(S.mesh);
  const bronze = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.34, metalness: 0.9, envMapIntensity: 1 }), '#ffd080'), gold = bxStd({ color: '#d8a84a', roughness: 0.28, metalness: 1 }), patina = bxStd({ color: '#4f8a74', roughness: 0.5, metalness: 0.6 });
  const horn = bxStd({ vertexColors: true, roughness: 0.38, metalness: 0.1 }), ivory = bxStd({ color: '#f2ead6', roughness: 0.3 }), clawM = bxStd({ color: '#16101a', roughness: 0.22, metalness: 0.4, envMapIntensity: 1 });
  const flame = bxStd({ vertexColors: true, roughness: 0.5, emissive: '#7a20c0', emissiveIntensity: 0.7, transparent: true, opacity: 0.92 });
  bxAt(S, 'chest', kfM(GG.mask, bronze), [0.66, 2.1, 0]).rotation.z = -0.32; /* the taotie, on the chest */
  for (const s of [1, -1]) { const sh = s > 0 ? 'shL' : 'shR', el = s > 0 ? 'elL' : 'elR', an = s > 0 ? 'anL' : 'anR';
    const pd = bxAt(S, sh, kfM(GG.pauld, bronze), [0.2, 2.46, s * 0.64]); pd.rotation.set(s * 0.5, 0, -0.15);
    bxAt(S, el, kfM(new THREE.CylinderGeometry(0.17, 0.19, 0.3, 16), gold), [0.52, 1.36, s * 0.77]).rotation.z = 0.28;
    for (const yy of [1.48, 1.24]) bxAt(S, el, kfM(new THREE.TorusGeometry(0.18, 0.022, 6, 18), patina), [0.52 + (1.48 - yy) * 0.3, yy, s * 0.77]).rotation.set(Math.PI / 2, 0, 0.28);
    bxAt(S, an, kfM(new THREE.TorusGeometry(0.12, 0.03, 6, 16), gold), [-0.05, 0.22, s * 0.38]).rotation.x = Math.PI / 2;
    bxAt(S, s > 0 ? 'haL' : 'haR', kfM(s > 0 ? GG.clawL : GG.clawR, clawM), [0, 0, 0]); } /* strands are in model space: [0,0,0] puts them at minus the bone's rest */
  bxAt(S, 'head', kfM(GG.horn, horn), [0, 0, 0]); bxAt(S, 'jaw', kfM(GG.tusk, ivory), [0, 0, 0]);
  U.mane = bxAt(S, 'chest', kfM(GG.mane, flame), [0, 0, 0]); U.tailF = bxAt(S, 'tail', kfM(GG.tailF, flame), [0, 0, 0]);
  const eyeM = bxStd({ color: '#f0b0ff', emissive: '#c060ff', emissiveIntensity: 1.8, roughness: 0.1 }), blk = bxStd({ color: '#0a0008' }); U.eyes = [];
  for (const z of [-1, 1]) { U.eyes.push(bxAt(S, 'head', kfM(new THREE.SphereGeometry(0.052, 14, 10), eyeM), [0.88, 2.69, z * 0.13])); const pu = bxAt(S, 'head', kfM(new THREE.SphereGeometry(1, 8, 6), blk), [0.93, 2.69, z * 0.14]); pu.scale.set(0.01, 0.04, 0.012); }
  for (let t = 0; t < 6; t++) { const z = (t - 2.5) * 0.065, big = t === 0 || t === 5; bxAt(S, 'head', kfM(new THREE.ConeGeometry(big ? 0.03 : 0.02, big ? 0.13 : 0.07, 6), ivory), [1.0, 2.5, z]).rotation.x = Math.PI; bxAt(S, 'jaw', kfM(new THREE.ConeGeometry(0.018, 0.06, 6), ivory), [0.98, 2.53, z * 0.9]); }
  const cr = new THREE.Group(); bxAt(S, 'head', cr, [0.62, 2.86, 0]); kfM(new THREE.CylinderGeometry(0.2, 0.23, 0.1, 18, 1, true), gold, cr).material.side = THREE.DoubleSide;
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.5; kfM(new THREE.ConeGeometry(0.04, 0.2 + (k === 2 ? 0.12 : 0), 6), gold, cr, Math.cos(a) * 0.21, 0.13, Math.sin(a) * 0.21); }
  U.gem = kfM(new THREE.OctahedronGeometry(0.06), bxGlow('#e8a0ff'), cr, 0.23, 0.08, 0);
  U.ph = 0; U.arm = 0; U.la = 0; return g;
}
function kfTick0(z, g, dt, C) {
  const U = g.userData, B = U.B, { amp, t, chg } = C; U.ph += dt * (1.6 + amp * 3.6); const ph = U.ph, w = clamp(amp, 0, 1);
  if (z.atk > U.la + 0.05) U.arm ^= 1; U.la = z.atk || 0;
  const u = C.u, act = C.atk > 0, roar = C.roar, lp = C.leap, crouch = lp > 0 && lp < 0.25 ? ease(lp / 0.25) : 0, air = lp >= 0.25 ? Math.sin((lp - 0.25) / 0.75 * Math.PI) : 0;
  // legs: a heavy digitigrade stride; tucked in the air
  [[B.hpL, B.knL, B.anL, 0], [B.hpR, B.knR, B.anR, Math.PI]].forEach(([hp, kn, an, o]) => { const sw = Math.sin(ph + o) * w, lift = Math.max(0, Math.cos(ph + o)) * w;
    bxR(hp, 0, 0, sw * 0.42 + air * 0.7 - crouch * 0.3); bxR(kn, 0, 0, -lift * 0.55 - air * 0.9 - crouch * 0.4); bxR(an, 0, 0, lift * 0.45 - sw * 0.15 + air * 0.4 + crouch * 0.6); });
  const breath = Math.sin(t * 1.7) * 0.02;
  bxP(B.root, 0, -Math.abs(Math.sin(ph)) * 0.06 * w - crouch * 0.22 + breath * 0.5, 0); bxR(B.root, 0, 0, -0.06 - (chg ? 0.28 : 0) - crouch * 0.15);
  const tw = act ? (U.arm ? 1 : -1) * (u < 0.3 ? -0.3 * ease(u / 0.3) : 0.45 * Math.sin(Math.min(1, (u - 0.3) / 0.5) * Math.PI * 0.5) * (1 - Math.max(0, u - 0.8) / 0.2)) : 0;
  bxR(B.chest, Math.sin(ph) * 0.04 * w, tw + Math.sin(ph) * 0.06 * w, -0.04 - (act ? (u < 0.3 ? -0.12 : 0.22) * Math.sin(Math.min(1, u) * Math.PI) : 0) + breath + roar * 0.25 - crouch * 0.2);
  // arms: at rest bent, talons forward and down, swinging with the stride (the old rig hung them straight and stiff)
  [[B.shL, B.elL, B.haL, 1, 0], [B.shR, B.elR, B.haR, -1, 1]].forEach(([sh, el, ha, s, n]) => { const swing = -Math.sin(ph + n * Math.PI) * 0.35 * w; let rz = 0.12 + swing + Math.sin(t * 1.3 + n) * 0.04, rx = s * 0.06, ez = 0.4 + Math.sin(t * 1.9 + n) * 0.05, hz = -0.35 + Math.sin(t * 2.2 + n) * 0.05; /* at rest: arms hang, a little bent, talons curled down and forward */
    if (act && n === U.arm) { if (u < 0.3) { const k = ease(u / 0.3); rz = lerp(rz, 2.55, k); rx = lerp(rx, -s * 0.55, k); ez = lerp(ez, 1.1, k); hz = lerp(hz, 0.7, k); } /* wind-up: the wrist cocks back, talons up */
      else { const k = 1 - Math.pow(1 - Math.min(1, (u - 0.3) / 0.5), 3), back = Math.max(0, (u - 0.8) / 0.2); rz = lerp(2.55, -0.1, k) * (1 - back) + rz * back; rx = -s * lerp(0.55, -0.35, k) * (1 - back) + rx * back; ez = lerp(1.1, 0.12, k) * (1 - back) + ez * back; hz = lerp(0.7, -0.8, k) * (1 - back) + hz * back; } } /* the slash: the talons lead, raking down across */
    else if (act) { rz = 0.4; ez = 0.75; hz = -0.2; }
    if (roar > 0) { rz = lerp(rz, 1.5, roar); rx = lerp(rx, -s * 1.15, roar); ez = lerp(ez, 0.35, roar); hz = lerp(hz, -0.5, roar); }
    if (lp > 0) { const k = Math.max(crouch, air); rz = lerp(rz, 2.3, k); rx = lerp(rx, -s * 0.5, k); ez = lerp(ez, 0.9, k); }
    bxR(sh, rx, 0, rz); bxR(el, 0, 0, ez); bxR(ha, 0, 0, hz); });
  bxR(B.neck, 0, Math.sin(t * 0.6) * 0.1 * (1 - w), -0.05 + roar * 0.4 + (act ? 0.12 : 0) + Math.sin(t * 1.3) * 0.03); bxR(B.head, roar ? Math.sin(W.t * 40) * 0.06 : 0, 0, roar * 0.25 + Math.sin(t * 1.1) * 0.03);
  bxR(B.jaw, 0, 0, -(0.05 + (act ? 0.25 * Math.sin(Math.min(1, u) * Math.PI) : 0) + roar * 0.6));
  bxR(B.tail, 0, Math.sin(t * 2 + ph * 0.5) * 0.35, -0.1 + w * 0.15);
  const f = 1 + Math.sin(W.t * 13) * 0.08 + (chg || roar > 0 ? 0.35 : 0); U.mane.scale.set(1, f, 1 + (f - 1) * 0.5); U.tailF.scale.setScalar(f);
  if (U.hideM.userData.glowU) U.hideM.userData.glowU.value = 0.7 + Math.sin(t * 2.3) * 0.25 + roar * 0.8 + (C.night ? 0.3 : 0);
  U.gem.scale.setScalar(1 + Math.sin(t * 4) * 0.15 + roar * 0.6); for (const e of U.eyes) e.scale.setScalar(1 + roar * 0.35 + (act ? 0.15 : 0));
  g.position.y = air * 0.9;
}

/* ---------- 天狗 (恶狼): a lean hound of fire: charcoal fur split by glowing fire markings, a mane and tail of flame, cloud curls at its paws ---------- */
const KB1 = [['root', -1, [-0.45, 0.95, 0]], ['chest', 0, [0.3, 1.0, 0]], ['neck', 1, [0.72, 1.12, 0]], ['head', 2, [0.98, 1.3, 0]], ['jaw', 3, [1.1, 1.2, 0]],
  ['shL', 1, [0.45, 0.92, 0.2]], ['elL', 5, [0.5, 0.48, 0.22]], ['pwL', 6, [0.55, 0.08, 0.22]], ['shR', 1, [0.45, 0.92, -0.2]], ['elR', 8, [0.5, 0.48, -0.22]], ['pwR', 9, [0.55, 0.08, -0.22]],
  ['hpL', 0, [-0.62, 0.92, 0.2]], ['knL', 11, [-0.48, 0.55, 0.22]], ['hwL', 12, [-0.7, 0.3, 0.22]], ['hpR', 0, [-0.62, 0.92, -0.2]], ['knR', 14, [-0.48, 0.55, -0.22]], ['hwR', 15, [-0.7, 0.3, -0.22]], ['tail', 0, [-0.92, 1.02, 0]]];
function kfGeo1() {
  if (BX.geo.kf1) return BX.geo.kf1;
  const F = bxC('#5a4a50'), Fd = bxC('#221a1e'), Fl = bxC('#a08878'), Mk = bxC('#ff6a1e');
  const pr = [bxE(0, [-0.55, 0.96, 0], [0.3, 0.26, 0.25]), bxE(0, [-0.15, 0.98, 0], [0.36, 0.19, 0.2], 0.15), bxE(1, [0.33, 0.97, 0], [0.36, 0.33, 0.28], 0.15), bxE(1, [0.42, 1.1, 0], [0.2, 0.18, 0.3], 0.1),
    bxCap(2, [0.52, 1.05, 0], [0.92, 1.28, 0], 0.2, 0.14, 0.1), bxE(2, [0.66, 1.1, 0], [0.24, 0.26, 0.25], 0.12), bxE(3, [1.0, 1.32, 0], [0.17, 0.15, 0.15], 0.06),
    bxCap(3, [1.08, 1.29, 0], [1.4, 1.23, 0], 0.085, 0.05, 0.06), bxSph(3, [1.42, 1.24, 0], 0.04, 0.03), bxCap(4, [1.06, 1.18, 0], [1.36, 1.17, 0], 0.065, 0.035, 0.03), bxCap(17, [-0.88, 1.0, 0], [-1.12, 0.96, 0], 0.08, 0.06, 0.05)];
  for (const s of [1, -1]) { const b = s > 0 ? 0 : 3;
    pr.push(bxE(3, [0.94, 1.48, s * 0.09], [0.035, 0.11, 0.055], 0.03, [s * -0.25, 0, 0.35]));
    pr.push(bxCap(5 + b, [0.45, 0.95, s * 0.2], [0.5, 0.48, s * 0.22], 0.12, 0.075, 0.08), bxCap(6 + b, [0.5, 0.48, s * 0.22], [0.55, 0.1, s * 0.22], 0.068, 0.05, 0.05), bxE(7 + b, [0.6, 0.06, s * 0.22], [0.1, 0.05, 0.07], 0.04));
    pr.push(bxCap(11 + b, [-0.62, 0.95, s * 0.2], [-0.48, 0.55, s * 0.22], 0.17, 0.1, 0.1), bxCap(12 + b, [-0.48, 0.55, s * 0.22], [-0.7, 0.3, s * 0.22], 0.08, 0.055, 0.05), bxCap(13 + b, [-0.7, 0.3, s * 0.22], [-0.62, 0.08, s * 0.22], 0.05, 0.048, 0.04), bxE(13 + b, [-0.56, 0.06, s * 0.22], [0.1, 0.05, 0.07], 0.04)); }
  const mark = (x, y, z) => Math.abs(z) > 0.12 && y > 0.86 && y < 1.2 && x > -0.75 && x < 0.55 ? bxSS(0.93, 0.985, Math.abs(Math.sin(x * 7.5 + y * 5))) * bxSS(0.86, 0.95, y) : 0; /* thin flame-shaped stripes up the flanks */
  const body = bxSculpt({ h: 0.028, prims: pr, bones: KB1.length, sig: 0.05,
    cuts: [{ f: (x, y) => y, k: 0.02 }, { f: (x, y, z) => Math.hypot(x - 1.13, y - 1.37, Math.abs(z) - 0.085) - 0.032, k: 0.01 }],
    detail: (x, y, z) => 0.009 * bxNoise(x * 16, y * 16 + x * 6, z * 16) - 0.006 * mark(x, y, z),
    color: (x, y, z, nx, ny) => { const n = bxNoise(x * 9, y * 12, z * 9); let c = bxMix3(F, Fd, bxSS(-0.3, 0.5, n) * 0.6 + bxSS(0.6, 0.15, y) * 0.5);
      if (ny < -0.4 && x > -0.6) c = bxMix3(c, Fl, 0.55); if (x > 1.2) c = bxMix3(c, Fd, 0.6); if (Math.hypot(x - 1.42, y - 1.24, z) < 0.05) c = bxC('#0a0808');
      const m = mark(x, y, z); return m > 0.2 ? bxMix3(c, Mk, m) : c; },
    glow: (x, y, z) => mark(x, y, z) });
  const fl = kfFlame('#d8300c', '#ffd070'), mane = [], ridge = [], tail = [], clouds = [], horns = [], fangs = [];
  for (let k = 0; k < 16; k++) { const a = -1.2 + k / 15 * (Math.PI + 2.4), oy = Math.sin(a), oz = Math.cos(a), L = 0.46 + 0.1 * Math.sin(k * 2.1);
    mane.push(bxStrand([0, 0.3, 0.6, 1].map(f => [0.82 - L * 0.9 * f, 1.16 + 0.16 * oy + L * 0.45 * f * (0.6 + oy * 0.5), 0.15 * oz + L * 0.35 * f * oz]), 0.055, 0.003, 6, 10, fl)); }
  for (let k = 0; k < 7; k++) { const x = 0.25 - k * 0.15; ridge.push(bxStrand([[x, 1.14 + Math.cos(k) * 0.02, 0], [x - 0.12, 1.32, 0], [x - 0.24, 1.38, 0]], 0.04, 0.002, 5, 6, fl)); }
  for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.2, L = 0.75 + 0.15 * Math.cos(k * 1.7);
    tail.push(bxStrand([0, 0.25, 0.5, 0.75, 1].map(f => [-1.0 - L * f, 1.0 + 0.12 * f + Math.cos(a) * 0.14 * Math.sqrt(f) + 0.12 * f * f, Math.sin(a) * 0.16 * Math.sqrt(f)]), 0.07, 0.003, 6, 12, fl)); }
  for (const [x, y, s] of [[0.55, 0.12, 1], [0.55, 0.12, -1], [-0.6, 0.12, 1], [-0.6, 0.12, -1]]) { const one = []; for (let q = 0; q < 2; q++) { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 1.6 + q * 2.2, r = 0.11 - i * 0.005; pts.push([x - 0.08 + Math.cos(a) * r * 0.9, y + 0.05 + Math.sin(a) * r * 0.55, s * (0.3 + q * 0.03)]); } one.push(bxStrand(pts, 0.022, 0.008, 5, 16)); } clouds.push(bxMerge(one)); }
  for (const s of [1, -1]) { horns.push(bxStrand([[0.98, 1.44, s * 0.06], [0.86, 1.56, s * 0.1], [0.68, 1.58, s * 0.12]], 0.032, 0.004, 6, 8)); fangs.push(bxStrand([[1.32, 1.24, s * 0.04], [1.33, 1.17, s * 0.045], [1.31, 1.12, s * 0.04]], 0.016, 0.002, 5, 4), bxStrand([[1.26, 1.18, s * 0.035], [1.27, 1.24, s * 0.04], [1.25, 1.28, s * 0.035]], 0.013, 0.002, 5, 4)); }
  return BX.geo.kf1 = { body, mane: bxMerge(mane), ridge: bxMerge(ridge), tail: bxMerge(tail), clouds, horns: bxMerge(horns), fangs: bxMerge(fangs) };
}
function kfMk1() {
  const g = new THREE.Group(), U = { f: 1 }; g.userData = U; const GG = kfGeo1();
  const fur = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.4 }), '#ff7a20'); U.furM = fur;
  const S = bxSkin(GG.body, fur, KB1); U.B = S.B; g.add(S.mesh);
  const flame = bxStd({ vertexColors: true, roughness: 0.5, emissive: '#ff4a00', emissiveIntensity: 0.8, transparent: true, opacity: 0.93 }), ivory = bxStd({ color: '#f2ead6', roughness: 0.3 }), cloud = bxStd({ color: '#f2eefa', roughness: 0.4, emissive: '#6a6080', emissiveIntensity: 0.4 });
  const off = (b, mesh) => { const a = S.at[b]; S.B[b].add(mesh); mesh.position.set(-a[0], -a[1], -a[2]); return mesh; };
  U.mane = off('neck', kfM(GG.mane, flame)); U.ridge = off('chest', kfM(GG.ridge, flame)); U.tail = off('tail', kfM(GG.tail, flame));
  off('head', kfM(GG.horns, bxStd({ color: '#e0d4b8', roughness: 0.35 }))); off('head', kfM(GG.fangs, ivory)); ['pwL', 'pwR', 'hwL', 'hwR'].forEach((b, i) => off(b, kfM(GG.clouds[i], cloud))); /* 祥云 at each paw */
  const eyeM = bxStd({ color: '#ffb040', emissive: '#ff5000', emissiveIntensity: 2, roughness: 0.1 }); U.eyes = [];
  for (const z of [-1, 1]) U.eyes.push(bxAt(S, 'head', kfM(new THREE.SphereGeometry(0.03, 12, 8), eyeM), [1.15, 1.37, z * 0.085]));
  U.ph = 0; return g;
}
function kfTick1(z, g, dt, C) {
  const U = g.userData, B = U.B, { amp, t, chg } = C; const w = clamp(amp, 0, 1.2); U.ph += dt * (2 + amp * 4.2); const ph = U.ph, sw = C.swing;
  // a bounding run: forelegs and hindlegs in pairs, the back flexing
  [[B.shL, B.elL, B.pwL, 0], [B.shR, B.elR, B.pwR, 0.35], [B.hpL, B.knL, B.hwL, Math.PI * 0.8], [B.hpR, B.knR, B.hwR, Math.PI * 0.8 + 0.35]].forEach(([a, b, c, o], k) => { const s = Math.sin(ph + o) * w, l = Math.max(0, Math.cos(ph + o)) * w, front = k < 2;
    bxR(a, 0, 0, s * (front ? 0.6 : 0.55) + (front ? sw * 0.5 : -sw * 0.2)); bxR(b, 0, 0, front ? l * 0.9 : -l * 0.7); bxR(c, 0, 0, front ? -l * 0.4 : l * 0.6); });
  bxP(B.root, 0, Math.abs(Math.sin(ph)) * 0.06 * w + sw * 0.08, 0); bxR(B.root, 0, 0, Math.sin(ph) * 0.06 * w + (chg ? -0.06 : 0)); bxR(B.chest, 0, 0, -Math.sin(ph) * 0.08 * w - sw * 0.1);
  bxR(B.neck, 0, Math.sin(t * 0.7) * 0.15 * (1 - Math.min(1, w)), 0.05 - sw * 0.35 + (chg ? -0.25 : 0) + Math.sin(t * 1.4) * 0.03); bxR(B.head, 0, 0, sw * 0.2 + (chg ? -0.1 : 0));
  bxR(B.jaw, 0, 0, -(sw * 0.7 + (chg ? 0.3 : 0) + (w < 0.1 ? Math.max(0, Math.sin(t * 2.6)) * 0.12 : 0))); /* panting */
  bxR(B.tail, 0, Math.sin(t * 5) * 0.25 * (0.4 + w), 0.15 - w * 0.12);
  const f = (chg ? 1.6 : 1) + Math.sin(W.t * 14) * 0.08; U.mane.scale.set(1, f, 1); U.tail.scale.set(1 + (f - 1) * 0.5, f, f); U.ridge.scale.set(1, f, 1);
  if (U.furM.userData.glowU) U.furM.userData.glowU.value = 0.8 + Math.sin(t * 6) * 0.2 + (chg ? 0.8 : 0) + sw * 0.5;
}

/* ---------- 相柳 (毒蛇): a long scaled serpent with three horned, whiskered dragon-snake heads on swaying necks, a fin ridge, poison dripping from the fangs ---------- */
const XL_N = 34, XL_NK = 12;
const xlR = t => 0.1 + 0.13 * Math.sin(Math.min(1, 0.25 + t * 0.9) * Math.PI) * (1 - t * 0.45);
function kfGeo2() {
  if (BX.geo.kf2) return BX.geo.kf2;
  const G = bxC('#2c6a40'), Gd = bxC('#0c2a18'), Gl = bxC('#8ae07a'), Cr = bxC('#d8d890'), M = bxC('#3a0c2a');
  const up = bxSculpt({ h: 0.018, prims: [bxE(0, [0, 0.04, 0], [0.2, 0.12, 0.15]), bxE(0, [0.22, 0.0, 0], [0.18, 0.07, 0.1], 0.08), bxE(0, [0.38, 0.02, 0], [0.06, 0.05, 0.08], 0.05),
    bxE(0, [0.1, 0.13, 0.08], [0.12, 0.04, 0.06], 0.04), bxE(0, [0.1, 0.13, -0.08], [0.12, 0.04, 0.06], 0.04), bxE(0, [-0.14, 0.02, 0], [0.14, 0.1, 0.11], 0.06)],
    cuts: [{ f: (x, y) => Math.max(y + 0.03, 0.05 - x), k: 0.015 }, { f: (x, y, z) => Math.hypot(x - 0.12, y - 0.08, Math.abs(z) - 0.11) - 0.035, k: 0.01 }],
    detail: (x, y, z) => 0.004 * Math.sin(x * 60) * Math.sin(z * 60),
    color: (x, y, z, nx, ny) => { let c = bxMix3(Gd, G, bxSS(-0.05, 0.08, y)); c = bxMix3(c, Gl, 0.3 * bxSS(0.4, 0.95, ny)); if (ny < -0.5 && x > 0.05) c = M; if (y > 0.12 && Math.abs(z) < 0.03) c = bxC('#c8ff50'); return c; },
    glow: (x, y, z) => y > 0.12 && Math.abs(z) < 0.03 ? 1 : 0 });
  const jaw = bxSculpt({ h: 0.016, prims: [bxE(0, [0.2, -0.06, 0], [0.2, 0.04, 0.085]), bxE(0, [0.0, -0.05, 0], [0.09, 0.05, 0.1], 0.05)], cuts: [{ f: (x, y) => -(y + 0.03), k: 0.01 }],
    color: (x, y, z, nx, ny) => ny > 0.5 && x > 0.04 ? M : Cr });
  const horn = [], whisk = [], fang = [];
  for (const s of [1, -1]) { horn.push(bxStrand([[0.0, 0.15, s * 0.06], [-0.14, 0.24, s * 0.1], [-0.3, 0.26, s * 0.12], [-0.42, 0.2, s * 0.1]], 0.035, 0.004, 6, 12, t => bxMix3(bxC('#e0e0b0'), bxC('#405030'), t)));
    whisk.push(bxStrand([[0.36, 0.0, s * 0.06], [0.4, -0.02, s * 0.18], [0.3, -0.08, s * 0.3], [0.1, -0.06, s * 0.4], [-0.08, -0.12, s * 0.46]], 0.012, 0.002, 5, 18, t => bxMix3(bxC('#c8ff60'), bxC('#2a8a3a'), t)));
    fang.push(bxStrand([[0.3, -0.03, s * 0.05], [0.31, -0.09, s * 0.052], [0.3, -0.13, s * 0.05]], 0.016, 0.002, 5, 4)); }
  for (let k = 0; k < 4; k++) horn.push(bxStrand([[-0.05 - k * 0.06, 0.14 - k * 0.01, 0], [-0.1 - k * 0.06, 0.24 - k * 0.02, 0], [-0.18 - k * 0.06, 0.26 - k * 0.03, 0]], 0.02, 0.002, 4, 5, t => bxMix3(bxC('#6ad04a'), bxC('#c8ff60'), t)));
  return BX.geo.kf2 = { up, jaw, horn: bxMerge(horn), whisk: bxMerge(whisk), fang: bxMerge(fang) };
}
function kfMk2() {
  const g = new THREE.Group(), U = { f: 2, heads: [] }; g.userData = U; const GG = kfGeo2();
  const tx = bxScales('xiangliu', { cols: 12, rows: 14, base: '#2a6a3e', hi: '#6ac86a', dark: '#0a2a16', gap: '#06180c', line: '#a8ff40', lineMetal: 0, belly: '#d8d890', bellyH: '#fbfbd0', bellyD: '#9a9a50', bellyLine: '#5a5a28', bellyW: 0.24, bellyN: 7 });
  const scale = bxStd({ map: tx.map, roughnessMap: tx.mr, metalnessMap: tx.mr, metalness: 1, roughness: 1, envMapIntensity: 0.55 }); U.scaleM = scale;
  const finM = bxStd({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.2, emissive: '#2a8a10', emissiveIntensity: 0.35 });
  U.tube = bxTube(XL_N, 12, xlR, scale, { flat: [1, 0.8], uRep: 5, fin: { every: 2, h: 0.9, mat: finM, c0: bxC('#1a5a2a'), c1: bxC('#b8ff50'), from: 2 } }); g.add(U.tube.mesh); g.add(U.tube.fin.mesh);
  const skin = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.32, metalness: 0.1, envMapIntensity: 0.8 }), '#b8ff40'), hornM = bxStd({ vertexColors: true, roughness: 0.35, metalness: 0.2 });
  const wh = bxStd({ vertexColors: true, roughness: 0.4, emissive: '#60c020', emissiveIntensity: 0.6 }), fangM = bxStd({ color: '#f4f6e0', roughness: 0.25 }), eyeM = bxStd({ color: '#e8ff60', emissive: '#a0ff20', emissiveIntensity: 1.8, roughness: 0.1 }), blk = bxStd({ color: '#040804' });
  const drip = bxGlow('#b8ff40');
  for (let k = 0; k < 3; k++) { const sc = k ? 0.85 : 1;
    const neck = bxTube(12, 10, t => (0.085 + 0.045 * t) * sc, scale, { flat: [1, 0.85], uRep: 1.6 }); g.add(neck.mesh);
    const head = new THREE.Group(); g.add(head); head.scale.setScalar(sc * 1.15); bxMesh(GG.up, skin, head); const jaw = new THREE.Group(); jaw.position.set(0, -0.03, 0); head.add(jaw); bxMesh(GG.jaw, skin, jaw, 0, 0.03, 0);
    bxMesh(GG.horn, hornM, head); const wk = bxMesh(GG.whisk, wh, head); bxMesh(GG.fang, fangM, head);
    for (const z of [-1, 1]) { bxMesh(new THREE.SphereGeometry(0.034, 12, 8), eyeM, head, 0.13, 0.085, z * 0.105); const pu = bxMesh(new THREE.SphereGeometry(1, 8, 6), blk, head, 0.155, 0.087, z * 0.128); pu.scale.set(0.006, 0.026, 0.006); pu.rotation.y = -z * 0.7;
      const d = bxMesh(new THREE.SphereGeometry(0.016, 8, 6), drip, head, 0.3, -0.15, z * 0.05); d.scale.y = 1.6; }
    U.heads.push({ neck, head, jaw, wk, k, sc }); }
  U.ph = 0; U.la = 0; U.arm = 0; return g;
}
function kfTick2(z, g, dt, C) {
  const U = g.userData, T = U.tube, P = T.spine, { amp, t } = C, mv = clamp(amp, 0, 1); U.ph += dt * (1.4 + amp * 3.2); if (z.atk > U.la + 0.05) U.arm ^= 1; U.la = z.atk || 0;
  const sp = 0.12, wv = 0.08 + 0.16 * mv;
  for (let i = 0; i < XL_N; i++) { const s = i / (XL_N - 1), x = 0.15 - i * sp * (1 - 0.1 * mv), zz = Math.sin(U.ph - i * 0.42) * wv * Math.min(1, i / 4) + (i < 4 ? 0 : 0), y = xlR(s) * 0.8 + (i < 3 ? (3 - i) * 0.04 : 0);
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = zz; }
  T.roll = 0; bxTubeUpdateRef(T, 0, 1, 0);
  const bx = P[0], by = P[1], bz = P[2];
  for (const H of U.heads) { const k = H.k, side = k === 0 ? 0 : k === 1 ? 1 : -1, act = C.atk > 0 && (k === 0 || (side > 0) === !!U.arm), st = act ? C.swing : 0;
    const swy = Math.sin(t * 1.3 + k * 2.1) * 0.08, hx = (k ? 0.3 : 0.55) + st * 0.55, hy = (k ? 0.68 : 0.95) + Math.sin(t * 1.7 + k) * 0.04 - st * 0.45, hz = side * 0.6 + swy + side * st * 0.05;
    const np = H.neck.spine, cx = bx + 0.12, cy = (by + hy) * 0.5 + 0.12, cz = bz + side * 0.2;
    for (let i = 0; i < 12; i++) { const s = i / 11, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s; np[i * 3] = a * hx + b * cx + c * bx; np[i * 3 + 1] = a * hy + b * cy + c * (by + 0.02); np[i * 3 + 2] = a * hz + b * cz + c * bz; }
    bxTubeUpdateRef(H.neck, -0.8, 0.6, 0);
    H.head.position.set(np[0], np[1], np[2]); H.head.rotation.set(side * 0.2 + Math.sin(t * 0.9 + k) * 0.05, -side * 0.6 + swy, -0.15 + st * 0.35 + Math.sin(t * 1.5 + k) * 0.04);
    H.jaw.rotation.z = -(st * 0.9 + (Math.sin(t * 1.1 + k * 2) > 0.88 ? 0.35 : 0)); }
}

/* ---------- 金蟾 (毒蛙): a squat golden toad on three legs (the single hind leg), warty gilt hide with jade patches, the Big Dipper glowing on its back, a bronze coin in its mouth ---------- */
const KB3 = [['root', -1, [0, 0.5, 0]], ['head', 0, [0.5, 0.62, 0]], ['jaw', 1, [0.62, 0.5, 0]], ['shL', 0, [0.35, 0.42, 0.42]], ['haL', 3, [0.48, 0.08, 0.5]], ['shR', 0, [0.35, 0.42, -0.42]], ['haR', 5, [0.48, 0.08, -0.5]],
  ['hip', 0, [-0.5, 0.4, 0]], ['kn', 7, [-0.3, 0.28, 0]], ['ft', 8, [-0.6, 0.06, 0]]];
const KDIP = [[0.28, -0.26], [0.28, 0.06], [0.02, 0.1], [0.02, -0.24], [-0.22, 0.2], [-0.42, 0.32], [-0.62, 0.24]];
function kfGeo3() {
  if (BX.geo.kf3) return BX.geo.kf3;
  const Au = bxC('#c8962e'), Ad = bxC('#5a3a10'), Ah = bxC('#f4d070'), J = bxC('#3e7a52'), Cr = bxC('#ead8a0');
  const pr = [bxE(0, [-0.05, 0.5, 0], [0.7, 0.4, 0.66]), bxE(0, [-0.42, 0.42, 0], [0.34, 0.3, 0.46], 0.12), bxE(1, [0.55, 0.62, 0], [0.32, 0.22, 0.5], 0.12), bxSph(1, [0.52, 0.84, 0.28], 0.14, 0.06), bxSph(1, [0.52, 0.84, -0.28], 0.14, 0.06),
    bxSph(1, [0.4, 0.86, 0], 0.07, 0.05), bxSph(1, [0.36, 0.84, 0.12], 0.05, 0.04), bxSph(1, [0.36, 0.84, -0.12], 0.05, 0.04), bxE(2, [0.68, 0.48, 0], [0.28, 0.075, 0.47], 0.04),
    bxCap(7, [-0.5, 0.42, 0], [-0.3, 0.28, 0], 0.22, 0.15, 0.1), bxCap(8, [-0.3, 0.28, 0], [-0.6, 0.08, 0], 0.12, 0.085, 0.06), bxE(9, [-0.74, 0.04, 0], [0.18, 0.04, 0.17], 0.03)];
  for (const s of [1, -1]) { const b = s > 0 ? 0 : 2; pr.push(bxCap(3 + b, [0.35, 0.42, s * 0.42], [0.48, 0.1, s * 0.5], 0.11, 0.075, 0.06), bxE(4 + b, [0.56, 0.05, s * 0.52], [0.13, 0.04, 0.12], 0.03)); }
  const surfY = (x, zz) => 0.5 + 0.4 * Math.sqrt(Math.max(0, 1 - (x / 0.7) ** 2 - (zz / 0.66) ** 2));
  const star = (x, y, z) => { if (y < 0.7) return 0; let g = 0; for (let i = 0; i < KDIP.length; i++) { const [sx, sz] = KDIP[i], d = Math.hypot(x - sx, z - sz); g = Math.max(g, 1.3 * (1 - bxSS(0.04, 0.07, d))); if (i) { const [ax, az] = KDIP[i - 1], vx = sx - ax, vz = sz - az, h = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1), e = Math.hypot(x - ax - vx * h, z - az - vz * h); g = Math.max(g, 0.55 * (1 - bxSS(0.008, 0.018, e))); } } return g; };
  void surfY;
  const body = bxSculpt({ h: 0.027, prims: pr, bones: KB3.length, sig: 0.05,
    cuts: [{ f: (x, y) => y, k: 0.015 }, { f: (x, y, z) => Math.hypot(x - 0.62, y - 0.86, Math.abs(z) - 0.3) - 0.07, k: 0.01 }],
    detail: (x, y, z) => { const n = bxNoise(x * 11, y * 11, z * 11); return -0.03 * Math.max(0, n - 0.3) * (y > 0.45 ? 1 : 0.3) + 0.004 * bxNoise(x * 30, y * 30, z * 30) - 0.012 * (star(x, y, z) > 1 ? 1 : 0); },
    color: (x, y, z, nx, ny) => { const n = bxNoise(x * 11, y * 11, z * 11), m = bxNoise(x * 3 + 7, y * 3, z * 3); let c = bxMix3(Au, Ah, bxSS(0.2, 0.9, ny) * 0.5); c = bxMix3(c, Ad, bxSS(0.25, 0.55, n) * 0.6);
      if (m > 0.35 && y > 0.55) c = bxMix3(c, J, 0.7); if (ny < -0.35) c = Cr; const s = star(x, y, z); return s > 0.3 ? bxMix3(c, bxC('#e8ff70'), Math.min(1, s)) : c; },
    glow: star });
  const coin = (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.17, 0, Math.PI * 2, false); const h = new THREE.Path(); h.moveTo(-0.045, -0.045); h.lineTo(0.045, -0.045); h.lineTo(0.045, 0.045); h.lineTo(-0.045, 0.045); h.lineTo(-0.045, -0.045); sh.holes.push(h);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2, curveSegments: 24 }); gg.translate(0, 0, -0.0175); gg.rotateY(Math.PI / 2); return gg; })();
  const claws = []; for (const [x, z0] of [[0.62, 0.52], [0.62, -0.52]]) for (let c = -1; c <= 1; c++) claws.push(bxStrand([[x, 0.05, z0 + c * 0.07], [x + 0.08, 0.04, z0 + c * 0.1], [x + 0.12, 0.0, z0 + c * 0.12]], 0.022, 0.003, 5, 4));
  for (let c = -1; c <= 1; c++) claws.push(bxStrand([[-0.86, 0.05, c * 0.1], [-0.96, 0.03, c * 0.14], [-1.0, 0.0, c * 0.16]], 0.024, 0.003, 5, 4));
  return BX.geo.kf3 = { body, coin, claws: bxMerge(claws), tongue: bxStrand([[0, 0, 0], [0.33, 0.01, 0], [0.66, 0.0, 0], [1, 0.0, 0]], 0.06, 0.08, 8, 6) };
}
function kfMk3() {
  const g = new THREE.Group(), U = { f: 3 }; g.userData = U; const GG = kfGeo3();
  const hide = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.34, metalness: 0.65, envMapIntensity: 1 }), '#d8ff50'); U.hideM = hide;
  const S = bxSkin(GG.body, hide, KB3); U.B = S.B; g.add(S.mesh);
  const off = (b, mesh) => { const a = S.at[b]; S.B[b].add(mesh); mesh.position.set(-a[0], -a[1], -a[2]); return mesh; };
  off('root', kfM(GG.claws, bxStd({ color: '#3a2808', roughness: 0.3, metalness: 0.6 })));
  const gold = bxStd({ color: '#e0b850', roughness: 0.22, metalness: 1, envMapIntensity: 1.2 }); U.coin = bxAt(S, 'jaw', kfM(GG.coin, gold), [0.98, 0.56, 0]); U.coin.rotation.z = 0.08;
  const cord = bxStd({ color: '#c02030', roughness: 0.6 }); bxAt(S, 'jaw', kfM(bxStrand([[0, 0, 0], [0.02, -0.12, 0.02], [-0.02, -0.24, 0.0]], 0.012, 0.01, 5, 6), cord), [0.98, 0.39, 0]);
  const eyeM = bxStd({ color: '#ffd040', emissive: '#d0a000', emissiveIntensity: 1.2, roughness: 0.08, metalness: 0.2 }), blk = bxStd({ color: '#060400' });
  for (const z of [-1, 1]) { bxAt(S, 'head', kfM(new THREE.SphereGeometry(0.1, 16, 12), eyeM), [0.6, 0.88, z * 0.3]); const pu = bxAt(S, 'head', kfM(new THREE.SphereGeometry(1, 8, 6), blk), [0.69, 0.9, z * 0.33]); pu.scale.set(0.01, 0.03, 0.065); }
  U.tongue = bxAt(S, 'jaw', kfM(GG.tongue, bxStd({ color: '#e0506a', roughness: 0.35 })), [0.8, 0.5, 0]); U.tongue.visible = false;
  U.ph = 0; return g;
}
function kfTick3(z, g, dt, C) {
  const U = g.userData, B = U.B, { amp, t } = C; U.ph += dt * (amp > 0.15 ? 1.4 + amp * 2 : 0); const hop = amp > 0.15 ? Math.abs(Math.sin(U.ph)) : 0, land = amp > 0.15 ? Math.max(0, -Math.cos(U.ph * 2)) * (1 - hop) : 0;
  g.position.y = hop * 0.42; bxR(B.root, 0, 0, hop * 0.18 - land * 0.06); bxP(B.root, 0, Math.sin(t * 3) * 0.012 - land * 0.04, 0); B.root.scale.set(1, 1 + Math.sin(t * 3) * 0.03 - land * 0.06, 1 + Math.sin(t * 3) * 0.02);
  bxR(B.hip, 0, 0, -0.1 + hop * 0.9); bxR(B.kn, 0, 0, 0.1 - hop * 1.1); bxR(B.ft, 0, 0, hop * 0.4);
  for (const [sh, ha, s] of [[B.shL, B.haL, 1], [B.shR, B.haR, -1]]) { bxR(sh, -s * 0.05, 0, 0.08 - hop * 0.6 + land * 0.2); bxR(ha, 0, 0, hop * 0.5); }
  const sw = C.swing; bxR(B.head, 0, Math.sin(t * 0.7) * 0.08, sw * 0.15 + Math.sin(t * 1.2) * 0.03); bxR(B.jaw, 0, 0, -(sw * 0.55 + (C.atk > 0 ? 0.1 : 0)));
  U.tongue.visible = sw > 0.05; U.tongue.scale.set(Math.max(0.01, sw * 7), 1, 1); U.coin.visible = !(sw > 0.05); U.coin.rotation.x = Math.sin(t * 2.4) * 0.15;
  if (U.hideM.userData.glowU) U.hideM.userData.glowU.value = 0.75 + Math.sin(t * 2) * 0.25;
}

/* ---------- 鬼车 (尸蝠): a three-headed ghost bird: an indigo body, hooked bone beaks, crests of blue ghost fire, great wings of dark feathers burning blue at the tips, long tail plumes ---------- */
const KB4 = [['root', -1, [0, 0, 0]], ['n0', 0, [0.38, 0.1, 0]], ['h0', 1, [0.84, 0.36, 0]], ['n1', 0, [0.32, 0.08, 0.14]], ['h1', 3, [0.66, 0.3, 0.44]], ['n2', 0, [0.32, 0.08, -0.14]], ['h2', 5, [0.66, 0.3, -0.44]]];
function kfGeo4() {
  if (BX.geo.kf4) return BX.geo.kf4;
  const I1 = bxC('#2c2858'), I0 = bxC('#0e0c22'), IH = bxC('#5a54a0'), Cy = bxC('#7ae8ff');
  const pr = [bxE(0, [0, 0, 0], [0.5, 0.3, 0.33]), bxE(0, [0.2, -0.03, 0], [0.32, 0.3, 0.29], 0.1), bxE(0, [-0.42, 0.01, 0], [0.26, 0.14, 0.18], 0.1)];
  for (const [n, h, a, b, L] of [[1, 2, [0.36, 0.1, 0], [0.84, 0.34, 0], 1], [3, 4, [0.3, 0.08, 0.14], [0.66, 0.29, 0.44], 0.85], [5, 6, [0.3, 0.08, -0.14], [0.66, 0.29, -0.44], 0.85]]) {
    pr.push(bxCap(n, a, [(a[0] + b[0]) / 2 + 0.04, (a[1] + b[1]) / 2 + 0.06, (a[2] + b[2]) / 2], 0.13 * L, 0.09 * L, 0.08), bxCap(n, [(a[0] + b[0]) / 2 + 0.04, (a[1] + b[1]) / 2 + 0.06, (a[2] + b[2]) / 2], b, 0.09 * L, 0.075 * L, 0.06),
      bxE(h, [b[0] + 0.06 * L, b[1] + 0.03, b[2]], [0.15 * L, 0.11 * L, 0.1 * L], 0.06)); }
  const rune = (x, y, z) => x < 0.4 && x > -0.5 ? 1 - bxSS(0.02, 0.05, Math.abs(bxNoise(x * 6, y * 6 + 3, z * 6))) : 0;
  const body = bxSculpt({ h: 0.024, prims: pr, bones: KB4.length, sig: 0.04,
    cuts: [{ f: (x, y, z) => { let d = 9; for (const [hx, hy, hz, L] of [[0.9, 0.4, 0, 1], [0.71, 0.33, 0.44, 0.85], [0.71, 0.33, -0.44, 0.85]]) for (const s of [-1, 1]) d = Math.min(d, Math.hypot(x - hx - 0.05 * L, y - hy, z - hz - s * 0.07 * L) - 0.025 * L); return d; }, k: 0.01 }],
    detail: (x, y, z) => 0.006 * Math.sin(x * 50 + Math.sin(z * 30) * 2) * (y > -0.1 ? 1 : 0.4),
    color: (x, y, z, nx, ny) => { let c = bxMix3(I0, I1, bxSS(-0.25, 0.15, y)); c = bxMix3(c, IH, 0.35 * bxSS(0.3, 0.9, ny)); const r = rune(x, y, z); return r > 0.3 ? bxMix3(c, Cy, r * 0.8) : c; },
    glow: rune });
  const pale = bxC('#d8d4ea'), beaks = [], crests = [], talons = [], fl = kfFlame('#2a4ab8', '#bff6ff');
  for (const [hx, hy, hz, L] of [[0.9, 0.39, 0, 1], [0.71, 0.32, 0.44, 0.85], [0.71, 0.32, -0.44, 0.85]]) { const cr = []; crests.push(cr); beaks.push(bxStrand([[hx + 0.1 * L, hy, hz], [hx + 0.24 * L, hy - 0.01, hz], [hx + 0.32 * L, hy - 0.06 * L, hz], [hx + 0.3 * L, hy - 0.1 * L, hz]], 0.05 * L, 0.004, 6, 10, () => pale));
    for (let q = 0; q < 4; q++) cr.push(bxStrand([[hx, hy + 0.08 * L, hz + (q - 1.5) * 0.025], [hx - 0.1 * L, hy + 0.22 * L, hz + (q - 1.5) * 0.04], [hx - 0.3 * L, hy + 0.28 * L + q * 0.02, hz + (q - 1.5) * 0.07]], 0.03 * L, 0.002, 5, 8, fl)); }
  for (const s of [1, -1]) for (let c = -1; c <= 1; c++) talons.push(bxStrand([[0.0, -0.5, s * 0.12 + c * 0.03], [0.08, -0.54, s * 0.12 + c * 0.05], [0.1, -0.6, s * 0.12 + c * 0.06]], 0.018, 0.002, 5, 4));
  const fW = (k, n) => k / (n - 1), arm = [], hand = [], gC = [bxC('#14122e'), bxC('#3a3478'), bxC('#9af0ff')];
  for (let k = 0; k < 7; k++) { const zz = 0.08 + k * 0.075, t = fW(k, 7); const g1 = bxFeather(0.55 + t * 0.12, 0.075, gC[0], gC[1], gC[2]); g1.rotateY(-0.12 - t * 0.1); g1.translate(-0.02, -0.01, zz); arm.push(g1);
    const g2 = bxFeather(0.26, 0.065, gC[0], gC[0], gC[1], 0.05); g2.rotateY(-0.2); g2.translate(0.02, 0.015, zz); arm.push(g2); }
  for (let k = 0; k < 9; k++) { const t = fW(k, 9), L = 0.75 + t * 0.35 - (t > 0.75 ? (t - 0.75) * 0.9 : 0); const g = bxFeather(L, 0.08, gC[0], gC[1], gC[2], 0.1); g.rotateY(-0.2 - t * 1.25); g.translate(0, -0.005 + t * 0.01, 0.04 + t * 0.32); hand.push(g); }
  return BX.geo.kf4 = { body, beaks, crests: crests.map(bxMerge), talons: bxMerge(talons), arm: bxMerge(arm), hand: bxMerge(hand) };
}
function kfMk4() {
  const g = new THREE.Group(), U = { f: 4, wings: [], plumes: [] }; g.userData = U; const GG = kfGeo4(); const rig = new THREE.Group(); g.add(rig); U.rig = rig;
  const hide = bxGlowAttr(bxStd({ vertexColors: true, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.6 }), '#7ae8ff'); U.hideM = hide;
  const S = bxSkin(GG.body, hide, KB4); U.B = S.B; rig.add(S.mesh);
  const off = (b, mesh) => { const a = S.at[b]; S.B[b].add(mesh); mesh.position.set(-a[0], -a[1], -a[2]); return mesh; };
  const bone = bxStd({ vertexColors: true, roughness: 0.3 }), fire = bxStd({ vertexColors: true, roughness: 0.5, emissive: '#2a7aff', emissiveIntensity: 0.9, transparent: true, opacity: 0.92 });
  U.crests = []; ['h0', 'h1', 'h2'].forEach((b, i) => { off(b, kfM(GG.beaks[i], bone)); U.crests.push(off(b, kfM(GG.crests[i], fire))); }); /* each head's hooked beak and ghost-fire crest ride on its bone */
  kfM(GG.talons, bxStd({ color: '#1a1820', roughness: 0.25, metalness: 0.5 }), rig);
  const eyeM = bxStd({ color: '#c8f8ff', emissive: '#40d8ff', emissiveIntensity: 2, roughness: 0.1 }); U.eyes = [];
  for (const [b, hx, hy, hz, L] of [['h0', 0.9, 0.4, 0, 1], ['h1', 0.71, 0.33, 0.44, 0.85], ['h2', 0.71, 0.33, -0.44, 0.85]]) for (const s of [-1, 1]) U.eyes.push(bxAt(S, b, kfM(new THREE.SphereGeometry(0.03 * L, 10, 8), eyeM), [hx + 0.05 * L, hy, hz + s * 0.07 * L]));
  const feat = bxStd({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, emissive: '#0a2a40', emissiveIntensity: 0.5 });
  for (const zz of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(0.08, 0.1, zz * 0.2); sh.scale.setScalar(0.8); rig.add(sh); const arm = new THREE.Group(); sh.add(arm); const am = kfM(GG.arm, feat, arm);
    const hand = new THREE.Group(); hand.position.set(0, 0, zz * 0.58); arm.add(hand); const hm = kfM(GG.hand, feat, hand); if (zz < 0) { am.scale.z = -1; hm.scale.z = -1; } U.wings.push({ sh, arm, hand, z: zz }); }
  const pC = [bxC('#1a1638'), bxC('#3a3478'), bxC('#9af0ff')];
  for (let k = 0; k < 3; k++) { const n = 16, pos = new Float32Array((n + 1) * 9), col = new Float32Array((n + 1) * 9), idx = [];
    for (let i = 0; i <= n; i++) { const t = i / n, c = t < 0.7 ? bxMix3(pC[0], pC[1], t / 0.7) : bxMix3(pC[1], pC[2], (t - 0.7) / 0.3); for (let j = 0; j < 3; j++) col.set(c, (i * 3 + j) * 3); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, feat); m.frustumCulled = false; rig.add(m); U.plumes.push({ geo, n, k }); }
  return g;
}
function kfTick4(z, g, dt, C) {
  const U = g.userData, B = U.B, { amp, t } = C, sw = C.swing, fr = 5 + amp * 2.2, fl = Math.sin(t * fr), fl2 = Math.sin(t * fr - 0.7);
  for (const Wg of U.wings) { const s = Wg.z; if (C.stg) { Wg.sh.rotation.set(s * 0.9, 0.3 * s, -0.4); Wg.hand.rotation.set(s * 1.2, 0, 0); continue; } /* (round 76) shot down: wings crumpled */ Wg.sh.rotation.set(-s * ((fl * 0.6 + 0.3) * (1 - sw) + sw * 1.0), -s * (sw * 0.8 - 0.05), -0.08 + sw * 0.3); Wg.hand.rotation.set(-s * fl2 * 0.45 * (1 - sw), s * sw * 0.4, 0); }
  U.rig.position.y = fl * 0.07; U.rig.rotation.z = -clamp(amp * 0.12, 0, 0.25) - sw * 0.45;
  for (const [n, h, k] of [[B.n0, B.h0, 0], [B.n1, B.h1, 1], [B.n2, B.h2, 2]]) { bxR(n, Math.sin(t * 1.7 + k * 2) * 0.12, Math.sin(t * 1.1 + k * 2.4) * 0.18, Math.sin(t * 1.4 + k) * 0.08 - sw * 0.3); bxR(h, 0, 0, Math.sin(t * 2.3 + k) * 0.08 + sw * 0.2); }
  U.crests.forEach((c, i) => { const k = 1 + Math.sin(W.t * 12 + i * 2) * 0.1 + sw * 0.3; c.scale.set(1, k, 1); });
  if (U.hideM.userData.glowU) U.hideM.userData.glowU.value = 0.7 + Math.sin(t * 3) * 0.25 + sw * 0.6;
  for (const Pl of U.plumes) { const pos = Pl.geo.attributes.position.array, k = Pl.k, sp2 = (k - 1) * 0.3, L = 1.7 + (k === 1 ? 0.3 : 0); let x = -0.55, y = 0.0, zz = (k - 1) * 0.05;
    for (let i = 0; i <= Pl.n; i++) { const tt = i / Pl.n, d = L / Pl.n, a = sp2 * (0.4 + tt), wave = Math.sin(t * 3 - tt * 4 + k) * 0.25 * tt; if (i) { x -= Math.cos(a) * d; zz += Math.sin(a) * d * 0.9; y += (-0.2 * tt + wave) * d; }
      const w = (0.03 + 0.045 * Math.sin(Math.PI * tt)) * (tt > 0.82 ? 1.8 : 1); for (let j = 0; j < 3; j++) { const o = (j - 1) * w, q = (i * 3 + j) * 3; pos[q] = x - Math.sin(a) * o * 0.3; pos[q + 1] = y + Math.abs(j - 1) * 0.01; pos[q + 2] = zz + Math.cos(a) * o; } }
    Pl.geo.attributes.position.needsUpdate = true; Pl.geo.computeVertexNormals(); }
}

const KF_MK = [kfMk0, kfMk1, kfMk2, kfMk3, kfMk4], KF_TICK = [kfTick0, kfTick1, kfTick2, kfTick3, kfTick4], KF_SCALE = [1.3, 1.15, 1.25, 1.2, 1.35];
function mkKingForm(f) {
  const g = KF_MK[f](), root = new THREE.Group(); root.add(g); root.userData = { g, f, mats: [] };
  const ms = new Set(); root.traverse(o => { if (!o.isMesh) return; if (o.material.blending !== THREE.AdditiveBlending && !o.material.transparent) o.castShadow = true; ms.add(o.material); });
  for (const m of ms) { m.userData.op = m.opacity; m.userData.tr = m.transparent; root.userData.mats.push(m); }
  root.visible = false; return root;
}
/* cloaked: every material fades (the glow and the fire too, so a hidden snake gives nothing away) */
function kfSetAlpha(R, a) { if (R._a === a) return; R._a = a; for (const m of R.mats) { const tr = a < 0.99 || m.userData.tr; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m.userData.op * a; if (m.blending !== THREE.AdditiveBlending) m.depthWrite = a >= 0.99; } }
/* (round 78) a hit flash: the emissive of every material goes hot for a moment */
function kfFlash(R, k) { if (R._fl === k) return; R._fl = k; for (const m of R.mats) { if (!m.emissive) continue; if (!m.userData.em0) m.userData.em0 = m.emissive.clone(); m.emissive.copy(m.userData.em0).lerp(KF_FLC, k); } }
const KF_FLC = new THREE.Color('#ffe2c8');
function kfForm(f) { if (!KF.forms[f]) { KF.forms[f] = mkKingForm(f); KF.g.add(KF.forms[f]); } return KF.forms[f]; }
// every frame, for the live king (drawZombies hands it over)
function drawKing(z, corpse, dt) {
  if (corpse) return; /* the king's body just goes (it comes back far away) */
  if (!KF.g) { KF.g = new THREE.Group(); SCN.add(KF.g); KF.ring = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d27aff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); KF.g.add(KF.ring);
    KF.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false })); KF.g.add(KF.shadow); }
  KF.seen = W.t; const O = W.obj || {}, f = clamp(O.kf | 0, 0, 4), mine = typeof zkMe === 'function' && zkMe();
  if (KF.cur !== f) { if (KF.cur >= 0) KF.puffT = W.t; KF.cur = f; const R = kfForm(f); KF.forms.forEach(m => { if (m) m.visible = m === R; });
    if (!KF.warm) { KF.warm = 1; [0, 1, 2, 3, 4].forEach((k, i) => setTimeout(() => { if (KF.g && !KF.forms[k]) kfForm(k); }, 700 + i * 500)); } } /* the rest are sculpted a moment later, one at a time */
  const R = KF.forms[f], g = R.userData.g, kp = W.p[W.kp] || {};
  if (z._f == null) { z._f = z.face || 0; z._px = z.x; z._py = z.y; z._spd = 0; }
  const sp = dt > 0 ? Math.min(14, Math.hypot(z.x - z._px, z.y - z._py) / dt) : 0; z._px = z.x; z._py = z.y; z._spd = lerp(z._spd, sp, Math.min(1, dt * 8)); z._f = angLerp(z._f, z.face || 0, Math.min(1, dt * 10));
  let atk = z.atk > 0 ? clamp(z.atk / 0.45, 0, 1) : 0; const Lp = VS.zk.leap;
  if (O.wu && O.wu.t > W.t && (O.wu.f | 0) === f) atk = 1 - (f === 0 ? 0.3 : 0.35) * clamp(1 - (O.wu.t - W.t) / (O.wu.w || 0.2), 0, 1); /* (round 76) winding up: the arm rises (or the head draws back) before the hit lands */
  const C = { amp: clamp(z._spd / 4, 0, 1.4), t: W.t, atk, u: 1 - atk, swing: Math.sin((1 - atk) * Math.PI) * (atk > 0 ? 1 : 0), chg: !!kp.kChg, night: W.phase === 'night',
    roar: (() => { if (O.shd !== KF.shd) { if (O.shd > W.t) KF.roarT = W.t; KF.shd = O.shd; } const r = W.t - (KF.roarT || -9); return r < 1.4 ? Math.sin(r / 1.4 * Math.PI) : 0; })(), leap: O.pj && O.pj.f === 0 && f === 0 ? (W.t < O.pj.t1 ? 0.25 * clamp(1 - (O.pj.t1 - W.t) / Lp.crouch, 0, 1) : 0.25 + 0.75 * clamp((W.t - O.pj.t1) / Lp.T, 0, 1)) : 0, stg: O.stg > W.t }; /* (round 76) crouch, then the air */
  KF.g.visible = true; KF.g.position.set(z.x, z.z, z.y); R.rotation.set(0, -z._f, 0);
  const clT = (z.ck || z.ckF) ? (mine ? 0.35 : 0.18) : 1, U = R.userData; U.cka = U.cka == null ? clT : clT > U.cka ? clT : Math.max(clT, U.cka - (dt || 0.016) / 0.9); const cl = +U.cka.toFixed(2); kfSetAlpha(U, cl); /* (round 78) it fades out over ~0.9 s (comes back at once) */ /* cloaked: faint on your own screen, a shimmer on theirs (beyond 5 cells it isn't drawn at all — vsReveal / zSeen) */
  const pf = W.t - KF.puffT, s0 = KF_SCALE[f] * (pf < 0.25 ? 0.6 + pf * 1.6 : 1) * (1 + 0.08 * Math.max(0, 1 - (W.t - (RND.khT || -9)) / 0.16)); R.scale.setScalar(s0); kfFlash(R.userData, +Math.max(0, 1 - (W.t - (RND.khT || -9)) / 0.14).toFixed(2)); /* (round 78) a hit: punch + flash (was ×1.04 on the host only) */
  KF_TICK[f](z, g, dt, C);
  R.rotation.x = C.stg ? Math.sin(W.t * 11) * 0.1 : 0; R.rotation.z = C.stg ? Math.sin(W.t * 7) * 0.06 : 0; /* (round 76) staggered: it reels */
  kfCdTag(z, f, mine, cl);
  KF.ring.visible = f !== 4; KF.ring.material.opacity = (O.shd > W.t ? 0.5 : 0.14 + 0.06 * Math.sin(W.t * 4)) * cl; KF.ring.scale.setScalar((f === 0 ? 1.5 : f === 3 ? 1.1 : 0.95) * (O.shd > W.t ? 1.5 + 0.1 * Math.sin(W.t * 9) : 1)); KF.ring.position.y = 0.05;
  KF.shadow.visible = f === 4; if (f === 4) { KF.shadow.position.y = -(z.z - surfZ(z.x, z.y, z.L)) + 0.05; KF.shadow.material.opacity = 0.3 * cl; KF.shadow.scale.setScalar(1.3); }
}
/* (round 76) over the king on the survivors' screens: is this form's gap-closer ready? (跃斩 / 冲锋 / 窜咬 / 毒舌 / 俯冲) */
const KF_CD = [['跃斩', O => O.lsC], ['冲锋', O => O.ce && O.ce[3]], ['窜咬', O => O.lsC], ['毒舌', O => O.tgC], ['俯冲', O => O.dvC]];
function kfCdTag(z, f, mine, cl) {
  let el = KF.tag; if (!el) { el = KF.tag = document.createElement('div'); el.id = 'kCdTag'; el.style.cssText = 'position:fixed;pointer-events:none;z-index:6;transform:translate(-50%,-100%);font:700 12px/1.2 system-ui,sans-serif;padding:2px 7px;border-radius:9px;white-space:nowrap;text-shadow:0 1px 2px #000'; document.body.appendChild(el); setInterval(() => { if (performance.now() - (KF.tagSeen || 0) > 300) el.style.display = 'none'; }, 250); } /* off the screen or out of the game: gone */
  const O = W.obj || {}; if (mine || cl < 1 || z.hidden || !KF.g.visible) { el.style.display = 'none'; return; }
  const [n, get] = f === 1 && W.phase === 'night' && !VS.zk.sqOff ? ['扑咬', O => O.lsC] : KF_CD[f], /* (round 88) the wolf's 扑咬 at night */ t = (get(O) || 0) - W.t, [sx, sy] = w2s(z.x, z.y, z.z + (VS.zk.forms[f].h || 1.5) * (KF_SCALE[f] || 1) + 0.4); KF.tagSeen = performance.now();
  if (!(sx > -50 && sx < VW + 50 && sy > -50 && sy < VH + 50)) { el.style.display = 'none'; return; }
  const st = O.stg > W.t ? '破绽 ×1.5' : t > 0.05 ? n + ' ' + t.toFixed(1) + 's' : n + ' 就绪';
  el.style.display = 'block'; el.style.left = sx + 'px'; el.style.top = sy + 'px'; el.textContent = st;
  el.style.background = O.stg > W.t ? 'rgba(255,211,106,.85)' : t > 0.05 ? 'rgba(40,36,52,.75)' : 'rgba(190,60,240,.85)'; el.style.color = O.stg > W.t ? '#2a1a00' : '#fff';
}
function kingSweep() { if (KF.g && W && !(W.t - (KF.seen || -99) < 0.15)) { KF.g.visible = false; if (KF.tag) KF.tag.style.display = 'none'; } }
