/* ================= rendering (Three.js): terrain, cells, characters, lights, cutaway, camera, effects ================= */
// world (x east, y south, z up)  ->  three (X = x, Y = z, Z = y)
const CV = document.getElementById('cv');
const TOUCHY = matchMedia('(pointer:coarse)').matches;
const RENDER = new THREE.WebGLRenderer({ canvas: CV, antialias: !TOUCHY, powerPreference: 'high-performance' });
RENDER.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCHY ? 1.5 : 2));
RENDER.shadowMap.enabled = !!SET.shadows; RENDER.shadowMap.type = THREE.PCFSoftShadowMap;
RENDER.toneMapping = THREE.ACESFilmicToneMapping; RENDER.toneMappingExposure = 1.3;
const SCN = new THREE.Scene();
const CAMO = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300);
let VW = 1, VH = 1;
function resize() { VW = innerWidth; VH = innerHeight; RENDER.setSize(VW, VH, false); }
addEventListener('resize', resize); resize();
const DPR0 = Math.min(devicePixelRatio || 1, TOUCHY ? 1.5 : 2);
const QUAL = { lv: 0, acc: 0, n: 0, t: 0 };
const qualPick = () => SET.q == null || SET.q === 'auto' ? (SET.qa || 0) : SET.q;
function applyQual() {
  const lv = QUAL.lv = qualPick();
  RENDER.setPixelRatio(lv === 0 ? DPR0 : Math.min(DPR0, 1)); resize();
  if (OBJ.sun) OBJ.sun.castShadow = !!SET.shadows && lv < 2;
  if (typeof decoVis === 'function') decoVis();
}
const QNAME = ['高', '中', '低'];
/* (round 37b) frame-rate cap: 60 by default (a 120 Hz screen otherwise draws twice as often for no real gain), 30 = power saving, 0 = no cap */
const fpsCap = () => SET.fps == null ? 60 : +SET.fps;
const fpsLabel = () => '帧率：' + (fpsCap() === 30 ? '30（省电）' : fpsCap() ? '60' : '不限');
const qualLabel = () => '画质：' + (SET.q == null || SET.q === 'auto' ? '自动（' + QNAME[qualPick()] + '）' : QNAME[SET.q]);
// auto: average frame time over 3 s of play; slower than ~30 fps steps down one level (never back up on its own)
function qualTick(dt) {
  if (!(SET.q == null || SET.q === 'auto') || QUAL.lv >= 2 || (DBG && !DBG.autoQ)) return;
  QUAL.t += dt; if (QUAL.t < 6) return; // skip the loading hitch at the start
  QUAL.acc += dt; QUAL.n++;
  if (QUAL.acc >= 3) { const avg = QUAL.acc / QUAL.n; QUAL.acc = 0; QUAL.n = 0;
    if (avg > 1.9 / (fpsCap() || 60)) { /* (round 37b) judged against the cap, so 30 fps power saving doesn't count as lag */ SET.qa = Math.min(2, (SET.qa || 0) + 1); saveSet(); applyQual(); toast('画面有点卡，已自动调低画质（暂停菜单可改）', '#ffd27a'); } }
}
const CAM = { rot: 0, yaw: -Math.PI / 4, zoom: 9, tx: 32, ty: 28, tz: 0, shake: 0, pitch: 0.62 };
const VIEW = { auto: true, L: 0 };
const camYawTarget = () => -Math.PI / 4 + CAM.rot * Math.PI / 2;
// screen-relative basis on the ground: forward (screen up) and right
const camFwd = () => [-Math.sin(CAM.yaw), -Math.cos(CAM.yaw)];
const camRight = () => [Math.cos(CAM.yaw), -Math.sin(CAM.yaw)];
// auto view: outdoors you see every storey; under a floor/roof the storeys above you are cut away
function covered(p) { const x = Math.floor(p.x), y = Math.floor(p.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (let L = p.L + 1; L < ML; L++) { if (!inMap(x + dx, y + dy)) continue; const i = ci(x + dx, y + dy, L); if (W.slab[i] || (B[W.blk[i]].cost && L > p.L)) return true; } return false; }
// the layer you build on: your own floor in auto mode, the chosen floor in manual mode
function buildL() { if (!W) return 0; const me = W.p[ME]; return VIEW.auto ? (me ? me.L : 0) : VIEW.L; }
let VL_CACHE = { k: '', v: ML - 1 };
function viewL() {
  if (!W) return 0; if (!VIEW.auto) return VIEW.L;
  const me = W.p[ME]; if (!me || (me.gone && !me.zk)) return ML - 1;
  cutBox(); return ML - 1; // auto: nothing is hidden globally; only buildings you're in, next to, or behind lose the floors above you (cutBox)
}
// auto view: inside a building, hide the floors above you in that building only — the rest of town keeps all its floors
// LCUT: the building you're inside (null outdoors). LCUTS: every building cut down to your floor — the one you're in,
// the ones right next to you (so you can see their doors and rooms) and any standing between the camera and you
let LCUT = null, LCUTS = [], LC_KEY = '';
let CUT_HOUSES = [];
function cutHousesInit() { CUT_HOUSES = TOWN_HOUSES.concat([[RADIO_XY[0] - 6, RADIO_XY[1] - 5, RADIO_XY[0] + 6, RADIO_XY[1] + 7, 3, 'camp']]); LC_KEY = ''; }
cutHousesInit();
const CUT_NEAR = 2.5;
function cutBox() {
  const me = W && W.p[ME]; if (!VIEW.auto || !me || (me.gone && !me.zk)) { LCUT = null; LCUTS = []; LC_KEY = ''; return null; }
  const t = me.dead && W.vs !== 'duel' ? (W.p.find(p => !p.dead && !p.gone) || me) : me /* (round 61) a duel: the camera stays on you, it doesn't give the other player away */;
  const k = W.ver + ':' + Math.floor(t.x) + ',' + Math.floor(t.y) + ',' + t.L + ':' + CAM.rot; if (LC_KEY === k) return LCUT; LC_KEY = k;
  const x = Math.floor(t.x), y = Math.floor(t.y), L = t.L, box = (H, m) => [H[0] - m, H[1] - m, H[2] + m, H[3] + m];
  LCUT = null; LCUTS = [];
  let hin = -1;
  if (covered(t)) {
    hin = CUT_HOUSES.findIndex(h => x >= h[0] - 2 && x <= h[2] + 2 && y >= h[1] - 2 && y <= h[3] + 2);
    LCUT = { L, b: hin >= 0 ? box(CUT_HOUSES[hin], 3) : [x - 10, y - 10, x + 10, y + 10], k: hin }; LCUTS.push(LCUT);
  }
  const yaw = camYawTarget(), ox = Math.sin(yaw), oy = Math.cos(yaw), lx = oy, ly = -ox, tp = Math.tan(CAM.pitch);
  CUT_HOUSES.forEach((H, hk) => {
    if (hk === hin || H[4] <= L) return; // nothing above you there
    const inR = (px, py, m) => px >= H[0] - m && px <= H[2] + 1 + m && py >= H[1] - m && py <= H[3] + 1 + m;
    let cut = inR(t.x, t.y, CUT_NEAR);
    // between the camera and you: walk from you toward the camera as far as that building's top could hide you
    const reach = (H[4] - L) * FH / tp + 1.5;
    for (let s = 0.5; !cut && s <= reach; s += 0.7) for (const o of [-1.3, 0, 1.3]) if (inR(t.x + ox * s + lx * o, t.y + oy * s + ly * o, 0)) { cut = true; break; }
    if (cut) LCUTS.push({ L, b: box(H, 3), k: hk });
  });
  return LCUT;
}
function lcHide(x, y, L) { for (const c of LCUTS) if (L > c.L && x >= c.b[0] && x <= c.b[2] && y >= c.b[1] && y <= c.b[3]) return true; return false; }
const lcCut = hk => LCUTS.some(c => c.k === hk);

/* ---------- materials & helpers ---------- */
const MATS = {};
const lam = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {}))); };
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color(), UPV = new THREE.Vector3(0, 1, 0);
function inst(geo, mat, cap, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); SCN.add(m); return m; }
function setInst(m, k, x, y, z, rotY, sx, sy, sz, col) {
  tmpQ.setFromAxisAngle(UPV, rotY || 0); tmpV.set(x, y, z); tmpS.set(sx, sy, sz); tmpM.compose(tmpV, tmpQ, tmpS); m.setMatrixAt(k, tmpM);
  if (col != null) { tmpC.set(col); m.setColorAt(k, tmpC); }
}
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const merge = gs => THREE.mergeGeometries(gs, false);

