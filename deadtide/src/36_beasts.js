/* ================= (round 35) flyers and 能力者 elites (host side AI) ================= */
// Flyers (尸鸦 / 尸蝠) ignore walls and paths: they cruise over the roofs toward the nearest survivor, circle overhead and take turns diving in.
// They can only get at you in the open (no roof over your cell) or in the air — a building is a shelter, a gyrocopter is not.
// Elites (能力者) walk like any zombie but carry one strong, telegraphed skill (eliteStep): blink behind you, raise more zombies, shield the pack, go invisible.

// someone the birds can reach: out under the sky, or flying
function zExposed(p) { if (!p || p.gone || p.dead) return false; if (inAirZ(p) != null) return true; return skyTop(p.x, p.y) <= p.L; }
// the height a bird dives at: the chest, a mech's cockpit, a pilot's seat
const flyAimZ = p => inAirZ(p) != null ? inAirZ(p) + 0.6 : inMech(p) ? p.z + 2.2 : p.z + (p.down ? 0.35 : 0.95);
const flyFloor = (x, y) => skyTop(x, y) * FH;

function flyerStep(z, Z, dt) {
  const F = Z.fly; z.st = 'walk'; z.kt = 0; z.atk = 0;
  z.dvCD = (z.dvCD == null ? 0.8 + rand() * F.cd : z.dvCD) - dt;
  if (z.fa == null) z.fa = rand() * Math.PI * 2;
  let tp = null, td = 1e9; // the nearest survivor (the ones under a roof count as further away: the birds prefer someone they can reach)
  for (const p of W.p) { if (p.gone || p.dead) continue; const d = Math.hypot(p.x - z.x, p.y - z.y) * (zExposed(p) ? 1 : 1.6); if (d < td) { td = d; tp = p; } }
  const cruise = () => Math.max(flyFloor(z.x, z.y), flyFloor(z.x + Math.cos(z.face) * 1.3, z.y + Math.sin(z.face) * 1.3)) + F.alt;
  let gx = z.x, gy = z.y, gz = z.z, spd = z.spd, vzMax = 3.5;
  const D = z.dv;
  if (z.latch) { // (round 36l) a bat hanging on you: it drains you until you hit it (the knife does) or it has had enough
    const L = z.latch, p = W.p[L.p]; L.t -= dt; L.tick = (L.tick || 0) - dt;
    if (!p || p.dead || p.down || L.t <= 0 || z.hp < L.hp || z.stun > 0 || inAirZ(p) != null || (p.ride && Math.hypot(p.vx || 0, p.vy || 0) > 5)) { z.latch = null; z.dvCD = F.cd; z.z += 0.6; z.kbx = (rand() - 0.5) * 6; z.kby = (rand() - 0.5) * 6; }
    else { z.x = p.x - Math.cos(p.aim) * 0.15; z.y = p.y - Math.sin(p.aim) * 0.15; z.z = flyAimZ(p) + 0.35; z.face = p.aim; z.kt = 2; z.atk = 0.3; if (L.tick <= 0) { L.tick = 0.5; hurtPlayer(p, 2 * W.D.dmg, z); z.hp = Math.min(z.max, z.hp + 2 * (z.ev ? STG.bat.drain : 1)); L.hp = z.hp; } return; } }
  if (F.bomb && z.bomb) { const Bm = z.bomb; Bm.t += dt; if (Bm.t >= 1.0) { const pts = stgVultBomb(z, Bm); /* (round 80b) acid / fire where it lands, three of them at III */ for (const [bx, by] of pts) { for (const p of W.p) { if (p.gone || p.dead || !zExposed(p)) continue; if (Math.hypot(p.x - bx, p.y - by) < 1.5 && Math.abs(flyAimZ(p) - 0.9 - Bm.z) < 2) hurtPlayer(p, Z.dmg * W.D.dmg, z); } emit({ k: 'vbomb', x: r2(bx), y: r2(by), z: r2(Bm.z) }); } z.bomb = null; } }
  if (z.stun > 0) { z.dv = null; spd = 0; gz = Math.max(flyFloor(z.x, z.y) + 0.5, z.z - 1.4); } // stunned: flutters down a little
  else if (z.conf > 0 || !tp) { z.dv = null; if (z.wa == null || rand() < dt * 0.8) z.wa = rand() * Math.PI * 2; gx = z.x + Math.cos(z.wa) * 3; gy = z.y + Math.sin(z.wa) * 3; gz = cruise(); }
  else if (D) {
    D.t += dt; const ex = zExposed(tp);
    if (D.ph === 0) { // (round 36) a hover and a cry, then it dives at the spot you were in when it cried (marked on the ground): step aside and it misses
      z.kt = 1; spd = 0; gz = z.z + 0.3; z.face += angDiff(z.face, Math.atan2(D.y - z.y, D.x - z.x)) * Math.min(1, dt * 10);
      if (D.t > 0.42) { D.ph = 1; D.t = 0; } // (round 36b) tell 0.55 → 0.42 s
    } else if (D.ph === 1) { // the dive: straight at the marked spot, no homing; whoever is there when it arrives gets pecked
      z.kt = 2; z.atk = 0.3; spd = z.spd * F.spd; vzMax = 9; gx = D.x; gy = D.y; gz = D.z;
      if (D.strafe) { gz = D.z; const ex = D.x2 - D.x0, ey = D.y2 - D.y0, el = Math.hypot(ex, ey) || 1; gx = D.x2; gy = D.y2; spd = z.spd * F.spd * 1.15; if (!D.dn && Math.abs(z.z - D.z) > 0.25) { spd *= 0.35; } else D.dn = 1; } // (round 36l) a strafing run: low along the marked line
      for (const p of W.p) { if (p.gone || p.dead || D.hit) continue; const az = flyAimZ(p); if (Math.hypot(p.x - z.x, p.y - z.y, az - z.z) < (p.r || 0.3) + z.r + (D.strafe ? 0.38 : 0.22) + (inMech(p) ? 0.7 : 0) && zExposed(p)) {
        D.hit = 1; hurtPlayer(p, Z.dmg * W.D.dmg, z); stgFly(z, p, 'peck'); /* (round 80b) */ if (F.drain) z.hp = Math.min(z.max, z.hp + F.drain * (z.ev ? STG.bat.drain : 1)); emit({ k: 'sfx', n: 'peck', x: z.x, y: z.y });
        if (z.k === 'bat' && !inMech(p) && !p.ride && rand() < 0.6) { z.latch = { p: p.i, t: 2.4, hp: z.hp }; z.dv = null; if (p.i === ME || !W.batTip) { W.batTip = 1; say('尸蝠扒在你身上吸血——用刀（右键 / 刀键）把它打下来'); } return; } } } // (round 36l) a bat may cling on
      if (D.hit && !D.strafe || (D.strafe ? Math.hypot(D.x2 - z.x, D.y2 - z.y) < 0.4 || D.t > 1.8 : Math.hypot(D.x - z.x, D.y - z.y, D.z - z.z) < 0.3 || D.t > 1.4)) { D.ph = 2; D.t = 0; D.a = z.face + (rand() - 0.5) * 1.4; } // carries on past and pulls up
    } else { // pull up and away, then back to circling
      spd = z.spd * 1.1; gx = z.x + Math.cos(D.a) * 3; gy = z.y + Math.sin(D.a) * 3; gz = cruise() + 0.6;
      if (D.t > 0.8) { z.dv = null; z.dvCD = F.cd * (0.75 + rand() * 0.5); z.fa = Math.atan2(z.y - tp.y, z.x - tp.x); }
    }
  } else { // circle over the target's head (over the roof when it is indoors)
    const R = F.orbit + (z.seed % 7) * 0.12, dir = z.seed % 2 ? 1 : -1, dist = Math.hypot(tp.x - z.x, tp.y - z.y);
    if (z.ev) stgFlyTick(z, Z, tp, dist); /* (round 80b) crow III calls two more */
    if (dist < R + 3) z.fa += dir * z.spd / R * dt * 0.8; else z.fa = Math.atan2(z.y - tp.y, z.x - tp.x);
    gx = tp.x + Math.cos(z.fa) * R; gy = tp.y + Math.sin(z.fa) * R;
    gz = Math.max(cruise(), flyFloor(tp.x, tp.y) + F.alt, inAirZ(tp) != null ? inAirZ(tp) + 0.4 : 0);
    if (z.dvCD <= 0 && zExposed(tp) && dist < F.dive && zSeen(z) && W.phase !== 'day' && los(z.x, z.y, z.z, tp.x, tp.y, flyAimZ(tp))) {
      let busy = 0; for (const o of W.zs) if (o !== z && o.fk && o.fk === z.fk && o.dv && o.hp > 0) busy++;
      if (F.bomb) { if (!z.bomb && dist < F.dive + 2) { const lx = clamp(tp.x + (tp.vx || 0) * 1.0, 1, MW - 1), ly = clamp(tp.y + (tp.vy || 0) * 1.0, 1, MH - 1), gz2 = flyAimZ(tp) - (inAirZ(tp) != null ? 0.6 : inMech(tp) ? 2.2 : 0.95); z.bomb = { t: 0, x: lx, y: ly, z: gz2 }; z.dvCD = F.cd * (0.8 + rand() * 0.4); emit({ k: 'ktell', s: 'disc', x: r2(lx), y: r2(ly), z: r2(gz2), r: 1.5, t: 1.0 }); if (z.ev >= 3) { const sp = Math.hypot(tp.vx || 0, tp.vy || 0), ux = sp > 0.8 ? -(tp.vy || 0) / sp : -(tp.y - z.y) / (dist || 1), uy = sp > 0.8 ? (tp.vx || 0) / sp : (tp.x - z.x) / (dist || 1); z.bomb.extra = [-1, 1].map(k => [clamp(lx + ux * k * STG.vult.gap, 1, MW - 1), clamp(ly + uy * k * STG.vult.gap, 1, MH - 1)]); for (const [ex, ey] of z.bomb.extra) emit({ k: 'ktell', s: 'disc', x: r2(ex), y: r2(ey), z: r2(gz2), r: 1.5, t: 1.0 }); } /* (round 80b) III: three across your path */ emit({ k: 'sfx', n: 'caw', x: z.x, y: z.y }); } else z.dvCD = 0.5; } // (round 36l) 尸鹫 drops an acid glob where you are heading
      else if (busy < 3 && z.k === 'crow' && rand() < (z.ev >= 2 ? STG.crow.strafe : STG.crow.strafe0)) { const az = flyAimZ(tp), a = Math.atan2(tp.y - z.y, tp.x - z.x), x2 = clamp(tp.x + Math.cos(a) * 4, 1, MW - 1), y2 = clamp(tp.y + Math.sin(a) * 4, 1, MH - 1); z.dv = { ph: 0, t: 0, strafe: 1, x: tp.x, y: tp.y, z: az, x0: z.x, y0: z.y, x2, y2 }; emit({ k: 'sfx', n: 'caw', x: z.x, y: z.y }); emit({ k: 'ktell', s: 'line', x: r2(z.x), y: r2(z.y), z: r2(az - 0.95), x2: r2(x2), y2: r2(y2), w: 1.0, t: 0.5 }); } // (round 36l) a crow strafing run along a marked line: step sideways
      else if (busy < 3) { const az = flyAimZ(tp), lead = 0.55, lx = clamp(tp.x + (tp.vx || 0) * lead, 1, MW - 1), ly = clamp(tp.y + (tp.vy || 0) * lead, 1, MH - 1); z.dv = { ph: 0, t: 0, x: lx, y: ly, z: az }; /* (round 36b) three at a time, aimed where you're heading: turn or stop to dodge */ emit({ k: 'sfx', n: z.k === 'bat' ? 'screech' : 'caw', x: z.x, y: z.y }); emit({ k: 'fdive', x: r2(lx), y: r2(ly), z: r2(az - (inAirZ(tp) != null ? 0.6 : inMech(tp) ? 2.2 : 0.95)) }); } // the flock takes turns, two at a time
      else z.dvCD = 0.4 + rand() * 0.6;
    }
  }
  // steer toward (gx, gy), ease the height toward gz (never into a roof or a wall: the floor is the top of whatever is under it)
  const dx = gx - z.x, dy = gy - z.y, d = Math.hypot(dx, dy);
  let mx = 0, my = 0; if (d > 0.05 && spd > 0) { const v = Math.min(spd, d / Math.max(dt, 1e-3)); mx = dx / d * v; my = dy / d * v; }
  for (const o of W.zs) { if (o === z || o.hp <= 0 || !ZT[o.k].fly) continue; const ex = z.x - o.x, ey = z.y - o.y, e = Math.hypot(ex, ey); if (e < 0.6 && e > 1e-3 && Math.abs(o.z - z.z) < 0.7) { mx += ex / e * 1.6; my += ey / e * 1.6; } }
  if (z.kt !== 1 && Math.hypot(mx, my) > 0.1) z.face += angDiff(z.face, Math.atan2(my, mx)) * Math.min(1, dt * 8);
  z.kbx = (z.kbx || 0) * Math.max(0, 1 - dt * 5); z.kby = (z.kby || 0) * Math.max(0, 1 - dt * 5);
  z.x = clamp(z.x + (mx + z.kbx) * dt, 1, MW - 1.01); z.y = clamp(z.y + (my + z.kby) * dt, 1, MH - 1.01);
  z.z += clamp((gz - z.z) * 3, -vzMax, vzMax) * dt; z.z = Math.max(z.z, flyFloor(z.x, z.y) + 0.25);
  z.L = clamp(Math.floor((z.z - 1.0) / FH), 0, ML - 1); z.moving = true;
}

