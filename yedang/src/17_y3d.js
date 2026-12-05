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
  /* ---------- round 14 pose helpers ----------
     Calibrated with arms hanging: upper arm x+ = raise FORWARD (both sides); right z = -1.22 hangs, towards 0 lifts sideways, > 0 goes over the head;
     right forearm y+ = elbow flex (y- hyper-extends: never), z+ = swing the forearm towards the body; left side mirrors (x, -y, -z).
     Fingers (proximal+intermediate): right z- curls, left z+.  arm(o): r raise, t twist, up lift from hanging, f flex, fz, fx forearm roll, w wrist [x,y,z], c curl 0..1, pt index straight, th thumb */
  const FING = ['Index', 'Middle', 'Ring', 'Little'];
  function arm(o, side) {
    const m = side === 'l' ? -1 : 1, S = side === 'l' ? 'left' : 'right', b = {};
    b[S + 'UpperArm'] = [o.r || 0, m * (o.t || 0), m * (-1.22 + (o.up || 0))];
    b[S + 'LowerArm'] = [o.fx || 0, m * (o.f || 0), m * (o.fz || 0)];
    const w = o.w || [0, 0, 0]; b[S + 'Hand'] = [w[0], m * w[1], m * w[2]];
    const c = o.c ?? 0.5;
    FING.forEach((f, i) => { const k = ((f === 'Index' && (o.pt || o.v)) || (f === 'Middle' && o.v)) ? 0.05 : c * (0.8 + 0.22 * i); b[S + f + 'Proximal'] = [0, 0, -m * 0.75 * k]; b[S + f + 'Intermediate'] = [0, 0, -m * 0.9 * k]; });
    const th = o.th ?? 0.25; b[S + 'ThumbProximal'] = [0, -m * th, 0]; b[S + 'ThumbIntermediate'] = [0, -m * th * 0.8, 0];
    return b;
  }
  const arms = (l, r) => Object.assign(arm(l, 'l'), arm(r || l, 'r'));
  const lerpB = (A, B, k) => { const o = {}; for (const n of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[n] || [0, 0, 0], b = B[n] || [0, 0, 0]; o[n] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } return o; };
  /* ---------- round 14: anime-style poses built from arm()/pose() keyframes (all arm values in the right-arm frame, mirrored for the left) ---------- */
  const REL = { r: 0.08, t: 0.15, up: -0.05, f: 0.35, fz: 0.1, w: [0, 0, -0.25] },          /* relaxed: elbows soft, hands by the thighs, fingers curled */
    HIP = { up: 0.45, r: -0.1, t: 0, f: 1.75, fz: -0.5, w: [0, 0, 0.6], c: 0.35 },            /* hand on hip */
    BHEAD = { up: 2.5, r: -0.3, t: 0, f: 0.6, fz: 2.0, c: 0.4 },                               /* hand behind the head, elbow up */
    OVER = { up: 2.85, r: 0.1, t: 1.0, f: 0.6, c: 0.4 },                                       /* arms over the head, wrists crossed */
    PEEK = { r: 1.2, t: 0.6, up: -0.4, f: 1.9, fz: 0.2, w: [0.4, 0, 0], c: 0.3 },              /* hands over the face, peeking through the fingers */
    CHEEK = { r: 1.0, t: 0.8, up: -0.3, f: 1.8, fz: 0.5, w: [0, 0, 0.4], c: 0.35 },            /* palms on the cheeks */
    LIPS = { r: 0.95, t: 0.55, up: -0.4, f: 1.85, fz: 0.25, w: [0.2, 0, 0.2], c: 0.8, pt: 1 }, /* index finger on the lips */
    KISSH = { r: 0.95, t: 0.55, up: -0.4, f: 1.9, fz: 0.25, w: [0.3, 0, 0.2], c: 0.45 },       /* fingertips to the lips */
    BLOW = { r: 1.4, up: 0.1, f: 0.3, c: 0.12, w: [-0.2, 0, 0] },                              /* arm out to the viewer, palm open */
    CLASP = { r: -0.3, t: 0.8, up: -0.1, f: 1.4, fz: 0.3, c: 0.45 },                           /* hands clasped in front, low */
    PLEAD = { r: 0.8, t: 0.5, up: -0.25, f: 1.3, fz: 0.2, w: [0, 0, 0.3], c: 0.6 },            /* hands together at the chest */
    CHEST = { r: 0.6, t: 0.5, up: -0.35, f: 1.8, c: 0.4 },                                     /* hand on the chest */
    WAVE = { up: 1.9, r: 0.15, t: 0, f: 1.0, c: 0.15 },
    FISTUP = { up: 2.8, r: 0.2, f: 0.2, c: 1.1, th: 0.6 };
  const pose = (l, r, extra) => Object.assign(arm(l, 'l'), arm(r || l, 'r'), extra || {});
  const LEGS = { hips: [0, 0, 0.03], leftUpperLeg: [0, 0.04, 0.02], rightUpperLeg: [0.07, -0.08, -0.01], leftLowerLeg: [-0.03, 0, 0], rightLowerLeg: [-0.2, 0, 0], rightFoot: [0.1, 0, 0] };
  const KNEESIN = { leftUpperLeg: [0.05, 0.15, -0.03], rightUpperLeg: [0.05, -0.15, 0.03], leftLowerLeg: [-0.22, 0, 0], rightLowerLeg: [-0.22, 0, 0] };
  const REST = pose(REL, REL, LEGS), IDLE = REST;
  const IDLE0 = REST;
  const P = (l, r, extra) => Object.assign({}, LEGS, pose(l, r, extra));
  const mixP = (A, k) => lerpB(REST, A, k);
  const add = (B, D) => { for (const [n, v] of Object.entries(D)) { const a = B[n] || [0, 0, 0]; B[n] = [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; } return B; };
  const sin = Math.sin, cos = Math.cos, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), env = (t, a, b) => ease(t / a) * ease((1 - t) / b);
  /* pre-built key poses */
  const K = {
    shy: P(PEEK, PEEK, Object.assign({ spine: [-0.1, 0.12, 0], neck: [-0.22, 0, 0.12] }, KNEESIN)),
    cheeks: P(CHEEK, CHEEK, Object.assign({ neck: [-0.05, 0, 0.15] }, KNEESIN)),
    kissA: P(REL, KISSH, { spine: [0, 0.1, 0], neck: [0.02, 0, 0.1] }),
    kissB: P(REL, BLOW, { spine: [-0.08, -0.12, 0], chest: [-0.05, 0, 0], neck: [0, 0, 0.14], rightUpperLeg: [0.1, -0.1, -0.02], rightLowerLeg: [-0.5, 0, 0] }),
    pin: P(HIP, BHEAD, { hips: [0, 0.15, 0.1], spine: [0.04, -0.1, -0.1], chest: [0.05, 0, -0.03], neck: [0.06, 0.1, -0.16], leftUpperLeg: [0, 0, 0.0], rightUpperLeg: [0.18, -0.12, -0.04], rightLowerLeg: [-0.42, 0, 0] }),
    pin2: P(BHEAD, BHEAD, { hips: [0, 0, 0.08], spine: [0.08, 0, -0.06], chest: [0.08, 0, 0], neck: [0.12, 0, -0.1], rightUpperLeg: [0.16, -0.1, -0.03], rightLowerLeg: [-0.38, 0, 0] }),
    hips: P(HIP, HIP, { neck: [0.03, 0, 0.08] }),
    clasp: P(CLASP, CLASP, Object.assign({ neck: [-0.03, 0, 0.12] }, KNEESIN)),
    plead: P(PLEAD, PLEAD, Object.assign({ spine: [-0.34, 0, 0], chest: [-0.12, 0, 0], neck: [0.48, 0, 0.14], hips: [0, 0, 0] }, KNEESIN)),
    look: P(REL, CHEST, { hips: [0, 0.95, 0.04], spine: [0.04, -0.3, -0.06], chest: [0, -0.22, 0], neck: [0.04, -0.42, -0.12], leftUpperLeg: [0.12, 0, 0.04], leftLowerLeg: [-0.35, 0, 0] }),
    stretch: P(OVER, OVER, { spine: [0.12, 0, 0], chest: [0.12, 0, 0], neck: [0.22, 0, 0], leftUpperLeg: [0, 0, 0.03], rightUpperLeg: [0, 0, -0.03], rightLowerLeg: [0, 0, 0], leftFoot: [-0.35, 0, 0], rightFoot: [-0.35, 0, 0] }),
    stretchC: P({ up: 2.6, r: 0.2, t: 0.2, f: 0.5, c: 0.3 }, { up: 2.6, r: 0.2, t: 0.2, f: 0.5, c: 0.3 }, { spine: [0.08, 0, 0], neck: [0.15, 0, 0], leftFoot: [-0.35, 0, 0], rightFoot: [-0.35, 0, 0] }),
    shh: P(HIP, LIPS, { spine: [-0.08, 0.1, 0.04], neck: [0, 0.06, 0.16], hips: [0, 0.1, 0.06], rightUpperLeg: [0.15, -0.12, -0.03], rightLowerLeg: [-0.4, 0, 0] }),
    shhC: P(REL, Object.assign({}, CHEEK, { pt: 1 }), Object.assign({ neck: [0, 0, 0.18] }, KNEESIN)),
    heart: P(PLEAD, PLEAD, { spine: [-0.06, 0, 0], neck: [0, 0, 0.14] }),
    kickF: P(HIP, LIPS, { rightUpperLeg: [-0.18, 0, -0.06], rightLowerLeg: [-2.15, 0, 0], leftLowerLeg: [-0.06, 0, 0], hips: [0, -0.15, 0.07], spine: [-0.12, 0.1, -0.05], neck: [0.06, -0.1, 0.16] }),
    kickC: P(CHEEK, CHEEK, { rightUpperLeg: [-0.12, 0, -0.04], rightLowerLeg: [-1.9, 0, 0], leftLowerLeg: [-0.08, 0, 0], spine: [-0.08, 0, 0.06], neck: [0, 0.05, 0.2] }),
    wave: P(REL, WAVE, { neck: [0, 0, -0.1] }),
    win: P(HIP, FISTUP, { spine: [0.08, 0, 0.06], neck: [0.1, 0, -0.1] }),
    atkA: P({ r: 0.5, t: 0.4, up: -0.2, f: 1.6, c: 0.9 }, { up: 1.8, r: -0.5, t: 0, f: 1.3, c: 1.0, th: 0.6 }, { spine: [0, 0.35, 0], chest: [0, 0.15, 0] }),
    atkB: P({ r: 0.4, t: 0.4, up: -0.2, f: 1.5, c: 0.9 }, { r: 1.45, up: 0.25, f: 0.1, c: 0.95, th: 0.6 }, { spine: [-0.15, -0.35, 0], chest: [-0.08, -0.15, 0], rightUpperLeg: [0.35, 0, -0.04], rightLowerLeg: [-0.3, 0, 0] }),
    skill: P({ r: 1.2, up: 0.1, f: 0.35, t: 0.1, w: [-0.6, 0, 0], c: 0.15 }, { r: 1.2, up: 0.1, f: 0.35, t: 0.1, w: [-0.6, 0, 0], c: 0.15 }, { spine: [0.06, 0, 0], neck: [0.06, 0, 0] }),
    hit: P({ r: 0.7, t: 0.6, up: -0.3, f: 1.7, c: 0.6 }, { r: 0.7, t: 0.6, up: -0.3, f: 1.7, c: 0.6 }, Object.assign({ spine: [0.3, 0.12, 0], chest: [0.15, 0, 0], neck: [0.25, 0, 0.12] }, KNEESIN)),
    ko: P({ r: 0.45, up: -0.1, f: 0.5, c: 0.4 }, { r: 0.45, up: -0.1, f: 0.5, c: 0.4 }, { spine: [-0.35, 0, 0.1], neck: [-0.35, 0, 0.1], leftUpperLeg: [1.4, 0, 0.1], rightUpperLeg: [1.4, 0, -0.1], leftLowerLeg: [-2.3, 0, 0], rightLowerLeg: [-2.3, 0, 0] })
  };
  /* ---------- round 17: magical-girl battle moves (keyframe sequences; ry spins the whole body on the hips) ---------- */
  const POINT = { r: 1.45, up: 0.15, f: 0.05, c: 0.9, pt: 1, th: 0.5 },
    HEARTF = { r: 1.05, t: 0.55, up: -0.2, f: 1.05, fz: 0.35, c: 0.5, w: [0, 0, 0.3] },
    PUSH = { r: 1.4, up: 0.12, f: 0.12, c: 0.1, w: [-0.75, 0, 0] },
    SKY = { up: 2.9, r: 0.1, f: 0.05, c: 0.9, pt: 1 },
    OPEN = { up: 1.3, r: 0.3, f: 0.2, c: 0.15, w: [0, 0, -0.25] },
    CROSS = { r: 1.15, t: 0.9, up: -0.1, f: 1.55, fz: 0.9, c: 0.5 },
    VEYE = { r: 1.0, t: 0.75, up: 0.15, f: 2.0, fz: 0.35, c: 0.9, v: 1, w: [0, 0, 0.3] },
    HI = { up: 2.3, r: 0.6, t: 0.5, f: 0.35, c: 0.9, pt: 1 },
    LOW = { r: 0.75, up: 0.55, t: -0.3, f: 0.1, c: 0.9, pt: 1 },
    BACK = { r: -0.5, up: 0.5, f: 0.3, c: 0.2 };
  const KICK = { rightUpperLeg: [1.25, 0, -0.08], rightLowerLeg: [-0.35, 0, 0], leftLowerLeg: [-0.12, 0, 0], spine: [-0.15, 0, 0] },
    TIPTOE = { leftFoot: [-0.3, 0, 0], rightFoot: [-0.3, 0, 0] },
    BENDL = { rightUpperLeg: [0.2, -0.1, -0.03], rightLowerLeg: [-0.7, 0, 0], rightFoot: [0.2, 0, 0] };
  const MG = {
    ready: P(HIP, HEARTF, { neck: [0, 0, -0.08] }),
    point: P(HIP, POINT, Object.assign({ spine: [0, -0.2, 0], neck: [0, 0.15, -0.1] }, BENDL)),
    heart: P(HEARTF, HEARTF, Object.assign({ neck: [0, 0, 0.12] }, KNEESIN)),
    push: P(PUSH, PUSH, { spine: [0.18, 0, 0], chest: [0.1, 0, 0], rightUpperLeg: [-0.25, 0, -0.02], leftUpperLeg: [0.3, 0, 0.02], leftLowerLeg: [-0.3, 0, 0] }),
    kick: P(OPEN, LOW, Object.assign({ neck: [0, 0, 0.1] }, KICK)),
    hi: P(BACK, HI, { spine: [0.05, 0.4, 0], chest: [0, 0.2, 0], neck: [0, -0.2, 0] }),
    low: P(BACK, LOW, Object.assign({ spine: [0.12, -0.45, 0], chest: [0.05, -0.2, 0], neck: [0, 0.3, 0] }, BENDL)),
    over: P(OVER, OVER, Object.assign({ spine: [-0.1, 0, 0], neck: [-0.15, 0, 0] }, TIPTOE)),
    pray: P(PLEAD, PLEAD, Object.assign({ neck: [0.15, 0, 0] }, KNEESIN, TIPTOE)),
    open: P(OPEN, OPEN, Object.assign({ spine: [-0.12, 0, 0], chest: [-0.08, 0, 0], neck: [-0.1, 0, 0] }, TIPTOE)),
    sky: P(HIP, SKY, Object.assign({ neck: [-0.2, 0, -0.05] }, TIPTOE)),
    cross: P(CROSS, CROSS, Object.assign({ spine: [0.1, 0, 0], neck: [0.15, 0, 0] }, KNEESIN)),
    fling: P(LOW, HI, { spine: [-0.08, 0, 0.1], neck: [-0.05, 0, -0.1], leftUpperLeg: [0, 0, 0.12], rightUpperLeg: [0, 0, -0.12] }),
    veye: P(HIP, VEYE, Object.assign({ neck: [0, 0, 0.15], spine: [0, 0, 0.06] }, BENDL)),
    vfront: P(REL, Object.assign({}, POINT, { v: 1, pt: 0 }), { neck: [0, 0, 0.12], hips: [0, 0.1, 0.05] })
  };
  /* seq(keys): keys = [[t, pose, {hy,hz,ry,ex}]], linear in t with smoothstep easing between keys */
  const seq = (d, keys) => ({ d, f: u => {
    let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const [t0, p0, x0 = {}] = keys[i], [t1, p1, x1 = {}] = keys[i + 1], k = ease((u - t0) / ((t1 - t0) || 1));
    const num = n => (x0[n] || 0) + ((x1[n] || 0) - (x0[n] || 0)) * k, ex = {};
    for (const n of new Set([...Object.keys(x0.ex || {}), ...Object.keys(x1.ex || {})])) ex[n] = ((x0.ex || {})[n] || 0) + (((x1.ex || {})[n] || 0) - ((x0.ex || {})[n] || 0)) * k;
    const b = lerpB(p0, p1, k), ry = num('ry'); if (ry) add(b, { hips: [0, ry, 0] });
    return { b, hy: num('hy'), hz: num('hz'), hx: num('hx'), ex };
  } });
  const W = { happy: 0.6, blinkRight: 1 }, HP = { happy: 0.8 }, FO = { relaxed: 0.4, happy: 0.3 };
  const MGANIM = {
    /* attacks */
    mgPoint: seq(1.0, [[0, REST], [0.18, MG.ready, { ex: HP }], [0.42, MG.ready, { ry: Math.PI * 2, hy: 0.05, ex: HP }], [0.55, MG.point, { ry: Math.PI * 2, hz: 0.12, ex: W }], [0.8, MG.point, { ry: Math.PI * 2, hz: 0.12, ex: W }], [1, REST, { ry: Math.PI * 2 }]]),
    mgHeart: seq(1.0, [[0, REST], [0.25, MG.heart, { ex: HP }], [0.4, MG.heart, { hy: 0.03, ex: W }], [0.55, MG.push, { hz: 0.18, ex: FO }], [0.82, MG.push, { hz: 0.18, ex: FO }], [1, REST]]),
    mgKick: seq(0.95, [[0, REST], [0.2, MG.ready, { hy: 0.02, ex: HP }], [0.42, MG.kick, { hz: 0.25, hy: 0.06, ex: W }], [0.62, MG.kick, { hz: 0.25, hy: 0.04, ex: W }], [0.8, MG.vfront, { hz: 0.05, ex: W }], [1, REST]]),
    mgSlash: seq(0.95, [[0, REST], [0.22, MG.hi, { ex: FO }], [0.45, MG.low, { hz: 0.22, ex: W }], [0.65, MG.low, { hz: 0.22, ry: Math.PI * 2, ex: W }], [1, REST, { ry: Math.PI * 2 }]]),
    /* skills */
    mgCast: seq(1.5, [[0, REST], [0.2, MG.over, { hy: 0.02, ex: FO }], [0.45, MG.over, { ry: Math.PI * 2, hy: 0.1, ex: { blink: 1, relaxed: 0.5 } }], [0.6, MG.push, { ry: Math.PI * 2, hy: 0.04, hz: 0.1, ex: W }], [0.85, MG.push, { ry: Math.PI * 2, hy: 0.02, hz: 0.1, ex: W }], [1, REST, { ry: Math.PI * 2 }]]),
    mgPray: seq(1.6, [[0, REST], [0.25, MG.pray, { hy: 0.04, ex: { blink: 1, relaxed: 0.5 } }], [0.5, MG.pray, { hy: 0.1, ex: { blink: 1, relaxed: 0.6 } }], [0.62, MG.open, { hy: 0.08, ex: HP }], [0.85, MG.open, { hy: 0.05, ex: HP }], [1, REST]]),
    mgStar: seq(1.4, [[0, REST], [0.25, MG.sky, { hy: 0.06, ex: HP }], [0.45, MG.sky, { hy: 0.1, ry: Math.PI, ex: HP }], [0.6, MG.point, { ry: Math.PI * 2, hz: 0.1, ex: W }], [0.85, MG.point, { ry: Math.PI * 2, hz: 0.1, ex: W }], [1, REST, { ry: Math.PI * 2 }]]),
    mgCross: seq(1.4, [[0, REST], [0.25, MG.cross, { ex: { blink: 1 } }], [0.45, MG.cross, { hy: -0.02, ex: { blink: 1 } }], [0.58, MG.fling, { hy: 0.08, ex: W }], [0.85, MG.fling, { hy: 0.06, ex: W }], [1, REST]]),
    /* wins */
    mgWin1: seq(2.4, [[0, REST], [0.2, MG.veye, { ex: W }], [0.8, MG.veye, { ex: W }], [1, REST]]),
    mgWin2: seq(2.4, [[0, REST], [0.25, MG.sky, { ry: Math.PI * 2, hy: 0.06, ex: HP }], [0.45, MG.vfront, { ry: Math.PI * 2, ex: W }], [0.85, MG.vfront, { ry: Math.PI * 2, ex: W }], [1, REST, { ry: Math.PI * 2 }]])
  };
  const MG_SET = { attack: ['mgPoint', 'mgHeart', 'mgKick', 'mgSlash', 'attack'], skill: ['mgCast', 'mgPray', 'mgStar', 'mgCross'], win: ['mgWin1', 'mgWin2', 'win'] };
  const pickMove = (kind, id) => { const L = MG_SET[kind] || [kind]; let x = 0; for (const ch of (id || '')) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return Math.random() < 0.5 ? L[x % L.length] : L[Math.floor(Math.random() * L.length)]; };
  /* each anim: (u = 0..1 progress, s = seconds, c = cute) → {b: bones, hy: hips drop, hz: forward, hx: sideways, ex: expressions} */
  const ANIM = {
    idle: { d: 0, f: (u, s) => ({ b: add(Object.assign({}, REST), { spine: [-0.02 * sin(s * 1.6), 0.05 * sin(s * 0.5), 0], chest: [-0.015 * sin(s * 1.6 + 0.6), 0, 0], neck: [-0.04, 0.08 * sin(s * 0.37), 0.06 + 0.04 * sin(s * 0.53)], hips: [0, 0, 0.02 * sin(s * 0.8)],
      leftUpperArm: [0, 0, 0.03 * sin(s * 1.6)], rightUpperArm: [0, 0, -0.03 * sin(s * 1.6)] }), hx: 0.006 * sin(s * 0.8), ex: {} }) },
    stretch: { d: 3.8, f: (u, s, c) => { const k = env(u, 0.22, 0.25), sb = sin(u * Math.PI * 2) * ease((u - 0.25) / 0.15) * ease((0.9 - u) / 0.15), yawn = env((u - 0.18) / 0.4, 0.3, 0.4) * (u > 0.18 && u < 0.58 ? 1 : 0);
      return { b: add(mixP(c ? K.stretchC : K.stretch, k), { spine: [0, 0, 0.18 * sb], chest: [0, 0, 0.08 * sb], neck: [0, 0, -0.1 * sb], hips: [0, 0, (c ? 0 : -0.06) * sb] }), hy: 0.02 * k, hx: (c ? 0 : 0.025) * sb,
        ex: { blink: 0.9 * k, aa: 0.7 * yawn, relaxed: 0.5 * k * (1 - yawn), happy: (c ? 0.5 : 0.2) * ease((u - 0.75) / 0.15) } }; } },
    legs: { d: 4.2, f: (u, s, c) => { const k = env(u, 0.2, 0.22), bob = sin(s * 4.2), wk = env((u - 0.35) / 0.4, 0.2, 0.3) * (u > 0.35 && u < 0.75 ? 1 : 0);
      return { b: add(mixP(c ? K.kickC : K.kickF, k), { rightLowerLeg: [-0.22 * bob * k, 0, 0], neck: [0, 0, 0.04 * bob * k] }), hy: -0.01 * k, hx: c ? 0 : 0.025 * k,
        ex: c ? { happy: 0.85 * k, blinkLeft: wk } : { relaxed: 0.35 * k, happy: 0.3 * k, blinkRight: wk } }; } },
    sway: { d: 4.0, f: (u, s, c) => { const k = env(u, 0.18, 0.2), w = sin(s * 3.4), wk = Math.max(0, w) ** 6 * k;
      if (c) return { b: add(mixP(K.clasp, k), { hips: [0, 0, 0.08 * k * w], spine: [0, 0, -0.12 * k * w], neck: [0, 0, 0.16 * k * w] }), hy: 0.016 * k * Math.abs(sin(s * 6.8)), hx: 0.02 * k * w, ex: { happy: 0.8 * k } };
      return { b: add(mixP(K.hips, k), { hips: [0, 0.18 * k * w, 0.12 * k * w], spine: [0, -0.14 * k * w, -0.12 * k * w], chest: [0, -0.05 * k * w, -0.03 * k * w], neck: [0, 0.06 * k * w, 0.04 * k * w],
        rightUpperLeg: [0.08 * k * (0.5 - 0.5 * w), 0, 0], rightLowerLeg: [-0.25 * k * (0.5 - 0.5 * w), 0, 0], leftLowerLeg: [-0.25 * k * (0.5 + 0.5 * w), 0, 0] }), hx: 0.04 * k * w, hy: -0.01 * k, ex: { relaxed: 0.45 * k, happy: 0.3 * k, blinkRight: wk } }; } },
    hair: { d: 3.8, f: (u, s, c) => { const k = env(u, 0.22, 0.25);
      if (c) return { b: add(mixP(K.cheeks, k), { neck: [0, 0, 0.2 * k * sin(s * 2.6)], spine: [0, 0, 0.05 * k * sin(s * 2.6)] }), hy: 0.012 * k * Math.abs(sin(s * 5.2)), ex: { happy: 0.9 * k } };
      const fl = env((u - 0.25) / 0.5, 0.3, 0.3) * (u > 0.25 && u < 0.75 ? 1 : 0);
      return { b: add(mixP(K.pin, k), { neck: [-0.06 * fl, 0.12 * fl, 0], rightUpperArm: [0, 0, 0.12 * fl] }), hx: -0.03 * k, ex: { relaxed: 0.6 * k, blink: 0.35 * k, happy: 0.2 * k } }; } },
    kiss: { d: 3.0, f: (u, s, c) => { const a = ease(u / 0.22) * (1 - ease((u - 0.4) / 0.14)), t = ease((u - 0.4) / 0.14) * (1 - ease((u - 0.78) / 0.22)), k = Math.max(a, t);
      const b = lerpB(REST, lerpB(K.kissA, K.kissB, t / (a + t || 1)), k);
      return { b, hx: (c ? 0 : 0.02) * t, hy: (c ? 0.02 * t : 0), ex: { ou: 0.85 * a, blinkRight: a + t, happy: (c ? 0.9 : 0.6) * t, relaxed: 0.3 * a } }; } },
    lookback: { d: 3.6, f: (u, s, c) => { const k = env(u, 0.25, 0.28), wk = env((u - 0.4) / 0.35, 0.25, 0.3) * (u > 0.4 && u < 0.75 ? 1 : 0);
      return { b: mixP(K.look, k), hy: -0.008 * k, ex: { happy: (c ? 0.8 : 0.4) * k, relaxed: c ? 0 : 0.3 * k, blinkLeft: c ? 0 : wk } }; } },
    lean: { d: 3.8, f: (u, s, c) => { const k = env(u, 0.22, 0.25), bob = sin(s * (c ? 5 : 3));
      return { b: add(mixP(K.plead, k), { spine: [0, 0, 0.05 * k * bob], neck: [0, 0, 0.06 * k * bob], rightLowerLeg: [(c ? -0.5 : -0.2) * k * (0.5 + 0.5 * bob), 0, 0] }), hz: -0.03 * k, hy: -0.02 * k,
        ex: c ? { happy: 0.85 * k } : { ou: 0.55 * k * (u < 0.6 ? 1 : 0), relaxed: 0.35 * k, happy: 0.5 * k * (u >= 0.6 ? 1 : 0), blinkLeft: u > 0.62 && u < 0.85 ? k : 0 } }; } },
    shh: { d: 3.2, f: (u, s, c) => { const k = env(u, 0.2, 0.25), wk = env((u - 0.3) / 0.45, 0.2, 0.3) * (u > 0.3 && u < 0.75 ? 1 : 0);
      return { b: mixP(c ? K.shhC : K.shh, k), hx: c ? 0 : 0.02 * k, ex: c ? { happy: 0.8 * k, blinkLeft: wk } : { relaxed: 0.45 * k, ou: 0.3 * k, blinkRight: wk } }; } },
    pinup: { d: 4.0, f: (u, s, c) => { const k = env(u, 0.22, 0.25), w = sin(s * 2.4);
      if (c) return { b: add(mixP(K.heart, k), { neck: [0, 0, 0.12 * k * w], spine: [0, 0, 0.04 * k * w] }), hy: 0.012 * k * Math.abs(sin(s * 4.8)), ex: { happy: 0.9 * k, blinkRight: env((u - 0.4) / 0.3, 0.3, 0.3) * (u > 0.4 && u < 0.7 ? 1 : 0) } };
      return { b: add(mixP(K.pin2, k), { hips: [0, 0.1 * k * w, 0.06 * k * w], spine: [0, -0.06 * k * w, -0.05 * k * w] }), hx: 0.02 * k * w, ex: { relaxed: 0.55 * k, blink: 0.45 * k } }; } },
    heart: { d: 3.0, f: (u, s, c) => { const k = env(u, 0.2, 0.25), wk = env((u - 0.35) / 0.35, 0.25, 0.3) * (u > 0.35 && u < 0.7 ? 1 : 0);
      return { b: add(mixP(K.heart, k), { neck: [0, 0, 0.06 * k * sin(s * 3)] }), hy: (c ? 0.015 : 0) * k * Math.abs(sin(s * 6)), ex: { happy: 0.85 * k, blinkRight: wk } }; } },
    cal: { d: 0, f: () => ({ b: Object.assign({}, REST, (typeof window !== 'undefined' && window.CALB) || {}) }) },
    wave: { d: 2.6, f: (u, s) => { const k = env(u, 0.2, 0.25); return { b: add(mixP(K.wave, k), { rightLowerArm: [0, 0, 0.35 * sin(s * 9) * k], rightHand: [0, 0, 0.2 * sin(s * 9) * k] }), ex: { happy: 0.8 * k } }; } },
    attack: { d: 0.8, f: u => { const a = ease(u / 0.35), b = ease((u - 0.35) / 0.2), r = ease((u - 0.65) / 0.35), w = a * (1 - b), st = b * (1 - r);
      return { b: lerpB(lerpB(REST, K.atkA, w), K.atkB, st), hz: 0.32 * st, hy: -0.05 * st, ex: { angry: 0.75 * (w + st) } }; } },
    skill: { d: 1.15, f: u => { const k = env(u, 0.25, 0.3); return { b: mixP(K.skill, k), hy: 0.02 * k, ex: { angry: 0.4 * k, surprised: 0.2 * k } }; } },
    hit: { d: 0.6, f: u => { const k = u < 0.15 ? ease(u / 0.15) : 1 - ease((u - 0.15) / 0.85); return { b: mixP(K.hit, k), hz: -0.18 * k, ex: { sad: 0.4 * k, blink: 0.6 * k, angry: 0.3 * k } }; } },
    ko: { d: 1.2, hold: 1, f: u => { const k = ease(u); return { b: mixP(K.ko, k), hy: -0.44 * k, ex: { sad: 0.6 * k, blink: k } }; } },
    win: { d: 2.4, f: (u, s) => { const k = env(u, 0.15, 0.25); return { b: mixP(K.win, k), hy: 0.05 * k * Math.abs(sin(u * 9)), ex: { happy: k } }; } },
    shy: { d: 3.2, f: (u, s, c) => { const k = env(u, 0.2, 0.25); return { b: add(mixP(c ? K.cheeks : K.shy, k), { neck: [0, 0.14 * k * sin(s * 2.2), 0], spine: [0, 0.05 * k * sin(s * 2.2), 0] }), hy: -0.012 * k,
      ex: { happy: 0.35 * k, relaxed: 0.3 * k } }; } }
  };
  Object.assign(ANIM, MGANIM);
  const CUTE = new Set(['xuetuan', 'lizi', 'jiaoling', 'tuling', 'yingkui', 'bobo', 'jiujiu', 'linglan', 'xiaofu', 'tuanzi']);
  /* 玛瑙's huge sleeves tear when the arms rise: her arms keep only a little of any motion */
  const NOARMS = new Set(['manao']);
  const EXTRA = ['stretch', 'legs', 'sway', 'hair', 'kiss', 'lookback', 'lean', 'shh', 'pinup', 'heart'];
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
      if (s.o.rate && s.actor.anim === 'idle' && s.drawn && (s.tick = (s.tick || 0) + 1) % s.o.rate) { any = true; continue; }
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
  return { mount, stageOf, has, load, lib, ANIM, EXMAP, EXTRA, H: { arm, arms, lerpB }, pickMove, pause(b) { paused = !!b; if (!b) kick(); }, get stages() { return stages; } };
})();