/* ---------- geometry kit ---------- */
const GEO = {};
function buildGeo() {
  GEO.col = boxG(1, 1, 1, 0, 0.5, 0);
  GEO.plate = boxG(1, 0.1, 1, 0, -0.05, 0);
  GEO.water = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  GEO.wall = boxG(1, FH, 1, 0, FH / 2, 0);
  GEO.slab = boxG(1, 0.14, 1, 0, -0.07, 0);
  const st = []; for (let k = 0; k < 5; k++) st.push(boxG(0.2, FH * (k + 1) / 5, 1, -0.4 + k * 0.2, FH * (k + 1) / 10, 0)); GEO.stairs = merge(st);
  // ramp wedge rising toward +x
  const rg = new THREE.BufferGeometry(), h = FH;
  const v = [-.5, 0, -.5, .5, 0, -.5, .5, h, -.5, -.5, 0, .5, .5, 0, .5, .5, h, .5];
  const idx = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3];
  const pos = []; for (const i of idx) pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
  rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals(); GEO.ramp = rg;
  GEO.doorPanel = merge([boxG(1, FH * 0.22, 1, 0, FH * 0.89, 0), boxG(0.12, FH * 0.78, 1, -0.44, FH * 0.39, 0), boxG(0.12, FH * 0.78, 1, 0.44, FH * 0.39, 0)]);
  GEO.doorLeaf = boxG(0.76, FH * 0.76, 0.16, 0, FH * 0.38, 0);
  const bars = [boxG(1, FH * 0.3, 1, 0, FH * 0.15, 0), boxG(1, FH * 0.14, 1, 0, FH * 0.93, 0)];
  for (let k = 0; k < 4; k++) bars.push(boxG(0.07, FH * 0.56, 0.07, -0.36 + k * 0.24, FH * 0.58, 0));
  GEO.bars = merge(bars);
  const wire = []; for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.2, 0.018, 4, 10); t.translate(-0.33 + k * 0.33, 0.2, 0); wire.push(t); } GEO.wire = merge(wire);
  GEO.lampPole = merge([boxG(0.07, 0.75, 0.07, 0, 0.37, 0), boxG(0.32, 0.06, 0.06, 0.12, 0.75, 0)]);
  GEO.lampHead = boxG(0.26, 0.12, 0.2, 0.25, 0.72, 0);
  GEO.trunk = new THREE.CylinderGeometry(0.07, 0.11, 0.8, 5).translate(0, 0.4, 0);
  GEO.pine = [0, 1, 2].map(k => new THREE.ConeGeometry(0.58 - k * 0.14, 0.75, 6).translate(0, 0.85 + k * 0.42, 0));
  GEO.oak = merge([new THREE.IcosahedronGeometry(0.55, 0).translate(0, 1.15, 0), new THREE.IcosahedronGeometry(0.4, 0).translate(0.3, 0.95, 0.15)]);
  GEO.rock = new THREE.DodecahedronGeometry(0.42, 0).scale(1, 0.7, 1).translate(0, 0.22, 0);
  GEO.crate = merge([boxG(0.6, 0.5, 0.6, 0, 0.25, 0), boxG(0.64, 0.06, 0.64, 0, 0.52, 0)]);
  GEO.rubble = merge([boxG(0.5, 0.25, 0.4, -0.15, 0.12, 0.1), boxG(0.35, 0.18, 0.3, 0.2, 0.09, -0.15), boxG(0.25, 0.4, 0.2, 0.1, 0.2, 0.2).rotateZ(0.4)]);
  GEO.fence = merge([boxG(0.08, 0.65, 0.08, -0.45, 0.32, 0), boxG(0.08, 0.65, 0.08, 0.45, 0.32, 0), boxG(1, 0.06, 0.04, 0, 0.48, 0), boxG(1, 0.06, 0.04, 0, 0.26, 0)]);
  GEO.carBody = merge([boxG(1.7, 0.38, 0.82, 0, 0.32, 0), boxG(0.95, 0.32, 0.74, -0.1, 0.66, 0)]);
  const wh = []; for (const [wx, wz] of [[-0.55, 0.4], [0.55, 0.4], [-0.55, -0.4], [0.55, -0.4]]) wh.push(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 8).rotateX(Math.PI / 2).translate(wx, 0.17, wz)); GEO.carWheels = merge(wh);
}
/* ---------- persistent scene objects ---------- */
const OBJ = {};
function buildScene() {
  buildGeo();
  SCN.background = new THREE.Color('#8fa0b2');
  OBJ.hemi = new THREE.HemisphereLight('#c9d8ff', '#3a3024', 1.1); SCN.add(OBJ.hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 2.2); sun.castShadow = !!SET.shadows;
  sun.shadow.mapSize.set(TOUCHY ? 1024 : 2048, TOUCHY ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  SCN.add(sun, sun.target); OBJ.sun = sun; applyQual();
  OBJ.lamps = []; for (let k = 0; k < 3; k++) { const L = new THREE.PointLight('#ffc27a', 0, 8, 1.5); SCN.add(L); OBJ.lamps.push(L); }
  OBJ.flash = []; for (let k = 0; k < 2; k++) { const L = new THREE.PointLight('#ffb050', 0, 6, 2); SCN.add(L); OBJ.flash.push(L); }
  OBJ.spots = [0, 1].map(() => { const s = new THREE.SpotLight('#fff1d6', 0, 14, 0.42, 0.55, 1.2); SCN.add(s, s.target); return s; });
  // instanced pools
  const I = OBJ.I = {};
  I.water = inst(GEO.water, new THREE.MeshPhongMaterial({ color: '#2a6a86', transparent: true, opacity: 0.86, shininess: 80, specular: '#7fb8d0', side: THREE.DoubleSide }), 1, false); /* (round 64) only its material is used: the water is merged per chunk in buildTerrain */
  I.ramp = inst(GEO.ramp, lam('#6e5a40'), 200);
  I.wall = inst(GEO.wall, lam('#ffffff'), 6000);
  I.slab = inst(GEO.slab, lam('#ffffff'), 6000);
  I.stairs = inst(GEO.stairs, lam('#ffffff'), 400);
  I.doorF = inst(GEO.doorPanel, lam('#ffffff'), 400); I.doorL = inst(GEO.doorLeaf, lam('#5c3c22'), 400);
  I.bars = inst(GEO.bars, lam('#ffffff'), 600);
  I.wire = inst(GEO.wire, lam('#9aa0a6'), 600, false);
  I.lampP = inst(GEO.lampPole, lam('#2d3238'), 200); I.lampH = inst(GEO.lampHead, new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 200, false);
  I.trunk = inst(GEO.trunk, new THREE.MeshLambertMaterial({ color: '#4a3220', flatShading: true }), 7000);
  I.pine = GEO.pine.map((g, k) => inst(g, new THREE.MeshLambertMaterial({ color: ['#2e4a2c', '#35552f', '#3c5f35'][k], flatShading: true }), 7000));
  I.oak = inst(GEO.oak, lam('#ffffff'), 7000);
  I.rock = inst(GEO.rock, lam('#ffffff'), 3000);
  I.crate = inst(GEO.crate, lam('#4f5d3c'), 600); I.rubble = inst(GEO.rubble, lam('#6a625a'), 800); I.fence = inst(GEO.fence, lam('#6b5a48'), 1200);
  I.car = inst(GEO.carBody, lam('#ffffff'), 120); I.carW = inst(GEO.carWheels, lam('#151515'), 120);
  for (const m of [I.slab, I.ramp, I.rock, I.crate, I.rubble, I.fence, I.carW, I.lampP, I.bars]) m.castShadow = false; // flat / small: not worth a shadow pass
  archScene();
  // radio + bench
  const radio = new THREE.Group();
  const rb = new THREE.Mesh(boxG(0.7, 0.55, 0.5, 0, 0.28, 0), lam('#3a403b')); const rs = new THREE.Mesh(boxG(0.34, 0.16, 0.02, -0.1, 0.4, 0.26), new THREE.MeshBasicMaterial({ color: '#8fd38b' }));
  const ant = new THREE.Mesh(boxG(0.03, 0.9, 0.03, 0.25, 1.0, 0), lam('#9a9a9a')); OBJ.radioLed = new THREE.Mesh(boxG(0.08, 0.08, 0.08, 0.25, 1.46, 0), new THREE.MeshBasicMaterial({ color: '#ff3b2f' }));
  radio.add(rb, rs, ant, OBJ.radioLed); radio.traverse(m => { m.castShadow = true; }); SCN.add(radio); OBJ.radio = radio;
  const bench = new THREE.Group(); bench.add(new THREE.Mesh(boxG(1, 0.08, 0.5, 0, 0.5, 0), lam('#5b4026')), new THREE.Mesh(boxG(0.08, 0.46, 0.44, -0.44, 0.23, 0), lam('#3d2a18')), new THREE.Mesh(boxG(0.08, 0.46, 0.44, 0.44, 0.23, 0), lam('#3d2a18')), new THREE.Mesh(boxG(0.3, 0.14, 0.24, -0.2, 0.61, 0), lam('#6c7a84')), new THREE.Mesh(boxG(0.1, 0.22, 0.1, 0.25, 0.65, 0), lam('#b8c0c6')));
  bench.traverse(m => { m.castShadow = true; }); SCN.add(bench); OBJ.bench = bench;
  charScene(); propScene();
  // players
  OBJ.pl = [];
  // projectiles, particles, tracers
  OBJ.nade = inst(new THREE.IcosahedronGeometry(0.09, 0), lam('#3c4a32'), 40); OBJ.acid = inst(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: '#9dff3a' }), 60, false);
  OBJ.arrow = inst(merge([new THREE.BoxGeometry(0.62, 0.025, 0.025), new THREE.ConeGeometry(0.035, 0.1, 4).rotateZ(-Math.PI / 2).translate(0.35, 0, 0), new THREE.BoxGeometry(0.1, 0.06, 0.005).translate(-0.27, 0, 0), new THREE.BoxGeometry(0.1, 0.005, 0.06).translate(-0.27, 0, 0)]), new THREE.MeshBasicMaterial({ color: '#f0e2c0' }), 40, false); /* (round 41) the archer's arrows */
  OBJ.goo = inst(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshBasicMaterial({ color: '#b46cff' }), 30, false); /* (round 41) the jelly's globs */
  OBJ.parts = inst(boxG(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 900, false);
  OBJ.partsS = inst(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), 500, false); /* (round 42) smoke is soft */
  OBJ.partsG = inst(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 900, false); /* (round 42) bright particles glow */
  OBJ.halo = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false }), 80, false); /* (round 42) halos on things in flight */
    OBJ.flashM = inst(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.95 }), 8, false);
  OBJ.boom = inst(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#ff8a30', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), 8, false); /* (round 42) an additive fireball, not a flat dome */
  // build ghost + layer grid
  OBJ.ghost = new THREE.Mesh(GEO.wall, new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.38, depthWrite: false })); OBJ.ghost.visible = false; SCN.add(OBJ.ghost);
  OBJ.ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(boxG(1, FH, 1, 0, FH / 2, 0)), new THREE.LineBasicMaterial({ color: '#ffffff' })); OBJ.ghostEdge.visible = false; SCN.add(OBJ.ghostEdge);
  const gl = [], a0 = -BUILD_R, a1 = BUILD_R + 1;
  for (let k = a0; k <= a1; k++) gl.push(a0, 0, k, a1, 0, k, k, 0, a0, k, 0, a1);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gl, 3));
  OBJ.grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.18, depthWrite: false })); OBJ.grid.visible = false; SCN.add(OBJ.grid);
  const zb = [], q0 = -BUILD_R, q1 = BUILD_R + 1; for (const [a, b, c, d] of [[q0, q0, q1, q0], [q1, q0, q1, q1], [q1, q1, q0, q1], [q0, q1, q0, q0]]) zb.push(a, 0, b, c, 0, d);
  const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.Float32BufferAttribute(zb, 3));
  OBJ.zone = new THREE.LineSegments(zg, new THREE.LineBasicMaterial({ color: '#ffcf6b', transparent: true, opacity: 0.55 })); SCN.add(OBJ.zone);
}
/* ---------- terrain (static per world) ---------- */
const TCOL = { [TT.mud]: ['#4a3b2a', '#45372a', '#503f2c'], [TT.meadow]: ['#6a8440', '#64803c', '#708a44'], [TT.rocky]: ['#6e6c62', '#76736a', '#68665e'], [TT.grass]: ['#55733e', '#5a7843', '#50703a'], [TT.hill]: ['#4b663b', '#516c3e', '#476038'], [TT.dirt]: ['#6e5a42', '#74604a'], [TT.road]: ['#3c3d40', '#38393c'], [TT.sand]: ['#7d7356', '#857a5a'], [TT.forest]: ['#3f5a30', '#445f33', '#3b552d'], [TT.water]: ['#2b2723'] };
// per-map tints for trees and bushes
function applyMapLook() {
  const T = MAPDEF.trees || {}, I = OBJ.I; if (!I) return;
  ['#2e4a2c', '#35552f', '#3c5f35'].forEach((c, k) => I.pine[k].material.color.set((T.pine && T.pine[k]) || c));
  I.trunk.material.color.set(T.trunk || '#4a3220');
  if (typeof PROP !== 'undefined' && PROP[41]) PROP[41].col = MAPDEF.bush || '#3e5f2e';
}
function buildTerrain() {
  applyMapLook();
  // one merged mesh: column tops + only the exposed side faces (vertex colours, flat shading)
  // (round 64) in 60×60 chunks, each its own mesh, so the camera culls the parts of the 480 map it can't see
  const TCH = 60, NCH = Math.ceil(MW / TCH), CK = []; for (let k = 0; k < NCH * NCH; k++) CK.push({ pos: [], col: [], wat: [] });
  let pos = null, col = null; const c = new THREE.Color();
  const quad = (a, b2, c2, d, hex, k) => { c.set(hex).multiplyScalar(k); for (const v of [a, b2, c2, a, c2, d]) { pos.push(v[0], v[1], v[2]); col.push(c.r, c.g, c.b); } };
  const topOf = (x, y) => !inMap(x, y) ? -1.6 : ttAt(x, y) === TT.water ? -0.55 : gAt(x, y) * FH;
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(), MG = (MAPDEF.tcol && MAPDEF.tcol[TT.grass]) || TCOL[TT.grass];
  const TC2 = Object.assign({}, TCOL, MAPDEF.tcol || {}); if (MAPDEF.tcol && MAPDEF.tcol[TT.grass]) for (const [t, tgt, k] of [[TT.mud, '#3e3020', 0.62], [TT.meadow, '#a6b84a', 0.28], [TT.rocky, '#85827a', 0.58]]) if (!MAPDEF.tcol[t]) TC2[t] = MG.map(c => mix(c, tgt, k));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    { const q = CK[Math.floor(y / TCH) * NCH + Math.floor(x / TCH)]; pos = q.pos; col = q.col; }
    const t = ttAt(x, y), h = hash2(x, y), top = topOf(x, y);
    const cols = TC2[t] || TCOL[TT.grass], tc = t === TT.water ? '#4a4136' : cols[Math.floor(h * cols.length)];
    quad([x, top, y], [x, top, y + 1], [x + 1, top, y + 1], [x + 1, top, y], tc, 1);
    const side = t === TT.water ? '#3a3128' : gAt(x, y) > 0 ? (h < 0.5 ? '#6b6052' : '#625849') : '#4e4134';
    const nb = [[x + 1, y, [x + 1, y + 1], [x + 1, y], 0.62], [x, y + 1, [x, y + 1], [x + 1, y + 1], 0.78], [x - 1, y, [x, y], [x, y + 1], 0.62], [x, y - 1, [x + 1, y], [x, y], 0.78]];
    for (const [nx, ny, p0, p1, k] of nb) {
      const nt = topOf(nx, ny); if (nt >= top) continue;
      quad([p0[0], top, p0[1]], [p0[0], nt, p0[1]], [p1[0], nt, p1[1]], [p1[0], top, p1[1]], side, k);
    }
  }
  if (OBJ.terrain) { SCN.remove(OBJ.terrain); for (const m of OBJ.terrain.children) m.geometry.dispose(); }
  const tmat = OBJ.tmat || (OBJ.tmat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  OBJ.terrain = new THREE.Group();
  for (const q of CK) { if (!q.pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, tmat); m.receiveShadow = true; m.castShadow = false; OBJ.terrain.add(m); q.pos = q.col = null; }
  SCN.add(OBJ.terrain);
  const I = OBJ.I; let w = 0, rp = 0;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (ttAt(x, y) === TT.water) { const q = CK[Math.floor(y / TCH) * NCH + Math.floor(x / TCH)].wat; q.push(x, -0.12, y, x, -0.12, y + 1, x + 1, -0.12, y + 1, x, -0.12, y, x + 1, -0.12, y + 1, x + 1, -0.12, y); w++; } /* (round 64) merged per chunk (was one instance per cell, all drawn) */
    for (let L = 0; L < ML; L++) { const i = ci(x, y, L); if (W.blk[i] === 28) setInst(I.ramp, rp++, x + 0.5, L * FH, y + 0.5, -W.bdir[i] * Math.PI / 2, 1, 1, 1); }
  }
  I.water.count = 0; I.ramp.count = rp;
  if (OBJ.waterG) { SCN.remove(OBJ.waterG); for (const m of OBJ.waterG.children) m.geometry.dispose(); } OBJ.waterG = new THREE.Group();
  for (const q of CK) { if (!q.wat.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.wat, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); OBJ.waterG.add(new THREE.Mesh(g, I.water.material)); q.wat = null; }
  SCN.add(OBJ.waterG);
  buildDeco(MG, mix);
  for (const m of [I.water, I.ramp]) m.instanceMatrix.needsUpdate = true;
  OBJ.radio.visible = false;
  OBJ.bench.position.set(W.bench.x + 0.5, gAt(W.bench.x, W.bench.y) * FH, W.bench.y + 0.5);
  OBJ.grid.position.set(W.radio.x, 0, W.radio.y); OBJ.zone.position.set(W.radio.x, 0.03, W.radio.y);
  RC.ver = -1; buildMinimapBase();
}
// ground detail (static per world, not part of the per-rebuild pools): grass tufts, flowers in the meadows, puddles in the mud,
// pebbles on gravel. Hidden on the lowest quality.
function buildDeco(MG, mix) {
  const D = OBJ.deco = OBJ.deco || {};
  for (const k in D) { SCN.remove(D[k]); D[k].dispose(); delete D[k]; }
  if (!GEO.tuft) {
    const bl = []; for (let k = 0; k < 5; k++) { const a = k * 1.26, rr = 0.06 + (k % 2) * 0.05; bl.push(new THREE.ConeGeometry(0.04, 0.3 + (k % 3) * 0.08, 3, 1, true).rotateZ((k % 2 ? 0.25 : -0.2)).rotateY(a).translate(Math.cos(a) * rr, 0.15 + (k % 3) * 0.04, Math.sin(a) * rr)); }
    GEO.tuft = merge(bl);
    GEO.flower = merge([0, 1, 2].map(k => new THREE.TetrahedronGeometry(0.06, 0).translate(Math.cos(k * 2.1) * 0.12, 0.28 + k * 0.03, Math.sin(k * 2.1) * 0.12)));
    GEO.puddle = new THREE.CircleGeometry(0.36, 10).rotateX(-Math.PI / 2).translate(0, 0.015, 0);
    GEO.pebble = merge([new THREE.OctahedronGeometry(0.09, 0).scale(1, 0.6, 1.2).translate(-0.15, 0.04, 0.1), new THREE.TetrahedronGeometry(0.08, 0).translate(0.18, 0.03, -0.12)]);
  }
  const deco = MAPDEF.deco || {}, tuftC = deco.tuft || mix(MG[0], '#3f6a2a', 0.45), flC = deco.flower || ['#e8d24a', '#e86a5a', '#f2f2f2', '#b08ae0'];
  const L = { tuft: [], flower: [], puddle: [], pebble: [] };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = ttAt(x, y); if (t === TT.water || t === TT.road || inZone(x, y) || houseInterior(x, y)) continue;
    const g = gAt(x, y), b = W.blk[ci(x, y, g)]; if (b && B[b].B) continue;
    const h = hash2(x * 5 + 3, y * 11 + 7), h2 = hash2(x * 13 + 1, y * 3 + 5), Y = g * FH, X = x + 0.2 + h * 0.6, Z = y + 0.2 + h2 * 0.6;
    if (t === TT.meadow) { L.tuft.push([X, Y, Z, h * 6, 1 + h2 * 0.5]); if (h2 < 0.4) L.tuft.push([x + 1 - (X - x), Y, y + 1 - (Z - y), h2 * 6, 0.8 + h * 0.4]); if (h < 0.55) L.flower.push([X + 0.1, Y, Z - 0.1, h2 * 6, 1, flC[Math.floor(h2 * flC.length)]]); }
    else if (t === TT.grass || t === TT.hill) { if (h < (t === TT.grass ? 0.08 : 0.05)) L.tuft.push([X, Y, Z, h2 * 6, 0.7 + h2 * 0.4]); if (h > 0.985) L.flower.push([X, Y, Z, h * 6, 0.8, flC[Math.floor(h2 * flC.length)]]); }
    else if (t === TT.forest) { if (h < 0.06) L.tuft.push([X, Y, Z, h2 * 6, 0.8]); }
    else if (t === TT.mud) { if (h < 0.4) L.puddle.push([X, Y, Z, 0, 0.6 + h2 * 0.8]); }
    else if (t === TT.rocky || t === TT.dirt) { if (h < (t === TT.rocky ? 0.65 : 0.05)) L.pebble.push([X, Y, Z, h2 * 6, 0.8 + h * 0.6]); }
  }
  const mats = { tuft: lam('#ffffff'), flower: lam('#ffffff'), puddle: new THREE.MeshPhongMaterial({ color: '#4a5a66', transparent: true, opacity: 0.7, shininess: 90, specular: '#9ab0c0', depthWrite: false }), pebble: lam('#ffffff') };
  const CH = 40;
  for (const k in L) {
    const by = {}; L[k].forEach((q, n) => { const c = Math.floor(q[0] / CH) + ',' + Math.floor(q[2] / CH); (by[c] = by[c] || []).push([q, n]); });
    for (const c in by) {
      const arr = by[c], m = D[k + c] = inst(GEO[k], mats[k], arr.length, false); m.receiveShadow = k !== 'puddle';
      arr.forEach(([q, n], j) => setInst(m, j, q[0], q[1], q[2], q[3], q[4], k === 'puddle' ? 1 : q[4], q[4], q[5] || (k === 'tuft' ? (n % 3 ? tuftC : mix(tuftC, '#000000', 0.15)) : k === 'pebble' ? (n % 2 ? '#8a877e' : '#77746c') : null)));
      m.count = arr.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere(); m.frustumCulled = true; SCN.add(m);
    }
  }
  decoVis();
}
const decoVis = () => { if (OBJ.deco) for (const k in OBJ.deco) OBJ.deco[k].visible = QUAL.lv < 2; };
/* ---------- cell contents (rebuilt when the map, view layer, camera or player cell changes) ---------- */
const RC = { ver: -1, key: '', lamps: [] };
const dmgTint = (hex, f) => { tmpC.set(hex); const k = 0.45 + 0.55 * clamp(f, 0, 1); return '#' + tmpC.multiplyScalar(k).getHexString(); };
function wallAxis(x, y, L) { const solid = (xx, yy) => { const b = blkAt(xx, yy, L); return b && (B[b].P || B[b].Z) && !B[b].nat || b === 24 || b === 50; }; return (solid(x - 1, y) || solid(x + 1, y)) && !(solid(x, y - 1) || solid(x, y + 1)) ? 0 : (solid(x, y - 1) || solid(x, y + 1)) ? 1 : 0; }
function cullR() { return Math.min(MW, CAM.zoom * Math.max(1, VW / Math.max(1, VH)) * 1.6 + 8); }
function rebuildCells() {
  const I = OBJ.I, me = W.p[ME], vl = viewL(), [ox, oy] = [Math.sin(CAM.yaw), Math.cos(CAM.yaw)];
  const c = { wall: 0, slab: 0, stairs: 0, door: 0, bars: 0, wire: 0, lamp: 0, trunk: 0, pine: 0, oak: 0, rock: 0, crate: 0, rubble: 0, fence: 0, car: 0 };
  const lamps = []; archBegin(); propBegin();
  if (RC.topVer !== W.ver) { RC.topVer = W.ver; RC.topL = 0; for (let i = NC - 1; i >= 0; i--) if (W.blk[i] || W.slab[i]) { RC.topL = cl_(i); break; } }
  // only the part of the map the camera can see (plus a margin) is put into the instance buffers
  const CR = cullR(), cx0 = Math.max(0, Math.floor(CAM.tx - CR)), cx1 = Math.min(MW - 1, Math.ceil(CAM.tx + CR)), cy0 = Math.max(0, Math.floor(CAM.ty - CR)), cy1 = Math.min(MH - 1, Math.ceil(CAM.ty + CR));
  for (let L = 0; L <= RC.topL; L++) for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) {
    const i = ci(x, y, L), b = W.blk[i], s = W.slab[i];
    if (!b && !s) continue;
    if ((b && !B[b]) || (s && !B[s])) continue;
    const X = x + 0.5, Y = L * FH, Z = y + 0.5, h = hash2(x * 3 + L, y * 7);
    const hide = (L > vl && !(b && B[b].nat)) || (lcHide(x, y, L) && b !== 20 && b !== 21 && b !== 22);
    if (hide) continue;
    // inside a town building, anything under a floor that is drawn can't be seen: skip it (big saving on tall blocks)
    if (L + 1 < ML && L + 1 <= vl && W.slab[i + MW * MH] && !lcHide(x, y, L + 1) && houseInterior(x, y)) continue;
    if (s && !archSlab(s, i, x, y, L, X, Y, Z)) { setInst(I.slab, c.slab++, X, Y, Z, 0, 1, 1, 1, dmgTint(B[s].col, s === SLAB_BRIDGE ? 1 : W.shp[i] / B[s].hp)); }
    if (!b || b === 20 || b === 23 || b === 28 || b === 30 || b === 31) continue;
    let cut = 1;
    // anything solid between the camera and you (your floor and up) is cut down, town ruins included
    const fdx = me ? X - me.x : 0, fdy = me ? Z - me.y : 0, fwd = fdx * ox + fdy * oy, lat = Math.abs(fdx * oy - fdy * ox);
    const inFront = me && !me.dead && L >= me.L && fwd > 0.2 && fwd < 5 + (L - me.L) * 1.5 && lat < 2.4 + fwd * 0.45;
    if (inFront && (B[b].P || B[b].Z) && (!B[b].nat || b === 24)) cut = 0.3;
    switch (b) {
      case 1: case 2: case 3: case 24: case 50: archWall(b, i, x, y, L, X, Y, Z, h, cut, vl); break;
      case 6: {
        propPut(6, i, x, y, L, X, Y, Z, h);
        // railings around the opening above, on every side you could walk up to except the top step
        if (L + 1 < ML && L + 1 <= vl && !lcHide(x, y, L + 1)) for (let k = 0; k < 4; k++) {
          if (k === W.bdir[i]) continue; const [ex, ey] = DIRS[k], nx = x + ex, ny = y + ey;
          if (inMap(nx, ny) && support(nx, ny, L + 1) && !W.blk[ci(nx, ny, L + 1)]) archPut('rail', X, Y + FH, Z, Math.atan2(-ex, -ey), 1, 1, 1);
        }
        break;
      }
      case 7: { const ax = wallAxis(x, y, L) ? Math.PI / 2 : 0, f = W.bhp[i] / B[b].hp; archPut('doorF', X, Y, Z, ax, 1, cut, 1, dmgTint('#ffffff', f)); archPut('doorL', X, Y, Z, ax, 1, cut, 1, dmgTint('#ffffff', f)); break; }
      case 8: { const ax = wallAxis(x, y, L) ? Math.PI / 2 : 0, f = W.bhp[i] / B[b].hp; archPut('sand', X, Y, Z, ax, 1, Math.max(cut, 0.6), 1, dmgTint('#ffffff', f)); if (cut === 1) archPut('bars', X, Y, Z, ax, 1, 1, 1, dmgTint('#ffffff', f)); break; }
      case 9: { const wa = blkAt(x - 1, y, L) === 9 || blkAt(x + 1, y, L) === 9 ? 0 : Math.PI / 2; setInst(I.wire, c.wire++, X, Y, Z, wa, 1, 1, 1); archPut('wireP', X, Y, Z, wa, 1, 1, 1); break; }
      case 10: setInst(I.lampP, c.lamp, X - 0.2, Y, Z - 0.2, 0, 1, 1, 1); setInst(I.lampH, c.lamp++, X - 0.2, Y, Z - 0.2, 0, 1, 1, 1); lamps.push([X + 0.05, Y + 0.75, Z - 0.2]); break;
      case 22: { const sc = 0.8 + h * 0.5, rot = h * 6; if (inFront && fwd < 3.5 && lat < 1.8) { setInst(I.trunk, c.trunk++, X, Y, Z, rot, sc, sc * 0.35, sc); break; } setInst(I.trunk, c.trunk++, X, Y, Z, rot, sc, sc, sc); if (h < 0.6) for (let k = 0; k < 3; k++) setInst(I.pine[k], c.pine + 0, X, Y, Z, rot + k, sc, sc, sc); if (h < 0.6) c.pine++; else setInst(I.oak, c.oak++, X, Y, Z, rot, sc, sc, sc, MAPDEF.trees ? MAPDEF.trees.oak[h < 0.8 ? 0 : 1] : h < 0.8 ? '#4f6a33' : '#5b7339'); break; }
      case 21: setInst(I.rock, c.rock++, X, Y, Z, h * 6, 0.8 + h * 0.6, 0.7 + h * 0.6, 0.8 + h * 0.5, h < 0.5 ? '#78746c' : '#6c6862'); break;
      case 26: setInst(I.crate, c.crate++, X, Y, Z, h * 2, 1, 1, 1); break;
      case 29: setInst(I.rubble, c.rubble++, X, Y, Z, h * 6, 1, 1, 1); break;
      case 27: setInst(I.fence, c.fence++, X, Y, Z, wallAxis(x, y, L) ? 0 : Math.PI / 2, 1, 1, 1); break;
      case 25: { const rot = -W.bdir[i] * Math.PI / 2 + (h - 0.5) * 0.3; const col = W.srch.has(i) ? '#3a3633' : ['#7a3b2a', '#3c5a6e', '#6b6b5a', '#5a4a6a'][Math.floor(h * 4)]; setInst(I.car, c.car, X, Y, Z, rot, 1, 1, 1, col); setInst(I.carW, c.car++, X, Y, Z, rot, 1, 1, 1); break; }
      default: propPut(b, i, x, y, L, X, Y, Z, h);
    }
  }
  I.wall.count = c.wall; I.slab.count = c.slab; I.stairs.count = c.stairs; I.doorF.count = I.doorL.count = c.door; I.bars.count = c.bars; I.wire.count = c.wire;
  I.lampP.count = I.lampH.count = c.lamp; I.trunk.count = c.trunk; for (const m of I.pine) m.count = c.pine; I.oak.count = c.oak; I.rock.count = c.rock;
  I.crate.count = c.crate; I.rubble.count = c.rubble; I.fence.count = c.fence; I.car.count = I.carW.count = c.car;
  for (const k in I) { const arr = Array.isArray(I[k]) ? I[k] : [I[k]]; for (const m of arr) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  propEnd(); archEnd(); RC.lamps = lamps;
}

