/* ===================== real-time 3D companions (round 11) =====================
   Each companion is a GLB baked from the VRoid kitbash (tools/export_glb.js → tools/compress.mjs): rest pose, design bone scales
   baked in, MToon replaced by toon materials, plus per-part humanoid bone maps and expression→morph binds in the node extras.
   three.js comes from jsDelivr (+esm keeps one shared instance). One WebGL renderer draws every visible stage and copies the
   pixels into that stage's own 2D canvas, so pages keep normal DOM layering. Frame rate follows SET.anim (0 still images,
   1 only when touched, 2 power-saving 12 fps, 3 smooth 30 fps). */
const Y3 = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
  const BASE = typeof MODEL_BASE !== 'undefined' ? MODEL_BASE : 'models/';
  const HAS = new Set(typeof MODEL_NAMES !== 'undefined' ? MODEL_NAMES : []);
  let L = null, LP = null, R = null, RW = 0, RH = 0, GRAD = null, failed = false;
  const tmpl = {}, stages = new Set();
  function lib() {
    if (L) return Promise.resolve(L);
    return LP || (LP = Promise.all([import(CDN + '/+esm'), import(CDN + '/examples/jsm/loaders/GLTFLoader.js/+esm'), import(CDN + '/examples/jsm/libs/meshopt_decoder.module.js/+esm'), import(CDN + '/examples/jsm/utils/SkeletonUtils.js/+esm')])
      .then(([T, G, M, SU]) => (L = { T, GLTFLoader: G.GLTFLoader, MD: M.MeshoptDecoder, SU }))
      .catch(e => { failed = true; console.warn('3D unavailable', e); throw e; }));
  }
  const has = id => HAS.has(id) && !failed && (SET.anim || 0) > 0;
  function renderer(w, h) {
    const T = L.T;
    if (!R) { try { R = new T.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false }); } catch (e) { failed = true; throw e; } R.outputColorSpace = T.SRGBColorSpace; R.setClearColor(0, 0); R.setPixelRatio(1); }
    if (w > RW || h > RH) { RW = Math.max(w, RW); RH = Math.max(h, RH); R.setSize(RW, RH, false); }
    return R;
  }
  function gradient() {
    if (GRAD) return GRAD; const T = L.T, d = new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]);
    GRAD = new T.DataTexture(d, 2, 1, T.RGBAFormat); GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.needsUpdate = true; return GRAD;
  }
  function outlineMat(src) {
    const T = L.T, m = new T.MeshBasicMaterial({ color: src.color || 0x201418, side: T.BackSide });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.0022;'); };
    m.userData.outline = 1; return m;
  }
  function prep(root) {
    const T = L.T, conv = new Map();
    root.traverse(o => {
      if (!o.isMesh) return; o.frustumCulled = false;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const out = ms.map(x => {
        if (conv.has(x)) return conv.get(x);
        let m;
        if (x.name === 'OUTLINE') m = outlineMat(x);
        else { m = new T.MeshToonMaterial({ name: x.name, map: x.map, color: x.color, gradientMap: gradient(), transparent: x.transparent, alphaTest: x.alphaTest, side: x.side, depthWrite: x.depthWrite });
          if (x.emissiveMap) { m.emissiveMap = x.emissiveMap; m.emissive = x.emissive; } }
        conv.set(x, m); return m;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    });
  }
  function load(id) {
    return tmpl[id] || (tmpl[id] = lib().then(() => new Promise((res, rej) => {
      const ld = new L.GLTFLoader(); ld.setMeshoptDecoder(L.MD);
      ld.load(BASE + id + '.glb', g => { prep(g.scene); res(g.scene); }, undefined, rej);
    })).catch(e => { delete tmpl[id]; throw e; }));
  }
  /* ---------- rig: normalized-humanoid rotations → raw bones (same maths as three-vrm's VRMHumanoidRig) ---------- */
  function rig(model) {
    const T = L.T, parts = [];
    const roots = []; model.traverse(o => { if (o.userData && o.userData.hum) roots.push(o); });
    for (const p of roots) {
      const ud = p.userData || {}, hum = {};
      p.updateMatrixWorld(true);
      const pInv = new T.Quaternion(); p.getWorldQuaternion(pInv); pInv.invert();
      for (const [b, n] of Object.entries(ud.hum || {})) {
        let node = p.getObjectByName(n);
        if (!node) { const re = new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_\\d+$'); p.traverse(o => { if (!node && o.isBone && re.test(o.name)) node = o; }); } /* GLTFLoader renames duplicate node names (donor skeletons) */
        if (!node) continue;
        const pw = new T.Quaternion(); if (node.parent) node.parent.getWorldQuaternion(pw); pw.premultiply(pInv);
        hum[b] = { node, rest: node.quaternion.clone(), pw, pwi: pw.clone().invert(), rp: node.position.clone() };
      }
      const ex = {};
      for (const [e0, L2] of Object.entries(ud.ex || {})) { const e = /^surprised$/i.test(e0) ? 'surprised' : e0; ex[e] = L2.map(([mn, i, w]) => { const ms = []; p.traverse(o => { if (o.isMesh && (o.name === mn || (o.parent && o.parent.name === mn))) ms.push(o); }); return [ms, i, w]; }); }
      parts.push({ root: p, hum, ex, align: ud.align, body: ud.body, base: p.position.clone() });
    }
    return parts;
  }
  const _q = () => new L.T.Quaternion(), _e = () => new L.T.Euler();
  /* ---------- poses: [x,y,z] euler on normalized bones; left side mirrors right by (x, -y, -z) ---------- */
  const IDLE = { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, 0, -1.22], leftLowerArm: [0, 0.25, 0], rightLowerArm: [0, -0.25, 0], leftUpperLeg: [0, 0, 0.04], rightUpperLeg: [0, 0, -0.04] };
  const sin = Math.sin, cos = Math.cos, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), env = (t, a, b) => ease(t / a) * ease((1 - t) / b);
  /* each anim: (u = 0..1 progress, s = seconds) → {b: bones, hy: hips drop, hz: forward, hx: sideways, ex: expressions}.
     Calibrated on this rig: spine/chest/neck x+ = lean/look BACK (x− = forward/down); right arm y+ = forward (left arm y−);
     right forearm y− bends forward, z+ lifts it up; upper leg x+ = forward; lower leg x− = knee bend. */
  const ANIM = {
    idle: { d: 0, f: (u, s) => ({ b: { spine: [-0.02 * sin(s * 1.6), 0.05 * sin(s * 0.5), 0], chest: [-0.015 * sin(s * 1.6 + 0.6), 0, 0], neck: [-0.04, 0.08 * sin(s * 0.37), 0.04 * sin(s * 0.53)], hips: [0, 0, 0.025 * sin(s * 0.8)],
      leftUpperArm: [0, 0, 1.22 + 0.03 * sin(s * 1.6)], rightUpperArm: [0, 0, -1.22 - 0.03 * sin(s * 1.6)] }, ex: {} }) },
    /* ---- extra idle actions (round 12): flirty for most, a cute version for the cute-coded ones (c = cute) ---- */
    stretch: { d: 3.8, f: (u, s, c) => { const k = env(u, 0.22, 0.25), sb = sin(u * Math.PI * 2) * ease((u - 0.25) / 0.15) * ease((0.9 - u) / 0.15), yawn = env((u - 0.18) / 0.4, 0.3, 0.4) * (u > 0.18 && u < 0.58 ? 1 : 0);
      return { b: { leftUpperArm: [0, -0.35 * k, 1.22 - 2.75 * k], rightUpperArm: [0, 0.35 * k, -1.22 + 2.75 * k], leftLowerArm: [0, 0.25 + 0.75 * k, 0], rightLowerArm: [0, -0.25 - 0.75 * k, 0],
        spine: [0.1 * k, 0, 0.2 * sb], chest: [0.12 * k, 0, 0.08 * sb], neck: [0.2 * k, 0, -0.1 * sb], hips: [0, 0, (c ? 0 : -0.07) * sb],
        leftUpperLeg: [0, 0, 0.04 + (c ? 0 : 0.04) * sb], rightUpperLeg: [0, 0, -0.04 + (c ? 0 : 0.04) * sb], rightLowerLeg: [(c ? 0 : -0.12) * k * (0.5 + 0.5 * sb), 0, 0] },
        hy: (c ? 0.025 : 0.012) * k, hx: (c ? 0 : 0.03) * sb, ex: { blink: 0.9 * k, aa: 0.7 * yawn, relaxed: 0.5 * k * (1 - yawn), happy: (c ? 0.5 : 0.2) * ease((u - 0.75) / 0.15) } }; } },
    legs: { d: 4.4, f: (u, s, c) => { const k = env(u, 0.2, 0.22), bob = sin(s * 4.2), wk = env((u - 0.35) / 0.4, 0.2, 0.3) * (u > 0.35 && u < 0.75 ? 1 : 0);
      if (c) return { b: { rightUpperLeg: [-0.12 * k, 0, -0.04], rightLowerLeg: [(-1.9 - 0.25 * bob) * k, 0, 0], leftLowerLeg: [-0.08 * k, 0, 0],
          rightUpperArm: [0, 0.55 * k, -1.22 + 0.1 * k], leftUpperArm: [0, -0.55 * k, 1.22 - 0.1 * k], rightLowerArm: [0, 1.25 * k, 0.35 * k], leftLowerArm: [0, -1.25 * k, -0.35 * k],
          spine: [-0.08 * k, 0, 0.06 * k], neck: [0, 0.05 * k, 0.2 * k] }, hy: -0.01 * k, ex: { happy: 0.85 * k, blinkLeft: wk } };
      return { b: { rightUpperLeg: [-0.18 * k, 0, -0.06 * k], rightLowerLeg: [(-2.15 - 0.2 * bob) * k, 0, 0], leftLowerLeg: [-0.06 * k, 0, 0], leftUpperLeg: [0, 0, 0.04 + 0.03 * k],
        hips: [0, -0.18 * k, 0.07 * k], spine: [-0.14 * k, 0.12 * k, -0.05 * k], chest: [-0.04 * k, 0.06 * k, 0], neck: [0.06 * k, -0.1 * k, 0.16 * k],
        rightUpperArm: [0, -0.7 * k, -1.22 + 0.05 * k], rightLowerArm: [0, -0.25 - 0.5 * k, 0],
        leftUpperArm: [0, -1.15 * k, 1.22 - 0.75 * k], leftLowerArm: [0, 0.25 * (1 - k), -2.3 * k * (1 - 0.15 * wk)] },
        hx: 0.03 * k, hy: -0.012 * k, ex: { happy: 0.35 * k, relaxed: 0.3 * k, blinkRight: wk, ou: 0.5 * k * (1 - wk) } }; } },
    sway: { d: 4.0, f: (u, s, c) => { const k = env(u, 0.18, 0.2), w = sin(s * 3.4), wk = Math.max(0, w) ** 6 * k;
      if (c) return { b: { hips: [0, 0, 0.1 * k * w], spine: [0, 0, -0.14 * k * w], neck: [0, 0, 0.18 * k * w],
          rightUpperArm: [0, 0.45 * k, -1.22 + 0.05 * k], leftUpperArm: [0, -0.45 * k, 1.22 - 0.05 * k], rightLowerArm: [0, 1.35 * k, 0.15 * k], leftLowerArm: [0, -1.35 * k, -0.15 * k],
          rightUpperLeg: [0, 0, -0.04 + 0.06 * k * w], leftUpperLeg: [0, 0, 0.04 + 0.06 * k * w] }, hy: 0.018 * k * Math.abs(sin(s * 6.8)), hx: 0.02 * k * w, ex: { happy: 0.8 * k } };
      return { b: { hips: [0, 0.2 * k * w, 0.13 * k * w], spine: [0, -0.15 * k * w, -0.13 * k * w], chest: [0, -0.05 * k * w, -0.03 * k * w], neck: [0.04 * k, 0.06 * k * w, 0.1 * k],
        rightUpperArm: [0.15 * k, 0, -1.22 + 0.27 * k], leftUpperArm: [0.15 * k, 0, 1.22 - 0.27 * k], rightLowerArm: [0, -0.25 - 1.25 * k, 0], leftLowerArm: [0, 0.25 + 1.25 * k, 0],
        leftUpperLeg: [0, 0, 0.04 + 0.05 * k * w], rightUpperLeg: [0.08 * k * (0.5 - 0.5 * w), 0, -0.04 + 0.05 * k * w], rightLowerLeg: [-0.3 * k * (0.5 - 0.5 * w), 0, 0], leftLowerLeg: [-0.3 * k * (0.5 + 0.5 * w), 0, 0] },
        hx: 0.04 * k * w, hy: -0.01 * k, ex: { relaxed: 0.45 * k, happy: 0.3 * k, blinkRight: wk } }; } },
    hair: { d: 3.6, f: (u, s, c) => { const k = env(u, 0.22, 0.25), fl = ease((u - 0.2) / 0.3) * (1 - ease((u - 0.6) / 0.3));
      if (c) return { b: { rightUpperArm: [0, 1.15 * k, -1.22 + 0.85 * k], leftUpperArm: [0, -1.15 * k, 1.22 - 0.85 * k], rightLowerArm: [0, -0.25 * (1 - k), 2.0 * k], leftLowerArm: [0, 0.25 * (1 - k), -2.0 * k],
          neck: [0, 0, 0.22 * k * sin(s * 2.6)], spine: [-0.05 * k, 0, 0.05 * k * sin(s * 2.6)] }, hy: 0.015 * k * Math.abs(sin(s * 5.2)), ex: { happy: 0.9 * k } };
      return { b: { rightUpperArm: [0, 0.35 * k, -1.22 + 2.35 * k], rightLowerArm: [0, 1.95 * k, 0.2 * k], leftUpperArm: [0.15 * k, 0, 1.22 - 0.27 * k], leftLowerArm: [0, 0.25 + 1.25 * k, 0],
        hips: [0, 0.1 * k, -0.1 * k], spine: [0.04 * k, -0.08 * k, 0.1 * k], chest: [0.05 * k, 0, 0.04 * k], neck: [0.1 * k - 0.08 * fl, 0.15 * fl, -0.14 * k],
        leftUpperLeg: [0, 0, 0.04 - 0.04 * k], rightUpperLeg: [0.12 * k, 0, -0.04 - 0.04 * k], rightLowerLeg: [-0.35 * k, 0, 0] },
        hx: -0.035 * k, ex: { relaxed: 0.6 * k, blink: 0.35 * k, happy: 0.2 * k } }; } },
    kiss: { d: 3.0, f: (u, s, c) => { const k = env(u, 0.15, 0.25), a = ease(u / 0.25) * (1 - ease((u - 0.42) / 0.12)), t = ease((u - 0.42) / 0.15) * (1 - ease((u - 0.8) / 0.2));
      return { b: { leftUpperArm: [0, -1.15 * a - 1.3 * t, 1.22 - 0.75 * a - 1.0 * t], leftLowerArm: [0, 0.25 * (1 - a - t), -2.35 * a - 0.35 * t], rightUpperArm: [c ? 0 : 0.15 * k, c ? -0.4 * k : 0, -1.22 + (c ? 0.15 : 0.27) * k], rightLowerArm: [0, -0.25 - (c ? 0.6 : 1.25) * k, 0],
        spine: [-0.06 * t, 0.1 * a - 0.1 * t, 0], neck: [0.05 * a, 0, (c ? 0.2 : 0.12) * k], hips: [0, 0, (c ? 0 : 0.06) * k] },
        hx: (c ? 0 : 0.02) * k, hy: (c ? 0.02 * t : 0), ex: { ou: 0.85 * a, blinkRight: a + t, happy: (c ? 0.9 : 0.6) * t, relaxed: 0.3 * a } }; } },
    lookback: { d: 3.6, f: (u, s, c) => { const k = env(u, 0.25, 0.28), wk = env((u - 0.4) / 0.35, 0.25, 0.3) * (u > 0.4 && u < 0.75 ? 1 : 0);
      return { b: { hips: [0, 0.95 * k, 0.04 * k], spine: [0.04 * k, -0.3 * k, -0.06 * k], chest: [0, -0.22 * k, 0], neck: [0.04 * k, -0.42 * k, -0.12 * k], head: [0, -0.1 * k, 0],
        rightUpperArm: [c ? 0 : 0.15 * k, c ? -0.4 * k : 0, -1.22 + (c ? 0.2 : 0.27) * k], rightLowerArm: [0, -0.25 - (c ? 0.7 : 1.25) * k, 0], leftUpperArm: [0, c ? 0.4 * k : -0.2 * k, 1.22 - 0.1 * k], leftLowerArm: [0, 0.25 - (c ? 1.0 : 0.6) * k, 0],
        leftUpperLeg: [0.1 * k, 0, 0.04], leftLowerLeg: [-0.3 * k, 0, 0] },
        hy: -0.008 * k, ex: { happy: (c ? 0.8 : 0.4) * k, relaxed: c ? 0 : 0.3 * k, blinkLeft: c ? 0 : wk } }; } },
    lean: { d: 3.8, f: (u, s, c) => { const k = env(u, 0.22, 0.25), bob = sin(s * 3);
      if (c) return { b: { spine: [-0.32 * k, 0, 0.05 * k * bob], chest: [-0.1 * k, 0, 0], neck: [0.45 * k, 0, 0.15 * k],
          rightUpperArm: [0, 0.5 * k, -1.22 + 0.05 * k], leftUpperArm: [0, -0.5 * k, 1.22 - 0.05 * k], rightLowerArm: [0, 1.35 * k, 0.15 * k], leftLowerArm: [0, -1.35 * k, -0.15 * k],
          rightUpperLeg: [-0.05 * k, 0, -0.04], rightLowerLeg: [-0.9 * k * (0.5 + 0.5 * bob), 0, 0] }, hz: -0.03 * k, ex: { happy: 0.85 * k } };
      return { b: { spine: [-0.36 * k, 0.06 * k, 0], chest: [-0.12 * k, 0, 0], neck: [0.5 * k, 0, 0.12 * k], hips: [0, -0.12 * k, 0.03 * k],
        rightUpperArm: [0, 0.75 * k, -1.22 + 0.1 * k], leftUpperArm: [0, -0.75 * k, 1.22 - 0.1 * k], rightLowerArm: [0, 0.3 * k, 0], leftLowerArm: [0, -0.3 * k, 0],
        rightUpperLeg: [0.18 * k, 0, -0.04], rightLowerLeg: [-0.4 * k, 0, 0], leftLowerLeg: [-0.12 * k, 0, 0] },
        hz: -0.04 * k, hy: -0.03 * k, ex: { ou: 0.55 * k * (u < 0.6 ? 1 : 0), relaxed: 0.35 * k, happy: 0.5 * k * (u >= 0.6 ? 1 : 0), blinkLeft: u > 0.62 && u < 0.85 ? k : 0 } }; } },
    cal: { d: 0, f: () => ({ b: (typeof window !== 'undefined' && window.CALB) || {} }) },
    wave: { d: 2.6, f: (u, s) => { const k = env(u, 0.2, 0.25); return { b: { rightUpperArm: [0, 0.25 * k, -1.22 + 1.5 * k], rightLowerArm: [0, -0.25 * (1 - k), (1.5 + 0.35 * sin(s * 9)) * k], neck: [0, 0, -0.08 * k] }, ex: { happy: 0.8 * k } }; } },
    attack: { d: 0.8, f: u => { const a = ease(u / 0.35), b = ease((u - 0.35) / 0.2), r = ease((u - 0.65) / 0.35), w = a * (1 - b), st = b * (1 - r);
      return { b: { rightUpperArm: [0, -0.6 * w + 1.15 * st, -1.22 + 2.1 * w + 1.0 * st], rightLowerArm: [0, -0.25 - 1.2 * w, 1.0 * w], spine: [-0.15 * st, 0.3 * w - 0.35 * st, 0], chest: [-0.08 * st, 0.15 * w - 0.15 * st, 0],
        leftUpperArm: [0, -0.4 * (w + st), 1.22 - 0.5 * (w + st)], rightUpperLeg: [0.35 * st, 0, -0.04], rightLowerLeg: [-0.3 * st, 0, 0] }, hz: 0.32 * st, hy: -0.05 * st, ex: { angry: 0.75 * (w + st) } }; } },
    skill: { d: 1.15, f: u => { const k = env(u, 0.25, 0.3); return { b: { leftUpperArm: [0, -1.2 * k, 1.22 - 1.1 * k], rightUpperArm: [0, 1.2 * k, -1.22 + 1.1 * k], leftLowerArm: [0, 0.25 * (1 - k), 0], rightLowerArm: [0, -0.25 * (1 - k), 0], spine: [0.06 * k, 0, 0], neck: [0.06 * k, 0, 0] },
      hy: 0.02 * k, ex: { angry: 0.4 * k, surprised: 0.2 * k } }; } },
    hit: { d: 0.6, f: u => { const k = u < 0.15 ? ease(u / 0.15) : 1 - ease((u - 0.15) / 0.85); return { b: { spine: [0.3 * k, 0.12 * k, 0], chest: [0.15 * k, 0, 0], neck: [0.3 * k, 0, 0.1 * k], leftUpperArm: [0, 0.4 * k, 1.22 - 0.4 * k], rightUpperArm: [0, -0.4 * k, -1.22 + 0.4 * k], leftLowerArm: [0, 0.25 + 0.8 * k, 0], rightLowerArm: [0, -0.25 - 0.8 * k, 0] },
      hz: -0.18 * k, ex: { sad: 0.4 * k, blink: 0.6 * k, angry: 0.3 * k } }; } },
    ko: { d: 1.2, hold: 1, f: u => { const k = ease(u); return { b: { spine: [-0.35 * k, 0, 0.1 * k], neck: [-0.35 * k, 0, 0.1 * k], leftUpperLeg: [1.4 * k, 0, 0.1], rightUpperLeg: [1.4 * k, 0, -0.1], leftLowerLeg: [-2.3 * k, 0, 0], rightLowerLeg: [-2.3 * k, 0, 0], leftUpperArm: [0, -0.3 * k, 1.22], rightUpperArm: [0, 0.3 * k, -1.22], leftLowerArm: [0, 0.8 * k, 0], rightLowerArm: [0, -0.8 * k, 0] },
      hy: -0.44 * k, ex: { sad: 0.6 * k, blink: k } }; } },
    win: { d: 2.4, f: (u, s) => { const k = env(u, 0.15, 0.25); return { b: { rightUpperArm: [0, 0.1 * k, -1.22 + 2.5 * k], rightLowerArm: [0, -0.25 - 0.3 * k, 0], leftUpperArm: [0, -0.3 * k, 1.22 - 0.2 * k], leftLowerArm: [0, 0.25 + 1.3 * k, 0], spine: [0.08 * k, 0, 0.06 * k], neck: [0.1 * k, 0, -0.1 * k] },
      hy: 0.05 * k * Math.abs(sin(u * 9)), ex: { happy: k } }; } },
    shy: { d: 3.0, f: (u, s) => { const k = env(u, 0.2, 0.25); return { b: { rightUpperArm: [0, 1.2 * k, -1.22 + 0.72 * k], rightLowerArm: [0, -0.25 * (1 - k), 2.2 * k], leftUpperArm: [0, -1.2 * k, 1.22 - 0.72 * k], leftLowerArm: [0, 0.25 * (1 - k), -2.2 * k], neck: [-0.12 * k, 0.15 * k * sin(s * 2), 0.1 * k], spine: [-0.06 * k, 0, 0] },
      ex: { happy: 0.35 * k, relaxed: 0.3 * k } }; } }
  };
  const CUTE = new Set(['xuetuan', 'lizi', 'jiaoling', 'tuling', 'yingkui']);
  /* 玛瑙's huge sleeves tear when the arms rise: her arms keep only a little of any motion */
  const NOARMS = new Set(['manao']);
  const EXTRA = ['stretch', 'legs', 'sway', 'hair', 'kiss', 'lookback', 'lean'];
  const EXMAP = { n: {}, h: { happy: 0.7 }, a: { angry: 0.7 }, s: { sad: 0.7 }, u: { surprised: 0.8 }, y: { happy: 0.35, relaxed: 0.3 }, w: { happy: 0.55, blinkRight: 1 }, l: { relaxed: 0.55, happy: 0.25 }, p: { relaxed: 0.3, ou: 0.8, blinkLeft: 1 } };
  const FACE = { front: 0, side: Math.PI / 2, sideL: -Math.PI / 2, back: Math.PI, back3: Math.PI * 0.8, back3L: -Math.PI * 0.8, three: Math.PI / 5, threeL: -Math.PI / 5 };
  class Actor {
    constructor(id, model) {
      this.id = id; this.model = model; this.parts = rig(model); this.body = this.parts.find(p => p.body) || this.parts[0];
      this.anim = 'idle'; this.t0 = 0; this.face = 'front'; this.cute = CUTE.has(id); this.noArms = NOARMS.has(id); this.yaw = 0; this.ex = 'n'; this.blinkAt = 2 + Math.random() * 3; this.queue = [];
      model.updateMatrixWorld(true);
      const T = L.T, box = new T.Box3().setFromObject(model); this.h = box.max.y - box.min.y; this.y0 = box.min.y;
    }
    play(name, opts = {}) { if (!ANIM[name]) return 0; this.anim = name; this.t0 = -1; this.loop = opts.loop; this.onEnd = opts.onEnd; return ANIM[name].d; }
    setFace(f) { this.face = f; } setEx(e) { this.ex = e || 'n'; }
    update(time, dt) {
      const T = L.T;
      if (this.t0 < 0) this.t0 = time;
      const A = ANIM[this.anim], s = time;
      let u = A.d ? (time - this.t0) / A.d : 0;
      if (A.d && u >= 1) { if (A.hold) u = 1; else if (this.loop) { this.t0 = time; u = 0; } else { const cb = this.onEnd; this.anim = 'idle'; this.onEnd = null; if (cb) cb(); u = 0; } }
      const base = ANIM.idle.f(0, s), cur = this.anim === 'idle' ? base : ANIM[this.anim].f(u, s, this.cute);
      const bones = Object.assign({}, IDLE, base.b, cur.b);
      if (this.noArms) for (const n of Object.keys(bones)) if (/Arm|Hand|Shoulder/.test(n)) { const r0 = IDLE[n] || [0, 0, 0], r = bones[n]; bones[n] = [r0[0] + (r[0] - r0[0]) * 0.12, r0[1] + (r[1] - r0[1]) * 0.12, r0[2] + (r[2] - r0[2]) * 0.12]; }
      const ex = Object.assign({}, EXMAP[this.ex] || {}, cur.ex || {});
      /* blink */
      if (time > this.blinkAt) { if (time > this.blinkAt + 0.14) this.blinkAt = time + 2.5 + Math.random() * 3.5; else if (!ex.blink && !ex.blinkLeft && !ex.blinkRight) ex.blink = 1; }
      /* turn smoothly towards the wanted facing */
      const want = FACE[this.face] ?? 0; this.yaw += (want - this.yaw) * Math.min(1, dt * 8);
      this.model.rotation.y = this.yaw;
      for (const P of this.parts) {
        for (const [b, H] of Object.entries(P.hum)) {
          const r = bones[b]; const qn = _q(); if (r) qn.setFromEuler(new T.Euler(r[0], r[1], r[2]));
          H.node.quaternion.copy(H.pwi).multiply(qn).multiply(H.pw).multiply(H.rest);
        }
        const hp = P.hum.hips; if (hp) { hp.node.position.copy(hp.rp); hp.node.position.y += (cur.hy || 0) / (P.root.scale.y || 1); }
        for (const L2 of Object.values(P.ex)) for (const [ms, i] of L2) for (const m of ms) if (m.morphTargetInfluences) m.morphTargetInfluences[i] = 0;
        for (const [e, w] of Object.entries(ex)) { const L2 = P.ex[e]; if (L2 && w) for (const [ms, i, bw] of L2) for (const m of ms) if (m.morphTargetInfluences) m.morphTargetInfluences[i] = Math.min(1, m.morphTargetInfluences[i] + bw * w); }
      }
      /* forward / sideways body offsets in facing space */
      const fz = cur.hz || 0, fx = cur.hx || 0; this.model.position.set(fx * cos(this.yaw) + fz * sin(this.yaw), 0, -fx * sin(this.yaw) + fz * cos(this.yaw));
      this.model.updateMatrixWorld(true);
      /* hair donors follow the body's head */
      const bh = this.body.hum.head;
      if (bh) { const iq = this.model.quaternion.clone().invert();
        for (const P of this.parts) if (P !== this.body && P.align && P.hum.head) { P.root.position.copy(P.base); P.root.updateMatrixWorld(true);
          const d = bh.node.getWorldPosition(new T.Vector3()).sub(P.hum.head.node.getWorldPosition(new T.Vector3())).applyQuaternion(iq); P.root.position.add(d); P.root.updateMatrixWorld(true); } }
    }
  }
  /* ---------- stages: a canvas in the page showing one actor ---------- */
  let raf = 0, last = 0, clock0 = performance.now(), paused = false;
  const visible = new WeakMap(); const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting))) : null;
  class Stage {
    constructor(el, id, o = {}) {
      this.el = el; this.id = id; this.o = o; this.cv = document.createElement('canvas'); this.cv.className = 'y3c'; el.appendChild(this.cv); this.g = this.cv.getContext('2d');
      this.ready = load(id).then(m => { if (this.dead) return; const T = L.T; this.model = L.SU.clone(m); this.actor = new Actor(id, this.model);
        this.scene = new T.Scene(); this.scene.add(this.model); const dl = new T.DirectionalLight(0xffffff, 2.2); dl.position.set(1, 2.2, 3); this.scene.add(dl); this.scene.add(new T.AmbientLight(0xffffff, 1.35));
        this.cam = new T.PerspectiveCamera(o.fov || 22, 1, 0.1, 50); if (o.face) this.actor.setFace(o.face); if (o.ex) this.actor.setEx(o.ex);
        el.classList.add('y3on'); stages.add(this); if (io) io.observe(el); this.wake(); kick(); return this; });
      this.ready.catch(() => el.classList.add('y3off'));
    }
    wake(sec = 6) { this.awake = performance.now() + sec * 1000; kick(); }
    play(a, o) { if (!this.actor) return 0; this.wake((ANIM[a] ? ANIM[a].d : 2) + 2); return this.actor.play(a, o); }
    draw(time, dt) {
      const el = this.el, w = Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(el.clientHeight * Math.min(2, devicePixelRatio || 1));
      if (!w || !h) return;
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
      this.actor.update(time, dt);
      const A = this.actor, fr = this.o.frame || 'full', T = L.T;
      const top = A.y0 + A.h * (this.o.top || 1.16), bot = fr === 'upper' ? A.y0 + A.h * 0.42 : A.y0 - A.h * 0.02, cy = (top + bot) / 2, half = (top - bot) / 2;
      this.cam.aspect = w / h; const fovR = T.MathUtils.degToRad(this.cam.fov / 2);
      const dist = Math.max(half / Math.tan(fovR), (A.h * (this.o.wide || 0.24)) / (Math.tan(fovR) * this.cam.aspect)) * 1.02;
      this.cam.position.set(0, cy + (this.o.camY || 0), dist); this.cam.lookAt(0, cy, 0); this.cam.updateProjectionMatrix();
      const r = renderer(w, h); r.setViewport(0, RH - h, w, h); r.setScissor(0, RH - h, w, h); r.setScissorTest(true); r.clear(); r.render(this.scene, this.cam);
      this.g.clearRect(0, 0, w, h); this.g.drawImage(r.domElement, 0, 0, w, h, 0, 0, w, h);
    }
    destroy() { this.dead = 1; stages.delete(this); if (io) io.unobserve(this.el); this.cv.remove(); this.el.classList.remove('y3on'); }
  }
  function fps() { return [0, 30, 12, 30][SET.anim || 0] || 12; }
  function loop(now) {
    raf = 0; if (document.hidden || paused) return;
    const t = (now - clock0) / 1000, dt = Math.min(0.1, (now - last) / 1000); if (now - last < 1000 / fps() - 2) { raf = requestAnimationFrame(loop); return; } last = now;
    let any = false;
    for (const s of stages) {
      if (!s.el.isConnected) { s.destroy(); continue; }
      if (!s.actor || (io && visible.get(s.el) === false)) continue;
      const on = (SET.anim || 0) >= 2 || performance.now() < (s.awake || 0) || s.actor.anim !== 'idle';
      if (s.o.fidget && (SET.anim || 0) >= 2 && s.actor.anim === 'idle') { if (!s.nf) s.nf = t + 4 + Math.random() * 5; else if (t > s.nf) { const a = pick(EXTRA.filter(x => x !== s.lastF)); s.lastF = a; s.nf = t + s.actor.play(a) + (s.o.fidget === 'slow' ? 12 : 7) + Math.random() * 7; } }
      if (on || !s.drawn) { s.draw(t, dt); s.drawn = 1; } if (on) any = true;
    }
    if (any) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && stages.size) raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', kick);
  /* mount a stage into el, or a still image when 3D is off / unavailable */
  function mount(el, id, o = {}) {
    for (const s of stages) if (s.el === el) s.destroy();
    const still = o.still || (typeof heroFull === 'function' ? heroFull(id) : '');
    el.classList.add('y3'); if (!el.querySelector('.y3s') && still) el.insertAdjacentHTML('afterbegin', '<img class="y3s" src="' + still + '" alt="">');
    if (!has(id)) return null;
    const s = new Stage(el, id, o);
    if ((SET.anim || 0) === 1) { const wakeOn = () => { s.wake(8); if (s.actor && s.actor.anim === 'idle') s.play(pick(EXTRA)); }; el.addEventListener('pointerenter', wakeOn); el.addEventListener('click', wakeOn); }
    return s;
  }
  function stageOf(el) { for (const s of stages) if (s.el === el) return s; return null; }
  return { mount, stageOf, has, load, lib, ANIM, EXMAP, EXTRA, pause(b) { paused = !!b; if (!b) kick(); }, get stages() { return stages; } };
})();
