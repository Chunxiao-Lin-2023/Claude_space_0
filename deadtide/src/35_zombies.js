let NAV_FAR = null;
/* ================= zombie AI (host only): flow fields, smashing, climbing, spitting ================= */
function zAttackCell(z, i) {
  z.st = 'attack'; z.atk = 0.3;
  z.face = Math.atan2(cy_(i) + 0.5 - z.y, cx_(i) + 0.5 - z.x);
  if (z.cd > 0) return;
  z.cd = ZT[z.k].cd;
  if (!W.blk[i]) return;
  const thorns = B[W.blk[i]].thorns; damageCell(i, ZT[z.k].bdmg * W.D.dmg * (z.k === 'boss' && z.ev ? STG.boss.bdmg : 1)); /* (round 80) a staged 巨尸 tears walls down faster */
  if (thorns) hurtZombie(z, thorns, null);
  emit({ k: 'bash', i, z: z.k });
}
function stepZombies(dt) {
  const F = W.ff, zs = W.zs;
  W.wardens = zs.filter(o => o.k === 'warden' && o.hp > 0); // (round 35) whose bubbles hurtZombie has to check
  const grid = new Map();
  for (const z of zs) { if (z.hp > 0) { const w = zEvWant(z); if (w !== (z.ev || 0)) zEvSet(z, w); } } /* (round 79) stages follow their buffs */
  for (const z of zs) { if (z.hp <= 0) continue; if (z._ox != null && dt > 0) { const k = Math.min(1, dt * 8), vx = clamp((z.x - z._ox) / dt, -9, 9), vy = clamp((z.y - z._oy) / dt, -9, 9); z.evx = (z.evx || 0) + (vx - (z.evx || 0)) * k; z.evy = (z.evy || 0) + (vy - (z.evy || 0)) * k; } z._ox = z.x; z._oy = z.y; /* (round 36j) smoothed velocity, for leading mech shots */ const key = ci(Math.floor(z.x), Math.floor(z.y), z.L); let a = grid.get(key); if (!a) grid.set(key, a = []); a.push(z); }
  // herds: how far along the way each herd is on average (player field), so stragglers can hurry and the ones out in front hang back
  const herd = new Map();
  for (const z of zs) { if (z.hp <= 0 || !z.g) continue; const v = F.pw[ci(Math.floor(z.x), Math.floor(z.y), z.L)]; if (!(v < Infinity)) continue; const h = herd.get(z.g) || { s: 0, n: 0 }; h.s += v; h.n++; herd.set(z.g, h); }
  for (const z of zs) {
    if (z.hp <= 0) continue;
    const Z = ZT[z.k], climbT = !!Z.climb;
    z.cd -= dt; z.hitT -= dt; z.atk -= dt; z.anim += dt;
    if (z.stun > 0) z.stun -= dt;
    if (z.ctl != null) { if (z.burn > 0) { z.burn -= dt; hurtZombie(z, BAL.burnDps * dt, W.p[z.burnBy] || null, 0, 0, true); } continue; } /* (round 59) the 尸王: its player moves it (zkTick) */
    if (z.mlat != null) { climberLatch(z, dt); if (z.mlat != null) continue; } /* (round 38g) riding a mech */
    if (z.air) { const A = z.air; A.t += dt; moveEnt(z, A.vx * dt, A.vy * dt, 'z', true); const g = surfZ(z.x, z.y, z.L), f = Math.min(1, A.t / A.T); z.z = g + A.h * 4 * f * (1 - f); z.moving = false; if (f >= 1) { z.air = null; z.z = g; emit({ k: 'zland', x: r2(z.x), y: r2(z.y), z: r2(g) }); } continue; } /* (round 36n) thrown up by 铁卫's 掀地 */
    if (z.pos) continue; /* (round 79) the 尸王 is driving this one (zkDayTick moves it) */
    if (ZT[z.k].boss && bossStep(z, dt)) continue;
    if (ZT[z.k].kaiju && !ZT[z.k].fly && kaijuStep(z, dt)) continue; // (round 34)
    if ((Z.lunge || Z.sprint || Z.lob || Z.sonic) && zSkill(z, Z, dt)) continue; // (round 34d) pounce / sprint / ranged
    if (z.rage > 0) z.rage -= dt;
    if (z.scr > 0) z.scr -= dt;
    // burning: damage over time, and the fire jumps to zombies right next to it
    if (z.burn > 0) {
      z.burn -= dt; hurtZombie(z, BAL.burnDps * dt, W.p[z.burnBy] || null, 0, 0, true); if (z.hp <= 0) continue;
      if (rand() < dt * BAL.burnSpread) { const fx = Math.floor(z.x), fy = Math.floor(z.y); for (let gy = fy - 2; gy <= fy + 2; gy++) for (let gx = fx - 2; gx <= fx + 2; gx++) { const a = inMap(gx, gy) && grid.get(ci(gx, gy, z.L)); if (a) for (const o of a) if (o !== z && o.hp > 0 && !(o.burn > 0) && Math.hypot(o.x - z.x, o.y - z.y) < BAL.burnSpreadR) { o.burn = 2.5; o.burnBy = z.burnBy; } } }
    }
    if ((z.ev || z.sk) && STG.on.has(z.k) && stgStep(z, Z, dt)) continue; /* (round 80) what its 强化 stage can do (37_stage) */
    if (Z.fly) { if (Z.kaiju) wingStep(z, Z, dt); else if (Z.fly.bow || Z.fly.goo || Z.fly.slam) flyer2Step(z, Z, dt); else flyerStep(z, Z, dt); continue; } /* (round 41) the ranged flyers */ // (round 35) birds / bats: their own flight (36_beasts); (round 36m) 翼龙兽 (40_modes)
    if (Z.elite && eliteStep(z, Z, dt)) continue; // (round 35) 能力者: a skill in progress
    if (z.sleep) { z.moving = false; z.st = 'walk'; continue; } // a sleeper in a building: still until something wakes it (41_siege)
    z.st = 'walk';
    // wall climbing in progress
    if (z.climbing) {
      const c = z.climbing; c.t += dt / (z.k === 'climber' && z.ev ? STG.climber.climb : 0.75); /* (round 80) a staged climber is up the wall faster */
      z.x = lerp(c.x0, c.x1, Math.max(0, c.t * 1.4 - 0.4)); z.y = lerp(c.y0, c.y1, Math.max(0, c.t * 1.4 - 0.4)); z.z = lerp(c.z0, c.L * FH, Math.min(1, c.t * 1.3));
      if (c.t >= 1) { z.L = c.L; z.x = c.x1; z.y = c.y1; z.climbing = null; }
      continue;
    }
    const cx = Math.floor(z.x), cy = Math.floor(z.y), i = ci(cx, cy, z.L);
    // barbed wire
    let slow = inMud(z.x, z.y, z.L) ? MUD_SLOW : 1;
    const cz = W.cz && W.cz.length ? cloudAt(z.x, z.y, z.z) : 0; if (cz & 1) slow *= BAL.slowMul; if (cz & 2) z.conf = BAL.smokeConf; else if (z.conf > 0) z.conf -= dt; // (round 24) slow field / smoke
    // (round 28) traps act on the open floor around them (W.trapAt), not just their own cell
    if (z.limp > 0) { z.limp -= dt; slow *= BAL.limpMul; } if (z.trapCD > 0) z.trapCD -= dt;
    scanCells(); const ti = W.trapAt[i], tb = ti >= 0 ? W.blk[ti] : 0;
    if (tb && B[tb].mine) { const mx = cx_(ti) + 0.5, my = cy_(ti) + 0.5, mz = cl_(ti) * FH; setCell(ti, 0, W.slab[ti], null, 'mine'); explode(mx, my, mz + 0.3, null, BAL.mineR, BAL.mineDmg); (W.cz = W.cz || []).push({ k: 1, x: mx, y: my, z: mz, r: BAL.mineSlowR, t: BAL.mineSlowT }); for (const q of W.zs) if (q.hp > 0 && Math.hypot(q.x - mx, q.y - my) < BAL.mineR) q.limp = Math.max(q.limp || 0, BAL.limpT); if (z.hp <= 0) continue; }
    else if (tb && B[tb].trap && !(z.trapCD > 0)) {
      z.stun = BAL.trapStun; z.limp = BAL.limpT; z.trapCD = 6; hurtZombie(z, BAL.trapDmg, null); emit({ k: 'sfx', n: 'brk', x: z.x, y: z.y });
      W.bhp[ti] -= B[tb].hp / BAL.trapUses; W.dirty.add(ti); if (W.bhp[ti] <= 0.5) setCell(ti, 0, W.slab[ti], null, 'trap');
      if (z.hp <= 0) continue;
    }
    if (B[W.blk[i]].stairs && !B[W.blk[i]].nat) slow = climbT ? 0.75 : 0.38; // ladders are slow going for zombies
    if (tb && B[tb].wire) {
      slow = Math.min(slow, BAL.wireSlow); hurtZombie(z, BAL.wireDps * dt, null);
      W.bhp[ti] -= BAL.wireWear * dt * (z.k === 'brute' || z.k === 'boss' ? 4 : 1); W.dirty.add(ti);
      if (W.bhp[ti] <= 0) destroyBlk(ti);
      if (z.hp <= 0) continue;
    }
    const rf = climbT ? F.rc : F.rw, pf = climbT ? F.pc : F.pw;
    // pure survival: always hunt the nearest reachable player (smashing through walls if needed)
    let field = pf[i] < Infinity ? pf : isSiege() ? (NAV_FAR || (NAV_FAR = new Float32Array(NC).fill(Infinity))) : rf; // (round 34d) 尸城求生 has no base to defend: they only ever come for you
    if (!(pf[i] < Infinity)) { let nd = 1e9; for (const p of W.p) if (standingP(p)) nd = Math.min(nd, Math.abs(p.x - z.x) + Math.abs(p.y - z.y)); if (nd > NAV_PR * 0.75) field = NAV_FAR || (NAV_FAR = new Float32Array(NC).fill(Infinity)); } // (round 33) out past the players' field: walk straight at the nearest player
    // spitter: lob acid at a visible player in range
    let hold = false;
    if (z.k === 'spitter' && !(z.conf > 0) && zSeen(z) && W.phase !== 'day') { /* (round 36) only once you can see it */
      z.spitT -= dt;
      let tp = null, td = 1e9;
      for (const p of W.p) { if (p.gone || p.dead) continue; const d = d2(p.x, p.y, z.x, z.y); if (d < Z.range && d < td && los(z.x, z.y, z.z + 0.9, p.x, p.y, p.z + 0.6)) { td = d; tp = p; } }
      if (tp) {
        hold = td < Z.range * 0.85; z.face = Math.atan2(tp.y - z.y, tp.x - z.x);
        if (z.spitT <= 0) {
          z.spitT = Z.spitCD * (0.8 + W.rng() * 0.4);
          const T = 0.8 + td / 16, sx = z.x + Math.cos(z.face) * 0.3, sy = z.y + Math.sin(z.face) * 0.3, sz = z.z + 0.9;
          const ev = z.ev || 0, P = STG.spitter, pk = ev >= 1 ? { pk: 2, pr: P.pool.r, pt: P.pool.t } : {}; /* (round 80) I: lands as an acid pool; II: three across your path; III: a direct hit corrodes */
          if (ev >= 2) { const sp = Math.hypot(tp.vx || 0, tp.vy || 0), lx = tp.x + (tp.vx || 0) * T * 0.6, ly = tp.y + (tp.vy || 0) * T * 0.6, ux = sp > 0.8 ? -(tp.vy || 0) / sp : -(tp.y - sy) / (td || 1), uy = sp > 0.8 ? (tp.vx || 0) / sp : (tp.x - sx) / (td || 1);
            for (let k = 0; k < P.line.n; k++) { const o = (k - (P.line.n - 1) / 2) * P.line.gap, gx = lx + ux * o, gy = ly + uy * o; W.proj.push(Object.assign({ k: 'acid', x: sx, y: sy, z: sz, vx: (gx - sx) / T, vy: (gy - sy) / T, vz: (tp.z + 0.5 - sz) / T + 5 * T, vul: ev >= 3 ? 1 : 0 }, pk)); } }
          else W.proj.push(Object.assign({ k: 'acid', x: sx, y: sy, z: sz, vx: (tp.x - sx) / T, vy: (tp.y - sy) / T, vz: (tp.z + 0.5 - sz) / T + 5 * T }, pk));
          emit({ k: 'sfx', n: 'spit', x: sx, y: sy });
        }
      }
    }
    // screamer: keeps its distance and shrieks, enraging every zombie around it (and calling more at night)
    if (Z.scream) {
      z.scrT = (z.scrT == null ? 2 + rand() * 3 : z.scrT) - dt;
      let tp = null, td = 1e9; for (const p of W.p) { if (!standingP(p)) continue; const d = d2(p.x, p.y, z.x, z.y); if (d < td) { td = d; tp = p; } }
      if (tp && td < 6.5) { hold = true; z.face = Math.atan2(tp.y - z.y, tp.x - z.x); }
      const sR = BAL.screamR * (z.ev ? STG.screamer.R : 1); /* (round 80) I: further */
      if (tp && td < sR * 1.3 && z.scrT <= 0 && zSeen(z) && W.phase !== 'day' && los(z.x, z.y, z.z + 0.9, tp.x, tp.y, tp.z + 0.6)) {
        z.scrT = BAL.screamCD; z.scr = 1.3;
        for (const o of zs) if (o !== z && o.hp > 0 && d2(o.x, o.y, z.x, z.y) < sR) { o.rage = 5; o.scrB = W.t + EVK.scream; if (z.ev >= 2) o.scrH = W.t + STG.screamer.haste.T; } /* (round 80) II: quicker for 4 s */ /* (round 79) a shriek: +1 stage for 8 s */
        if (W.phase === 'night') for (let k = 0; k < 2; k++) spawnZombie('walker', Math.floor(rand() * 4));
        emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) });
      }
    }
    // (round 23) brute: wind up (red line on the ground) then a straight rush that flattens you and smashes what it hits; up close, a ground slam (red ring)
    z.tl = 0; if (z.stun > 0 && (z.chg || z.slam)) { z.chg = z.slam = null; z.chgCD = BAL.chgCD * 0.5; } // a stun breaks the wind-up
    if (Z.charge && z.stun <= 0 && !z.climbing) {
      z.chgCD = (z.chgCD == null ? 2 + rand() * 2 : z.chgCD) - dt; z.slamCD = (z.slamCD || 0) - dt;
      if (z.chg) {
        const Cg = z.chg; Cg.t += dt; hold = true; z.face = Cg.a;
        if (Cg.ph === 0) { z.tl = 1; if (Cg.t >= BAL.chgWind) { Cg.ph = 1; Cg.t = 0; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); } }
        else {
          z.tl = 2; const ox = z.x, oy = z.y, ca = Math.cos(Cg.a), sa = Math.sin(Cg.a);
          moveEnt(z, ca * BAL.chgSpd * dt, sa * BAL.chgSpd * dt, 'z', false); z.z = surfZ(z.x, z.y, z.L);
          for (const p of W.p) { if (p.gone || p.dead || Cg.hit.includes(p.i) || Math.abs(p.z - z.z) > 0.9) continue; if (d2(p.x, p.y, z.x, z.y) < p.r + z.r + 0.35) { Cg.hit.push(p.i); hurtPlayer(p, BAL.chgDmg * W.D.dmg, z); mechCC(p, 'stg', 0.7); /* (round 38g) */ knock(p, ca * BAL.chgKB - sa * 2, sa * BAL.chgKB + ca * 2); emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y }); } }
          for (const o of zs) { if (o === z || o.hp <= 0 || o.L !== z.L) continue; const dx = o.x - z.x, dy = o.y - z.y, d = Math.hypot(dx, dy); if (d < z.r + o.r + 0.2 && d > 0.01) { const side = dx * -sa + dy * ca >= 0 ? 1 : -1; o.kbx += -sa * side * 6; o.kby += ca * side * 6; } } // shoved aside
          if (Math.hypot(z.x - ox, z.y - oy) < BAL.chgSpd * dt * 0.35) { // ran into something
            if (z.bump >= 0 && B[W.blk[z.bump]].brk) { W.bhp[z.bump] -= BAL.chgWall; W.dirty.add(z.bump); if (W.bhp[z.bump] <= 0) destroyBlk(z.bump); }
            z.stun = BAL.chgStun; z.chg = null; z.chgCD = BAL.chgCD; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); emit({ k: 'slam', x: r2(z.x + ca * 0.5), y: r2(z.y + sa * 0.5), z: r2(z.z), r: 1 });
          } else if (Cg.t >= BAL.chgTime * (z.ev ? STG.brute.chg : 1) || /* (round 80) a staged brute charges further */ (Cg.L != null && z.L !== Cg.L)) { z.chg = null; z.chgCD = BAL.chgCD; } // (round 35) went off an edge / down the stairs: the charge is over
        }
      } else if (z.slam) {
        hold = true; z.tl = 3; z.slam.t += dt;
        if (z.slam.t >= BAL.slamWind) {
          for (const p of W.p) { if (p.gone || p.dead || Math.abs(p.z - z.z) > 1) continue; const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d < BAL.slamR) { hurtPlayer(p, BAL.slamDmg * W.D.dmg * (d < 1.4 ? 1 : 0.6)); mechCC(p, 'stg', 0.6); /* (round 38g) */ knock(p, dx / (d || 1) * BAL.slamKB, dy / (d || 1) * BAL.slamKB); } }
          z.slam = null; z.slamCD = BAL.slamCD; emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: BAL.slamR }); if ((z.ev || 0) >= 3) stgRing(z); /* (round 80) III: a ring of bone walls */
        }
      } else {
        let tp = null, td = 1e9; const onSt = B[W.blk[ci(Math.floor(z.x), Math.floor(z.y), z.L)]].stairs || !zSeen(z) || W.phase === 'day'; /* (round 36) and not from out of sight */ for (const p of W.p) { if (!standingP(p) || onSt || p.L !== z.L || Math.abs(p.z - z.z) > 0.9) continue; const d = d2(p.x, p.y, z.x, z.y); if (d < td) { td = d; tp = p; } } // (round 35) only at someone on its own floor: on the stairs it used to see you upstairs and charge off along the floor below
        if (tp && td < BAL.slamR - 0.5 && z.slamCD <= 0) { z.slam = { t: 0 }; hold = true; z.tl = 3; z.face = Math.atan2(tp.y - z.y, tp.x - z.x); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); }
        else if (tp && z.chgCD <= 0 && td > BAL.chgMin && td < BAL.chgMax && los(z.x, z.y, z.z + 1, tp.x, tp.y, tp.z + 0.8) && zLineClear(z, tp.x, tp.y)) { z.chg = { ph: 0, t: 0, a: Math.atan2(tp.y - z.y, tp.x - z.x), hit: [], L: z.L }; /* (round 35) only down a clear lane on its floor */ hold = true; z.tl = 1; z.face = z.chg.a; emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); }
      }
    }
    // choose the next step
    let tx = null, ty = null, attackI = -1, planU = -1;
    if (field[i] < Infinity && !hold) {
      let bestV = Infinity, bx = -1, by = -1, bl = -1, bex = 0;
      navNbrs(cx, cy, z.L, climbT, (nx, ny, nl, ex) => { const u = ci(nx, ny, nl), v = field[u] + enterCost(u) + ex + hash2(nx * 7 + z.seed, ny) * 0.01; if (v < bestV) { bestV = v; bx = nx; by = ny; bl = nl; bex = ex; } });
      if (bx >= 0 && (bestV <= field[i] + 0.02 || field[ci(bx, by, bl)] < field[i] - 0.01)) { /* the field is built from the target outwards, so a climb-up step (1.5) can look dearer than the climb-down (0.5) it was costed with: still go if it's downhill */
        const u = ci(bx, by, bl), ub = W.blk[u]; planU = u;
        if (bl === z.L + 1 && climbT && bex > 0) {
          if (Math.abs(z.x - (cx + 0.5)) < 0.3 && Math.abs(z.y - (cy + 0.5)) < 0.3 || d2(z.x, z.y, bx + 0.5, by + 0.5) < 0.95) { z.climbing = { t: 0, x0: z.x, y0: z.y, z0: z.z, x1: bx + 0.5, y1: by + 0.5, L: bl }; z.face = Math.atan2(by - cy, bx - cx); continue; }
          tx = cx + 0.5; ty = cy + 0.5;
        } else if (ub && B[ub].Z && !B[ub].stairs && B[ub].brk) attackI = u;
        else if (ub && B[ub].trunk) { // a tree in the way: aim past the side of the trunk we're already on, not at the trunk
          const fx = bx - cx, fy = by - cy, px = -fy, py = fx, side = ((z.x - (bx + 0.5)) * px + (z.y - (by + 0.5)) * py) >= 0 ? 1 : -1, off = B[ub].trunk + z.r + 0.08;
          tx = bx + 0.5 + px * side * off + fx * 0.35; ty = by + 0.5 + py * side * off + fy * 0.35;
        } else { tx = bx + 0.5; ty = by + 0.5;
          // (round 34d) cut the corner: if the step after this one is diagonal from here and both side cells are open, head straight for it (no staircase walking)
          if (bl === z.L && !(DBG && DBG.noCut)) { let v2 = Infinity, b2x = -1, b2y = -1; navNbrs(bx, by, bl, climbT, (nx, ny, nl) => { if (nl !== bl) return; const v = field[ci(nx, ny, nl)] - (Math.abs(nx - cx) === 1 && Math.abs(ny - cy) === 1 ? 0.05 : 0); if (v < v2) { v2 = v; b2x = nx; b2y = ny; } }); /* (round 36b) on open ground both ways round are equal: take the diagonal, not an L */
            if (b2x >= 0 && Math.abs(b2x - cx) === 1 && Math.abs(b2y - cy) === 1 && v2 < field[ci(bx, by, bl)] && navNode(b2x, cy, z.L) && navNode(cx, b2y, z.L) && !W.blk[ci(b2x, cy, z.L)] && !W.blk[ci(cx, b2y, z.L)] && !W.blk[ci(b2x, b2y, z.L)] && zLineClear(z, b2x + 0.5, b2y + 0.5) && !(z.squeeze > 0)) { tx = b2x + 0.5; ty = b2y + 0.5; } }
        }
      }
    } else if (!hold) {
      let best = null, bd = 1e9; for (const p of W.p) { if (!standingP(p) && !p.down) continue; const d = d2(p.x, p.y, z.x, z.y); if (d < bd) { bd = d; best = p; } }
      if (best) { tx = best.x; ty = best.y; } else { tx = W.radio.x + 0.5; ty = W.radio.y + 0.5; }
    }
    if (z.conf > 0) { if (z.wa == null || rand() < dt * 0.9) z.wa = rand() * Math.PI * 2; tx = z.x + Math.cos(z.wa); ty = z.y + Math.sin(z.wa); attackI = -1; z.chg = z.slam = null; z.tl = 0; } // lost in the smoke: wander
    if (tx != null && attackI < 0 && !z.climbing && field === pf && !(DBG && DBG.noChase)) { let tp = null, td = 7; for (const p of W.p) { if (!standingP(p) || p.L !== z.L) continue; const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < td) { td = d; tp = p; } } // (round 34d) close and in plain sight: straight at you
      if (tp && zLineClear(z, tp.x, tp.y)) { tx = tp.x; ty = tp.y; } }
    if (z.guard && W.vs === 'zk') { const K = zkKing(); if (K) { let near = false; for (const s of W.p) if (!s.zk && !s.gone && !s.dead && Math.hypot(s.x - z.x, s.y - z.y) < 3 && Math.hypot(s.x - K.x, s.y - K.y) < 7) near = true; if (!near) { const a = (z.gA || 0) + W.t * 0.5; tx = K.x + Math.cos(a) * 2.6; ty = K.y + Math.sin(a) * 2.6; attackI = -1; } } } /* (round 67) 尸卫 stay round the king; they only go for someone who comes close */
    if (attackI >= 0 && Z.kaiju && !(B[W.blk[attackI]] && B[W.blk[attackI]].hp <= 330)) { attackI = -1; tx = null; z.moving = false; } // (round 36l) a kaiju smashes through wood (walls, doors, boards: hp ≤ 330) but not brick / concrete — in a solid building it switches to its ranged attacks
    if (attackI >= 0) { zAttackCell(z, attackI); tx = null; }
    // bite players in reach — (round 38g) on foot / in a vehicle it has to hold on for a moment first (z.wu), so just brushing past or driving through a crowd costs nothing; mechs are clawed at once
    let touch = false;
    for (const p of W.p) {
      if (p.gone || p.dead || Math.abs(p.z - z.z) > 0.8 || z.conf > 0 || z.riseT > W.t) continue; /* (round 86) still climbing out of a trap: no bite */
      const d = d2(p.x, p.y, z.x, z.y);
      if (d < p.r + z.r + 0.28 + (inMech(p) ? 0.7 : 0)) { /* (round 34) a mech is big: they claw at its legs */
        const mech = inMech(p), dv = paxVeh(p) ? W.p[p.pass] : p.ride ? p : null, fast = dv && Math.hypot(dv.vx || 0, dv.vy || 0) > BAL.biteDrive; if (fast && !mech && !z.kmin) continue; /* a moving vehicle just goes through (round 65: not the king's zombies) */
        if (z.kmin && dv && !mech && !(dv._swT > W.t + 0.6)) { dv._swT = W.t + 1.2; emit({ k: 'kswarm', p: dv.i, t: 1.2 }); } /* (round 65) they grab on: the vehicle slows */
        touch = true; z.st = 'attack'; z.atk = 0.3; z.face = Math.atan2(p.y - z.y, p.x - z.x); tx = null; z.wu = (z.wu || 0) + dt;
        if (mech && z.k === 'climber' && z.mlat == null && (p.ccLat || 0) < 3 && !(p.spinT > 0) && !(p.mtr > 0)) { z.mlat = p.i; z.mlo = rand() * Math.PI * 2; z.cd = 0.5; p.ccLat = (p.ccLat || 0) + 1; emit({ k: 'mcc', p: p.i, c: 'lat', x: r2(p.x), y: r2(p.y), z: r2(p.z) }); break; } /* (round 38g) a climber jumps onto the mech */
        if (z.cd <= 0 && (mech || z.wu >= BAL.biteWU)) { z.cd = Z.cd; hurtPlayer(p, Z.dmg * W.D.dmg, z); if (z.ev) stgBite(z, p); /* (round 80) */ if (mech && z.k === 'armored') mechCC(p, 'brk', 6); /* (round 38g) riot gear pries the plates open */ if (Z.kb) knock(p, (p.x - z.x) / (d || 1) * Z.kb, (p.y - z.y) / (d || 1) * Z.kb); }
        break;
      }
    }
    if (!touch) z.wu = 0;
    // move
    let mx = 0, my = 0;
    if (tx != null && z.stun <= 0) {
      const dx = tx - z.x, dy = ty - z.y, d = Math.hypot(dx, dy);
      let rg = (z.rage > 0 ? BAL.rageMul : 1) * (z.hasteT > W.t ? 1.3 : 1) * (z.hound ? 1.55 : 1) /* (round 64/65) the king's 号令; 追猎尸犬 */ * (z.kbT > W.t ? VS.zk.sk[7].spd : 1) * (z.kmin && W.vs === 'zk' ? VS.zk.wave.spd : 1) /* (round 68) 尸潮狂化; the king's own zombies are quicker */ * (z.spr > 0 && Z.sprint ? Z.sprint.mul : 1) * (z.scrH > W.t ? STG.screamer.haste.mul : 1) /* (round 80) a screamer II's shriek */ * (W.phase === 'day' ? BAL.day.spd : 1); // (round 36b) sluggish by day
      { const bi = ci(cx, cy, z.L), bb = W.blk[bi]; if (bb && B[bb].stairs && B[bb].nat) { const D = DIRS[W.bdir[bi]]; if (dx * D[0] + dy * D[1] > 0.05 * d) rg *= climbT ? BAL.zSlopeC : BAL.zSlope; } } // (round 36) uphill on a slope is slow going for zombies (high ground is worth holding)
      const hd = z.g && herd.get(z.g); if (hd && hd.n >= 3 && field === pf) rg *= clamp(1 + (field[i] - hd.s / hd.n) * 0.06, 0.78, 1.22);
      if (d > 0.02) { mx = dx / d * z.spd * slow * rg; my = dy / d * z.spd * slow * rg; z.face = Math.atan2(dy, dx); }
    }
    z.kbx *= Math.max(0, 1 - dt * 6); z.kby *= Math.max(0, 1 - dt * 6);
    // wedged against a tree trunk for a second (a gap too narrow round it): squeeze past it for a moment
    if (z.squeeze > 0) z.squeeze -= dt;
    if (tx != null && z.stun <= 0) { z.wT = (z.wT || 0) + dt; if (z.wT > 1) { if (z.wx != null && Math.hypot(z.x - z.wx, z.y - z.wy) < 0.15) z.squeeze = 1.5; z.wT = 0; z.wx = z.x; z.wy = z.y; } }
    moveEnt(z, (mx + z.kbx) * dt, (my + z.kby) * dt, 'z', climbT);
    if (z.bump >= 0 && tx != null && B[W.blk[z.bump]].brk && B[W.blk[z.bump]].Z && (z.bump === planU || !B[W.blk[z.bump]].nat)) zAttackCell(z, z.bump); // only what's in the way of its path (or something you built)
    z.moving = Math.hypot(mx, my) > 0.05;
    z.z = surfZ(z.x, z.y, z.L);
  }
  // separation within a cell neighbourhood
  for (const z of zs) {
    if (z.hp <= 0 || z.climbing || ZT[z.k].fly || z.air || z.mlat != null) continue;
    const cx = Math.floor(z.x), cy = Math.floor(z.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = grid.get(inMap(cx + dx, cy + dy) ? ci(cx + dx, cy + dy, z.L) : -1); if (!a) continue;
      for (const o of a) {
        if (o === z || o.hp <= 0 || o.id < z.id || o.L !== z.L || ZT[o.k].fly) continue;
        const ex = o.x - z.x, ey = o.y - z.y, d = Math.hypot(ex, ey), min = (o.r + z.r) * 0.85;
        if (d < min && d > 1e-4) { const push = (min - d) * 0.5, ux = ex / d * push, uy = ey / d * push; moveEnt(z, -ux, -uy, 'z', false); moveEnt(o, ux, uy, 'z', false); }
        else if (d <= 1e-4) { moveEnt(o, 0.05, 0.03, 'z', false); }
      }
    }
  }
  for (const z of zs) if (z.hp > 0 && !z.climbing && !ZT[z.k].fly && !z.air && z.mlat == null) z.z = surfZ(z.x, z.y, z.L);
  W.zs = zs.filter(z => z.hp > 0);
}