/* ---------- effects ---------- */
const RND = { parts: [], tracers: [], corpses: [], floats: [], flashes: [], booms: [], decals: [], hurtV: 0 };
function addP(o) { if (RND.parts.length < 880) RND.parts.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 9, life: 0.8, t: 0, s: 0.06, col: '#ffffff', floor: 0 }, o)); }
function bloodFx(x, y, z, n, green) { for (let k = 0; k < n; k++) addP({ x, y, z, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0, 3), col: green ? (k % 2 ? '#7fb53a' : '#4f7a1e') : (k % 2 ? '#6e0d0b' : '#9b1712'), s: frnd(0.04, 0.09), life: frnd(0.35, 0.8), floor: z - 1.2 }); }
function debrisFx(x, y, z, col, n) { for (let k = 0; k < n; k++) addP({ x: x + frnd(-0.4, 0.4), y: y + frnd(-0.4, 0.4), z: z + frnd(0, 1), vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0, 4), col, s: frnd(0.06, 0.16), life: frnd(0.7, 1.4), floor: z - 0.05 }); for (let k = 0; k < n / 3; k++) addP({ x, y, z: z + 0.3, vx: frnd(-0.4, 0.4), vy: frnd(-0.4, 0.4), vz: frnd(0.2, 0.7), g: -0.3, col: '#5f5850', s: frnd(0.16, 0.26), life: frnd(0.4, 0.7), smoke: 1 }); }
function stepFx(dt) {
  if (RND.mrk && RND.mrk.length) { for (const r of RND.mrk) { r.t += dt; const f = Math.min(1, r.t / r.T), x = lerp(r.x, r.e[0], f), y = lerp(r.y, r.e[1], f), box = r.kd === 'parcel' || r.kd === 'bigparcel', z = lerp(r.z, r.e[2], f) + (box ? Math.sin(f * Math.PI) * (0.8 + Math.hypot(r.e[0] - r.x, r.e[1] - r.y) * 0.18) : 0); mprjDraw(r, x, y, z); if (box) { if (Math.random() < 0.3) addP({ x, y, z, vx: 0, vy: 0, vz: 0, g: 1, col: '#c8b088', s: 0.04, life: 0.3 }); continue; } /* (round 35) a real parcel model tumbling through the air */ // (round 34d) a bright head and a smoke trail along the shot
      addP({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, col: r.kd === 'fist' ? '#cfd6dc' : '#ffd27a', s: r.kd === 'fist' ? 0.16 : 0.1, life: 0.06 });
      if (r.kd !== 'cannon') addP({ x, y, z, vx: frnd(-0.3, 0.3), vy: frnd(-0.3, 0.3), vz: 0.4, g: -0.3, col: r.kd === 'fist' ? '#ffb060' : '#9a958c', s: 0.09, life: 0.5, smoke: 1 }); }
    for (const r of RND.mrk) if (r.kd === 'fist') { const f = Math.min(1, r.t / r.T), x = lerp(r.x, r.e[0], f), y = lerp(r.y, r.e[1], f), z = lerp(r.z, r.e[2], f), q0 = r.back ? r.e : [r.x, r.y, r.z], q1 = [x, y, z], n = Math.max(2, Math.floor(Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 0.35)); /* (round 43) a chain from the arm to the rocket fist */
      for (let k = 1; k < n; k++) { const u = k / n; addP({ x: lerp(q0[0], q1[0], u), y: lerp(q0[1], q1[1], u), z: lerp(q0[2], q1[2], u) - Math.sin(u * Math.PI) * 0.12, g: 0, col: k % 2 ? '#80878f' : '#4a5058', s: 0.07, life: 0.035 }); }
      if (!r.back && r.t >= r.T) RND.mrk.push({ x: r.e[0], y: r.e[1], z: r.e[2], e: [r.x, r.y, r.z], T: 0.36, t: 0, kd: 'fist', back: 1, sm: 1.7 }); }
    RND.mrk = RND.mrk.filter(r => r.t < r.T || (mprjFree(r), false)); }
  for (const q of RND.parts) { q.t += dt; q.vz -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < q.floor && q.vz < 0) { q.z = q.floor; q.vz *= -0.3; q.vx *= 0.5; q.vy *= 0.5; } }
  RND.parts = RND.parts.filter(q => q.t < q.life);
  RND.tracers = RND.tracers.filter(t => (t.t += dt) < t.life);
  RND.flashes = RND.flashes.filter(f => (f.t += dt) < f.life);
  RND.booms = RND.booms.filter(b => (b.t += dt) < 0.6);
  for (const c of RND.corpses) c.t += dt; RND.corpses = RND.corpses.filter(c => c.t < 9);
  RND.floats = RND.floats.filter(f => { f.t += dt; f.z += dt * 0.6; return f.t < 2.2; });
  CAM.shake = Math.max(0, CAM.shake - dt * 1.8); RND.hurtV = Math.max(0, RND.hurtV - dt * 1.6);
  for (const p of W.p) { if (p.recoilT > 0) p.recoilT -= dt; if (p.shoveT > 0) p.shoveT -= dt; if (p.knT > 0) p.knT -= dt; }
}
function drawFx() {
  const P = OBJ.parts; let n = 0;
  const PG = OBJ.partsG, PS = OBJ.partsS; let ng2 = 0, ns = 0; /* (round 42) solid bits shrink away as they die; bright ones are soft glowing sparks that dim */
  for (const q of RND.parts) { const a = 1 - q.t / q.life; if (q.smoke && ns < 500) { const s = q.s * (1 + q.t * 1.5) * (0.4 + 0.6 * a) * 1.3; setInst(PS, ns++, q.x, q.z, q.y, q.t * 2, s, s * 0.85, s, q.col); continue; } if (!q.smoke && pGlow(q.col)) { const big = q.s > 0.13, s = q.s * (0.55 + 0.6 * a) * (big ? 0.85 : 1); setInst(PG, ng2++, q.x, q.z, q.y, q.t * 5, s, s, s, q.col); tmpC.set(q.col).multiplyScalar(Math.min(1, a * 1.6) * (big ? 0.5 : 1)); /* big flames glow at half strength so a crowd of them doesn't burn out to white */ PG.setColorAt(ng2 - 1, tmpC); continue; } const s = q.smoke ? q.s * (1 + q.t * 1.5) * a : q.s * Math.min(1, a * 3); setInst(P, n, q.x, q.z, q.y, q.t * 5, s, s, s, q.col); n++; }
  PS.count = ns; PS.instanceMatrix.needsUpdate = true; if (PS.instanceColor) PS.instanceColor.needsUpdate = true;
  PG.count = ng2; PG.instanceMatrix.needsUpdate = true; if (PG.instanceColor) PG.instanceColor.needsUpdate = true;
  P.count = n; P.instanceMatrix.needsUpdate = true; if (P.instanceColor) P.instanceColor.needsUpdate = true;
  drawTracers();
  let f = 0; for (const fl of RND.flashes) { if (f >= 8) break; const s = (fl.big ? 1.6 : 1) * (1 - fl.t / fl.life); setInst(OBJ.flashM, f++, fl.x, fl.z, fl.y, 0, s, s, s); } OBJ.flashM.count = f; OBJ.flashM.instanceMatrix.needsUpdate = true;
  let b = 0; for (const bo of RND.booms) { if (b >= 8) break; const s = Math.min(2.2, bo.r || BAL.nadeR) * (0.2 + Math.sqrt(bo.t) * 0.6); setInst(OBJ.boom, b++, bo.x, bo.z + s * 0.3, bo.y, bo.t * 2, s, s * 0.8, s); } OBJ.boom.count = b; OBJ.boom.instanceMatrix.needsUpdate = true; OBJ.boom.material.opacity = RND.booms.length ? 0.4 * Math.pow(1 - RND.booms[0].t / 0.6, 2) : 0;
  let ng = 0, na = 0, nr = 0, nq = 0; RND._nh = 0; for (const p of W.proj) { projFx(p, 0); /* (round 42) */ if (p.k === 'arrow') { setInst(OBJ.arrow, nr++, p.x, p.z, p.y, -Math.atan2(p.vy, p.vx), 1, 1, 1); if (Math.random() < 0.6) addP({ x: p.x, y: p.y, z: p.z, vz: 0, g: 0, col: '#ff6a5a', s: 0.05, life: 0.2 }); continue; } if (p.k === 'goo') { setInst(OBJ.goo, nq++, p.x, p.z, p.y, W.t * 5, 1, 0.85 + Math.sin(W.t * 20) * 0.12, 1); if (Math.random() < 0.5) addP({ x: p.x, y: p.y, z: p.z, vz: -0.5, g: 2, col: '#c58aff', s: 0.06, life: 0.4 }); continue; } /* (round 41) */ if (p.k === 'gl') { setInst(OBJ.nade, ng++, p.x, p.z, p.y, W.t * 12, p.rk ? 0.9 : 1.3, p.rk ? 0.9 : 1.3, p.rk ? 0.9 : 1.3); if (p.rk) for (let k = 0; k < 2; k++) addP({ x: p.x - p.vx * 0.02 * k, y: p.y - p.vy * 0.02 * k, z: p.z, vx: -p.vx * 0.05, vy: -p.vy * 0.05, vz: 0.1, g: 0, col: k ? '#ffd060' : '#ff6a1a', s: 0.11, life: 0.18 }); /* (round 39c) rockets burn */ if (Math.random() < 0.5) addP({ x: p.x, y: p.y, z: p.z, vz: 0.2, g: -0.2, col: '#9a948a', s: 0.07, life: 0.4, smoke: 1 }); } else if (p.k === 'nade') setInst(OBJ.nade, ng++, p.x, p.z, p.y, W.t * 8, 1, 1, 1); else setInst(OBJ.acid, na++, p.x, p.z, p.y, 0, 1, 1, 1); }
  OBJ.nade.count = ng; OBJ.acid.count = na; OBJ.arrow.count = nr; OBJ.goo.count = nq; OBJ.halo.count = RND._nh; OBJ.halo.instanceMatrix.needsUpdate = true; if (OBJ.halo.instanceColor) OBJ.halo.instanceColor.needsUpdate = true; OBJ.nade.instanceMatrix.needsUpdate = OBJ.acid.instanceMatrix.needsUpdate = OBJ.arrow.instanceMatrix.needsUpdate = OBJ.goo.instanceMatrix.needsUpdate = true;
  // flashes + explosions light pool
  const srcs = RND.flashes.map(fl => [fl.x, fl.z, fl.y, (fl.big ? 6 : 4) * (1 - fl.t / fl.life), 5]).concat(RND.booms.map(bo => [bo.x, bo.z + 0.6, bo.y, 40 * (1 - bo.t / 0.6), 12])).sort((a, b) => b[3] - a[3]);
  OBJ.flash.forEach((L, k) => { const s = srcs[k]; if (s) { L.position.set(s[0], s[1], s[2]); L.intensity = s[3]; L.distance = s[4]; } else L.intensity = 0; });
}

/* ---------- time of day ---------- */
function darkness() {
  if (!W) return 0.5;
  if (DBG && DBG.dark != null) return DBG.dark;
  if (W.phase === 'night' || W.phase === 'lose') return 1;
  if (W.phase === 'win') return 0.2;
  const c = W.clock, since = W.dayLen - c;
  if (W.night > 0 && since < 7) return lerp(1, 0, since / 7);
  if (c < 30) return lerp(0.85, 0, c / 30);
  return 0;
}
const C3 = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function applyTime(dk) {
  const blood = W.phase === 'night' && isBlood(W.night), dusk = Math.sin(clamp(dk, 0, 1) * Math.PI);
  let sky = C3('#9fb1c4', '#1a2440', dk); // (round 23) nights brighter: moonlit, not pitch black sky.lerp(new THREE.Color('#d98a5a'), dusk * 0.35); if (blood) sky = new THREE.Color('#2a070b');
  SCN.background = sky;
  OBJ.hemi.intensity = lerp(1.15, 1.0, dk); OBJ.hemi.color.copy(C3('#d6e2ff', blood ? '#b05a62' : '#7f93c8', dk)); OBJ.hemi.groundColor.copy(C3('#4a3c2a', '#2c2834', dk));
  OBJ.sun.intensity = lerp(2.3, 1.35, dk); OBJ.sun.color.copy(C3('#fff0d8', blood ? '#ff8a7a' : '#b8c8ff', dk)).lerp(new THREE.Color('#ff9a5a'), dusk * 0.5);
  RENDER.toneMappingExposure = lerp(1.25, 1.6, dk);
  const lampOn = dk > 0.3 ? 1 : dk / 0.3;
  const me = W.p[ME], ref = me || { x: CAM.tx, y: CAM.ty };
  const ls = RC.lamps.slice().sort((a, b) => d2(a[0], a[2], ref.x, ref.y) - d2(b[0], b[2], ref.x, ref.y));
  OBJ.lamps.forEach((L, k) => { const s = ls[k]; if (s && lampOn > 0.01) { L.position.set(s[0], s[1], s[2]); L.intensity = 9 * lampOn; } else L.intensity = 0; });
  W.p.forEach((p, k) => {
    const S = OBJ.spots[k]; if (!S) return;
    if (p.gone || p.dead || p.down || dk < 0.25 || p.L > viewL()) { S.intensity = 0; return; }
    const z = (p.zv != null ? p.zv : p.z) + 0.8; S.position.set(p.x, z, p.y);
    const tx = p.aimPt ? p.aimPt.x : p.x + Math.cos(p.aim) * 6, ty = p.aimPt ? p.aimPt.y : p.y + Math.sin(p.aim) * 6, tz = p.aimPt ? Math.min(p.aimPt.z, z) - 0.6 : z - 1.2;
    S.target.position.set(tx, tz, ty); S.intensity = 36 * Math.min(1, (dk - 0.25) * 2);
  });
}

/* ---------- camera ---------- */
function updateCamera(dt) {
  const me = W.p[ME];
  let fx = W.radio.x + 0.5, fy = W.radio.y + 0.5, fz = 0;
  if (me && (!me.gone || me.zk)) { const t = me.dead && W.vs !== 'duel' ? (W.p.find(p => !p.dead && !p.gone) || me) : me /* (round 61) a duel: the camera stays on you, it doesn't give the other player away */; fx = t.rx != null ? t.rx : t.x; fy = t.ry != null ? t.ry : t.y; fz = t.zv != null ? t.zv : t.z; }
  if (W.demo) { fx = W.radio.x + 0.5 + Math.sin(W.t * 0.08) * 6; fy = W.radio.y + 3 + Math.cos(W.t * 0.06) * 4; fz = 0; }
  const k = Math.min(1, dt * 6);
  CAM.tx = lerp(CAM.tx, fx + (CAM.lookX || 0), k); CAM.ty = lerp(CAM.ty, fy + (CAM.lookY || 0), k); CAM.tz = lerp(CAM.tz, fz, k);
  // own shots nudge the view back along the aim and it springs back
  CAM.kx = (CAM.kx || 0) * Math.max(0, 1 - dt * 10); CAM.ky = (CAM.ky || 0) * Math.max(0, 1 - dt * 10); CAM.tx += CAM.kx * dt * 12; CAM.ty += CAM.ky * dt * 12;
  if (window.__camLock) { CAM.tx = __camLock.x; CAM.ty = __camLock.y; CAM.tz = __camLock.z; } /* (round 45c) tests / recordings only: hold the camera on one spot */
  const tgtYaw = camYawTarget(); CAM.yaw += angDiff(CAM.yaw, tgtYaw) * Math.min(1, dt * 9);
  const zoom = clamp(CAM.zoom, 4, 22), asp = VW / VH, half = VH > VW ? zoom * 1.25 : zoom;
  CAMO.left = -half * asp; CAMO.right = half * asp; CAMO.top = half; CAMO.bottom = -half; CAMO.updateProjectionMatrix();
  const R = 60, cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch);
  const sh = CAM.shake ? frnd(-CAM.shake, CAM.shake) : 0;
  CAMO.position.set(CAM.tx + Math.sin(CAM.yaw) * cp * R + sh, CAM.tz + sp * R, CAM.ty + Math.cos(CAM.yaw) * cp * R + sh);
  CAMO.lookAt(CAM.tx + sh, CAM.tz, CAM.ty + sh);
  // sun & shadow box follow the view
  const S = OBJ.sun; S.position.set(CAM.tx + 18, CAM.tz + 30, CAM.ty + 8); S.target.position.set(CAM.tx, CAM.tz, CAM.ty);
  const sc = S.shadow.camera, ext = zoom * 1.9; if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
}
// world (x,y,z) -> screen px
const projV = new THREE.Vector3();
function w2s(x, y, z) { projV.set(x, z, y).project(CAMO); return [(projV.x + 1) / 2 * VW, (1 - projV.y) / 2 * VH, projV.z]; }
// screen px -> world ray {o:[x,y,z], d:[dx,dy,dz]}
const RAY = new THREE.Raycaster(), NDC = new THREE.Vector2();
function screenRay(sx, sy) { NDC.set(sx / VW * 2 - 1, -(sy / VH) * 2 + 1); RAY.setFromCamera(NDC, CAMO); const o = RAY.ray.origin, d = RAY.ray.direction; return { o: [o.x, o.z, o.y], d: [d.x, d.z, d.y] }; }
// aim pick: nearest visible zombie under the cursor, else the first surface
function aimPick(sx, sy, mag) {
  const { o, d } = screenRay(sx, sy), vl = viewL();
  let best = null, bd = 1e9;
  for (const z of aimZs()) { if (z.L > vl || !zSeen(z) || lcHide(Math.floor(z.x), Math.floor(z.y), z.L)) continue; const t = rayBox(o[0], o[1], o[2], d[0], d[1], d[2], z.x - z.r - 0.15, z.y - z.r - 0.15, z.z, z.r * 2 + 0.3, z.r * 2 + 0.3, z.h, 400); if (t >= 0 && t < bd) { bd = t; best = z; } }
  // cursor on a zombie: aim at the height you point at — over its head (the top of the silhouette) is a headshot
  if (best) { const hz = clamp(o[2] + d[2] * bd, best.z + best.h * 0.35, best.z + best.h * 0.9); return { x: best.x, y: best.y, z: hz, zb: best, head: hz > best.z + best.h * 0.76 }; }
  // near miss: a zombie within ~34 px of the cursor on screen pulls the aim onto its body
  let mb = null, md = mag != null ? mag : assistLv().mag ? 34 : 0;
  for (const z of aimZs()) { if (z.L > vl || z.hp <= 0 || !zSeen(z) || lcHide(Math.floor(z.x), Math.floor(z.y), z.L)) continue; const [px, py, pz] = w2s(z.x, z.y, z.z + z.h * 0.55); if (pz > 1) continue; const dd = Math.hypot(px - sx, py - sy); if (dd < md) { md = dd; mb = z; } }
  if (mb) return { x: mb.x, y: mb.y, z: mb.z + mb.h * 0.6, zb: mb, mag: 1 };
  // march the camera ray into the visible part of the map
  const top = (vl + 2) * FH; let t0 = 0; if (o[2] > top && d[2] < 0) t0 = (o[2] - top) / -d[2];
  const h = rayWorld(o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0, d[0], d[1], d[2], 200, { maxL: vl, pick: true });
  const t = h.i < 0 && d[2] < 0 ? o[2] / -d[2] : t0 + h.d, px = o[0] + d[0] * t, py = o[1] + d[1] * t, pz = o[2] + d[2] * t; /* (round 73) nothing hit: the ground plane, never a point far under the map */
  return { x: px, y: py, z: pz + (h.face === 2 || h.slab ? 0.6 : 0) };
}
// build pick: the cell on the view layer under the cursor
function buildPick(sx, sy, L) { const { o, d } = screenRay(sx, sy), pz = L * FH; if (Math.abs(d[2]) < 1e-6) return null; const t = (o[2] - pz) / -d[2]; return { x: Math.floor(o[0] + d[0] * t), y: Math.floor(o[1] + d[1] * t), L }; }

/* ---------- build ghost ---------- */
let BUILD_HOVER = null;
function drawGhost(me) {
  const G = OBJ.ghost, E = OBJ.ghostEdge, H = BUILD_HOVER, show = me && me.build && H && !me.down && !me.dead;
  OBJ.grid.visible = !!(me && me.build) && !modeDef().anyBuild; if (OBJ.grid.visible) OBJ.grid.position.y = (H ? H.L : buildL()) * FH + 0.02;
  G.visible = E.visible = !!show; if (!show) return;
  const b = me.demo ? 0 : me.sel, geo = me.demo ? GEO.wall : B[b].slab ? GEO.slab : b === 6 ? GEO.stairs : b === 8 ? GEO.bars : b === 9 ? GEO.wire : b === 10 ? GEO.lampPole : GEO.wall;
  if (G.geometry !== geo) G.geometry = geo;
  G.position.set(H.x + 0.5, H.L * FH + (B[b] && B[b].slab ? 0.0 : 0), H.y + 0.5); G.rotation.y = b === 6 ? -me.sdir * Math.PI / 2 : 0;
  G.material.color.set(me.demo ? '#ff5a4a' : H.ok ? '#7dff8a' : '#ff5a4a');
  E.position.set(H.x + 0.5, H.L * FH, H.y + 0.5); E.material.color.set(me.demo ? '#ff8a7a' : H.ok ? '#ffffff' : '#ffb0a0');
}

