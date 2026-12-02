/* ================= navigation: grid movement with stairs & ledges, flow fields, 3D rays ================= */
const enterable = (x, y, L, who) => inMap(x, y) && L >= 0 && L < ML && !solidFor(W.blk[ci(x, y, L)], who);
// moving the centre from column (cx,cy) into (nx,ny) at layer L: returns the new layer or -1 if blocked
function transition(cx, cy, nx, ny, L, who, canDrop) {
  const hi = ci(cx, cy, L), here = W.blk[hi];
  if (B[here].stairs) { const d = DIRS[W.bdir[hi]]; if (nx - cx === d[0] && ny - cy === d[1] && standable(nx, ny, L + 1, who)) return L + 1; }
  if (standable(nx, ny, L, who)) return L;
  if (L > 0 && enterable(nx, ny, L, who) && !support(nx, ny, L)) {
    const b = blkAt(nx, ny, L - 1);
    if (B[b].stairs) { const d = DIRS[W.bdir[ci(nx, ny, L - 1)]]; if (nx + d[0] === cx && ny + d[1] === cy) return L - 1; if (who === 'p' || who === 'v') return -1; } // railings around the stairwell
    if (canDrop) { for (let l = L - 1; l >= 0; l--) { if (standable(nx, ny, l, who)) return l; if (!enterable(nx, ny, l, who)) return -1; } }
  }
  return -1;
}
// elevation (world units) of an entity standing at (x,y) on layer L (stairs are ramps)
function surfZ(x, y, L) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (!inMap(cx, cy)) return L * FH;
  const i = ci(cx, cy, L);
  if (B[W.blk[i]].stairs) {
    const d = W.bdir[i], fx = x - cx, fy = y - cy;
    const t = d === 0 ? fx : d === 1 ? fy : d === 2 ? 1 - fx : 1 - fy;
    return (L + clamp(t, 0, 1)) * FH;
  }
  return L * FH;
}
// move entity e by (dx,dy) tiles; sets e.bump (cell index of a solid block it ran into) and e.dropped
function moveEnt(e, dx, dy, who, canDrop) {
  e.bump = -1; const mvx = dx, mvy = dy;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
  for (let s = 0; s < n; s++) {
    for (let ax = 0; ax < 2; ax++) {
      const d = (ax ? dy : dx) / n; if (!d) continue;
      const cx = Math.floor(e.x), cy = Math.floor(e.y);
      let v = (ax ? e.y : e.x) + d;
      const cur = ax ? cy : cx, nc = Math.floor(v);
      if (nc !== cur) {
        const nx = ax ? cx : nc, ny = ax ? nc : cy;
        const L2 = transition(cx, cy, nx, ny, e.L, who, canDrop);
        // players only go down (stairs or off a ledge) if they keep pushing for a moment: no accidental falls
        const st = L2 >= 0 && L2 < e.L && (who === 'p' || who === 'v') ? (B[blkAt(nx, ny, L2)].stairs ? 1 : 2) : 0;
        const hold = st && (e.edgeT || 0) < (st === 1 ? BAL.stairHold : BAL.ledgeHold);
        if (hold) e.edgeWant = st;
        if (L2 < 0 || hold) { v = d > 0 ? nc - 0.001 : cur + 0.001; if (L2 < 0) noteBump(e, nx, ny); }
        else { if (L2 < e.L && !B[blkAt(nx, ny, L2)].stairs) e.dropped = e.L - L2; e.L = L2; }
      } else {
        // keep a radius from blocked neighbour columns
        const f = v - cur, sgnd = d > 0 ? 1 : -1;
        if ((sgnd > 0 && f > 1 - e.r) || (sgnd < 0 && f < e.r)) {
          const nx = ax ? cx : cx + sgnd, ny = ax ? cy + sgnd : cy;
          if (transition(cx, cy, nx, ny, e.L, who, canDrop) < 0) { v = sgnd > 0 ? cur + 1 - e.r : cur + e.r; noteBump(e, nx, ny); }
        }
      }
      if (ax) e.y = v; else e.x = v;
    }
  }
  // tree trunks: thin and round — slide round them
  const fx = Math.floor(e.x), fy = Math.floor(e.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const xx = fx + dx, yy = fy + dy; if (e.squeeze > 0 || who === 'k' || who === 'q' || !inMap(xx, yy) || e.L < 0 || e.L >= ML) continue; /* (round 72) the king's forms don't snag on tree trunks */ const b = W.blk[ci(xx, yy, e.L)]; if (!b || !B[b].trunk) continue;
    let ex = e.x - xx - 0.5, ey = e.y - yy - 0.5; const sd = (xx * 7 + yy * 13) % 2 ? 1 : -1; if (who !== 'v') { if (Math.abs(ey) < 0.12) ey += 0.12 * sd; if (Math.abs(ex) < 0.12) ex += 0.12 * sd; } // head-on: slip past to one side (a vehicle slides by its own way, below)
    const d = Math.hypot(ex, ey), m = B[b].trunk + e.r * 0.7;
    if (d < m) { const ux = d > 1e-3 ? ex / d : 1, uy = d > 1e-3 ? ey / d : 0, nx = xx + 0.5 + ux * m, ny = yy + 0.5 + uy * m; if (standable(Math.floor(nx), Math.floor(ny), e.L, who) || (Math.floor(nx) === Math.floor(e.x) && Math.floor(ny) === Math.floor(e.y))) { e.x = nx; e.y = ny;
      if (who === 'v') { const st = Math.hypot(mvx, mvy), tn = mvx * -uy + mvy * ux, sg = Math.abs(tn) > st * 0.05 ? Math.sign(tn) : sd, sl = st * BAL.vehTrunkSlide, sx = e.x - uy * sg * sl, sy = e.y + ux * sg * sl; /* (round 49) a vehicle glances off a trunk: slide round it at speed instead of nosing into it */
        if (standable(Math.floor(sx), Math.floor(sy), e.L, who)) { e.x = sx; e.y = sy; } } } }
  }
  e.x = clamp(e.x, 0.3, MW - 0.3); e.y = clamp(e.y, 0.3, MH - 0.3);
}
function noteBump(e, nx, ny) { if (inMap(nx, ny)) { const i = ci(nx, ny, e.L); if (W.blk[i]) e.bump = i; } }