// a spot for something next to (x, y) on floor L: open, walkable, in sight of (x, y)
function zSpotNear(x, y, L, rmin, rmax, tries) {
  for (let t = 0; t < (tries || 24); t++) {
    const a = rand() * Math.PI * 2, d = rmin + rand() * (rmax - rmin), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, cx = Math.floor(px), cy = Math.floor(py);
    if (!inMap(cx, cy) || !navNode(cx, cy, L) || solidFor(W.blk[ci(cx, cy, L)], 'z') || ttAt(cx, cy) === TT.water && L === 0) continue;
    if (!los(x, y, L * FH + 0.8, cx + 0.5, cy + 0.5, L * FH + 0.8)) continue;
    return { x: cx + 0.5, y: cy + 0.5, L };
  }
  return null;
}
const SHIELD_R = 3.2;
// (round 36) counters for people on foot: any blast close by shows a cloaked 隐身者 (and slows it), a 爆破弹 (blast grenade) shatters a 护盾者's bubble outright
function eliteCounter(x, y, R, blast) {
  for (const z of W.zs) { if (z.hp <= 0 || !ZT[z.k].elite) continue; const d = Math.hypot(z.x - x, z.y - y);
    if (z.ck && d < R + 3) { z.ck = 0; z.ckT = 5; z.limp = Math.max(z.limp || 0, 2); emit({ k: 'elx', a: 'reveal', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); }
    if (blast && z.k === 'warden' && z.sh > 0 && d < R + SHIELD_R) { z.sh = 0; z.shT = ZT.warden.elite.cd; z.stun = Math.max(z.stun || 0, 1.2); emit({ k: 'elx', a: 'break', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); } }
}
// (round 35) a 护盾者's bubble covers the zombies near it: hits from outside go into the bubble; you can shoot from inside it
function shieldFor(z, p) {
  for (const w of W.wardens || []) {
    if (w.hp <= 0 || !(w.sh > 0) || Math.abs(w.z - z.z) > 2 || Math.hypot(z.x - w.x, z.y - w.y) > SHIELD_R) continue;
    if (p && Math.hypot(p.x - w.x, p.y - w.y) < SHIELD_R && Math.abs(p.z - w.z) < 2) continue;
    return w;
  }
  return null;
}
// (round 36l) an opening (破绽): stunned and taking double damage for a moment — shared by kaiju and 能力者
function zExpose(z, t, w) { z.xpT = t; z.stun = Math.max(z.stun || 0, t * 0.9); z.es = null; emit({ k: 'kxp', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + ZT[z.k].h + 0.3), t: r2(t), w }); }
// (round 36l) every 能力者 move now has an answer that opens it up:
//  闪影者 — after it appears behind you there is a beat before the cut: hit it then (parry) or step away (it whiffs and stumbles);
//  唤尸者 — keeps its distance (chase it); enough damage while it calls breaks the call; its raised zombies fall when it dies;
//  护盾者 — shoot from inside its bubble, but it pulses people out (marked): hit it hard during the pulse tell to break bubble and all;
//  隐身者 — it leaves faint marks as it creeps near and flickers just before it strikes: face it (or hit it) and the ambush is turned back on it.
// returns true while a skill holds the zombie still (it does its own thing this frame)
function eliteStep(z, Z, dt) {
  const E = Z.elite; z.kt = 0; if (z.ev || z._amb2) stgEliteTick(z, Z, dt); /* (round 80b) */
  z.eCD = (z.eCD == null ? 2 + rand() * 3 : z.eCD) - dt; if (z.xpT > 0) z.xpT -= dt; // (round 36l) while open it is stunned, so no skill starts
  if (E.k === 'shield') { // the bubble: recharges after it breaks; people inside get pulsed out
    if (!(z.sh > 0)) { z.es = null; z.shT = (z.shT == null ? 0 : z.shT) - dt; if (z.shT <= 0) { z.sh = z.shMax = z.max * 0.6 * (z.ev ? STG.warden.sh : 1); emit({ k: 'elx', a: 'shield', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); } return false; }
    const S = z.es;
    if (S) { S.t += dt; z.kt = 1; z.moving = false;
      if ((S.dm || 0) >= 70 || z.stun > 0.3) { z.sh = 0; z.shT = E.cd; emit({ k: 'elx', a: 'break', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); zExpose(z, 2.2, 'break'); return false; } // hit it hard in the tell: bubble and all go
      if (S.t >= 0.9) { for (const p of W.p) { if (!standingP(p) || Math.abs(p.z - z.z) > 2) continue; const ex = p.x - z.x, ey = p.y - z.y, e = Math.hypot(ex, ey); if (e < SHIELD_R + 0.3) { hurtPlayer(p, 12 * W.D.dmg, z); knock(p, ex / (e || 1) * 11, ey / (e || 1) * 11); if (z.ev) stgElite(z, p, 'pulse'); } }
        emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + 2) }); z.es = null; z.eCD = 6 + rand() * 3; }
      return true; }
    if (z.eCD <= 0 && !(z.stun > 0) && W.phase !== 'day' && zSeen(z) && W.p.some(p => standingP(p) && Math.hypot(p.x - z.x, p.y - z.y) < SHIELD_R && Math.abs(p.z - z.z) < 2)) { z.es = { t: 0, ph: 0 }; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: SHIELD_R + 0.3, t: 0.9 }); emit({ k: 'sfx', n: 'shield', x: z.x, y: z.y }); return true; }
    return false;
  }
  if (E.k === 'cloak') {
    if (z.ckT > 0) z.ckT -= dt;
    let near = 1e9, tp = null; for (const p of W.p) { if (!standingP(p) || Math.abs(p.z - z.z) > 1.2) continue; const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < near) { near = d; tp = p; } }
    if ((z.burn > 0 || W.cz && W.cz.length && cloudAt(z.x, z.y, z.z) & 1) && z.ck) { /* (round 36) a slow field shows it too */ z.ck = 0; z.ckT = 2; emit({ k: 'elx', a: 'reveal', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); }
    if (z.ck && tp && near < 6 && (z.stepT = (z.stepT || 0) - dt) <= 0 && z.moving) { z.stepT = 0.55; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 0.32, t: 0.45 }); } // faint marks where it creeps
    const S = z.es;
    if (S && S.amb) { S.t += dt; z.moving = false; const p = W.p[S.p]; if (p) z.face = Math.atan2(p.y - z.y, p.x - z.x);
      if (S.t >= 0.4) { z.es = null; if (!p || !standingP(p)) return false; const toZ = Math.atan2(z.y - p.y, z.x - p.x), facing = Math.cos(angDiff(p.aim, toZ)) > 0.55;
        if ((S.dm || 0) > 0 || facing) { z.ck = 0; z.ckT = 5; emit({ k: 'elx', a: 'reveal', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); zExpose(z, 2.2, 'parry'); return false; } // seen coming: turned back on it
        z.ck = 0; z.ckT = z.ev >= 2 ? STG.shade.ck : 4; z.atk = 0.3; z.cd = Z.cd; hurtPlayer(p, 24 * W.D.dmg, z); knock(p, Math.cos(z.face) * 5, Math.sin(z.face) * 5); stgElite(z, p, 'amb');
        emit({ k: 'elx', a: 'ambush', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); return false; }
      return true; }
    if (z.ck && tp && near < 1.9 && z.stun <= 0 && los(z.x, z.y, z.z + 0.8, tp.x, tp.y, tp.z + 0.8)) { // the ambush: a 0.4 s flicker first (a red mark under it, a hiss), then a heavy blow
      z.es = { amb: 1, t: 0, p: tp.i }; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 0.9, t: 0.4 }); emit({ k: 'sfx', n: 'ambush', x: z.x, y: z.y }); return true;
    }
    if (!z.ck && !(z.ckT > 0) && !(z.burn > 0) && near > 4) { z.ck = 1; emit({ k: 'elx', a: 'cloak', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); }
    return false;
  }
  if (z.sleep || z.climbing) return false;
  const S = z.es;
  if (S && S.ph === 0 && (z.stun > 0.2 || (S.dm || 0) >= (E.k === 'call' ? 60 : 50))) { z.eCD = E.cd * 0.5; emit({ k: 'elx', a: 'stop', id: z.id }); zExpose(z, 2.0, 'break'); return false; } // (round 36l) a stun, or enough damage, breaks the wind-up and opens it up
  let tp = null, td = 1e9; for (const p of W.p) { if (!standingP(p) || inAirZ(p) != null) continue; const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < td && Math.abs(p.z - z.z) < 2.7) { td = d; tp = p; } }
  if (E.k === 'blink') {
    if (S) {
      S.t += dt; z.moving = false;
      if (S.ph === 0) { z.kt = 1; if (tp) z.face = Math.atan2(tp.y - z.y, tp.x - z.x); if (S.t >= 0.8) { /* (round 36) tell 0.6 → 0.8 s */ const ox = z.x, oy = z.y, oz = z.z; z.x = S.x; z.y = S.y; z.L = S.L; z.z = surfZ(z.x, z.y, z.L); S.ph = 1; S.t = 0; S.dm = 0; S.tp = tp ? tp.i : -1; S.px = tp ? tp.x : 0; S.py = tp ? tp.y : 0; if (tp) z.face = Math.atan2(tp.y - z.y, tp.x - z.x); emit({ k: 'sfx', n: 'clink', x: z.x, y: z.y }); emit({ k: 'elx', a: 'blink1', id: z.id, x: r2(ox), y: r2(oy), z: r2(oz), tx: r2(z.x), ty: r2(z.y), tz: r2(z.z) }); } return true; }
      z.kt = 2; z.atk = 0.3; if (tp) z.face += angDiff(z.face, Math.atan2(tp.y - z.y, tp.x - z.x)) * Math.min(1, dt * 6);
      if ((S.dm || 0) >= 40) { zExpose(z, 2.0, 'parry'); z.eCD = E.cd; return false; } // (round 36l) hit it in the beat after it appears: parried
      if (S.t >= 0.45) { // the slash (round 36l: 0.32 → 0.45 s to react)
        const q = W.p[S.tp]; if (q && Math.hypot(q.x - S.px, q.y - S.py) > 1.2 && !(Math.hypot(q.x - z.x, q.y - z.y) < 1.4)) { emit({ k: 'elx', a: 'slash', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), f: r2(z.face) }); zExpose(z, 1.6, 'whiff'); z.eCD = E.cd; return false; } // stepped away: it cuts air and stumbles
        for (const p of W.p) { if (!standingP(p) || Math.abs(p.z - z.z) > 1.1) continue; const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d < 1.8 && (d < 0.6 || Math.cos(angDiff(Math.atan2(dy, dx), z.face)) > 0.1)) { hurtPlayer(p, 20 * W.D.dmg, z); knock(p, dx / (d || 1) * 4, dy / (d || 1) * 4); stgElite(z, p, 'slash'); } }
        emit({ k: 'elx', a: 'slash', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), f: r2(z.face) }); z.es = null; z.eCD = E.cd * (0.8 + rand() * 0.4) * (z.ev >= 2 ? STG.blinker.cd : 1);
        if (z.ev >= 3) { if (!z._bl2) { z._bl2 = 1; z.eCD = 0.25; } else z._bl2 = 0; } /* (round 80b) III: straight away a second blink behind you */
      }
      return true;
    }
    if (tp && z.eCD <= 0 && z.stun <= 0 && !(z.conf > 0) && td > (z._bl2 ? 0.5 : 2.6) && td < 13 && zSeen(z) && W.phase !== 'day' && los(z.x, z.y, z.z + 1, tp.x, tp.y, tp.z + 1)) {
      const back = tp.aim + Math.PI; let to = null;
      for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const px = tp.x + Math.cos(back + da) * 1.35, py = tp.y + Math.sin(back + da) * 1.35, cx = Math.floor(px), cy = Math.floor(py);
        if (inMap(cx, cy) && navNode(cx, cy, tp.L) && !solidFor(W.blk[ci(cx, cy, tp.L)], 'z') && los(px, py, tp.z + 0.8, tp.x, tp.y, tp.z + 0.8)) { to = { x: px, y: py, L: tp.L }; break; } }
      if (to) { z.es = { ph: 0, t: 0, x: to.x, y: to.y, L: to.L }; z.kt = 1; emit({ k: 'elx', a: 'blink0', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), tx: r2(to.x), ty: r2(to.y), tz: r2(surfZ(to.x, to.y, to.L)) }); emit({ k: 'sfx', n: 'blink', x: z.x, y: z.y }); return true; }
      z.eCD = 1;
    }
    return false;
  }
  if (E.k === 'call') {
    if (S) {
      S.t += dt; z.kt = 1; z.moving = false; z.scr = 0.4; if (tp) z.face = Math.atan2(tp.y - z.y, tp.x - z.x);
      if (S.t >= 1.1) { // up they come
        const n = W.night || 1, pool = n < 5 ? ['crawler', 'walker', 'runner'] : ['crawler', 'runner', 'dog', 'climber'], cnt = 2 + (n >= 6 ? 1 : 0) + (rand() < 0.5 ? 1 : 0), pts = [];
        let awake = 0; for (const o of W.zs) if (!o.sleep && o.hp > 0) awake++;
        z.mins = (z.mins || []).filter(id => W.zs.some(o => o.id === id && o.hp > 0)); /* (round 36) at most 6 of its own up at once */
        for (let k = 0; k < cnt && awake < BAL.zCap() + 6 && z.mins.length < 6; k++) { const at = zSpotNear(z.x, z.y, z.L, 1, 2.6); if (!at) continue; const q = spawnZombie(pool[Math.floor(rand() * pool.length)], 0); q.x = at.x; q.y = at.y; q.L = at.L; q.z = surfZ(q.x, q.y, q.L); q.stun = 0.6; q.rage = 4; if (z.ev) { q.evB = z.ev >= 3 ? 2 : 1; zEvSet(q, q.evB); } /* (round 80b) I: stage I, III: stage II */ z.mins.push(q.id); pts.push([r2(q.x), r2(q.y), r2(q.z)]); awake++; }
        for (const o of W.zs) if (o !== z && o.hp > 0 && Math.hypot(o.x - z.x, o.y - z.y) < 5) o.rage = Math.max(o.rage || 0, 4);
        emit({ k: 'elx', a: 'call1', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), p: pts }); z.es = null; z.eCD = E.cd * (0.8 + rand() * 0.4);
      }
      return true;
    }
    if (tp && td < 4.5 && z.stun <= 0 && zSeen(z) && W.phase !== 'day') { stgCallerWall(z, tp); /* (round 80b) II */ const a = Math.atan2(z.y - tp.y, z.x - tp.x); moveEnt(z, Math.cos(a) * z.spd * 1.15 * dt, Math.sin(a) * z.spd * 1.15 * dt, 'z', false); z.z = surfZ(z.x, z.y, z.L); z.face = a; z.moving = true; return true; } // (round 36l) keeps its distance: you have to chase it down
    if (tp && z.eCD <= 0 && z.stun <= 0 && td < 14 && zSeen(z) && W.phase !== 'day') { z.es = { ph: 0, t: 0 }; z.kt = 1; emit({ k: 'elx', a: 'call0', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); return true; }
    return false;
  }
  return false;
}