// (round 23) grenade landing ring while aiming one (blast radius, flat on the ground)
function drawNadeMark() {
  let M = OBJ.nadeMark;
  if (!M) {
    M = OBJ.nadeMark = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.85, depthTest: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(BAL.nadeR - 0.14, BAL.nadeR, 48), mat); ring.rotation.x = -Math.PI / 2;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), mat); dot.rotation.x = -Math.PI / 2;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(BAL.nadeR, 48), new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.16, depthTest: false })); fill.rotation.x = -Math.PI / 2;
    M.add(fill, ring, dot); M.renderOrder = 999; M.children.forEach(c => c.renderOrder = 999); SCN.add(M);
  }
  const pt = INP.nadePt; M.visible = !!pt && STATE.mode === 'play'; if (!pt) return;
  const z = pt.z != null ? pt.z : surfZ(pt.x, pt.y, gAt(Math.floor(pt.x), Math.floor(pt.y))); M.position.set(pt.x, z + 0.06, pt.y);
}
// (round 72) on the king's own screen: where this form's attack and skill will land (a wedge for the claws / bites, a lane for the charge, a circle for the burrow, swamp, summon and dive)
function drawKingAim() {
  let M = OBJ.kAim; const on = typeof zkMe === 'function' && zkMe() && !W.over && zkKing() && STATE.mode === 'play';
  if (!M) { M = OBJ.kAim = new THREE.Group(); const mk = (geo, col, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 997; M.add(m); return m; };
    M.userData = { wedge: mk(new THREE.CircleGeometry(1, 24, -1, 2).rotateX(-Math.PI / 2), '#d27aff', 0.16), lane: mk(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2), '#ff5ad2', 0.2), disc: mk(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), '#9dff4a', 0.18), ring: mk(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), '#ffffff', 0.7), line: mk(new THREE.PlaneGeometry(1, 0.12).translate(0.5, 0, 0).rotateX(-Math.PI / 2), '#ffffff', 0.35) }; SCN.add(M); }
  M.visible = !!on; if (!on) return; const U = M.userData, me = W.p[ME], z = zkKing(), O = W.obj, f = zkFormOf(me), F = VS.zk.forms[f], S = VS.zk.sk[zkRmbSk(f)], pt = kingAimPt(me), a = Math.atan2(pt.y - z.y, pt.x - z.x), gz = z.z - (f === 4 ? VS.zk.flyH : 0) + 0.06, rdy = !((O.ce && O.ce[zkRmbSk(f)] || 0) > W.t), pul = 0.75 + 0.25 * Math.sin(W.t * 6);
  for (const k in U) U[k].visible = false; M.position.set(0, 0, 0);
  const at = (m, x, y, r, col) => { m.visible = true; m.position.set(x, surfZ(x, y, gAt(Math.floor(x), Math.floor(y))) + 0.07, y); m.scale.set(r, 1, r); m.rotation.set(0, 0, 0); if (col) m.material.color.set(col); };
  // the attack: a wedge in front (claws / bites / fangs), the tongue's line, the dive's circle
  if (f <= 2) { const R = f === 0 ? VS.zk.claw.reach : f === 1 ? VS.zk.bite.reach : VS.zk.fang.reach, A = f === 0 ? VS.zk.claw.arc : f === 1 ? VS.zk.bite.arc : VS.zk.fang.arc, w = U.wedge; w.visible = true; w.position.set(z.x, gz, z.y); w.scale.set(R, 1, R); w.rotation.set(0, -a, 0); w.geometry.parameters.thetaLength !== A * 2 && (w.geometry.dispose(), w.geometry = new THREE.CircleGeometry(1, 24, -A, A * 2).rotateX(-Math.PI / 2)); w.material.color.set(f === 2 ? '#9dff4a' : f === 1 ? '#ff5ad2' : '#d27aff'); }
  if (f === 3) { const l = U.line; l.visible = true; l.position.set(z.x, gz, z.y); l.scale.set(VS.zk.sk[2].R, 1, 1); l.rotation.set(0, -a, 0); }
  if (f === 4) { const d = Math.min(zkReach(4, W.obj), Math.hypot(pt.x - z.x, pt.y - z.y)); /* (round 90) */ at(U.ring, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, VS.zk.dive.r, '#ff6a5a'); }
  // the skill (only while it's ready): brighter, pulsing
  if (rdy) {
    if (zkRmbSk(f) >= 8) { const R = S.R || VS.zk.aimR, d = Math.min(R, Math.hypot(pt.x - z.x, pt.y - z.y)), x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d, r = f === 3 ? S.r : 2.6; at(U.disc, x, y, r, ['#d27aff', '#ff5ad2', '#9dff4a', '#8fd14a'][f]); U.disc.material.opacity = 0.16 * pul; at(U.ring, x, y, r, '#ffffff'); } /* (round 88) the night squad: where it comes up */
    else if (f === 1) { const l = U.lane; l.visible = true; l.position.set(z.x, gz, z.y); l.scale.set(16, 1, 1.8); l.rotation.set(0, -a, 0); l.material.opacity = 0.16 * pul + 0.06; }
    else if (f === 0) { at(U.disc, z.x, z.y, S.R, '#d27aff'); U.disc.material.opacity = 0.05 + 0.03 * pul; }
    else { const R = f === 2 ? S.R : f === 3 ? S.R : VS.zk.aimR, d = Math.min(R, Math.hypot(pt.x - z.x, pt.y - z.y)), x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d, r = f === 2 ? S.r : f === 3 ? S.r : 3.2;
      at(U.disc, x, y, r, f === 2 ? '#9dff4a' : f === 3 ? '#8fd14a' : '#d27aff'); U.disc.material.opacity = 0.18 * pul; if (f !== 4) { at(U.ring, x, y, r, '#ffffff'); } }
  }
}
// (round 71) 废城决斗: the safe ring as a glowing blue wall standing in the world (and the ground line where it meets the terrain)
function drawZoneWall() {
  const on = W && W.vs === 'duel' && W.obj && W.obj.zone && !W.demo && STATE.mode === 'play'; let M = OBJ.zoneWall;
  if (!on) { if (M) M.visible = false; return; }
  if (!M) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(150,215,255,1)'); gr.addColorStop(0.1, 'rgba(70,160,255,0.85)'); gr.addColorStop(0.45, 'rgba(50,130,255,0.45)'); gr.addColorStop(1, 'rgba(50,120,255,0.08)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    g.fillStyle = 'rgba(200,235,255,0.8)'; g.fillRect(29, 0, 6, 128); g.fillRect(0, 116, 64, 6); /* seams, and a bright line near the ground */ /* a vertical seam every few cells so you can tell it moves */
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.85 });
    M = OBJ.zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 180, 1, true), mat); M.renderOrder = 5; SCN.add(M);
  }
  const Z = vsZone(), H = 10; M.visible = true; M.position.set(Z.x, H / 2 - 0.6, Z.y); M.scale.set(Z.r, H, Z.r);
  const t = M.material.map; t.repeat.set(Math.max(8, Math.round(Z.r * Math.PI * 2 / 3)), 1); t.offset.x = (W.t * 0.02) % 1; M.material.opacity = 0.8 + 0.15 * Math.sin(W.t * 2.2);
}
// (round 24) grenade clouds: a bluish sticky puddle (slow) or a grey smoke ball (smoke)
// (round 28) the patch each trap covers, tinted on the floor (wire grey, bear traps amber, mines red)
const TRAPCOL = { 9: '#c8ced4', 15: '#e09a4a', 51: '#e0583a' };
function drawTrapAreas(vl) {
  if (!OBJ.trapA) { OBJ.trapA = inst(boxG(0.9, 0.012, 0.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }), 900, false); OBJ.trapA.receiveShadow = false; }
  const T = OBJ.trapA; let n = 0; scanCells();
  for (const j of W.trapCells || []) {
    if (n >= 900) break; const t = W.trapAt[j]; if (t < 0) continue; const L = cl_(j); if (L > vl) continue;
    const x = cx_(j) + 0.5, y = cy_(j) + 0.5; setInst(T, n++, x, surfZ(x, y, L) + 0.02, y, 0, 1, 1, 1, TRAPCOL[W.blk[t]] || '#ffffff');
  }
  T.count = n; T.instanceMatrix.needsUpdate = true; if (T.instanceColor) T.instanceColor.needsUpdate = true;
}
function drawClouds() {
  let C = OBJ.clouds;
  if (!C) {
    C = OBJ.clouds = []; const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), ring = new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), puff = new THREE.SphereGeometry(1, 10, 8);
    for (let k = 0; k < 6; k++) {
      const g = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: '#5fb6d8', transparent: true, opacity: 0.35, depthWrite: false }), rm = new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.7, depthWrite: false });
      const pm = new THREE.MeshLambertMaterial({ color: '#b8bcc4', transparent: true, opacity: 0.6, depthWrite: false });
      const d = new THREE.Mesh(disc, sm), r = new THREE.Mesh(ring, rm), puffs = []; g.add(d, r);
      for (let j = 0; j < 9; j++) { const m = new THREE.Mesh(puff, pm); g.add(m); puffs.push(m); }
      g.visible = false; SCN.add(g); C.push({ g, d, r, puffs, pm, sm });
    }
  }
  const list = W.cz || []; let n = 0;
  for (const c of list) {
    if (n >= C.length) break; const o = C[n++], fade = clamp(c.t / 1.5, 0, 1); o.g.visible = true; o.g.position.set(c.x, c.z + 0.04, c.y);
    if (c.k === 6) { o.g.visible = false; continue; } /* (round 88) the swamp is painted sludge now (stgSwampDraw) */ const slow = c.k === 1; o.d.visible = o.r.visible = slow; o.d.scale.set(c.r, 1, c.r); o.r.scale.set(c.r, 1, c.r); o.sm.opacity = 0.35 * fade;
    o.puffs.forEach((m, j) => { m.visible = !slow; if (slow) return; const a = j / 9 * Math.PI * 2 + W.t * 0.15, rr = j === 8 ? 0 : c.r * 0.55; m.position.set(Math.cos(a) * rr, 0.9 + (j % 3) * 0.35 + Math.sin(W.t + j) * 0.08, Math.sin(a) * rr); const sc = c.r * (j === 8 ? 0.62 : 0.48); m.scale.set(sc, sc * 0.8, sc); });
    o.pm.opacity = (c.k === 4 ? 0.26 : c.k === 5 ? 0.12 : 0.62) * fade; o.pm.color.set(c.k === 4 ? '#62c844' : c.k === 5 ? '#cfefff' : '#b8bcc4'); /* (round 38c) k 5 = 玉兔's moonlight */ if (c.k === 4 && FXR() < 0.15) addP({ x: c.x + frnd(-c.r, c.r) * 0.7, y: c.y + frnd(-c.r, c.r) * 0.7, z: c.z + 0.2, vx: 0, vy: 0, vz: 0.6, g: 0.1, col: '#9dff6a', s: 0.08, life: 0.9 }); /* (round 37) 毒雾 is green and bubbles */
  }
  for (let k = n; k < C.length; k++) C[k].g.visible = false;
}
// (round 23) brute tells on the ground: a red lane before a charge, a red ring before a slam
function drawTells() {
  let T = OBJ.tells;
  if (!T) {
    T = OBJ.tells = []; const lm = new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.4, depthTest: false }), rm = new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.55, depthTest: false });
    const lane = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2), ring = new THREE.RingGeometry(BAL.slamR - 0.2, BAL.slamR, 40).rotateX(-Math.PI / 2), disc = new THREE.CircleGeometry(BAL.slamR, 40).rotateX(-Math.PI / 2);
    for (let k = 0; k < 6; k++) { const g = new THREE.Group(), l = new THREE.Mesh(lane, lm), r = new THREE.Mesh(ring, rm), d = new THREE.Mesh(disc, lm); g.add(l, r, d); g.children.forEach(c => c.renderOrder = 998); g.visible = false; SCN.add(g); T.push({ g, l, r, d }); }
  }
  let n = 0; const pulse = 0.35 + 0.25 * Math.sin(performance.now() / 70);
  for (const z of W.zs) {
    if (n >= T.length) break; if (!z.tl || z.hp <= 0 || !zSeen(z)) continue; const t = T[n++], zz = (z.zv != null ? z.zv : z.z) + 0.07;
    t.g.visible = true; t.g.position.set(z.x, zz, z.y); t.l.visible = z.tl !== 3; t.r.visible = t.d.visible = z.tl === 3;
    if (z.tl !== 3) { t.l.rotation.y = -z.face; t.l.scale.set(z.tl === 1 ? BAL.chgSpd * BAL.chgTime : 3, 1, 1.0); }
    t.l.material.opacity = pulse;
  }
  for (let k = n; k < T.length; k++) T[k].g.visible = false;
}
/* ---------- main draw ---------- */
let CUT_KEY = '';
function draw(dt) {
  if (!W || !OBJ.I) return;
  stepFx(dt);
  updateCamera(dt);
  const me = W.p[ME], vl = viewL();
  const key = W.ver + ':' + vl + ':' + CAM.rot + ':' + (me ? Math.floor(me.x) + ',' + Math.floor(me.y) + ',' + me.L : '') + ':' + Math.floor(CAM.tx / 6) + ',' + Math.floor(CAM.ty / 6) + ':' + Math.round(cullR() / 4) + ':' + LC_KEY + ':' + (W.mode === 'nests' || W.mode === 'towers' ? W.obv : 0);
  if (key !== CUT_KEY) { CUT_KEY = key; rebuildCells(); }
  if (STATE.mode === 'play' && !W.demo) qualTick(dt);
  applyTime(darkness()); archFrame();
  drawZombies(vl, dt); drawPlayers(vl, dt); fuseAnimPost(dt); sboomDraw(dt); fusFxTick(dt); fusUltTick(dt); /* (round 43) */ aaFxTick(dt); /* (round 44) */ zTellTick(dt); /* (round 41) */ drawFx(); drawGhost(me); drawPlan(); drawNadeMark(); drawZoneWall(); drawKingAim(); drawTells(); drawMechLock(me, dt); fxTick(dt); drawDrones(dt); evoZoneTick(dt); drawClouds(); drawTrapAreas(vl);
  OBJ.zone.visible = (!W.demo && W.phase === 'day' || !!(me && me.build)) && !modeDef().anyBuild;
  RENDER.render(SCN, CAMO);
  drawOverlay();
}
// (round 34d perf) health bars live in their own layer as persistent elements: moved with a transform and only touched when a value changes,
// so the per-frame overlay rebuild stays skippable and the low-health pulse animation is not restarted every frame
const HPOV = document.getElementById('hpov'), HPB = new Map();
function hpBars() {
  if (!HPOV) return; const seen = new Set();
  for (const p of W.p) { if (p.gone || p.dead || p.down || !vsSeeP(p)) continue; const m = inMech(p) || (p._xfT != null && p._xfT < BAL.xformT && p.ride), hz = m ? 3.5 * ((MECH_DIM[(MECHS[p.veh] || {}).style] || {}).s || 1) : 1.62;
    const [sx, sy] = w2s(p.rx != null ? p.rx : p.x, p.ry != null ? p.ry : p.y, (p.zv != null ? p.zv : p.z) + (p.rjz != null ? p.rjz : p.jz || 0) + hz); if (sx < -40 || sx > VW + 40 || sy < -20 || sy > VH + 20) continue;
    const f = clamp(p.hp / (p.maxHp || 100), 0, 1), low = f < 0.3, col = f > 0.6 ? '#5fd35a' : f > 0.3 ? '#e8c53a' : '#ff4a3a', hf = m ? clamp(mhpOf(p) / MECHS[p.veh].hp, 0, 1) : -1;
    let e = HPB.get(p.i); if (!e) { const d = document.createElement('div'); d.innerHTML = '<i></i><b></b>'; HPOV.appendChild(d); e = { d, i: d.firstChild, b: d.lastChild, k: '' }; HPB.set(p.i, e); }
    seen.add(p.i);
    const cls = 'hpb' + (low ? ' low' : '') + (p.i === ME ? ' me' : ''); if (e.d.className !== cls) e.d.className = cls;
    const tr = 'translate3d(' + (sx | 0) + 'px,' + (sy | 0) + 'px,0)'; if (e.tr !== tr) { e.tr = tr; e.d.style.transform = tr; }
    const k = ((f * 100) | 0) + col + '|' + (hf >= 0 ? (hf * 100) | 0 : -1);
    if (e.k !== k) { e.k = k; e.i.style.width = ((f * 100) | 0) + '%'; e.i.style.background = col; e.b.style.display = hf >= 0 ? '' : 'none'; if (hf >= 0) e.b.style.width = ((hf * 100) | 0) + '%'; }
    const ct = m ? [p.ccStg > 0 && '硬直', p.ccSlw > 0 && '减速', p.ccBrk > 0 && '破甲', p.ccLat > 0 && '扒住×' + p.ccLat].filter(Boolean).join(' · ') : ''; /* (round 38g) control on the mech, above its bars */
    if (!e.c) { e.c = document.createElement('div'); e.c.className = 'hpcc'; HPOV.appendChild(e.c); } if (e.ct !== ct) { e.ct = ct; e.c.textContent = ct; e.c.style.display = ct ? '' : 'none'; } if (ct && e.ctr !== tr) { e.ctr = tr; e.c.style.transform = tr; } }
  for (const [i, e] of HPB) { const on = seen.has(i); if (e.on !== on) { e.on = on; e.d.style.display = on ? '' : 'none'; if (e.c && !on) { e.c.style.display = 'none'; e.ct = ''; } } }
}
// DOM overlay: floating loot text, teammate tag, off-screen markers
const OV = document.getElementById('ov');
function drawOverlay() {
  if (!OV) return;
  let html = '';
  // (round 34d) a health bar over every survivor (an orange hull line under it in a mech); it pulses red when low
  hpBars();
  for (const z of W.zs) { const T = ZT[z.k]; if (!T || !(T.elite || T.kaiju) || z.hp <= 0 || z.ck || z.ckF || z.sleep || !zSeen(z) || (!(T.kaiju && T.fly) && lcHide(Math.floor(z.x), Math.floor(z.y), z.L))) continue; // (round 35) 能力者: name and health over the head
    const [sx, sy, sz] = w2s(z.x, z.y, z.z + T.h * T.sc / 1.2 + 0.55); if (sz > 1 || sx < -60 || sx > VW + 60 || sy < -30 || sy > VH + 30) continue;
    const ec = T.elite ? T.elite.col : '#ff8a5a'; /* (round 36m) kaiju get a name and health bar too */ html += `<div class="elt${T.kaiju ? ' kj' : ''}" style="left:${sx | 0}px;top:${sy | 0}px;color:${ec}">${T.name}<i><b style="width:${clamp(z.hp / (z.max || 100), 0, 1) * 100 | 0}%;background:${ec}"></b></i></div>`; }
  html += kxpLabels(); // (round 36l) 破绽 labels
  for (const f of RND.floats) { const [sx, sy] = w2s(f.x, f.y, f.z); html += `<div class="fl" style="left:${sx | 0}px;top:${sy | 0}px;opacity:${clamp(2.2 - f.t, 0, 1).toFixed(2)};color:${f.col}${f.big ? ';font-size:22px;font-weight:900' : ''}">${f.text}</div>`; }
  // 尸城求生: sleepers show a "z", a growing "?" while they're noticing you, a "!" as they wake
  if (isSiege()) {
    const me = W.p[ME], CR = Math.min(cullR(), 16), gst = NETROLE === 'guest';
    for (const z of W.zs) {
      if (z.hp <= 0 || z.hidden || !zSeen(z) || Math.abs(z.x - CAM.tx) > CR || Math.abs(z.y - CAM.ty) > CR || z.L > me.L + 1 || lcHide(Math.floor(z.x), Math.floor(z.y), z.L)) continue;
      const sl = gst ? z.sleepF : z.sleep; if (z._ws && !sl) z.wokeT = W.t; z._ws = sl;
      const aw = gst ? (z.awF ? 0.6 : 0) : (z.aw || 0); let t = '', c = '', fs = 14;
      if (sl) { if (aw > 0.15) { t = '?'; c = aw > 0.6 ? '#ff8a3a' : '#ffd65a'; fs = 14 + aw * 12; } else if (Math.hypot(z.x - me.x, z.y - me.y) < 11) { t = 'z'; c = '#cfe0f0'; fs = 16; } }
      else if (z.wokeT && W.t - z.wokeT < 1.2) { t = '!'; c = '#ff4a3a'; fs = 20; }
      if (!t) continue;
      const [sx, sy] = w2s(z.x, z.y, z.z + (ZT[z.k].h || 1.4) * (ZT[z.k].sc || 1) + 0.3);
      html += `<div class="zmk" style="left:${sx | 0}px;top:${sy | 0}px;color:${c};font-size:${fs | 0}px">${t}</div>`;
    }
  }
  for (const p of W.p) {
    if (p.i === ME || p.gone || W.p.length < 2 || !vsSeeP(p)) continue;
    const [sx, sy] = w2s(p.x, p.y, (p.zv != null ? p.zv : p.z) + 1.35);
    const on = sx > 10 && sx < VW - 10 && sy > 10 && sy < VH - 10; if (!on && W.vs && !vsShowP(p)) continue; /* (round 64) versus: no arrow to the other side */
    if (on) html += `<div class="tag" style="left:${sx | 0}px;top:${sy | 0}px"><span>${p.dead ? '✝ ' : ''}${p.name}${p.dead ? ' · ' + Math.ceil(p.downT) + 's' + (W.p[ME].meds > 0 ? ' · 医疗包救' : '') : ''}${p.L !== W.p[ME].L ? ' · ' + (p.L + 1) + 'F' : ''}</span><i style="width:${(p.down ? 0 : p.hp / p.maxHp * 100) | 0}%;background:${PCOL[p.i % 2].j}"></i></div>`;
    else { const ax = clamp(sx, 26, VW - 26), ay = clamp(sy, 80, VH - 80); const an = Math.atan2(sy - ay, sx - ax); html += `<div class="arr" style="left:${ax | 0}px;top:${ay | 0}px;transform:translate(-50%,-50%) rotate(${an}rad);color:${p.down ? '#ff5a4a' : PCOL[p.i % 2].j}">➤</div>`; }
  }
  // objectives: a label over the ones on screen, an arrow at the edge for the rest (the three nearest)
  const me = W.p[ME];
  let KO = null;
  if (INP.touch) { if (!UI.koT || performance.now() - UI.koT > 500) { UI.koT = performance.now(); let l = 1e9, t = 1e9, r = -1e9, bt = -1e9; document.querySelectorAll('#tctl > *').forEach(e => { if (e.offsetParent === null) return; const q = e.getBoundingClientRect(); if (!q.width) return; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); bt = Math.max(bt, q.bottom); }); UI.ko = l < 1e9 ? [l - 50, t - 30, r + 10, bt + 10] : null; } KO = UI.ko; }
  if (me && !W.demo) { const used = []; let arrows = 0;
    for (const m of modeMarks().filter(m => m.a).map(m => Object.assign({}, m, { d: Math.hypot(m.x - me.x, m.y - me.y) })).sort((a, b) => a.d - b.d).slice(0, 4)) {
      const [sx, sy] = w2s(m.x, m.y, gAt(Math.floor(m.x), Math.floor(m.y)) * FH + 1.8), on = sx > 30 && sx < VW - 30 && sy > 70 && sy < VH - 70;
      if (on) { if (m.d > 3.5) html += `<div class="om" style="left:${sx | 0}px;top:${sy | 0}px;color:${m.c}">${m.n}<br>${Math.round(m.d)} 米</div>`; continue; }
      if (arrows >= 2) continue;
      let ax = clamp(sx, 56, VW - 56), ay = clamp(sy, 110, VH - 110); const an = Math.atan2(sy - ay, sx - ax);
      if (KO && ax > KO[0] && ax < KO[2] && ay > KO[1] && ay < KO[3]) { if (KO[1] - 34 > 110) ay = KO[1] - 34; else ax = KO[0] - 30; } // not on top of the buttons
      if (INP.touch && ax < 230 && ay > VH - 230) ay = VH - 230;                                                             // nor on the move stick
      if (ax > VW - 180 && ay < 280) ay = 280; /* (round 89) nor on the sound / pause buttons and the minimap */
      for (const [ux, uy] of used) if (Math.abs(ux - ax) < 90 && Math.abs(uy - ay) < 40) ay += ay > VH / 2 ? -44 : 44; // don't stack labels
      used.push([ax, ay]); arrows++;
      html += `<div class="oa" style="left:${ax | 0}px;top:${ay | 0}px;color:${m.c}"><i style="transform:rotate(${an}rad)">➤</i>${m.n} ${Math.round(m.d)} 米</div>`;
    } }
  if (W.vs === 'duel' && me && !W.demo) html += vsCueHtml(me); /* (round 71) shots / engines / footsteps you can't see */
  if (OV._h !== html) { OV._h = html; OV.innerHTML = html; } /* (round 34d perf) only rebuild when something changed */
}