// (round 34d) the tougher zombies' extra moves (host): a short telegraphed pounce, bursts of speed, a lobbed glob / a shriek from range.
// Returns true while a pounce is in progress (it moves the zombie itself).
function zSkill(z, Z, dt) {
  if (z.sleep || z.climbing || z.hidden) return false;
  const dk = dt * (1 + BAL.gear.sk * gearG()); /* (round 58) armour pressure: skills come round faster */ z.lgCD = (z.lgCD == null ? 1 + rand() * 2 : z.lgCD) - dk; z.spCD = (z.spCD == null ? rand() * 3 : z.spCD) - dk; z.rgCD = (z.rgCD == null ? 2 + rand() * 2 : z.rgCD) - dk; if (z.spr > 0) z.spr -= dt;
  const P = z.lg;
  if (P) { // pounce: a 0.3 s crouch, then a low leap toward where you were
    P.t += dt;
    if (P.t < 0.3) { z.atk = 0.3; return true; }
    const f = Math.min(1, (P.t - 0.3) / 0.35), ox = z.x, oy = z.y; moveEnt(z, (P.x1 - P.x0) * dt / 0.35, (P.y1 - P.y0) * dt / 0.35, 'z', false); z.z = surfZ(z.x, z.y, z.L) + Math.sin(f * Math.PI) * 0.55; void ox; void oy;
    if (!P.hit) for (const p of W.p) { if (p.gone || p.dead || Math.abs(p.z - z.z) > 1.2) continue; if (Math.hypot(p.x - z.x, p.y - z.y) < p.r + z.r + 0.35) { P.hit = 1; hurtPlayer(p, stgLg(z, Z).dmg * W.D.dmg, z); knock(p, Math.cos(z.face) * 3, Math.sin(z.face) * 3); stgLunge(z, p); /* (round 80) */ break; } }
    if (f >= 1) { z.lg = null; z.z = surfZ(z.x, z.y, z.L); z.lgCD = stgLg(z, Z).cd * (0.8 + rand() * 0.4); }
    return true;
  }
  if (z.stun > 0 || z.conf > 0 || !zSeen(z) || W.phase === 'day') return false; // (round 36) pounce / sprint / ranged only once it is in your sight; (36b) and not by day
  let tgt = null, td = 1e9; for (const p of W.p) { if (p.gone || p.dead || p.down || inAirZ(p) != null) continue; const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < td && Math.abs(p.z - z.z) < 1.5) { td = d; tgt = p; } }
  if (!tgt) return false;
  if (Z.lunge && z.lgCD <= 0 && td > 1.4 && td < stgLg(z, Z).r && los(z.x, z.y, z.z + 0.6, tgt.x, tgt.y, tgt.z + 0.6)) {
    const a = Math.atan2(tgt.y - z.y, tgt.x - z.x), D = Math.min(td + 0.4, stgLg(z, Z).r); z.face = a;
    z.lg = { t: 0, x0: z.x, y0: z.y, x1: z.x + Math.cos(a) * D, y1: z.y + Math.sin(a) * D, hit: 0 }; emit({ k: 'sfx', n: 'jump', x: z.x, y: z.y }); return true;
  }
  if (Z.sprint && z.spCD <= 0 && td > 4 && td < 11) { z.spr = Z.sprint.t; z.spCD = Z.sprint.cd * (0.8 + rand() * 0.4) * (z.k === 'runner' && z.ev ? STG.runner.spCd : 1); /* (round 80) */ }
  if (Z.lob && z.rgCD <= 0 && td > 2.5 && td < Z.lob.r && los(z.x, z.y, z.z + 1, tgt.x, tgt.y, tgt.z + 0.6)) { // a glob of bile in an arc (the acid projectile: burns where it lands)
    z.rgCD = Z.lob.cd * (0.8 + rand() * 0.4) * (z.k === 'bloater' && z.ev ? STG.bloater.lobCd : 1); const sx = z.x, sy = z.y, sz = z.z + 1.1, T = 0.7 + td / 12; z.face = Math.atan2(tgt.y - sy, tgt.x - sx);
    W.proj.push(Object.assign({ k: 'acid', x: sx, y: sy, z: sz, vx: (tgt.x - sx) / T, vy: (tgt.y - sy) / T, vz: (tgt.z + 0.4 - sz) / T + 5 * T }, z.ev ? { pk: 2, pr: STG.bloater.pool.r, pt: STG.bloater.pool.t } : {})); /* (round 80) a staged bloater's glob leaves a small acid pool */ emit({ k: 'sfx', n: 'spit', x: sx, y: sy });
  }
  if (Z.sonic && (z.ev || 0) < 3 && z.rgCD <= 0 && td < Z.sonic.r && los(z.x, z.y, z.z + 1, tgt.x, tgt.y, tgt.z + 0.8)) { // a shriek: everyone close in front is hurt a little and pushed back
    z.rgCD = Z.sonic.cd * (0.8 + rand() * 0.4); z.scr = 0.6; z.face = Math.atan2(tgt.y - z.y, tgt.x - z.x);
    for (const p of W.p) { if (p.gone || p.dead || p.down) continue; const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d < Z.sonic.r && Math.cos(angDiff(Math.atan2(dy, dx), z.face)) > 0.5) { hurtPlayer(p, Z.sonic.dmg * W.D.dmg, z); knock(p, dx / (d || 1) * 4, dy / (d || 1) * 4); } }
    emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) });
  }
  return false;
}