/* ================= (round 41) flyers that fight from range: 尸翼弓手 (arrows), 腐液水母 (slowing goo), 石像鬼 (a diving slam) ================= */
// Each attack is telegraphed and has an answer: the archer's aim line locks before it looses (step off it / cover / a shield blocks it /
// any hit while it aims spoils the shot); the jelly's glob lands on a marked ring (leave it / a hit while it swells bursts it on itself);
// the gargoyle is stone (×0.3) while it circles, its dive lands on a marked ring, and after the slam it is stuck on the ground (×1.5).
// kt: 0 circling (gargoyle: stone), 1 aiming / swelling / rising, 2 loosing / diving, 3 stuck on the ground.
function flyMove(z, gx, gy, gz, spd, vzMax, dt, low) {
  const dx = gx - z.x, dy = gy - z.y, d = Math.hypot(dx, dy); let mx = 0, my = 0; if (d > 0.05 && spd > 0) { const v = Math.min(spd, d / Math.max(dt, 1e-3)); mx = dx / d * v; my = dy / d * v; }
  for (const o of W.zs) { if (o === z || o.hp <= 0 || !ZT[o.k].fly) continue; const ex = z.x - o.x, ey = z.y - o.y, e = Math.hypot(ex, ey); if (e < 0.7 && e > 1e-3 && Math.abs(o.z - z.z) < 0.8) { mx += ex / e * 1.6; my += ey / e * 1.6; } }
  if (z.kt !== 1 && Math.hypot(mx, my) > 0.1) z.face += angDiff(z.face, Math.atan2(my, mx)) * Math.min(1, dt * 8);
  z.kbx = (z.kbx || 0) * Math.max(0, 1 - dt * 5); z.kby = (z.kby || 0) * Math.max(0, 1 - dt * 5);
  z.x = clamp(z.x + (mx + z.kbx) * dt, 1, MW - 1.01); z.y = clamp(z.y + (my + z.kby) * dt, 1, MH - 1.01);
  z.z += clamp((gz - z.z) * (low ? 12 : 3), -vzMax, vzMax) * dt; z.z = Math.max(z.z, flyFloor(z.x, z.y) + (low ? 0 : 0.25));
  z.L = clamp(Math.floor((z.z - 1.0) / FH), 0, ML - 1); z.moving = true;
}
function flyer2Step(z, Z, dt) {
  const F = Z.fly; z.st = 'walk'; z.atk = 0;
  z.dvCD = (z.dvCD == null ? 1.5 + rand() * F.cd : z.dvCD) - dt; if (z.fa == null) z.fa = rand() * Math.PI * 2;
  let tp = null, td = 1e9; for (const p of W.p) { if (p.gone || p.dead) continue; const d = Math.hypot(p.x - z.x, p.y - z.y) * (zExposed(p) ? 1 : 1.6); if (d < td) { td = d; tp = p; } }
  const cruise = () => Math.max(flyFloor(z.x, z.y), flyFloor(z.x + Math.cos(z.face) * 1.3, z.y + Math.sin(z.face) * 1.3)) + F.alt;
  let gx = z.x, gy = z.y, gz = z.z, spd = z.spd, vzMax = 3.5, low = false; const A = z.at;
  if (z.gst > 0) { z.gst -= dt; z.kt = z.gst > 0 ? 3 : 0; spd = 0; gz = flyFloor(z.x, z.y); low = true; if (z.gst <= 0) { z.dvCD = F.cd * (0.8 + rand() * 0.4); } flyMove(z, gx, gy, gz, 0, 3, dt, z.gst > 0); return; } // stuck after the slam: punish it
  if (z.stun > 0) { z.at = null; z.kt = 0; spd = 0; gz = Math.max(flyFloor(z.x, z.y) + 0.6, z.z - 1.4); }
  else if (z.conf > 0 || !tp) { z.at = null; z.kt = 0; if (z.wa == null || rand() < dt * 0.8) z.wa = rand() * Math.PI * 2; gx = z.x + Math.cos(z.wa) * 3; gy = z.y + Math.sin(z.wa) * 3; gz = cruise(); }
  else if (A) {
    A.t += dt; const hit = z.hp < A.hp - 0.5; // any damage while it winds up spoils the attack
    if (A.k === 'bow') { z.kt = 1; spd = 0; gz = z.z; const P = W.p[A.p];
      if (hit) { z.at = null; z.kt = 0; z.stun = 0.7; z.dvCD = F.cd * 0.7; emit({ k: 'zflinch', i: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); }
      else { if (!A.lock && P && !P.dead) { A.x = P.x; A.y = P.y; A.z = flyAimZ(P) - 0.25; } z.face += angDiff(z.face, Math.atan2(A.y - z.y, A.x - z.x)) * Math.min(1, dt * 12);
        const ak = z.ev ? STG.archer.aim : 1; /* (round 80b) aims faster */ if (!A.lock && A.t >= BAL.bowLock * ak) { A.lock = 1; emit({ k: 'zbowl', i: z.id, x: r2(A.x), y: r2(A.y), z: r2(A.z) }); }
        if (A.t >= BAL.bowFire * ak) { const sx = z.x, sy = z.y, sz = z.z + 0.15; let dx = A.x - sx, dy = A.y - sy, dz = A.z - sz; const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
          for (const fa of z.ev >= 3 ? [0, -STG.archer.fan, STG.archer.fan] : [0]) { const c = Math.cos(fa), sn = Math.sin(fa), ex = dx * c - dy * sn, ey = dx * sn + dy * c; W.proj.push({ k: 'arrow', x: sx + ex * 0.4, y: sy + ey * 0.4, z: sz + dz * 0.4, vx: ex * BAL.arrowSpd, vy: ey * BAL.arrowSpd, vz: dz * BAL.arrowSpd, t: BAL.arrowRange / BAL.arrowSpd, dm: Z.dmg, fi: z.ev >= 2 ? 1 : 0, pin: !fa && z.ev >= 3 ? (z.tok ? 2 : 1) : 0 }); } /* (round 80b) II fire arrows, III three in a fan, the middle one pins (a token) or knocks back */ emit({ k: 'zloose', i: z.id, x: r2(sx), y: r2(sy), z: r2(sz) });
          z.at = null; z.kt = 2; z.dvCD = F.cd * (0.8 + rand() * 0.4); z.fa += (rand() < 0.5 ? 1 : -1) * (0.6 + rand() * 0.6); } } } // then it slides round to a new spot
    else if (A.k === 'goo') { z.kt = 1; spd = 0; gz = z.z;
      if (hit) { const g0 = flyFloor(z.x, z.y); gooPuddle(z.x, z.y, g0, z.ev); z.at = null; z.kt = 0; z.stun = 1.2; z.dvCD = F.cd; emit({ k: 'zgoox', i: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), gz: r2(g0) }); } // burst on itself
      else if (A.t >= BAL.gooWind) { const T = BAL.gooFly, sx = z.x, sy = z.y, sz = z.z - 0.3; W.proj.push({ k: 'goo', x: sx, y: sy, z: sz, vx: (A.x - sx) / T, vy: (A.y - sy) / T, vz: (A.gz + 0.1 - sz) / T + 5 * T, dm: Z.dmg, ev: z.ev || 0 }); emit({ k: 'sfx', n: 'spit', x: sx, y: sy });
        if (z.ev >= 3 && A.tp != null && W.p[A.tp]) { const P = W.p[A.tp], T2 = T + STG.jelly.t2, lx = clamp(P.x + (P.vx || 0) * STG.jelly.lead2, 1, MW - 1), ly = clamp(P.y + (P.vy || 0) * STG.jelly.lead2, 1, MH - 1), g2 = inAirZ(P) != null ? flyFloor(lx, ly) : P.z; W.proj.push({ k: 'goo', x: sx, y: sy, z: sz, vx: (lx - sx) / T2, vy: (ly - sy) / T2, vz: (g2 + 0.1 - sz) / T2 + 5 * T2, dm: Z.dmg, ev: z.ev }); emit({ k: 'zgoo', i: z.id, x: r2(lx), y: r2(ly), z: r2(g2), t: T2 }); } /* (round 80b) III: a second glob where you are heading */
        z.at = null; z.kt = 0; z.dvCD = F.cd * (0.8 + rand() * 0.4); } }
    else if (A.k === 'slam') {
      if (A.t < BAL.slamRise) { z.kt = 1; spd = 0; gz = A.z0 + 1.4; vzMax = 6; }
      else { z.kt = 2; const left = Math.max(0.05, BAL.slamHit - A.t), dd = Math.hypot(A.x - z.x, A.y - z.y); gx = A.x; gy = A.y; gz = A.gz; spd = dd / left + 1; vzMax = 40; low = true;
        if (A.t >= BAL.slamHit) { z.x = A.x; z.y = A.y; z.z = A.gz; z.at = null; z.gst = BAL.slamStuck; z.kt = 3; let n = 0;
          for (const p of W.p) { if (p.gone || p.dead || p.down) continue; const d = Math.hypot(p.x - z.x, p.y - z.y); if (d > BAL.slamR + (inMech(p) ? 0.5 : 0) || Math.abs(p.z - z.z) > 1.6) continue;
            hurtPlayer(p, Z.dmg * W.D.dmg, z); mechCC(p, 'stg', 0.6); const u = (p.x - z.x) / (d || 1), v = (p.y - z.y) / (d || 1); knock(p, u * BAL.slamKB, v * BAL.slamKB); if (z.ev) zOff(p, '石像鬼把你砸下了车！', z.ev >= 3 ? 2 : 1); n++; }
          emit({ k: 'zslamhit', i: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z), h: n }); noiseAt(z.x, z.y, 8, z.z);
          if (z.ev >= 2 && !A.sec) stgRing(z, STG.garg.ring); /* (round 80b) II: bone walls round where it lands */ if (z.ev >= 3 && !A.sec && tp && inAirZ(tp) == null && Math.hypot(tp.x - z.x, tp.y - z.y) < F.dive) { z.gst = 0; z.kt = 1; z.at = { k: 'slam', t: BAL.slamRise, hp: z.hp, x: tp.x, y: tp.y, gz: tp.z, z0: z.z, sec: 1 }; emit({ k: 'zslam', i: z.id, x: r2(tp.x), y: r2(tp.y), z: r2(tp.z), t: BAL.slamHit - BAL.slamRise }); return; } /* III: straight into a second slam (then it is stuck) */ flyMove(z, z.x, z.y, z.z, 0, 0, dt, true); return; } } }
  } else { // circle round the target; the archer stands off, the others stay closer
    const R = F.orbit + (z.seed % 7) * 0.12, dir = z.seed % 2 ? 1 : -1, dist = Math.hypot(tp.x - z.x, tp.y - z.y); z.kt = 0;
    if (dist < R + 3) z.fa += dir * z.spd / R * dt * 0.8; else z.fa = Math.atan2(z.y - tp.y, z.x - tp.x);
    gx = tp.x + Math.cos(z.fa) * R; gy = tp.y + Math.sin(z.fa) * R; gz = Math.max(cruise(), flyFloor(tp.x, tp.y) + F.alt, inAirZ(tp) != null ? inAirZ(tp) + 0.4 : 0);
    if (z.dvCD <= 0 && zExposed(tp) && dist < F.dive && zSeen(z) && W.phase !== 'day' && (F.goo || los(z.x, z.y, z.z, tp.x, tp.y, flyAimZ(tp)))) {
      if (F.bow) { z.at = { k: 'bow', t: 0, p: tp.i, hp: z.hp, x: tp.x, y: tp.y, z: flyAimZ(tp) - 0.25 }; emit({ k: 'zbow', i: z.id, p: tp.i, t: BAL.bowFire * (z.ev ? STG.archer.aim : 1) }); }
      else if (F.goo) { const lx = clamp(tp.x + (tp.vx || 0) * 1.1, 1, MW - 1), ly = clamp(tp.y + (tp.vy || 0) * 1.1, 1, MH - 1), g0 = inAirZ(tp) != null ? flyFloor(lx, ly) : tp.z; z.at = { k: 'goo', t: 0, hp: z.hp, x: lx, y: ly, gz: g0, tp: tp.i }; emit({ k: 'zgoo', i: z.id, x: r2(lx), y: r2(ly), z: r2(g0), t: BAL.gooWind + BAL.gooFly }); }
      else if (F.slam && inAirZ(tp) == null) { const lx = clamp(tp.x + (tp.vx || 0) * 0.3, 1, MW - 1), ly = clamp(tp.y + (tp.vy || 0) * 0.3, 1, MH - 1); z.at = { k: 'slam', t: 0, hp: z.hp, x: lx, y: ly, gz: tp.z, z0: z.z }; emit({ k: 'zslam', i: z.id, x: r2(lx), y: r2(ly), z: r2(tp.z), t: BAL.slamHit }); }
      else z.dvCD = 0.5;
    }
  }
  flyMove(z, gx, gy, gz, spd, vzMax, dt, low);
}
// a puddle of goo: slows whoever stands in it (on foot / on wheels ×gooSlow, a mech gets bogged down)
function gooPuddle(x, y, z, ev) { stgGoo(x, y, z, ev || 0); /* (round 80b) bigger / a cross of five */ emit({ k: 'goo', x: r2(x), y: r2(y), z: r2(z) }); } /* (round 80) one of the typed ground zones (37_stage) */
const inGoo = p => zoneMul(p) < 1;
function gooStep(dt) { zoneStep(dt); dotStep(dt); twStep(dt); stgTok(dt); } /* (round 80) zones, damage over time, short-lived walls, who may hold */