/* ---------- minimap ---------- */
// (round 31) a player marker you can spot at a glance: an arrow pointing where they aim, thick dark + white outline, your own with a pulsing white halo;
// teammates in their colour; a fallen teammate is a grey cross
function playerMark(g, x, y, ang, p, mine, k) {
  const s = (mine ? 7 : 6.2) * k, col = PCOL[p.i % 2].j;
  if (p.dead) { g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); g.strokeStyle = '#c8ccd0'; g.lineWidth = 2 * k; g.stroke(); return; }
  if (mine) { const pu = 0.5 + 0.5 * Math.sin(performance.now() / 260); g.fillStyle = 'rgba(255,255,255,' + (0.18 + 0.2 * pu) + ')'; g.beginPath(); g.arc(x, y, s * (1.9 + 0.5 * pu), 0, 7); g.fill(); }
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(s * 1.45, 0); g.lineTo(-s * 0.85, s * 0.95); g.lineTo(-s * 0.35, 0); g.lineTo(-s * 0.85, -s * 0.95); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 4 * k; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2 * k; g.stroke(); g.fillStyle = mine ? '#ffffff' : col; g.fill();
  if (mine) { g.fillStyle = col; g.beginPath(); g.arc(0, 0, s * 0.42, 0, 7); g.fill(); }
  g.restore();
}
const MM = { base: null, t: 0, ov: null, ovV: -1, ovT: 0 };
// (round 64) pixels straight into ImageData (230k fillRects on the 480 maps was slow)
const hexRGBA = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255); };
function pixCanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), u = new Uint32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) u[y * w + x] = f(x, y) >>> 0; g.putImageData(im, 0, 0); return c; }
const MM_COL = () => Object.assign({ [TT.grass]: '#55733e', [TT.hill]: '#7a8a5a', [TT.dirt]: '#6e5a42', [TT.road]: '#3c3d40', [TT.sand]: '#8a7f5a', [TT.forest]: '#3c5530', [TT.water]: '#2a6a86', [TT.mud]: '#4a3b2a', [TT.meadow]: '#6a8440', [TT.rocky]: '#6e6c62' }, MAPDEF.mc || {});
function buildMinimapBase() {
  const MC = MM_COL(), P = {}; for (const k in MC) P[k] = hexRGBA(MC[k]); const top = hexRGBA('#8f9a6a'), def = hexRGBA('#555555');
  MM.base = pixCanvas(MW, MH, (x, y) => gAt(x, y) === 2 ? top : P[ttAt(x, y)] != null ? P[ttAt(x, y)] : def); MM.ovV = -1;
}
// what players built and the trees, as an overlay (redrawn when the world changes, at most once a second)
function minimapOverlay() {
  if (MM.ov && (MM.ovV === W.ver || performance.now() - MM.ovT < 1000)) return MM.ov; MM.ovV = W.ver; MM.ovT = performance.now();
  const bc = hexRGBA('#1e1e22') & 0xd9ffffff, tc = hexRGBA('#25381f');
  MM.ov = pixCanvas(MW, MH, (x, y) => { const g0 = gAt(x, y); for (let L = g0; L < Math.min(ML, g0 + 3); L++) { const b = W.blk[ci(x, y, L)]; if ((b && B[b].cost) || b === 24 || b === 50) return bc; if (b === 22) return tc; } return 0; });
  return MM.ov;
}
// (round 64) the map is too big to show whole in the corner: a window round you (VIEW cells across), clamped to the map
const mapWin = (n, cx, cy) => { n = Math.min(n, MW); return { n, ox: clamp(Math.round(cx - n / 2), 0, MW - n), oy: clamp(Math.round(cy - n / 2), 0, MH - n) }; };
const MINI_N = 150;
function drawMinimap(dt) {
  const cv = document.getElementById('mini'); if (!cv || !MM.base || !W) return;
  MM.t -= dt; if (MM.t > 0) return; MM.t = 0.2;
  const me0 = W.p[ME], fc = me0 ? (me0.zk && zkKing() ? zkKing() : me0) : { x: CAM.tx, y: CAM.ty }, V = mapWin(MINI_N, fc.x, fc.y), S = cv.width / V.n, X = x => (x - V.ox) * S, Y = y => (y - V.oy) * S;
  const g = cv.getContext('2d');
  g.save(); g.clearRect(0, 0, cv.width, cv.height);
  g.translate(cv.width / 2, cv.height / 2); g.rotate(CAM.yaw); g.translate(-cv.width / 2, -cv.height / 2);
  g.imageSmoothingEnabled = false; g.drawImage(MM.base, V.ox, V.oy, V.n, V.n, 0, 0, cv.width, cv.height); g.drawImage(minimapOverlay(), V.ox, V.oy, V.n, V.n, 0, 0, cv.width, cv.height);
  if (!modeDef().anyBuild) g.strokeStyle = 'rgba(255,207,107,.6)', g.lineWidth = 1, g.strokeRect(X(W.radio.x - BUILD_R), Y(W.radio.y - BUILD_R), (BUILD_R * 2 + 1) * S, (BUILD_R * 2 + 1) * S);
  g.fillStyle = '#a8261f'; for (const z of W.zs) if (zSeen(z)) g.fillRect(X(z.x) - 1, Y(z.y) - 1, 2, 2); /* (round 34d) only what someone can see */ // (round 31) zombies smaller and darker, so the players stand out
  g.fillStyle = '#7fd36b'; g.fillRect(X(W.radio.x) - 1, Y(W.radio.y) - 1, S + 2, S + 2);
  if (W.vs === 'duel' && W.obj && W.obj.zone) { const Z = vsZone(); g.strokeStyle = '#4aa8ff'; g.lineWidth = 2; g.beginPath(); g.arc(X(Z.x), Y(Z.y), Z.r * S, 0, 7); g.stroke(); } /* (round 60) the duel's ring */
  g.restore();
  const R = CAM.yaw, cx = cv.width / 2, cy = cv.height / 2, rot = (x, y) => { const dx = X(x) - cx, dy = Y(y) - cy; return [cx + dx * Math.cos(R) - dy * Math.sin(R), cy + dx * Math.sin(R) + dy * Math.cos(R)]; };
  for (const p of W.p) if (p.i !== ME && !p.gone && vsShowP(p)) { const [px, py] = rot(p.x, p.y); playerMark(g, px, py, p.aim + R, p, false, 0.75); } /* (round 60) versus: the other side only while revealed */
  const me = W.p[ME]; if (me && (!me.gone || me.zk)) { const [px, py] = rot(me.x, me.y); playerMark(g, px, py, me.aim + R, me, true, 0.75); }
}