// (round 34d) can a zombie walk straight from where it is to (x, y) on its floor? (every cell on the way open to it, no corner cutting through walls)
function zLineClear(z, x, y) {
  const stairy = (cx, cy) => B[W.blk[ci(cx, cy, z.L)]].stairs || z.L > 0 && B[W.blk[ci(cx, cy, z.L - 1)]].stairs; // (round 35) never straight across a stairwell: stepping over the top of the stairs takes it back down (it went up and down for ever)
  if (stairy(Math.floor(z.x), Math.floor(z.y))) return false;
  const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy), n = Math.ceil(d / 0.35); let pcx = Math.floor(z.x), pcy = Math.floor(z.y);
  for (let k = 1; k <= n; k++) { const cx = Math.floor(z.x + dx * k / n), cy = Math.floor(z.y + dy * k / n); if (cx === pcx && cy === pcy) continue; if (!inMap(cx, cy)) return false;
    if (!navNode(cx, cy, z.L) || solidFor(W.blk[ci(cx, cy, z.L)], 'z') || stairy(cx, cy)) return false;
    if (cx !== pcx && cy !== pcy && (solidFor(W.blk[ci(cx, pcy, z.L)], 'z') || solidFor(W.blk[ci(pcx, cy, z.L)], 'z') || !navNode(cx, pcy, z.L) || !navNode(pcx, cy, z.L) || stairy(cx, pcy) || stairy(pcx, cy))) return false; /* (round 35) nor past a hole / the stairwell on a diagonal */ pcx = cx; pcy = cy; }
  return true;
}