/* ---------- flow fields (Dijkstra over cells, reversed from the targets) ---------- */
class Heap {
  constructor(n) { this.k = new Float32Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(k, v) { if (this.n >= this.k.length) { const K2 = new Float32Array(this.k.length * 2), V2 = new Int32Array(this.k.length * 2); K2.set(this.k); V2.set(this.v); this.k = K2; this.v = V2; } /* (round 64) grows when needed */ let i = this.n++; const K = this.k, V = this.v; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v, top = V[0], k = K[--this.n], v = V[this.n]; let i = 0; const n = this.n; while (true) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; this.lastK = K[0]; return top; }
}
const HEAP = new Heap(1 << 20); // (round 64) was NC × 6 up front: 110 MB on the 480 maps
// cost of stepping INTO cell i for a zombie (Infinity = never)
function enterCost(i) {
  const b = W.blk[i];
  if (!b) return 1;
  const Bb = B[b];
  if (Bb.stairs || !Bb.Z) return Bb.wire ? 3 : Bb.trunk ? 2.5 : 1; // a tree cell can be crossed, but going round it is nicer
  if (Bb.brk) return 1 + W.bhp[i] / (Bb.nat ? 3 : 15); // town walls / half walls / furniture: go round if there is any way round
  return Infinity;
}
// is cell i a node a zombie can occupy (possibly after smashing what's in it)?
function navNode(x, y, L) { const i = ci(x, y, L), b = W.blk[i]; if (b && !B[b].stairs && B[b].Z && !B[b].brk) return false; return support(x, y, L); }
// neighbours of cell (x,y,L) for zombies; climb adds wall-climbing moves. cb(nx,ny,nL,extraCost)
function navNbrs(x, y, L, climb, cb) {
  const i = ci(x, y, L), b = W.blk[i];
  if (B[b].stairs) { const d = DIRS[W.bdir[i]]; const nx = x + d[0], ny = y + d[1]; if (inMap(nx, ny) && L + 1 < ML && navNode(nx, ny, L + 1)) cb(nx, ny, L + 1, 0); }
  for (let k = 0; k < 4; k++) {
    const [dx, dy] = DIRS[k], nx = x + dx, ny = y + dy; if (!inMap(nx, ny)) continue;
    if (navNode(nx, ny, L)) cb(nx, ny, L, 0);
    else if (L > 0) { const sb = blkAt(nx, ny, L - 1); if (B[sb].stairs) { const d = DIRS[W.bdir[ci(nx, ny, L - 1)]]; if (nx + d[0] === x && ny + d[1] === y && enterable(nx, ny, L, 'z')) cb(nx, ny, L - 1, 0); } }
    if (climb && L + 1 < ML) {
      const nb = W.blk[ci(nx, ny, L)];
      if (nb && B[nb].top && B[nb].Z && enterable(nx, ny, L + 1, 'z') && enterable(x, y, L + 1, 'z') && !W.slab[ci(x, y, L + 1)]) cb(nx, ny, L + 1, 1.5); /* no climbing up through a ceiling: keeps it the mirror of the drop-down below */
      if (L > 0 && B[b].top === 0 && enterable(nx, ny, L, 'z') && !support(nx, ny, L) && navNode(nx, ny, L - 1)) cb(nx, ny, L - 1, 0.5);
    }
  }
}
// (round 33) maxD: stop spreading past this path cost (the maps are 2.25× bigger now; zombies farther out than that walk straight at you)
function buildField(out, sources, climb, maxD = Infinity) {
  out.fill(Infinity);
  const H = HEAP; H.n = 0;
  for (const s of sources) { out[s] = 0; H.push(0, s); }
  while (H.n) {
    const k = H.k[0], v = H.pop();
    if (k > maxD) break;
    if (k > out[v]) continue;
    const x = cx_(v), y = cy_(v), L = cl_(v), ec = enterCost(v) + 0;
    navNbrs(x, y, L, climb, (nx, ny, nL, extra) => {
      const u = ci(nx, ny, nL), nd = k + (v === u ? 0 : ec) + extra;
      if (nd < out[u]) { out[u] = nd; H.push(nd, u); }
    });
  }
}
function radioSources() {
  const out = [], { x, y } = W.radio, L = gAt(x, y);
  for (const [dx, dy] of DIRS) { const i = ci(x + dx, y + dy, L); if (navNode(x + dx, y + dy, L)) out.push(i); }
  return out;
}
const NAV_PR = 95, NAV_RR = 140; // (round 33) how far (path cost) the hunt-the-players / go-for-the-base fields spread
function updateFields(dt, force) {
  const F = W.ff;
  F.rT -= dt; F.pT -= dt;
  if ((W.navDirty && F.rT <= 0) || force) { buildField(F.rw, radioSources(), false, NAV_RR); if (W.zs.some(z => z.k === 'climber')) buildField(F.rc, radioSources(), true, NAV_RR); else F.rc.set(F.rw); W.navDirty = false; F.rT = 0.4; }
  if (F.pT <= 0 || force) {
    F.pT = 0.35;
    const src = W.p.filter(p => !p.gone && !p.dead).map(p => ci(Math.floor(p.x), Math.floor(p.y), airborne(p) ? skyTop(p.x, p.y) : p.L)); // (round 29) a flying player: they crowd the spot under it
    buildField(F.pw, src, false, NAV_PR);
    if (W.zs.some(z => z.k === 'climber')) buildField(F.pc, src, true, NAV_PR); else F.pc.set(F.pw);
  }
}

/* ---------- 3D rays (world: x east, y south, z up; cells are 1 x 1 x FH) ---------- */
// returns {d, i} distance to the first bullet-stopping cell / floor, i = cell index or -1
let PARA_D = -1;
function rayWorld(ox, oy, oz, dx, dy, dz, maxD, opt) {
  const maxL = opt && opt.maxL != null ? opt.maxL : ML - 1, pick = opt && opt.pick, any = opt && opt.any, lean = opt && opt.lean || 0, hz = Math.hypot(dx, dy);
  let x = Math.floor(ox), y = Math.floor(oy), l = Math.floor(oz / FH);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(1 / dx) : 1e9, tdy = dy ? Math.abs(1 / dy) : 1e9, tdz = dz ? Math.abs(FH / dz) : 1e9;
  let tmx = dx ? ((dx > 0 ? x + 1 - ox : ox - x) * tdx) : 1e9;
  let tmy = dy ? ((dy > 0 ? y + 1 - oy : oy - y) * tdy) : 1e9;
  let tmz = dz ? ((dz > 0 ? (l + 1) * FH - oz : oz - l * FH) / Math.abs(dz)) : 1e9;
  let d = 0, face = -1;
  const blocks = (x, y, l) => {
    if (l < 0) return true;
    if (!inMap(x, y) || l >= ML) return false;
    if (l > maxL) return false;
    if (opt && opt.hide && opt.hide(x, y, l)) return false;
    const i = ci(x, y, l), b = W.blk[i];
    if (!b) return false;
    if (lean && B[b].cost && !B[b].slab && d * hz < PORT) return false; // hugging your own wall: shoot through the gap (zombies still can't pass)
    if (B[b].B && !any && (B[b].low || b === 24)) {
      const tEx = Math.min(tmx, tmy, tmz, maxD), fz = l * FH, z0 = oz + dz * d - fz, z1 = oz + dz * tEx - fz, zlo = Math.min(z0, z1), zhi = Math.max(z0, z1);
      if (B[b].low) { if (zlo > B[b].low) return false; if (z0 > B[b].low && dz < 0) PARA_D = (fz + B[b].low - oz) / dz; return true; }
      const v = ruinShape(x, y, l);
      if (v !== 2) {
        const a = ruinRot(x, y, l, v), ca = Math.cos(a), sa = Math.sin(a), lat = t => (ox + dx * t - x - 0.5) * ca - (oy + dy * t - y - 0.5) * sa, lm = lat((d + tEx) / 2);
        if (v === 0) { if (zlo > WIN.lo * FH && zhi < WIN.hi * FH && ((lean && d * hz < PORT) || (Math.abs(lm) < WIN.half && Math.abs(lat(d)) < 0.45 && Math.abs(lat(tEx)) < 0.45))) return false; } // standing at a window you can lean and shoot out at an angle
        else if (v === 1) { if (zlo > 0.5 * FH && !(lm < 0.05 && zlo < 0.8 * FH) && !(lm < -0.25 && zlo < 0.98 * FH)) return false; }
        else if (zlo > 0.48 * FH) return false;
      }
      return true;
    }
    if (B[b].B || any) {
      if ((b === 1 || b === 2 || b === 3) && isParapet(i)) {
        // waist-high: the ray only stops if it dips below the top inside this cell (or the shooter is leaning over it)
        if (lean && d * hz < lean) return false;
        const top = l * FH + PH, z0 = oz + dz * d, z1 = oz + dz * Math.min(tmx, tmy, tmz, maxD);
        if (Math.min(z0, z1) > top) return false;
        if (z0 > top && dz < 0) PARA_D = (top - oz) / dz;
      }
      return true;
    }
    if (pick && b !== 21 && b !== 22 && b !== 41 && b !== 40 && (b === 23 || B[b].P)) return true; // aiming looks past trees, rocks, bushes, logs
    return false;
  };
  for (let it = 0; it < 400 && d <= maxD; it++) {
    PARA_D = -1;
    if (blocks(x, y, l)) return { d: PARA_D > d ? PARA_D : d, i: inMap(x, y) && l >= 0 && l < ML ? ci(x, y, l) : -1, face, x, y, l };
    if (tmx < tmy && tmx < tmz) { d = tmx; tmx += tdx; x += sx; face = 0; }
    else if (tmy < tmz) { d = tmy; tmy += tdy; y += sy; face = 1; }
    else {
      d = tmz; tmz += tdz;
      const upper = sz > 0 ? l + 1 : l; // the layer whose floor we cross
      if (inMap(x, y) && upper >= 0 && upper < ML && upper <= maxL && !(opt && opt.hide && opt.hide(x, y, upper)) && (W.slab[ci(x, y, upper)] || (pick && upper === gAt(x, y) && upper > 0 && false))) return { d, i: ci(x, y, upper), face: 2, slab: 1, x, y, l: upper };
      l += sz; face = 2;
      if (l >= ML + 2 && sz > 0) break;
    }
    if ((x < -2 && sx < 0) || (y < -2 && sy < 0) || (x > MW + 2 && sx > 0) || (y > MH + 2 && sy > 0)) break; /* (round 73) off the map and heading away; a ray that starts outside (the camera near the edge) still comes in */
  }
  return { d: maxD, i: -1 };
}
// ray vs axis-aligned box (min corner + size), returns entry distance or -1
function rayBox(ox, oy, oz, dx, dy, dz, bx, by, bz, sx, sy, sz, maxD) {
  let t0 = 0, t1 = maxD;
  for (const [o, d, lo, hi] of [[ox, dx, bx, bx + sx], [oy, dy, by, by + sy], [oz, dz, bz, bz + sz]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; }
    let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1;
  }
  return t0;
}
// line of sight between two points (bullet rules)
function los(ax, ay, az, bx, by, bz, lean) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-6) return true;
  return rayWorld(ax, ay, az, dx / L, dy / L, dz / L, L, lean ? { lean } : null).d >= L - 0.05;
}