/* ---------- events -> effects (+ guest-side state application) ---------- */
const sfxThr = {};
function thr(k, s) { const n = performance.now(); if (sfxThr[k] && n - sfxThr[k] < s * 1000) return false; sfxThr[k] = n; return true; }
const cellPos = i => [cx_(i) + 0.5, cy_(i) + 0.5, cl_(i) * FH + 0.6];
const _lootV = new THREE.Vector3();
function fxEvent(e) {
  if (!W) return;
  const guest = NETROLE === 'guest';
  if (e.o != null && (e.k === 'shot' || e.k === 'gshot' || e.k === 'cshot') && W.p[e.o]) W.p[e.o]._fT = W.t; /* (round 64) firing gives you away (vsHidden) on every screen */
  switch (e.k) {
    case 'shot': if (guest && e.o === ME && wlvOf(e.w) < 2 && !e.dr) break; shotFx(e.o, e.w, e.e, e); break; /* (round 39c) upgraded guns aren't predicted on a guest: draw the host's shot */
    case 'cshot': { if (e.t) (RND.mrk = RND.mrk || []).push({ x: e.x, y: e.y, z: e.z, e: e.e, T: Math.max(0.05, e.t), t: 0, kd: 'cannon', sm: e.big ? 3.2 : 1.5 }); /* (round 43) a shell you can follow */ RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.e[0], y2: e.e[1], z2: e.e[2], t: 0, life: 0.12, w: 0.09, col: [1, 0.7, 0.35] }); RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.08 }); sfx('cannon', e.x, e.y); const q = W.p[e.o]; if (q) q._crec = 1; for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-0.6, 0.6), vy: frnd(-0.6, 0.6), vz: frnd(0.2, 0.8), g: -0.3, col: '#8d8a84', s: 0.1, life: 0.8, smoke: 1 }); break; } // (round 31) tank cannon
    case 'gshot': if (e.fm) RND.fgT = W.t; /* (round 40d) the capsule's 疾风 module fired */ else if (e.mg) { const q = W.p[e.o]; if (q) { q._mgT = W.t; q._mA = e.a; q._mAT = 0.3; } } /* (round 36n) 疾风's machine gun */ RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.e[0], y2: e.e[1], z2: e.e[2], t: 0, life: 0.07, w: e.mg ? 0.025 : 0.03, col: e.jet ? [0.55, 0.85, 1] : e.mg ? [1, 0.9, 0.55] : [1, 0.8, 0.4] }); RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.04 }); if (e.jet ? thr('jetgun', 0.07) && sfx('rifle', e.x, e.y) : thr('gyro', 0.1)) sfx('gyro', e.x, e.y); if (e.h) addP({ x: e.e[0], y: e.e[1], z: e.e[2], vx: frnd(-1, 1), vy: frnd(-1, 1), vz: 1, col: '#7a1010', s: 0.06, life: 0.4 }); break; // (round 30) gyrocopter chin gun
    case 'tshot': { if (e.i != null) (RND.taim = RND.taim || {})[e.i] = Math.atan2(e.ty - e.y, e.tx - e.x); RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.06, big: e.w === 'snipe' || e.w === 'shot' }); RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.tx, y2: e.ty, z2: e.tz, t: 0, life: e.w === 'snipe' ? 0.3 : 0.12, w: e.w === 'snipe' ? 0.16 : 0.08, col: e.w === 'frost' ? [0.1, 0.25, 0.35] : [0.35, 0.22, 0.08] }); for (let k = 0; k < 4; k++) addP({ x: e.tx, y: e.ty, z: e.tz, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0.5, 2.5), col: e.w === 'frost' ? '#bfeaff' : '#ffd070', s: 0.04, life: 0.25, g: 6 }); /* (round 42) */
      const a = Math.atan2(e.ty - e.y, e.tx - e.x), d = Math.hypot(e.tx - e.x, e.ty - e.y);
      if (e.w === 'shot') { for (let k = 0; k < 6; k++) { const q = a + (k / 5 - 0.5) * 0.8, L = Math.min(5, d + 0.6); RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.x + Math.cos(q) * L, y2: e.y + Math.sin(q) * L, z2: e.tz, t: 0, life: 0.07, w: 0.03, col: [1, 0.75, 0.4] }); } sfx('shotgun', e.x, e.y); }
      else if (e.w === 'frost') { RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.tx, y2: e.ty, z2: e.tz, t: 0, life: 0.25, w: 0.07, col: [0.45, 0.8, 1] }); sfx('acid', e.x, e.y); }
      else if (e.w === 'snipe') { RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.tx, y2: e.ty, z2: e.tz, t: 0, life: 0.2, w: 0.06, col: [1, 0.45, 0.3] }); sfx('sniper', e.x, e.y); }
      else { RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.tx, y2: e.ty, z2: e.tz, t: 0, life: 0.08, w: 0.03, col: [1, 0.85, 0.45] }); if (thr('tur', 0.09)) sfx('rifle', e.x, e.y); }
      if (e.w !== 'frost') RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.05 }); break; }
    case 'hit': if (e.a) { for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-3, 3), vy: frnd(-3, 3), vz: frnd(0.5, 3), col: k % 2 ? '#ffe9a0' : '#ffffff', s: 0.035, life: 0.25, floor: e.z - 1 }); if (thr('clank', 0.06)) sfx('clank', e.x, e.y); break; }
      bloodFx(e.x, e.y, e.z, e.h ? 9 : 5, e.g); if (Math.random() < 0.45) addDecal(e.x + frnd(-0.3, 0.3), e.y + frnd(-0.3, 0.3), e.z - 0.6, frnd(0.08, 0.16), e.g ? '#3c5a14' : null); if (thr('flesh', 0.05)) sfx(e.h ? 'head' : 'flesh', e.x, e.y); break;
    case 'zdie':
      RND.corpses.push({ corpse: 1, x: e.x, y: e.y, z: e.gz != null ? e.gz : e.z, fz: e.gz != null ? e.z : null, k: e.t, face: e.f, t: 0, seed: e.id * 7, id: e.id, L: Math.floor(((e.gz != null ? e.gz : e.z) + 0.1) / FH) }); /* (round 35) a shot bird falls to the ground */ if (RND.corpses.length > 60) RND.corpses.shift();
      bloodFx(e.x, e.y, e.z + 0.6, 10, e.t === 'spitter'); addDecal(e.x, e.y, e.z, (e.t === 'boss' ? 0.9 : e.t === 'brute' ? 0.6 : 0.32) + Math.random() * 0.15, e.t === 'spitter' ? '#3c5a14' : null);
      if (thr('zdie', 0.12)) sfx(e.t === 'brute' || e.t === 'boss' ? 'bigdie' : 'zdie', e.x, e.y);
      if (guest) { const z = W.zs.find(z => z.id === e.id); if (z) z.hp = 0; }
      break;
    case 'cell': {
      const prevB = W.blk[e.i], prevS = W.slab[e.i];
      if (guest) { const eb = B[e.b] ? e.b : 0, es = B[e.s] ? e.s : 0; W.blk[e.i] = eb; W.bhp[e.i] = eb ? (B[eb].hp || 1) : 0; W.slab[e.i] = es; W.shp[e.i] = es ? (B[es].hp || 1) : 0; W.bdir[e.i] = e.d || 0; W.ver++; W.navDirty = true; W.stabDirty = true; }
      const [x, y, z] = cellPos(e.i), col = (B[prevB] && B[prevB].col) || (B[prevS] && B[prevS].col) || '#777';
      if (e.c === 'brk' || e.c === 'fall') { debrisFx(x, y, z - 0.5, col, e.c === 'fall' ? 6 : 10); if (thr('brk', 0.06)) sfx(e.c === 'fall' ? 'fall' : prevB === 3 || prevB === 8 || prevS === 5 ? 'brkMetal' : 'brk', x, y); }
      else if (e.c === 'build') { sfx('build', x, y); debrisFx(x, y, z - 0.5, '#c8bba8', 2); }
      else if (e.c === 'demo') { sfx('demo', x, y); debrisFx(x, y, z - 0.5, col, 4); }
      else if (e.c === 'chop') { sfx('chop', x, y); debrisFx(x, y, z - 0.4, '#3c5f35', 8); }
      else if (e.c === 'mine') { sfx('brk', x, y); debrisFx(x, y, z - 0.5, '#77736b', 8); }
      else if (e.c === 'loot') { debrisFx(x, y, z - 0.6, B[prevB] && B[prevB].col || '#6a5a48', 4); }
      else if (e.c === 'trap') { sfx('trap', x, y); bloodFx(x, y, z - 0.8, 8); }
      break;
    }
    case 'bash': { const [x, y, z] = cellPos(e.i); if (thr('bash' + e.i, 0.15)) { sfx(e.z === 'brute' || e.z === 'boss' ? 'smash' : 'bash', x, y); addP({ x, y, z, vx: frnd(-1.5, 1.5), vy: frnd(-1.5, 1.5), vz: frnd(0.5, 2.5), col: B[W.blk[e.i]] && B[W.blk[e.i]].col || '#888', s: 0.07, life: 0.5, floor: z - 0.6 }); if (e.z === 'brute' || e.z === 'boss') shake(x, y, 0.15); } break; }
    case 'collapse': { const [x, y] = cellPos(e.i); sfx('collapse', x, y); shake(x, y, 0.35); break; }
    case 'repair': { const [x, y] = cellPos(e.i); sfx('build', x, y); break; }
    case 'spot': if (guest) { if (e.v) W.srch.add(e.i); else W.srch.delete(e.i); W.ver++; } break;
    case 'loot': { if (W.vs === 'duel' && e.p !== ME) break; /* (round 64) what someone found is theirs to know */ RND.floats.push({ x: e.x, y: e.y, z: e.z, text: e.text, col: '#ffd76a', t: 0 }); if (e.p === ME || e.p < 0) sfx('loot');
      if (e.p != null && e.p >= 0) { const q = W.p[e.p], m = OBJ.pl && OBJ.pl[e.p], tx2 = e.text || ''; if (q && q.veh === 3 && q.ride) q._grabCol = /木/.test(tx2) ? '#8a5a32' : /石|砖/.test(tx2) ? '#8d9196' : /钢|铁|零件/.test(tx2) ? '#a8b4bc' : /布|药|食/.test(tx2) ? '#c8b088' : '#b8893a';
        if (q && q.ride && q.veh === 3 && !inMech(q) && m && m.veh) { q._tossT = 0; q._ldKT = W.t + 0.86; } // (round 36f) on the cargo trike the rider leans out, grabs it and lobs it over the shoulder into the bed (drawn in drawPlayers)
        if (q && inMech(q) && q.veh === 3) { q._grabT = 0; } } /* (round 36f) 工蜂 picks it up and lobs it into its rack (drawn in mechTick) */
      break; }
    case 'phurt': if (guest && e.d > 0 && W.p[e.p]) W.p[e.p].hurtT = 0.3; if (e.p === ME) shopHurt(e.d); /* (round 50) */ if (e.m && e.a != null && W.p[e.p] && thr('claw' + e.p, 0.12)) { const q = W.p[e.p], qx = q.rx != null ? q.rx : q.x, qy = q.ry != null ? q.ry : q.y, qz = (q.zv != null ? q.zv : q.z) + (inMech(q) ? 1.5 : q.down ? 0.3 : 0.8); fxClaw(qx, qy, qz, e.a + frnd(-0.3, 0.3), e.d === 0 ? '#ffa030' : '#ff2a2a', inMech(q) ? 1.6 : 1); if (e.d === 0) for (let k = 0; k < 6; k++) addP({ x: qx + Math.cos(e.a) * 0.4, y: qy + Math.sin(e.a) * 0.4, z: qz, vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0.5, 3), col: '#ffd070', s: 0.04, life: 0.3, g: 7 }); else bloodFx(qx + Math.cos(e.a) * 0.25, qy + Math.sin(e.a) * 0.25, qz, 5); } /* (round 42) */ if (e.d > 6 && Math.random() < 0.5) { const q = W.p[e.p]; addDecal(q.x + frnd(-0.2, 0.2), q.y + frnd(-0.2, 0.2), q.z, frnd(0.08, 0.14)); }
      if (e.p === ME) { RND.hurtV = Math.min(1, RND.hurtV + 0.5); CAM.shake = Math.max(CAM.shake, 0.12); if (thr('hurt', 0.25)) sfx('hurt'); } break;
    case 'down': sfx('down', W.p[e.p].x, W.p[e.p].y); uiMsg(e.p === ME ? (W.p.length > 1 ? '你倒地了！等队友扶你，或按 H 用医疗包自救' : '你倒地了！按 H 用医疗包自救') : W.p[e.p].name + ' 倒地了！快去扶（按住 F）', '#ff6b5a'); break;
    case 'revive': sfx('revive'); uiMsg(e.p === e.by ? W.p[e.p].name + ' 自救成功' : W.p[e.by].name + (e.rez ? ' 用医疗包救回了 ' : ' 扶起了 ') + W.p[e.p].name, '#8fe39a'); break;
    case 'dead': uiMsg(W.p[e.p].name + ' 阵亡了：' + (e.t >= 0 ? (e.t || 20) + ' 秒后在据点复活（还剩 ' + (e.n || 0) + ' 次）' : '复活次数用完了') + '，带医疗包到他倒下的地方能马上救回来', '#ff6b5a'); break;
    case 'slam': { debrisFx(e.x, e.y, e.z + 0.2, '#9a8a70', e.r > 1 ? 18 : 8); shake(e.x, e.y, e.r > 1 ? 0.5 : 0.3); const R = e.r > 1 ? e.r * 1.3 : 1.4; fxShock(e.x, e.y, e.z, R, '#ffe0a8', '#8a7a60'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; addP({ x: e.x + Math.cos(a) * 0.4, y: e.y + Math.sin(a) * 0.4, z: e.z + 0.1, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, vz: 0.4, g: -0.3, col: '#a89a80', s: 0.16, life: 0.8, smoke: 1 }); } if (e.r > 1 && addDecal) addDecal(e.x, e.y, e.z, 0.9, '#2e2a24'); break; } /* (round 42) */ // brute slam / charge crash
    case 'sbash': { const q = W.p[e.p]; sfx('bash', q.x, q.y); if (e.p !== ME) q.knT = 0.3; { const qx = q.rx != null ? q.rx : q.x, qy = q.ry != null ? q.ry : q.y, qz = q.zv != null ? q.zv : q.z; fxSlash(qx, qy, qz + 0.7, q.aim, 1.25, '#8fd0ff', { life: 0.2 }); fxAdd({ kind: 'shock', x: qx + Math.cos(q.aim) * 0.9, y: qy + Math.sin(q.aim) * 0.9, z: qz + 0.06, s0: 0.2, s1: 1.1, life: 0.3, col: '#bfe4ff', op: 0.8 }); if (e.n) fxFlash(e.x, e.y, e.z, 0.5, '#8fd0ff'); } /* (round 42) */ if (e.n) { debrisFx(e.x, e.y, e.z, '#cfd8e0', 6); if (e.p === ME) shake(q.x, q.y, 0.18); } break; } // (round 23) shield bash
    case 'respawn': uiMsg(W.p[e.p].name + ' 回来了' + '（在据点）', '#8fe39a'); break;
    case 'task': sfx('craft'); uiMsg('任务完成：' + e.txt + '  奖励 ' + e.rt, '#ffd76a'); toast('任务完成 · ' + e.rt, '#ffd76a'); break;
    case 'tp': if (guest && e.p === ME) { const p = W.p[ME]; p.x = e.x; p.y = e.y; p.L = e.l; p.vx = p.vy = 0; if (e.gr) { p.alt = 0; p.land = false; p.mfly = false; p.z = surfZ(p.x, p.y, p.L); } } break; /* (round 78) gr: put down on the ground (a switch out of the air) */
    case 'ktell': case 'krock': case 'kspike': case 'kroar': case 'kxp': kaijuFx(e); break; // (round 36l)
    case 'vbomb': { fxSplash(e.x, e.y, e.z, 1.2, '#8fd14a', '#e0ffa0', 18); /* (round 42) */ for (let k = 0; k < 14; k++) addP({ x: e.x, y: e.y, z: e.z + 0.2, vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0.5, 3), col: k % 3 ? '#8fd14a' : '#c8f080', s: 0.08, life: 0.6 }); addDecal && addDecal(e.x, e.y, e.z, 0.9, '#5a7a2a'); sfx('flesh', e.x, e.y); break; } // (round 36l) 尸鹫 acid glob
    case 'kacid': if (thr('kcone', 0.09)) fxAdd({ kind: 'cone', x: e.x + Math.cos(e.a) * 1.2, y: e.y + Math.sin(e.a) * 1.2, z: e.z, s0: 1.8, s1: 3.4, life: 0.26, col: '#7fd030', op: 0.22, yaw: e.a }); /* (round 42) */ for (let k = 0; k < 10; k++) { const a = e.a + frnd(-0.45, 0.45), v = frnd(5, 9); addP({ x: e.x + Math.cos(e.a) * 1.4, y: e.y + Math.sin(e.a) * 1.4, z: e.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(-1.5, 0.5), g: -3, col: k % 3 ? '#9dff3a' : '#5f9a20', s: 0.1, life: 0.8, floor: e.z - 3 }); } if (thr('kacid', 0.3)) sfx('acid', e.x, e.y); break; // (round 34) kaiju acid breath
    case 'xform': { const q = W.p[e.o]; if (!q) break; q._xfT = 0; q._xfTo = e.to; q._xfS = -1; sfx('xform', q.x, q.y); shake(q.x, q.y, 0.12); break; } // (round 34b) start the 1 s transformation on every screen
    case 'mmove': if (guest && e.p === ME) { const p = W.p[ME]; if (e.m.dash) p.dash = e.m.dash; if (e.m.jmp) p.jmp = e.m.jmp; } break; // (round 34) a mech dash / leap the host started for this screen's survivor
    case 'fusreq': { const a = W.p[e.o], b = W.p[e.to]; if (e.to === ME) { UI.fusAsk = W.t + 1e-3; UI.fusAskW = { n: a ? a.name : '队友', f: FUS_NAME[fusKey(e.kb, e.kp)] || '合体机甲', kb: e.kb, kp: e.kp }; toast((a ? a.name : '队友') + ' 想和你合体成「' + UI.fusAskW.f + '」：8 秒内' + (document.body.classList.contains('touch') ? '点「同意合体」' : '按 J 或点「同意合体」'), '#ffd040'); sfx('ready'); } /* (round 42b) + the accept card */ else if (e.o === ME) toast('已经请求合体，等 ' + (b ? b.name : '队友') + ' 同意（8 秒）', '#ffd040'); break; } /* (round 40) */
    case 'fuse': { UI.fusAsk = 0; const nm = FUS_NAME[fusKey(e.kb, e.kp)] || '合体机甲'; if (e.v) { if (e.a === ME) toast('合体胶囊！' + MECHS[e.kp].name + '从天而降，变成' + FUS_MOD[e.kp] + '：「' + nm + '」—— 全归你控制：开火 = ' + MECHS[e.kb].name + ' + ' + MECHS[e.kp].name + '两种普攻一起打，G 合体技，' + capTime() + ' 秒；X / J 提前解除', '#ffd040'); fuseAnimStart(e); break; } toast('合体！「' + nm + '」：' + MECHS[e.kb].name + '做本体，' + MECHS[e.kp].name + '变成' + FUS_MOD[e.kp] + (e.a === ME ? ' —— 你是驾驶：移动 + ' + MECHS[e.kb].name + '的普攻' : e.b === ME ? ' —— 你是炮手：' + MECHS[e.kp].name + '的普攻（自己瞄）+ 合体技' : '') + '；K 换手，X 解除', '#ffd040');
      fuseAnimStart(e); break; } /* (round 40c) the cut-in (57_mechupg.js) */
    case 'unfuse': { if (e.a === ME || e.b === ME) toast((e.why || '合体解除') + (e.br ? '' : '：两台机甲各自分开'), e.br ? '#ff6a5a' : '#cfe0ff'); fuseAnimEnd(e); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; addP({ x: e.x, y: e.y, z: e.z + 1.5, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, vz: frnd(0, 2), col: '#ffd040', s: 0.06, life: 0.5 }); } sfx('clank', e.x, e.y); break; }
    case 'fswap': { if (e.d === ME) toast('换手：你现在是驾驶（移动 + 本体普攻）', '#ffd040'); else if (e.g === ME) toast('换手：你现在是炮手（模块普攻 + 合体技）', '#ffd040'); sfx('thunk'); break; }
    case 'fskill': { toast('合体技 · ' + e.n + '！', '#ffd040'); shake(e.x, e.y, 0.3); for (let k = 0; k < 30; k++) { const a = k / 30 * 6.283; addP({ x: e.x, y: e.y, z: e.z + 0.5, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, vz: 0.5, col: k % 2 ? '#ffd040' : '#fff6c0', s: 0.08, life: 0.5 }); } break; }
    case 'mpunch': { let q = W.p[e.o]; if (!q) break; { const F = W.fus; if (F && (F.a === e.o || F.b === e.o)) { if (F.g === e.o || e.fm) { RND.fgT = W.t; RND.fgK = e.sk || 0; sfx(F.kp === 2 ? 'mslash' : 'mswing', q.x, q.y); break; } q = W.p[F.a] || q; } } /* (round 40) the gunner's blow animates the module; the driver's the body */ q._mcombo = e.c != null ? e.c : q._mpT != null && q._mpT < 0.95 ? ((q._mcombo || 0) + 1) % 3 : 0; q._mpT = 0; q._mpS = e.s; if (e.a != null) { q._mA = e.a; q._mAT = 0.5; } { const M = MECHS[q.veh]; sfx(M && M.style === 'slim' ? 'mslash' : 'mswing', q.x, q.y); } break; } /* (round 36f) a sword cut sounds like one */ /* (round 35) e.a: the mech turns to the zombie it locked onto */ // (round 34b) a quick follow-up continues the combo
    case 'mrkt': if (e.kd === 'fist') { const q = W.p[e.o], F = W.fus, bq = F && q && (F.a === e.o || F.b === e.o) ? W.p[F.a] || q : q; if (bq) bq._rfT = W.t + e.t + 0.38; sfx('launcher', e.x, e.y); } /* (round 43) the body's main fist is gone until it flies back */ (RND.mrk = RND.mrk || []).push({ x: e.x, y: e.y, z: e.z, e: e.e, T: Math.max(0.05, e.t), t: 0, kd: e.kd, sm: e.kd === 'fist' ? 1.7 : 1 }); mechShotFx(e); if (0) for (let k = 0; k < 2; k++) RND.mrk.push({ x: e.x + frnd(-0.15, 0.15), y: e.y + frnd(-0.15, 0.15), z: e.z + frnd(0, 0.2), e: [e.e[0] + frnd(-0.8, 0.8), e.e[1] + frnd(-0.8, 0.8), e.e[2]], T: Math.max(0.05, e.t * frnd(0.85, 1.15)), t: 0, kd: 'parcel', sm: 0.65, fake: 1 }); /* (round 35) a little spray of parcels, not one */ { const q = W.p[e.o]; if (q) { q._mrec = 1; } sfx(e.kd === 'cannon' ? 'cannon' : e.kd === 'parcel' || e.kd === 'bigparcel' ? 'parcel' : 'launcher', e.x, e.y); RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.06 }); } break; // (round 34d) rockets / shells / the fist cannon in flight
    case 'rfboom': { fxFlash(e.x, e.y, e.z + 0.3, 1.3, '#9fe8ff'); fxShock(e.x, e.y, Math.max(0, e.z - 0.2), e.r * 1.1, '#cfefff', '#4a4038'); fxAdd({ kind: 'ball', x: e.x, y: e.y, z: e.z + 0.3, s0: 0.3, s1: e.r * 0.7, life: 0.28, col: '#ffb060', op: 0.45 }); /* (round 43) the rocket fist bursts */
      for (let k = 0; k < 16; k++) { const a = FXR() * 6.283, v = frnd(3, 7); addP({ x: e.x, y: e.y, z: e.z + 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(1, 4), g: 8, col: k % 3 ? '#ffd27a' : '#9fe8ff', s: frnd(0.05, 0.09), life: frnd(0.25, 0.5) }); }
      for (let k = 0; k < 6; k++) addP({ x: e.x + frnd(-0.6, 0.6), y: e.y + frnd(-0.6, 0.6), z: e.z + 0.2, vx: frnd(-0.6, 0.6), vy: frnd(-0.6, 0.6), vz: frnd(0.4, 1), g: -0.3, col: '#8a8478', s: frnd(0.18, 0.3), life: frnd(0.7, 1.1), smoke: 1 });
      debrisFx(e.x, e.y, Math.max(0, e.z - 0.2), '#7a6a58', 6); sfx('boom', e.x, e.y); shake(e.x, e.y, 0.25); break; }
    case 'ffly': case 'fdive': case 'fland': case 'fdhit': case 'bwave': case 'whirl': fusFxEvent(e); break; case 'fult': fusUltFx(e); break; /* (round 43) */ case 'aa': case 'aahit': aaFxEvent(e); break; /* (round 44) */
    case 'sboom': { RND.sbm = { x: e.x, y: e.y, z: e.z, a: e.a, L: e.L, T: e.T, t0: W.t, o: e.o }; RND.shOutT = W.t + e.T; sfx('throw', e.x, e.y); break; } /* (round 43) the tower shield thrown */
    case 'sslam': { fxShock(e.x, e.y, e.z, e.r * 1.1, '#cfefff', '#5a5040'); fxFlash(e.x, e.y, e.z + 0.3, 0.9, '#5fe0ff'); debrisFx(e.x, e.y, e.z + 0.05, '#7a6a58', 8); sfx('smash', e.x, e.y); shake(e.x, e.y, 0.2); break; }
    case 'sblock': { const q = W.p[e.o]; if (q) { const x = q.x + Math.cos(e.a) * 1.2, y = q.y + Math.sin(e.a) * 1.2, z = pZ(q) + 1.4; fxFlash(x, y, z, 0.6, '#5fe0ff'); for (let k = 0; k < 6; k++) addP({ x, y, z, vx: Math.cos(e.a) * 2 + frnd(-1.5, 1.5), vy: Math.sin(e.a) * 2 + frnd(-1.5, 1.5), vz: frnd(0.5, 2.5), g: 8, col: '#ffe08a', s: 0.06, life: 0.3 }); if (thr('sblk', 0.2)) sfx('clank', x, y); } break; }
    case 'blunge': { const q = W.p[e.o]; if (q) q._blgT = W.t; const ca = Math.cos(e.a), sa = Math.sin(e.a); /* (round 43) 铁熊's shoulder charge: dust kicked up along the way, a streak of wind */
      for (let k = 0; k < 10; k++) { const u = k / 10 * e.d; addP({ x: e.x + ca * u + frnd(-0.4, 0.4), y: e.y + sa * u + frnd(-0.4, 0.4), z: e.z + 0.15, vx: -ca * 1.2 + frnd(-0.5, 0.5), vy: -sa * 1.2 + frnd(-0.5, 0.5), vz: frnd(0.3, 1), g: -0.2, col: '#8a7a60', s: frnd(0.16, 0.26), life: frnd(0.5, 0.8), smoke: 1 }); }
      fxAdd({ kind: 'wave', x: e.x + ca * e.d * 0.5, y: e.y + sa * e.d * 0.5, z: e.z + 0.9, s0: 0.6, s1: 1.4, life: 0.25, col: '#ffd0a0', op: 0.35, yaw: e.a }); sfx('mdash', e.x, e.y); break; }
    case 'mhit': { const q = W.p[e.o]; if (!q) break; mechHitFx(e, q); /* (round 36) */ if (thr('mclang', 0.07)) sfx('mclang', e.x, e.y); if (e.box) { debrisFx(e.x, e.y, e.z + 0.1, '#b8893a', e.box > 1 ? 16 : 8); debrisFx(e.x, e.y, e.z + 0.1, '#e8d9a8', e.box > 1 ? 6 : 3); sfx('smash', e.x, e.y); if (e.box > 1) shake(e.x, e.y, 0.15); } if (e.g) { debrisFx(e.x, e.y, e.z, '#8a7e6a', 8); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = (e.r || 1) * 0.5; addP({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, z: e.z + 0.05, vx: Math.cos(a) * 3.5 * (e.r || 1), vy: Math.sin(a) * 3.5 * (e.r || 1), vz: 0.3, g: -0.2, col: '#a89878', s: 0.1, life: 0.45, smoke: 1 }); } } if (e.h) { q._mhs = 0.07; sfx('smash', e.x, e.y); shake(e.x, e.y, 0.18); for (let k = 0; k < 12; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-3, 3), vy: frnd(-3, 3), vz: frnd(0.5, 3), col: k % 3 ? '#ffd27a' : '#7a1010', s: 0.07, life: 0.35 }); RND.flashes.push({ x: e.x, y: e.y, z: e.z, t: 0, life: 0.06 }); } break; }
    case 'evo': evoEvent(e); break; case 'ezone': evoZone(e); break; /* (round 38c) */ case 'evoready': if (e.p === ME) { toast(e.m === 0 ? '进化槽满了：变成机甲后长按 X 就能进化（继续打丧尸还能多存）' : '进化槽满了：长按 X（触屏长按变形键）变成' + e.n + '；点一下 X 还是变回载具。继续攒能存更多时间', '#ffd24a'); sfx('ready'); } break; case 'efe': evoFeathers(e); break; case 'moonfx': evoMoonFx(e); break;
    case 'ebr': { const q = W.p[e.o]; if (q) { q._brT = W.t; q._mA = e.a; q._mAT = 0.3; } if (thr('ebr', 0.25)) sfx('flamer', q ? q.x : 0, q ? q.y : 0); break; } /* (round 37) beast events */
    case 'kswipe': { const R = e.R || 3, col = e.c || '#d27aff'; fxAdd({ kind: 'arc', x: e.x, y: e.y, z: e.z, yaw: e.a, roll: e.s ? 0.2 : -0.35, s0: R * 0.6, s1: R * 1.05, life: 0.26, col, op: 0.85 }); fxAdd({ kind: 'arc', x: e.x, y: e.y, z: e.z - 0.15, yaw: e.a, roll: e.s ? -0.2 : 0.3, s0: R * 0.45, s1: R * 0.9, life: 0.2, col: '#ffffff', op: 0.45 });
      for (let k = 0; k < 8; k++) { const a = e.a + frnd(-1.1, 1.1), v = frnd(3, 6); addP({ x: e.x + Math.cos(a) * R * 0.7, y: e.y + Math.sin(a) * R * 0.7, z: e.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(0.5, 2), col, s: 0.06, life: 0.35 }); } sfx(e.s ? 'mswing' : 'mslash', e.x, e.y); shake(e.x, e.y, e.s ? 0.05 : 0.1); break; } /* (round 72) the king's slashes and bites */
    case 'kform': { fxSplash(e.x, e.y, e.z + 0.6, 2.2, '#8a5ab0', '#d9b8ff', 26); fxAdd({ kind: 'ball', x: e.x, y: e.y, z: e.z + 1, s0: 0.5, s1: 2.6, life: 0.4, col: '#5a2a7a', op: 0.6 }); sfx('swap', e.x, e.y); sfx('groan', e.x, e.y); shake(e.x, e.y, 0.08); break; } /* (round 72) a change of form */
    case 'kleap': { const gz = e.z; fxSplash(e.x, e.y, gz + 0.2, 1.4, '#6a5a48', '#b8a888', 14); RND.tracers.push({ x: e.x, y: e.y, z: gz + (e.c ? 0.4 : 1.2), x2: e.x2, y2: e.y2, z2: gz + (e.c ? 0.4 : 1.2), t: 0, life: 0.3, w: 0.5, col: e.c === 2 ? [1, 0.36, 0.82] : e.c ? [0.62, 1, 0.3] : [0.82, 0.48, 1] }); fxAdd({ kind: 'ring', x: e.x2, y: e.y2, z: gz + 0.08, s0: 0.6, s1: e.c ? 1.6 : 2.6, life: 0.35, col: e.c === 2 ? '#ff5ad2' : e.c ? '#9dff4a' : '#d27aff', op: 0.7 }); /* (round 75) e.c: the snake's 窜咬, green and low */ shake(e.x, e.y, 0.06); break; } /* (round 74) 跃斩: dust where it springs, a purple streak, a ring where it lands */
    case 'kdive': { RND.tracers.push({ x: e.x, y: e.y, z: e.z + 0.5, x2: e.x2, y2: e.y2, z2: e.z2 + 0.4, t: 0, life: 0.18, w: 0.3, col: [1, 0.4, 0.35] }); fxShock(e.x2, e.y2, e.z2, e.r, '#ff6a5a', '#a89a80'); fxAdd({ kind: 'arc', x: e.x2, y: e.y2, z: e.z2 + 0.5, yaw: Math.atan2(e.y2 - e.y, e.x2 - e.x), roll: 0, s0: e.r * 0.6, s1: e.r * 1.1, life: 0.25, col: '#ff6a5a', op: 0.8 }); sfx('smash', e.x2, e.y2); shake(e.x2, e.y2, 0.12); break; } /* (round 72) 尸蝠 dives */
    case 'kblade': { const x2 = e.x + Math.cos(e.a) * e.R, y2 = e.y + Math.sin(e.a) * e.R; RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2, y2, z2: e.z, t: 0, life: Math.max(0.2, e.T), w: 0.22, col: [0.75, 0.35, 1] }); (RND.mrk = RND.mrk || []).push({ x: e.x, y: e.y, z: e.z, e: [x2, y2, e.z], T: Math.max(0.1, e.T), t: 0, kd: 'cannon', sm: 1.4 }); sfx('mswing', e.x, e.y); break; } /* (round 65) 尸气刃 */
    case 'kchain': RND.tracers.push({ x: e.x, y: e.y, z: e.z, x2: e.x2, y2: e.y2, z2: e.z2, t: 0, life: 0.45, w: 0.12, col: [0.55, 0.2, 0.7] }); if (e.h) sfx('smash', e.x2, e.y2); break; /* (round 65) 尸链 */
    case 'kchg': if (e.p === ME && W.p[ME]) W.p[ME].kChg = null; break;
    case 'kpsn': { const q = W.p[e.p]; if (q) { q._psN = e.n; q._psT = W.t + (e.t || 4); } break; } /* (round 67) 尸毒 */
    case 'khb': { const q = W.p[e.p]; if (q) { q._hbT = W.t + (e.t || 1.5); if (e.p === ME) { toast('挨了尸王一下：1.5 秒加速，快拉开！'); fxAdd({ kind: 'ring', x: q.x, y: q.y, z: (q.z || 0) + 0.1, s0: 0.5, s1: 2.2, life: 0.4, col: '#7af0ff', op: 0.6 }); } } break; } /* (round 76) */
    case 'kstg': { for (let k = 0; k < 3; k++) fxAdd({ kind: 'ring', x: e.x, y: e.y, z: e.z + 0.1 + k * 0.05, s0: 0.4 + k * 0.5, s1: 1.6 + k * 0.6, life: 0.45 + k * 0.15, col: e.down ? '#ffd36a' : '#bfa8ff', op: 0.6 }); fxSplash(e.x, e.y, e.z + 0.2, 1.2, '#6a5a48', '#b8a888', 10); break; } /* (round 76) the king staggered / the 尸蝠 knocked down */
    case 'kswarm': { const q = W.p[e.p]; if (q) q._swT = W.t + (e.t || 1); if (e.p === ME && thr('kswarm', 2)) toast('尸群扒住了你的车：车变慢了', '#ff8a7a'); break; }
    case 'drones': droneEvent(e); break; case 'dsh': droneShots(e); break; /* (round 36n) 浮游炮 */
    case 'buyall': { if (e.p !== ME) break; const ids = Object.keys(e.got || {}); /* (round 48) one summary for 一键买满 */
      if (!ids.length) { toast(e.short ? '材料不够，什么都没买成' : '都是满的，不用买', '#ffd27a'); break; }
      const nm = ids.map(id => { if (id.startsWith('cap')) return MECHS[+id.slice(3)].name + '胶囊 ×' + e.got[id]; /* (round 50) */ const c = CRAFT.find(x => x.id === id), per = c.nade || (c.ammo && c.ammo[1]) || c.gam || c.shl || (c.med ? 1 : 0), base = c.name.replace(/\s*×\s*\d+$/, ''); return per ? base + ' ×' + per * e.got[id] : base; });
      toast('买满了：' + nm.join(' · ') + '（花了 ' + costText(e.sp || {}) + '）' + (e.short ? ' · 材料不够，还有没补满的' : ''), '#7dff8a'); sfx('ready'); break; }
    case 'bpget': { const who = e.p === ME ? '' : (W.p[e.p] ? W.p[e.p].name + ' ' : ''); toast(who + (e.t === 'v' ? '找到蓝图：' + bpName(e.v) + ' —— 已经造好，人人都有（I 装备里设成默认载具）' : e.t === 'w' ? '找到蓝图：' + WPN[e.v].name + ' —— 已经造好，人人一把，带了些弹药' : e.t === 'c' ? (e.made ? '合成了「' : '捡到「') + MECHS[e.v].name + '合体胶囊」！在机甲里按 J（触屏点武器键）召唤它合体 ' + capTime() + ' 秒' : e.t === 'a' ? '找到装甲：' + ASETS[ARM[e.v].set].n + ' · ' + ARM[e.v].n + '（' + ARM[e.v].d + '）' + (e.on === 2 ? ' —— 凑齐一整套，已经穿上！' + ASETS[ARM[e.v].set].set : e.on ? ' —— 已经穿上' : ' —— 按 I 在装备里换上') : e.t === 'm' ? '找到图纸：' + MECHS[e.v].name + '强化（商店 → 改装图纸 里装上）' : '找到图纸：' + WPN[e.v].name + '改装（商店 → 改装图纸 里装上）') /* (round 47) */, '#7fd0ff'); sfx('ready'); } break; /* (round 38j) */
    case 'bpuse': { const who = e.p === ME ? '' : (W.p[e.p] ? W.p[e.p].name + ' ' : ''); toast(who + (e.t === 'a' ? '穿上了' + ARM[e.v].n + '（' + ARM[e.v].d + '）' + (e.full ? ' —— 凑齐' + ASETS[ARM[e.v].set].n + '！' + ASETS[ARM[e.v].set].set : '') : e.t === 'm' ? MECHS[e.v].name + ' 装上了「' + mupName(e.v, e.lv) + '」' : WPN[e.v].name + (e.lv >= 3 ? ' 进化成了「' + GEVO[e.v] + '」—— ' + GEVO_D[e.v] : e.lv === 2 ? ' 升级「双持」：左手再拿一把' : ' 装上了「' + GUP[e.lv].n + '」')), '#7fd0ff'); sfx('thunk'); } break;
    case 'mcc': { const q = W.p[e.p], L = { stg: ['硬直！', '#ffb04a', '机甲被震住了：看到地上的红圈 / 冲撞预警就提前走开'], slw: ['减速', '#a6e06a', '酸液让机甲变慢了：离开酸液，或者等它过去'], brk: ['破甲', '#ff6a5a', '防暴尸撬开了装甲：6 秒内机甲挨打 +25%，先把它打掉'], lat: ['被扒住', '#e0a0ff', '攀爬者扒在机甲上（越多越慢）：普攻甩掉一只，放技能 / 变形 / 进化全部甩掉'], off: ['甩掉了' + (e.n > 1 ? ' ×' + e.n : ''), '#d8fff0'] }[e.c]; /* (round 38g) */
      if (L) { RND.floats.push({ x: e.x, y: e.y, z: e.z + 3.2, text: L[0], col: L[1], t: 0 }); if (e.p === ME && L[2]) { UI.ccTip = UI.ccTip || {}; if (!UI.ccTip[e.c]) { UI.ccTip[e.c] = 1; toast(L[2], L[1]); } } if (e.c === 'stg' && q) { sfx('mclang', e.x, e.y); if (e.p === ME) shake(e.x, e.y, 0.35); } } } break;
    case 'pvphit': if (e.o === ME || e.p === ME) { RND.floats.push({ x: e.x + frnd(-0.3, 0.3), y: e.y + frnd(-0.3, 0.3), z: e.z, text: '-' + e.d + (e.m ? ' 装甲' : ''), col: e.o === ME ? '#ffd24a' : '#ff6a5a', t: 0 }); if (e.o === ME && thr('pvphit', 0.07)) sfx('rhit', e.x, e.y); } break; /* (round 60) a hit on the other player: the number, and a tick for the shooter */
    case 'khand': { if (e.p === ME && W.p[ME]) { W.p[ME]._grabT = W.t + e.t; W.p[ME].vx = W.p[ME].vy = 0; } shake(e.x, e.y, 0.2); /* (round 86b) the hands themselves are drawn round the ankles (stgDraw): no beams, no ring */ for (let k = 0; k < 14; k++) addP({ x: e.x, y: e.y, z: e.z + 0.05, vx: frnd(-1.5, 1.5), vy: frnd(-1.5, 1.5), vz: frnd(0.5, 2), g: -3, col: '#5a3a30', s: 0.1, life: 0.6 }); } break; /* (round 79) a trap: a hand out of the ground holds you */
    case 'khit': { RND.khT = W.t; const mine = e.o === ME, n = '-' + e.d + (e.g ? ' 破绽' : ''); if (mine || (W.p[ME] && !W.p[ME].zk)) RND.floats.push({ x: e.x + frnd(-0.4, 0.4), y: e.y + frnd(-0.4, 0.4), z: e.z + 0.3, text: n, col: mine ? (e.g ? '#ffb020' : '#ffe14a') : '#ffffffaa', t: 0, big: mine ? 1 : 0 }); for (let k = 0; k < (mine ? 6 : 3); k++) addP({ x: e.x, y: e.y, z: e.z - 0.4, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0.5, 2.5), g: -6, col: k & 1 ? '#ffd9a0' : '#c46aff', s: 0.08, life: 0.35 }); if (mine && thr('khit', 0.06)) { sfx('rhit', e.x, e.y); hitMark(e.g); } } break; /* (round 78) a survivor's hit on the king: the number, sparks, a tick, a crosshair mark */
    case 'pdot': case 'proot': case 'lsteal': case 'pvul': case 'scone': case 'sgas': case 'aweb': case 'apull': case 'amcd': case 'amel': case 'amhit': case 'trapw': case 'trape': case 'kmark': stgFx(e); break; /* (round 80) */
    case 'dodge': RND.floats.push({ x: e.x, y: e.y, z: e.z + 1.6, text: '闪避', col: '#9ff0ff', t: 0 }); if (thr('dodge', 0.2)) sfx('mdash', e.x, e.y); break; /* (round 36n) */
    case 'zland': fxShock(e.x, e.y, e.z, 1.1, '#e8dcc0', '#8a7a60'); /* (round 42) */ for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z + 0.05, vx: frnd(-1.5, 1.5), vy: frnd(-1.5, 1.5), vz: 0.3, g: -0.2, col: '#9a8a70', s: 0.1, life: 0.45, smoke: 1 }); break;
    case 'vswap': if (e.p === ME) { toast(e.air === 2 ? '落地换成' + VEH[e.v].name : e.air ? '空中换成' + VEH[e.v].name + (MECHS[e.v] ? '（' + MECHS[e.v].name + '）' : '') : '正在降落，落地就换成' + VEH[e.v].name, '#9fe8ff'); sfx('swap'); } break; /* (round 56) */
    case 'web': { const P = e.e; RND.tracers.push({ x: P[0], y: P[1], z: P[2], x2: P[3], y2: P[4], z2: P[5], t: 0, life: 0.5, w: 0.035, col: fusRGB('#f4f2ff') }); for (let k = 0; k < 14; k++) { const a = FXR() * 6.28, r = FXR() * 0.45; addP({ x: P[3] + Math.cos(a) * r, y: P[4] + Math.sin(a) * r, z: P[5] + frnd(-0.3, 0.3), vx: 0, vy: 0, vz: -0.2, g: 0, col: '#f0eef8', s: 0.07, life: 1.4 }); } sfx('spit', P[3], P[4]); } break; /* (round 55) 蜘蛛 + vehicle */
    case 'rail': case 'zap': case 'jhot': jetFx(e); break; /* (round 52) */
    case 'armw': if (e.p === ME && e.full) { toast('凑齐' + ASETS[e.set].n + '：' + ASETS[e.set].set, ASETS[e.set].col); sfx('ready'); } break; /* (round 53) */
    case 'mskill': { let q = W.p[e.o]; if (q && W.fus && W.fus.b === e.o) q = W.p[W.fus.a] || q; /* (round 40) */ if (q) { q._msT = 0; q._msK = e.t; } if (e.t === 'boom' || e.t === 'storm') jetFx(e);
      if (['venom', 'dragdash', 'moon', 'spin', 'rebirth', 'roar'].includes(e.t)) evoSkillFx(e); /* (round 37) */
      else if (e.t === 'quake') { shake(e.x, e.y, 1.0); quakeFx(e); sfx('collapse', e.x, e.y); sfx('cannon', e.x, e.y); }
      else if (e.t === 'drones') { sfx('xform', e.x, e.y); }
      else if (e.t === 'slam') { shake(e.x, e.y, 0.6); debrisFx(e.x, e.y, e.z + 0.2, '#9a8a70', 26); for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; addP({ x: e.x + Math.cos(a) * 0.8, y: e.y + Math.sin(a) * 0.8, z: e.z + 0.1, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, vz: 0.4, g: -0.3, col: '#a89878', s: 0.13, life: 0.55, smoke: 1 }); } sfx('collapse', e.x, e.y); }
      else if (e.t === 'dash') { sfx('mdash', e.x, e.y); for (let k = 0; k < 16; k++) addP({ x: e.x + Math.cos(e.a) * k * 0.5, y: e.y + Math.sin(e.a) * k * 0.5, z: e.z + 1.3, vx: frnd(-0.3, 0.3), vy: frnd(-0.3, 0.3), vz: 0.2, g: -0.1, col: '#ffb060', s: 0.08, life: 0.35 }); }
      else { sfx('jump', e.x, e.y); shake(e.x, e.y, 0.25); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; addP({ x: e.x + Math.cos(a) * 0.6, y: e.y + Math.sin(a) * 0.6, z: e.z + 0.1, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, vz: 0.6, g: -0.2, col: '#bfc8d0', s: 0.12, life: 0.5, smoke: 1 }); } }
      break; }
    case 'kb': if (guest && e.p === ME) { const p = W.p[ME]; p.kbx += e.x; p.kby += e.y; } break;
    case 'night': sfx(e.blood ? 'blood' : 'night'); banner((e.blood ? '第 ' + e.n + ' 夜 · 血月' : '第 ' + e.n + ' 夜') + (e.lv ? ' · Lv ' + e.lv : ''), (e.up ? '尸潮升到 Lv ' + e.lv + '：更多、更硬、更快 · ' : '') + (e.blood ? '尸潮从四面八方涌来，巨尸出没' : '尸潮从' + e.from + '边来了') + '，守住堡垒' + (e.gp ? ' · 装甲加压 ' + e.gp + '%（丧尸更多更猛）' : ''), e.blood ? '#ff5a4a' : e.up ? '#ff9a5a' : '#ffd27a'); break; // (round 31) level every two nights
    case 'dawn': document.getElementById('over').classList.add('hidden'); sfx('dawn'); banner('天亮了', '撑过了第 ' + e.n + ' 夜 · 新的任务已刷新（点上方「今日任务」展开）', '#ffe7b0'); break;
    case 'say': uiMsg(e.text, e.col); break;
    case 'elx': eliteEvent(e); break; // (round 35) 能力者 skill moments
    case 'fdive': fxAdd({ kind: 'ring', x: e.x, y: e.y, z: e.z + 0.05, s0: 0.75, s1: 0.45, life: 0.9, col: '#ff4a3a', op: 0.85 }); fxAdd({ kind: 'shock', x: e.x, y: e.y, z: e.z + 0.04, s0: 1.2, s1: 0.4, life: 0.9, col: '#ff2a1a', op: 0.6 }); break; /* (round 42) */ // (round 36) where a bird is about to dive
    case 'mbanner': { if (zkMe() && !e.all) break; /* (round 89) the 尸王 doesn't get the survivor's blueprint / task banners */ const [a, b] = bannerSplit(e.t); banner(a, b, e.c); sfx('ready'); break; }
    case 'dig': if (e.big) { fxShock(e.x, e.y, e.z, 2, '#c8a878', '#5a4530'); addDecal && addDecal(e.x, e.y, e.z, 0.8, '#2a2016'); for (let k = 0; k < 8; k++) addP({ x: e.x + frnd(-0.5, 0.5), y: e.y + frnd(-0.5, 0.5), z: e.z + 0.2, vx: frnd(-0.8, 0.8), vy: frnd(-0.8, 0.8), vz: frnd(0.8, 2), g: -0.4, col: '#7a6448', s: 0.2, life: 1.1, smoke: 1 }); } /* (round 42) */ for (let k = 0; k < (e.big ? 14 : 4); k++) addP({ x: e.x + frnd(-0.4, 0.4), y: e.y + frnd(-0.4, 0.4), z: e.z + 0.05, vx: frnd(-1.2, 1.2), vy: frnd(-1.2, 1.2), vz: frnd(1, 3), col: k % 2 ? '#6a5236' : '#4a3a28', s: frnd(0.08, 0.16), life: 0.8, floor: e.z }); if (e.big) sfx('collapse', e.x, e.y); break;
    case 'craft': if (e.p === ME) { sfx('craft'); toast('制作完成：' + e.name); } break;
    case 'deny': if (e.p === ME && thr('deny', 0.3)) { sfx('deny'); toast(e.why, '#ff8a7a'); } break;
    case 'ktip': if (e.p === ME) toast(e.why, '#d8a8ff'); break; /* (round 81b) news for the king (a trap went down / went off / was wasted) */
    case 'boom': { const R = e.r || (e.g ? BAL.blastR : BAL.nadeR); fxFlash(e.x, e.y, e.z + 0.4, Math.min(1.4, R * 0.4), e.g ? '#b8ff6a' : '#ff9a3a'); fxShock(e.x, e.y, Math.max(0, e.z - 0.1), R * 1.25, e.g ? '#d8ff90' : '#ffd0a0', e.g ? '#5a7a2a' : '#4a4038');
      for (let k = 0; k < 14; k++) { const a = FXR() * 6.283, r = FXR() * R * 0.5; addP({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, z: e.z + 0.3, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.8, vz: frnd(0.8, 2.2), g: -0.5, col: e.g ? (k % 2 ? '#8aba4a' : '#b8e070') : (k % 3 ? '#4a4540' : '#6a5a4a'), s: frnd(0.25, 0.4), life: frnd(1, 1.6), smoke: 1 }); }
      for (let k = 0; k < 18; k++) { const a = FXR() * 6.283, v = frnd(3, 8); addP({ x: e.x, y: e.y, z: e.z + 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(1, 5), g: 9, col: e.g ? '#d8ff90' : k % 2 ? '#ffd060' : '#ff7a2a', s: 0.06, life: 0.5, floor: e.z }); } if (addDecal) addDecal(e.x, e.y, e.z, Math.min(1.2, R * 0.45), e.g ? '#3a5a1a' : '#1e1a16'); } /* (round 42) */
      RND.booms.push({ x: e.x, y: e.y, z: e.z, t: 0, r: e.r || (e.g ? BAL.blastR : BAL.nadeR) }); fxAdd({ kind: 'ring', x: e.x, y: e.y, z: Math.max(0, e.z - 0.1), s0: 0.3, s1: (e.r || BAL.nadeR) * 1.15, life: 0.32, col: e.g ? '#b8ff6a' : '#ffc070', op: 0.7 }); /* (round 36) a shock ring along the ground */ debrisFx(e.x, e.y, e.z, e.g ? '#6a8a2a' : '#3a3530', 12); if (e.g) { bloodFx(e.x, e.y, e.z, 24, true); addDecal(e.x, e.y, e.z - 0.5, 1.1, '#3c5a14'); } if (e.r === BAL.barrelR) for (let k = 0; k < 26; k++) addP({ x: e.x + frnd(-1, 1), y: e.y + frnd(-1, 1), z: e.z, vx: frnd(-3, 3), vy: frnd(-3, 3), vz: frnd(2, 6), g: 3, life: 0.9, s: 0.16, col: k % 3 ? '#ff8a2a' : '#ffd04a' }); sfx('boom', e.x, e.y); shake(e.x, e.y, 0.4); break;
    case 'zbow': (RND.zbow = RND.zbow || {})[e.i] = { t0: W.t, dur: e.t, p: e.p, lock: null }; sfx('reload', W.p[e.p] ? W.p[e.p].x : 0, W.p[e.p] ? W.p[e.p].y : 0); if (e.p === ME && thr('bowTip', 30)) uiMsg('尸翼弓手在瞄你：红线锁定后闪一下就放箭——侧移躲开、躲到墙后、举盾，或者趁它瞄的时候打它一下就能打断', '#ff9a8a'); break; /* (round 41) */
    case 'zbowl': { const B = RND.zbow && RND.zbow[e.i]; if (B) B.lock = [e.x, e.y, e.z]; sfx('click'); break; }
    case 'zloose': if (RND.zbow) delete RND.zbow[e.i]; sfx('crossbow', e.x, e.y); for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-1, 1), vy: frnd(-1, 1), vz: frnd(0, 1), g: 0, col: '#ffd0a0', s: 0.05, life: 0.25 }); break;
    case 'zflinch': if (RND.zbow) delete RND.zbow[e.i]; zMarkDrop(e.i); sfx('clank', e.x, e.y); for (let k = 0; k < 10; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-3, 3), vy: frnd(-3, 3), vz: frnd(0, 3), col: k % 2 ? '#ffffff' : '#ffd040', s: 0.07, life: 0.35 }); break;
    case 'zgoo': zMark(e.i, e.x, e.y, e.z, BAL.gooR, e.t, '#b46cff'); sfx('acid', e.x, e.y); if (thr('gooTip', 30)) uiMsg('腐液水母鼓起来了：紫圈是它要吐的地方，粘液会让你走不动——走出圈，或者趁它鼓着打它，它会炸在自己下面', '#d0a0ff'); break;
    case 'zgoox': zMarkDrop(e.i); sfx('acid', e.x, e.y); for (let k = 0; k < 20; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-3, 3), vy: frnd(-3, 3), vz: frnd(-2, 2), g: 6, col: k % 2 ? '#b46cff' : '#e0c0ff', s: 0.09, life: 0.6, floor: e.gz }); break;
    case 'goo': fxSplash(e.x, e.y, e.z, 1.3, '#b46cff', '#f0d8ff', 14); /* (round 42) */ for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; addP({ x: e.x, y: e.y, z: e.z + 0.2, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, vz: frnd(1, 3), g: 9, col: k % 2 ? '#b46cff' : '#7a3ac8', s: 0.08, life: 0.5, floor: e.z }); } sfx('acid', e.x, e.y); break;
    case 'zslam': zMark(e.i, e.x, e.y, e.z, BAL.slamR, e.t, '#ff4a2a'); sfx('screech', e.x, e.y); if (thr('slamTip', 30)) uiMsg('石像鬼要砸下来了：躲开红圈！它砸完会卡在地上一会儿，这时候打它伤害 ×1.5（平时是石头，只吃三成）', '#ffb08a'); break;
    case 'zslamhit': zMarkDrop(e.i); shake(e.x, e.y, 0.6); sfx('smash', e.x, e.y); fxAdd({ kind: 'ring', x: e.x, y: e.y, z: e.z + 0.06, s0: 0.4, s1: BAL.slamR * 1.5, life: 0.45, col: '#d8c8b0', op: 0.85 }); fxAdd({ kind: 'disc', x: e.x, y: e.y, z: e.z + 0.05, s0: 0.3, s1: BAL.slamR, life: 0.3, col: '#fff0d0', op: 0.5 });
      for (let k = 0; k < 26; k++) { const a = FXR() * 6.283, v = frnd(2, 6); addP({ x: e.x, y: e.y, z: e.z + 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(1, 4), g: 12, col: k % 3 ? '#8a8478' : '#5a554c', s: 0.1, life: 0.7, floor: e.z }); } if (typeof addDecal === 'function') addDecal(e.x, e.y, e.z + 0.02, 0.9, '#2a2622'); break;
    case 'zstone': sfx('clank', e.x, e.y); for (let k = 0; k < 5; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0, 2), col: k % 2 ? '#d8d0c0' : '#ffffff', s: 0.05, life: 0.25 }); break;
    case 'zblock': for (let k = 0; k < 8; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0, 2.5), col: '#ffe8a0', s: 0.05, life: 0.3 }); break;
    case 'arrowhit': fxFlash(e.x, e.y, e.z, 0.3, '#ff6a4a'); for (let k = 0; k < 7; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0, 2), col: k % 2 ? '#ffd0a0' : '#ff6a4a', s: 0.045, life: 0.3, g: 6 }); sfx('clink', e.x, e.y); break;
    case 'acid': fxSplash(e.x, e.y, e.z, 0.9, '#9dff3a', '#d8ff90', 16); for (let k = 0; k < 5; k++) addP({ x: e.x + frnd(-0.3, 0.3), y: e.y + frnd(-0.3, 0.3), z: e.z + 0.1, vz: frnd(0.4, 1), g: -0.3, col: '#6a9a3a', s: 0.12, life: 0.9, smoke: 1 }); addDecal && addDecal(e.x, e.y, e.z, 0.45, '#4a7a1a'); sfx('acid', e.x, e.y); break; /* (round 42) */
    case 'rhit': if (thr('rhit', 0.3)) { sfx('rhit', W.radio.x, W.radio.y); for (let k = 0; k < 4; k++) addP({ x: W.radio.x + 0.5, y: W.radio.y + 0.5, z: 0.6, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(1, 3), col: '#ffd76a', s: 0.05, life: 0.4 }); } break;
    case 'knife': { const q = W.p[e.p]; sfx(e.n ? 'stab' : 'slash', q.x, q.y); if (e.p !== ME) q.knT = 0.28; { const qx = q.rx != null ? q.rx : q.x, qy = q.ry != null ? q.ry : q.y, qz = (q.zv != null ? q.zv : q.z) + 0.78; fxSlash(qx, qy, qz, q.aim, 1.05, e.b ? '#ff4a3a' : '#cfe6ff', { roll: 0.35, life: 0.16 }); if (e.n) { fxFlash(e.x, e.y, e.z, 0.35, e.b ? '#ff3a2a' : null); for (let k = 0; k < 6; k++) addP({ x: e.x, y: e.y, z: e.z, vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0.5, 2.5), col: '#fff0c0', s: 0.04, life: 0.25, g: 6 }); } } /* (round 42) */ if (e.n) { bloodFx(e.x, e.y, e.z, e.b ? 14 : 8, e.g); if (e.b) RND.floats.push({ x: e.x, y: e.y, z: e.z + 0.5, text: '背刺 ×' + BAL.knifeBack, col: '#ff8a6a', t: 0 }); } break; }
    case 'scream': (RND.rings = RND.rings || []).push({ x: e.x, y: e.y, z: e.z, t: 0 }); for (let k = 0; k < 3; k++) fxAdd({ kind: 'wave', x: e.x, y: e.y, z: e.z + 1.1 - k * 0.25, s0: 0.3 + k * 0.4, s1: BAL.screamR * (0.55 + k * 0.2), life: 0.55 + k * 0.15, col: k ? '#ff6aa8' : '#ffc0dc', op: 0.85 - k * 0.15, sy: 1 - k * 0.2 }); fxFlash(e.x, e.y, e.z + 1.3, 0.4, '#ff6aa8'); /* (round 42) */ sfx('scream', e.x, e.y); if (thr('scrMsg', 8)) uiMsg('尖叫者在叫——附近的丧尸发狂了！', '#ff8ac0'); break;
    case 'over': if (!W.demo && STATE.mode === 'play') showOver(e); break;
    case 'sfx': if (e.n === 'throw') { let bp = null, bd = 2; for (const q of W.p) { const d = d2(q.x, q.y, e.x, e.y); if (d < bd) { bd = d; bp = q; } } if (bp) bp._throwT = 0.35; }
      if (e.local || !(guest && e.o === ME && /reload|swap/.test(e.n))) sfx(e.n, e.x, e.y); break;
  }
}
function shotFx(o, wi, ends, E) {
  const p = W.p[o]; if (!p) return;
  p._lastShot = W.t;
  const mw = muzzleW(o, wi); let z0 = (p.zv != null ? p.zv : p.z) + (p.down ? 0.25 : 0.72), mx = p.x + Math.cos(p.aim) * 0.55, my = p.y + Math.sin(p.aim) * 0.55;
  if (mw && Math.hypot(mw[0] - p.x, mw[1] - p.y) < 1.2) { mx = mw[0]; my = mw[1]; z0 = mw[2]; }
  if (WPN[wi].flame && E && E.fl) { // (round 39c) 长龙火鞭: a glowing line of fire along the whip, flames licking up from it
    const P = E.fl, fz = E.fz != null ? E.fz : z0; for (let k = 1; k < P.length; k++) { const [xa, ya] = P[k - 1], [x2, y2] = P[k], hz = fz - 0.05 * k, x1 = k > 1 ? xa - (x2 - xa) * 0.35 : xa, y1 = k > 1 ? ya - (y2 - ya) * 0.35 : ya; /* overlap the pieces so the line reads as one */
      RND.tracers.push({ x: x1, y: y1, z: hz, x2, y2, z2: hz - 0.05, t: 0, life: 0.1, w: 0.32 - k * 0.012, col: [1, 0.45, 0.08] }); RND.tracers.push({ x: x1, y: y1, z: hz, x2, y2, z2: hz - 0.05, t: 0, life: 0.1, w: 0.12, col: [1, 0.9, 0.5] });
      if (Math.random() < 0.7) addP({ x: lerp(x1, x2, Math.random()), y: lerp(y1, y2, Math.random()), z: hz, vx: frnd(-0.5, 0.5), vy: frnd(-0.5, 0.5), vz: frnd(0.6, 1.6), g: -1.2, col: k % 3 ? '#ffb030' : '#fff0a0', s: frnd(0.1, 0.2), life: frnd(0.25, 0.45), smoke: k % 5 === 0 ? 1 : 0 }); }
    RND.flashes.push({ x: mx, y: my, z: z0, t: 0, life: 0.05 }); p.recoilT = 0.04; p._kick = Math.max(p._kick || 0, 0.25); if (thr('flame' + o, 0.18)) sfx('flamer', p.x, p.y); return;
  }
  if (WPN[wi].flame) { // a roaring tongue of fire (one per flamer in hand)
    const FL = wlvOf(wi), NH = FL >= 2 && !p.ride ? 2 : 1; for (let k = 0; k < (7 + FL * 2) * NH; k++) { const a = p.aim + frnd(-0.3, 0.3), v = frnd(5, 9), hh = k % NH; addP({ x: mx - Math.sin(p.aim) * hh * 0.32, y: my + Math.cos(p.aim) * hh * 0.32, z: z0 - 0.03, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: frnd(-0.3, 0.8), g: -1.5, col: FL >= 2 && k % 4 === 3 ? '#6ac8ff' : FL >= 3 && k % 3 === 0 ? '#fff6d0' : k % 3 === 0 ? '#fff0a0' : k % 3 === 1 ? (FL >= 3 ? '#ffd040' : '#ffb030') : '#ff5a1a', /* (round 39) Lv2 blue-hot core, Lv3 gold */ s: frnd(0.08, 0.16), life: frnd(0.35, 0.55), smoke: k === 6 ? 1 : 0 }); }
    RND.flashes.push({ x: mx, y: my, z: z0, t: 0, life: 0.05 }); p.recoilT = 0.04; p._kick = Math.max(p._kick || 0, 0.25);
    if (thr('flame' + o, 0.18)) sfx('flamer', p.x, p.y); return;
  }
  if (WPN[wi].gl) { if (wlvOf(wi) >= 3 && !p.ride) { const bx = p.x - Math.cos(p.aim) * 0.25, by = p.y - Math.sin(p.aim) * 0.25; for (let k = 0; k < 6; k++) addP({ x: bx, y: by, z: z0 + 0.3, vx: frnd(-0.6, 0.6) - Math.cos(p.aim) * 1.5, vy: frnd(-0.6, 0.6) - Math.sin(p.aim) * 1.5, vz: frnd(0.2, 0.8), g: -0.3, col: k % 2 ? '#ff9a3a' : '#9a948a', s: 0.12, life: 0.6, smoke: k % 2 ? 0 : 1 }); p._podT = W.t; } /* (round 39c) the back pod's backblast */
    for (let k = 0; k < 4 * (wlvOf(wi) >= 2 && !p.ride ? 2 : 1); k++) addP({ x: mx - Math.sin(p.aim) * (k & 1) * 0.32 * (wlvOf(wi) >= 2 ? 1 : 0), y: my + Math.cos(p.aim) * (k & 1) * 0.32 * (wlvOf(wi) >= 2 ? 1 : 0), z: z0, vx: frnd(-0.4, 0.4), vy: frnd(-0.4, 0.4), vz: frnd(0.2, 0.6), g: -0.3, col: '#8a8478', s: 0.12, life: 0.6, smoke: 1 }); RND.flashes.push({ x: mx, y: my, z: z0, t: 0, life: 0.07, big: 1 }); p.recoilT = 0.08; p._kick = 1; sfx('launcher', p.x, p.y); if (o === ME) CAM.shake = Math.max(CAM.shake, 0.2); return; }
  const mx0 = mx, my0 = my, GL = wlvOf(wi); if (GL >= 2) for (let k = 0; k < (GL >= 3 ? 4 : 2); k++) { const aa = p.aim + frnd(-0.6, 0.6), v = frnd(1.5, 3.5); addP({ x: mx, y: my, z: z0, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, vz: frnd(0, 1.2), col: GL >= 3 ? '#ffd040' : '#8fe8ff', s: 0.045, life: 0.18, g: 2 }); } /* (round 39) muzzle sparks */
  const PL = WPN[wi].pellets || 1, rail = E && E.rl; let ki = 0;
  for (const en of ends) { const [x2, y2, z2, wall] = en;
    let mx = mx0, my = my0, zs = z0; if (en.length >= 7) { mx = en[4]; my = en[5]; zs = en[6]; if (E && E.dr || wi === 0) { RND.flashes.push({ x: mx, y: my, z: zs, t: 0, life: 0.05 }); } } /* (round 39c) drones / shoulder guns / split bolts carry their own start */
    else { const idx = ki++, h = Math.floor(idx / PL); mx = mx0 - Math.sin(p.aim) * h * 0.32; my = my0 + Math.cos(p.aim) * h * 0.32; if (h && idx % PL === 0) RND.flashes.push({ x: mx, y: my, z: z0, t: 0, life: 0.06 }); } /* the off-hand gun */
    if (rail) { RND.tracers.push({ x: mx, y: my, z: zs, x2, y2, z2, t: 0, life: 0.38, w: 0.1, col: [0.85, 0.7, 1] }); RND.tracers.push({ x: mx, y: my, z: zs, x2, y2, z2, t: 0, life: 0.55, w: 0.3, col: [0.25, 0.12, 0.45] }); for (let k = 0; k < 6; k++) { const f = Math.random(); addP({ x: lerp(mx, x2, f), y: lerp(my, y2, f), z: lerp(zs, z2, f), vx: frnd(-0.4, 0.4), vy: frnd(-0.4, 0.4), vz: frnd(0.2, 0.8), col: '#d8b8ff', s: 0.05, life: 0.4, g: 0 }); } continue; } /* (round 39c) 电磁轨道炮: a violet rail beam */
    RND.tracers.push({ x: mx, y: my, z: zs, x2, y2, z2, t: 0, life: (wi === 3 ? 0.18 : wi === 4 ? 0.22 : 0.09) * (1 + 0.25 * GL), w: (wi === 3 ? 0.06 : wi === 1 ? 0.025 : wi === 4 ? 0.03 : 0.035) * [1, 1.25, 1.4, 1.55][GL], col: GL >= 3 ? [1, 0.82, 0.28] : GL === 2 ? [0.55, 0.95, 1] : wi === 4 ? [0.75, 0.55, 0.3] : null }); /* (round 39) upgraded guns: thicker tracers, cyan at Lv2, gold at Lv3 */
    if (GL >= 2) RND.tracers.push({ x: mx, y: my, z: zs, x2, y2, z2, t: 0, life: 0.26 + 0.08 * GL, w: 0.05 + 0.015 * GL, col: GL >= 3 ? [0.22, 0.15, 0.03] : [0.05, 0.16, 0.2] }); /* (round 39b) a soft glowing trail that lingers behind the round */
    if (GL >= 3 && wall) for (let k = 0; k < 3; k++) addP({ x: x2, y: y2, z: z2, vx: frnd(-2, 2), vy: frnd(-2, 2), vz: frnd(0.5, 2.5), col: '#ffe070', s: 0.05, life: 0.3, floor: z2 - 1, g: 5 });
    if (wall) { for (let k = 0; k < 5; k++) addP({ x: x2, y: y2, z: z2, vx: frnd(-2.5, 2.5), vy: frnd(-2.5, 2.5), vz: frnd(0, 2.5), col: k % 2 ? '#ffd76a' : '#fff2c0', s: 0.035, life: 0.22, floor: z2 - 1, g: 6 }); addP({ x: x2, y: y2, z: z2, vx: frnd(-0.3, 0.3), vy: frnd(-0.3, 0.3), vz: 0.3, g: -0.2, col: '#8a8070', s: 0.08, life: 0.4, smoke: 1 }); }
  }
  if (E && E.dr) return; /* (round 39c) a drone firing on its own: no recoil, no sound burst */
  RND.flashes.push({ x: mx, y: my, z: z0, t: 0, life: 0.06, big: wi === 1 || wi === 3 });
  p.recoilT = 0.08; p._kick = 1;
  if (wi && wi < 4) addP({ x: p.x, y: p.y, z: z0, vx: -Math.sin(p.aim) * frnd(1, 2), vy: Math.cos(p.aim) * frnd(1, 2), vz: frnd(1.5, 2.5), col: '#c9a23a', s: 0.04, life: 0.7, floor: z0 - 0.72 });
  sfx(WPN[wi].k, p.x, p.y);
  if (o === ME) { CAM.shake = Math.max(CAM.shake, WPN[wi].shake * 0.6); const kk = [0.06, 0.16, 0.05, 0.2][wi]; CAM.kx = (CAM.kx || 0) - Math.cos(p.aim) * kk; CAM.ky = (CAM.ky || 0) - Math.sin(p.aim) * kk; }
}
function shake(x, y, a) { const me = W.p[ME]; if (!me) return; const d = d2(x, y, me.x, me.y); CAM.shake = Math.max(CAM.shake, a * clamp(1 - d / 22, 0, 1)); }

/* ---------- (round 41) the ranged flyers' tells: the archer's aim line (dim while it tracks, bright and blinking once locked) and the rings
   where a glob / a slam will land (an inner disc fills up as it comes); both vanish the moment the attack is spoiled ---------- */
/* (round 78) a hit marker on the cursor (touch: the middle of the screen) */
function hitMark(gold) { let el = RND.hmEl; if (!el) { el = RND.hmEl = document.createElement('div'); el.style.cssText = 'position:fixed;pointer-events:none;z-index:7;width:26px;height:26px;margin:-13px 0 0 -13px;transition:opacity .18s;opacity:0;background:linear-gradient(45deg,transparent 44%,currentColor 44%,currentColor 56%,transparent 56%),linear-gradient(-45deg,transparent 44%,currentColor 44%,currentColor 56%,transparent 56%)'; document.body.appendChild(el); }
  const x = INP.touch ? innerWidth / 2 : INP.mx, y = INP.touch ? innerHeight / 2 : INP.my; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = gold ? '#ffb020' : '#fff'; el.style.transition = 'none'; el.style.opacity = '1'; void el.offsetWidth; el.style.transition = 'opacity .25s'; el.style.opacity = '0'; }
function zMark(i, x, y, z, r, dur, col) { (RND.zmarks = RND.zmarks || []).push({ i, x, y, z, r, t0: W.t, dur, col }); }
function zMarkDrop(i) { if (RND.zmarks) RND.zmarks = RND.zmarks.filter(m => m.i !== i); }
function zTellTick(dt) {
  if (RND.zbow) for (const id in RND.zbow) { const B = RND.zbow[id], z = W.zs.find(q => q.id === +id), P = W.p[B.p];
    if (!z || z.hp <= 0 || W.t - B.t0 > B.dur + 0.05 || !P) { delete RND.zbow[id]; continue; }
    const to = B.lock || [P.x, P.y, flyAimZ(P) - 0.25], k = (W.t - B.t0) / B.dur, bl = B.lock ? (Math.sin(W.t * 40) > 0 ? 1 : 0.4) : 0.5;
    RND.tracers.push({ x: z.x, y: z.y, z: z.z + 0.15, x2: to[0], y2: to[1], z2: to[2], t: 0, life: 0.034, w: B.lock ? 0.05 + 0.03 * k : 0.018, col: B.lock ? [1, 0.25 * bl, 0.15 * bl] : [0.85, 0.25, 0.25] }); }
  const M = RND.zmarks || [], pool = RND.zmarkM || (RND.zmarkM = []);
  RND.zmarks = M.filter(m => W.t - m.t0 < m.dur + 0.05);
  while (pool.length < Math.min(8, RND.zmarks.length)) { const mk = (geo, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 5; SCN.add(m); return m; };
    pool.push({ ring: mk(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), 0.8), disc: mk(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), 0.3) }); }
  pool.forEach((P, k) => { const m = RND.zmarks[k]; P.ring.visible = P.disc.visible = !!m; if (!m) return; const f = clamp((W.t - m.t0) / m.dur, 0, 1), pulse = 0.65 + 0.35 * Math.sin(W.t * (10 + f * 20));
    P.ring.position.set(m.x, m.z + 0.07, m.y); P.ring.scale.setScalar(m.r); P.ring.material.color.set(m.col); P.ring.material.opacity = 0.85 * pulse;
    P.disc.position.set(m.x, m.z + 0.06, m.y); P.disc.scale.setScalar(Math.max(0.05, m.r * f)); P.disc.material.color.set(m.col); P.disc.material.opacity = 0.18 + 0.22 * f; });
}
