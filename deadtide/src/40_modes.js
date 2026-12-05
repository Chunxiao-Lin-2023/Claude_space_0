/* ================= game modes: objectives on top of the day / night survival loop =================
   W.mode picks one of MODES; W.obj holds its state (plain JSON: saved, and sent to the guest when W.obv changes).
   Hooks (host side unless noted): init() right after the world is generated (host and guest, same rng => same layout),
   tick(dt), use(p, i, b) -> interaction target for an objective block, done(p, tgt), hit(i, dmg) (players hurting a nest),
   hud() -> { t, s, p } (guest too), marks() -> [{ x, y, n, c, a }] for the big map and the screen-edge arrow (guest too). */
const MODE_IDS = ['classic', 'escape', 'nests', 'towers', 'airdrop', 'boss'];
const MODES = {
  classic: { name: '经典守夜', icon: '🌙', map: 'town', desc: '撑过 15 夜等来救援。白天搜刮建造、做任务拿全队永久强化，夜里守住堡垒；每 5 夜一次血月。' },
  escape: { name: '修车逃离', icon: '🚚', map: 'town', desc: '营地边有辆坏卡车。6 个零件散在不同的楼里（修车厂、警局、超市…），每处都有丧尸守着。找齐装好，发动引擎后守在卡车边 2 分钟就能冲出去。' },
  nests: { name: '摧毁尸巢', icon: '☣', map: 'forest', desc: '野外有 5 个尸巢，会不停孵出丧尸，每个活着的尸巢都让夜里多来 5% 丧尸；放着不打会慢慢长回来。全部炸掉后母巢现身，打掉它就赢。' },
  towers: { name: '信号塔', icon: '📡', map: 'desert', desc: '启动 4 座信号塔：站在塔边守住校准（人越多越快，一座比一座久），丧尸会从四面围上来。全部完成后直升机 2 分钟后飞来营地，守到它降落。' },
  airdrop: { name: '抢空投', icon: '🪂', map: 'islands', desc: '军方不停往野外空投物资，落地会引来尸群。抢到空投拿好东西和信标，集齐 6 个信标后去撤离点守住 90 秒。' },
  boss: { name: '尸王狩猎', icon: '👑', map: 'snow', desc: '第 2–5 夜各来一只尸王：会飞扑的、会钻地的、会召唤小弟的、会喷毒的。四只全部击杀就赢。' },
};
const modeDef = () => MODES[(W && W.mode) || 'classic'] || MODES.classic;
const objChanged = () => { W.obv = (W.obv || 0) + 1; };

/* ---------- placement helpers (use the seeded rand so host and guest agree) ---------- */
const inLot = (x, y, pad = 0) => TOWN_HOUSES.some(([x0, y0, x1, y1]) => x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad);
function openCell(x, y, r = 1) { // dry, flat, empty ground with an empty ring around it
  if (!inMap(x, y)) return false; const g = gAt(x, y);
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (!inMap(xx, yy) || gAt(xx, yy) !== g || ttAt(xx, yy) === TT.water || W.blk[ci(xx, yy, g)] || W.slab[ci(xx, yy, g)]) return false; }
  return true;
}
// n sites far from the camp and from each other; pref(x, y) scores candidates (higher is better)
const FAR_MAX = 110;
function farSites(n, minCamp, minSep, pref) {
  const out = [];
  for (let pass = 0; pass < 3 && out.length < n; pass++) {
    const cand = [];
    for (let k = 0; k < 900; k++) { const x = 4 + Math.floor(rand() * (MW - 8)), y = 4 + Math.floor(rand() * (MH - 8)); if (radioDist(x, y) < minCamp * (1 - pass * 0.25) || radioDist(x, y) > FAR_MAX + pass * 30 || inLot(x, y, 3) || !openCell(x, y, 1)) continue; /* (round 64) not out at the far edge of the 480 maps */ cand.push([x, y, (pref ? pref(x, y) : 0) + rand()]); }
    cand.sort((a, b) => b[2] - a[2]);
    for (const [x, y] of cand) { if (out.length >= n) break; if (out.every(([a, b]) => Math.hypot(a - x, b - y) >= minSep * (1 - pass * 0.25))) out.push([x, y, gAt(x, y)]); }
  }
  return out;
}
// a free floor cell inside a building of one of the types (any building if none of that type)
function bldCell(types) {
  let hs = TOWN_HOUSES.filter(h => types.includes(h[5])); if (!hs.length) hs = TOWN_HOUSES.filter(h => h[5] !== 'barn'); if (!hs.length) return null;
  for (let k = 0; k < 600; k++) {
    const [x0, y0, x1, y1, st] = hs[Math.floor(rand() * hs.length)], x = x0 + 1 + Math.floor(rand() * (x1 - x0 - 1)), y = y0 + 1 + Math.floor(rand() * (y1 - y0 - 1)), L = Math.floor(rand() * Math.max(1, st));
    const i = ci(x, y, L); if (W.blk[i] || !support(x, y, L) || (L > 0 && !W.slab[i])) continue;
    if (DIRS.some(([dx, dy]) => W.blk[ci(x + dx, y + dy, L)] === 6)) continue;
    return [x, y, L];
  }
  return null;
}
function placeObj(x, y, L, id) { const i = ci(x, y, L); W.blk[i] = id; W.bhp[i] = B[id].hp || 1; return i; }
// a zombie of kind k on open ground ring rmin..rmax around (x, y); mz marks it as a mode zombie (doesn't hold back the dawn)
function zAround(k, x, y, rmin, rmax) {
  for (let t = 0; t < 30; t++) {
    const a = rand() * Math.PI * 2, d = rmin + rand() * (rmax - rmin), zx = Math.floor(x + Math.cos(a) * d), zy = Math.floor(y + Math.sin(a) * d);
    if (!inMap(zx, zy)) continue; const L = gAt(zx, zy); if (!standable(zx, zy, L, 'z') || ttAt(zx, zy) === TT.water || !(W.ff.rw[ci(zx, zy, L)] < Infinity || W.ff.pw[ci(zx, zy, L)] < Infinity || radioDist(zx, zy) > NAV_RR * 0.5)) continue; // not on a ledge it can't get down from (round 33: past the capped base field, trust open ground)
    const z = spawnZombie(k, 0); z.x = zx + 0.5; z.y = zy + 0.5; z.L = L; z.z = surfZ(z.x, z.y, L); z.mz = 1; return z;
  }
  return null;
}
const modeKind = n => { const r = rand(); return n >= 3 && r < 0.25 ? 'runner' : n >= 4 && r < 0.33 ? 'dog' : n >= 5 && r < 0.4 ? 'armored' : n >= 3 && r < 0.46 ? 'spitter' : n >= 2 && r < 0.5 ? 'bloater' : r < 0.6 ? 'crawler' : 'walker'; }; /* (round 89) spitters and bloaters join the mode crowds */
const alivePl = () => W.p.filter(p => !p.gone && !p.dead);
const nearPl = (x, y, r) => alivePl().some(p => Math.hypot(p.x - x, p.y - y) < r);
function modeSay(text, col, big) { say(text, col || '#ffd76a'); if (big) emit({ k: 'mbanner', t: text, c: col || '#ffd76a', all: big === 'all' ? 1 : 0 }); } /* (round 89) the banner splits it into a title and a line under it (bannerSplit) */ /* (round 89) 'all': a versus message for both screens; anything else is the survivors' news (the 尸王's screen skips the big banner) */
function giveAmmo(mul) { for (const p of activeP()) WPN.forEach((w, k) => { if (p.owned[k] && !w.inf) p.ammo[k] += Math.round(w.mag * mul); }); }
const fmtT = s => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');
/* (round 89) helpers for the objective texts: how far a spot is from me, which way it lies from the camp, how many are playing */
const meP = () => W.p[ME] || W.p[0];
const distMe = (x, y) => { const m = meP(); return m ? Math.round(Math.hypot(x - m.x, y - m.y)) : 0; };
const dirTxt = (x, y) => { const a = Math.atan2(y - W.radio.y, x - W.radio.x), k = (Math.round(a / (Math.PI / 4)) + 8) % 8; return ['东', '东南', '南', '西南', '西', '西北', '北', '东北'][k]; };
const nPl = () => Math.max(1, alivePl().length);
/* (round 89) mode spawns follow the difficulty, and stop piling up past the zombie cap */
const dN = c => Math.max(1, Math.round(c * ((W.D && W.D.n) || 1)));
const modeRoom = () => W.zs.length < BAL.zCap() * 1.2;

/* ---------- 修车逃离 ---------- */
const PARTS = [['发动机', ['garage', 'ware']], ['轮胎', ['garage', 'ware', 'shop']], ['电瓶', ['shop', 'police', 'garage']], ['汽油', ['ware', 'garage', 'shop']], ['火花塞', ['garage', 'shop', 'clinic']], ['车钥匙', ['police', 'apt', 'villa', 'clinic']]];
Object.assign(MODES.escape, {
  init() {
    const tx = W.radio.x + 10, ty = W.radio.y + 1;
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 2; x++) if (inMap(x, y)) W.blk[ci(x, y, gAt(x, y))] = 0;
    const tci = placeObj(tx, ty, gAt(tx, ty), 47); W.bdir[tci] = 0;
    const cs = [], parts = PARTS.map(([n, types], k) => { let c = null; for (let t = 0; t < 10; t++) { const c2 = bldCell(types); if (!c2) break; c = c2; if (radioDist(c2[0], c2[1]) >= 18 && cs.every(o => Math.hypot(o[0] - c2[0], o[1] - c2[1]) >= 14)) break; } /* (round 89) spread out: not next to the camp, not two in one building */
      c = c || [W.radio.x + 20 + k * 3, W.radio.y + 20, 0]; cs.push(c); const i = placeObj(c[0], c[1], c[2], 43); return { n, x: c[0], y: c[1], L: c[2], ci: i, got: 0, ox: Math.round((rand() - 0.5) * 12), oy: Math.round((rand() - 0.5) * 12) }; });
    W.obj = { truck: { x: tx, y: ty, ci: tci }, parts, inst: 0, phase: 'collect', t: 0, spT: 0 };
  },
  use(p, i, b) {
    const O = W.obj; if (O.phase === 'done') return null;
    if (b === 43) { const q = O.parts.find(q => q.ci === i && !q.got); return q ? { k: 'obj', i, t: 1.5, name: '拾取 ' + q.n } : null; }
    if (b === 47 && O.stall) return { k: 'obj', i, t: 1.5, name: '重新打火' }; /* (round 89) */
    if (b === 47) { const got = O.parts.filter(q => q.got).length; if (got > O.inst) return { k: 'obj', i, t: 2, name: '安装零件（' + (got - O.inst) + ' 个）' }; if (O.inst === PARTS.length && O.phase === 'collect') return { k: 'obj', i, t: 1.5, name: '发动引擎' }; }
    return null;
  },
  done(p, tgt) {
    const O = W.obj, b = W.blk[tgt.i];
    if (b === 47 && O.stall) { O.stall = 0; modeSay('引擎重新响了！', '#8fe39a'); emit({ k: 'sfx', n: 'cannon', x: p.x, y: p.y }); objChanged(); return; }
    if (b === 43) { const q = O.parts.find(q => q.ci === tgt.i); if (!q || q.got) return; q.got = 1; if (modeRoom()) { const sd = Math.floor(rand() * 4); for (let k = 0; k < dN(3 + Math.min(4, W.night)); k++) { const z = spawnZombie(modeKind(W.night + 1), sd); z.mz = 1; } say('翻找零件的动静引来了一小群丧尸', '#ff9a6a'); } /* (round 89) */ setCell(tgt.i, 0, W.slab[tgt.i], null, 'loot'); W.res.parts += 2; /* (round 89) a part also pays a little */ const n = O.parts.filter(q => q.got).length; emit({ k: 'loot', p: p.i, x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1.2, text: q.n + ' ' + n + '/' + PARTS.length }); modeSay((W.p.length > 1 ? p.name + ' ' : '') + '找到了' + q.n + '（' + n + '/' + PARTS.length + '，+2 零件）——' + (n === PARTS.length ? '零件齐了，回营地装车' : '带回营地装到卡车上'), '#ffd76a', n === PARTS.length); sfx('craft'); }
    else if (b === 47) {
      const got = O.parts.filter(q => q.got).length;
      if (got > O.inst) { O.inst = got; if (O.inst === PARTS.length) { giveAmmo(1); for (const pl of activeP()) pl.meds++; } /* (round 89) all in: ammo and a med each before the stand */ modeSay(O.inst === PARTS.length ? '零件装齐了！准备好就发动引擎（引擎响了尸群会围过来）' : '装好了 ' + O.inst + '/' + PARTS.length + ' 个零件', '#8fe39a'); }
      else if (O.inst === PARTS.length && O.phase === 'collect') { O.phase = 'start'; O.t = 120; modeSay('引擎启动中！守住卡车 2 分钟', '#ff8a6a', true); emit({ k: 'sfx', n: 'cannon', x: O.truck.x, y: O.truck.y }); emit({ k: 'slam', x: O.truck.x + 0.5, y: O.truck.y + 0.5, z: gAt(O.truck.x, O.truck.y) * FH, r: 1 }); } /* (round 89) it roars into life */
    }
    objChanged();
  },
  tick(dt) {
    const O = W.obj;
    if (O.phase === 'collect') { for (const q of O.parts) { if (!q.got && !q.seen && nearPl(q.x + 0.5, q.y + 0.5, 16)) { q.seen = 1; objChanged(); } /* (round 89) close by, the part's exact spot shows */
        if (!q.got && !q.gd && nearPl(q.x + 0.5, q.y + 0.5, 30)) { q.gd = 1; const n = dN(2 + Math.floor(O.parts.indexOf(q) / 2) + Math.min(3, W.night)); for (let k = 0; k < n; k++) zAround(modeKind(W.night + 1), q.x, q.y, 3, 7); } } /* (round 89) every part has a few zombies about it (they turn up as you get near) */
      return; }
    if (O.phase !== 'start') return;
    const on = nearPl(O.truck.x + 0.5, O.truck.y + 0.5, 14), t0 = O.t; /* (round 89) nobody at the truck: the engine turns over slowly, and somebody has to be there to drive off */
    if ((on ? 0 : 1) !== (O.away || 0)) { O.away = on ? 0 : 1; objChanged(); if (!on && O.t > 0) modeSay('卡车边没人了——引擎转得很慢，回去守着', '#ff9a6a'); }
    if (!O.stall) O.t = Math.max(0, O.t - dt * (on ? 1 : 0.35)); O.spT -= dt;
    for (const s of [80, 40]) if (t0 > s && O.t <= s && !O.stall && rand() < 0.5) { O.stall = 1; objChanged(); modeSay('引擎熄火了！到卡车边按「交互」重新打火', '#ff6a5a', true); emit({ k: 'sfx', n: 'clank', x: O.truck.x, y: O.truck.y }); emit({ k: 'boom', x: O.truck.x + 0.5, y: O.truck.y + 0.5, z: gAt(O.truck.x, O.truck.y) * FH + 0.8, s: 0 }); } /* (round 89) it may stall twice (checked after the count moved): somebody has to restart it */
    if ((O.rpT = (O.rpT == null ? 30 : O.rpT) - dt) <= 0) { O.rpT = 30; if (modeRoom()) { const sd = Math.floor(rand() * 4); for (let k = 0; k < dN(3 + nPl()); k++) { const z = spawnZombie('runner', sd); z.mz = 1; } modeSay('一群跑尸从' + ['东', '南', '西', '北'][sd] + '边冲过来了！', '#ff9a6a'); } } /* (round 89) a runner pack every 30 s */
    for (const p of alivePl()) if (!p.down && Math.hypot(p.x - O.truck.x - 0.5, p.y - O.truck.y - 0.5) < 2.5) p.hp = Math.min(p.maxHp, p.hp + 1.5 * dt); /* (round 89) the truck's first-aid kit: 1.5 hp/s right by it */
    if (O.spT <= 0) { O.spT = O.t < 40 ? 1.6 : 2.2; const n = Math.max(2, W.night), br = 0.05 + 0.1 * (1 - O.t / 120); if (modeRoom()) for (let k = 0; k < dN(1 + nPl()); k++) { const z = spawnZombie(rand() < br ? 'brute' : modeKind(n), Math.floor(rand() * 4)); z.mz = 1; } } /* (round 89) the last 40 s come harder, more brutes as it goes */
    for (const s of [60, 30, 10]) if (t0 > s && O.t <= s) modeSay('引擎还要 ' + s + ' 秒！', s === 10 ? '#8fe39a' : '#ffd76a', s <= 30);
    if (Math.floor(O.t) !== Math.floor(t0)) { objChanged(); if (O.t <= 10 && O.t > 0) emit({ k: 'sfx', n: 'click' }); } /* (round 89) the last 10 s tick */
    if (!O.stall && (O.exT = (O.exT || 0) - dt) <= 0) { O.exT = 0.6; emit({ k: 'dig', x: O.truck.x + 1.6, y: O.truck.y + 0.5, z: gAt(O.truck.x, O.truck.y) * FH + 0.3 }); } /* exhaust */
    if (O.t <= 0 && on) { O.phase = 'done'; objChanged(); endGame('win', '卡车发动了！你们冲出了尸潮'); }
  },
  hud() {
    const O = W.obj, got = O.parts.filter(q => q.got).length;
    if (O.phase === 'start' && O.stall) return { t: '引擎熄火！' + fmtT(O.t), s: '到卡车边按「交互」重新打火', p: 1 - O.t / 120, warn: 1 };
    if (O.phase === 'start') return { t: O.t > 0 ? '引擎启动中 ' + fmtT(O.t) : '卡车发动了！', s: O.t <= 0 ? '回到卡车边上车就走' : O.away ? '卡车边没人：引擎转得慢（回到卡车 14 格内）' : '守住卡车，别让尸群把你们拖住（车边能回血）', p: 1 - O.t / 120, warn: O.away || O.t <= 0 ? 1 : 0 };
    const next = O.parts.filter(q => !q.got).sort((a, b) => distMe(a.x, a.y) - distMe(b.x, b.y))[0]; /* (round 89) the closest part, and how far */
    return { t: '零件 ' + got + '/' + PARTS.length + ' · 已装 ' + O.inst, s: next ? '最近的「' + next.n + '」约 ' + distMe(next.x + next.ox * (next.seen ? 0 : 1), next.y + next.oy * (next.seen ? 0 : 1)) + ' 米' + (next.seen ? '（就在附近的楼里）' : '（大地图上的问号附近）') : O.inst < PARTS.length ? '回营地把零件装到卡车上' : '到卡车旁「发动引擎」', p: (got + O.inst) / (PARTS.length * 2) };
  },
  marks() {
    const O = W.obj, can = O.parts.filter(q => q.got).length - O.inst, m = [{ x: O.truck.x + 0.5, y: O.truck.y + 0.5, n: can > 0 ? '卡车（可装 ' + can + ' 个）' : '卡车', c: '#8fe39a', a: can > 0 || O.phase !== 'collect' || O.inst === PARTS.length }];
    for (const q of O.parts) if (!q.got) m.push(q.seen ? { x: q.x + 0.5, y: q.y + 0.5, n: q.n, c: '#ffd76a', a: 1 } : { x: q.x + 0.5 + q.ox, y: q.y + 0.5 + q.oy, n: q.n + '?', c: '#ffd76a', a: 1, r: 9 });
    return m;
  },
});

/* ---------- 摧毁尸巢 ---------- */
Object.assign(MODES.nests, {
  init() {
    const hp = 1500 * (1 + 0.35 * (W.p.length - 1)) * (W.D.hp || 1);
    const vk = ['spit', 'run', 'tank', 'bloat', '']; for (let k = vk.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [vk[k], vk[j]] = [vk[j], vk[k]]; } /* (round 89) four of the five nests hatch a kind of their own */
    const nests = farSites(5, 28, 26).map(([x, y, L], k) => { const i = placeObj(x, y, L, 44); W.bhp[i] = hp; return { x, y, L, ci: i, alive: 1, cd: 2, hp, max: hp, v: vk[k] || '' }; });
    W.obj = { nests, mother: null, phase: 'nests' };
  },
  hit(i, dmg) { if (W.blk[i] !== 44) return; const q = (W.obj.mother && W.obj.mother.ci === i) ? W.obj.mother : W.obj.nests.find(q => q.ci === i); if (q && q.big && nestShield(q)) dmg *= 0.5; /* (round 89) its brutes shield it */ W.bhp[i] -= dmg; W.dirty.add(i); if (q) { q.hp = Math.max(0, W.bhp[i]); q.hitT = Math.round(W.t); const st = Math.ceil(q.hp / q.max * 20); if (st !== q.st5) { q.st5 = st; objChanged(); } /* (round 89) the health bar moves every 5%, not at random */ } if (W.bhp[i] <= 0) setCell(i, 0, W.slab[i], null, 'brk'); },
  tick(dt) {
    const O = W.obj, night = W.phase === 'night';
    const all = O.mother ? [O.mother] : O.nests;
    for (const q of all) {
      if (!q.alive) continue;
      if (W.blk[q.ci] !== 44) { // destroyed
        emit({ k: 'slam', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH, r: 2 }); emit({ k: 'sfx', n: 'smash', x: q.x, y: q.y }); /* (round 89) */
        const pr = 8 + 2 * (O.nests.filter(q => !q.alive).length + 1); q.alive = 0; W.res.parts += pr; giveAmmo(1); for (const pl of activeP()) { pl.meds++; pl.nades++; } objChanged(); /* (round 89) a grenade back too */
        if (!q.big && !W.blk[q.ci]) { placeObj(q.x, q.y, q.L, 36); emit({ k: 'cell', i: q.ci, b: 36, s: W.slab[q.ci], d: 0, c: 'spawn' }); } /* (round 89) what it hoarded: a military crate to search */ /* (round 89) later nests pay more, and a med each */ emit({ k: 'boom', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 0.4, s: q.big ? 2 : 1 }); /* (round 89) it goes up with a bang */
        if (q === O.mother) { O.phase = 'done'; endGame('win', '母巢被摧毁了，尸潮退去'); return; }
        const left = O.nests.filter(q => q.alive).length;
        if (left) modeSay('摧毁了一个尸巢！还剩 ' + left + ' 个（+' + pr + ' 零件、弹药、医疗包）', '#8fe39a', left === 1);
        if (!left) { const s = farSites(1, 40, 0, (x, y) => radioDist(x, y) / 40)[0]; if (s) { const hp = 3600 * (1 + 0.35 * (W.p.length - 1)) * (W.D.hp || 1), i = placeObj(s[0], s[1], s[2], 44); /* (round 89) 4200 → 3600: it calls brutes instead */ W.bhp[i] = hp; emit({ k: 'cell', i, b: 44, s: W.slab[i], d: 0, c: 'spawn' }); O.mother = { x: s[0], y: s[1], L: s[2], ci: i, alive: 1, cd: 1, hp, max: hp, big: 1 }; O.phase = 'mother'; const g = zAround('boss', s[0], s[1], 2, 4); if (g) g.mz = 1;
          for (let k = 0; k < 2 + Math.min(4, W.night); k++) { const m = zAround(k % 2 ? 'armored' : 'runner', s[0], s[1], 3, 6); if (m) m.nest = i; } /* (round 89) the mother has a guard */
          emit({ k: 'scream', x: s[0] + 0.5, y: s[1] + 0.5, z: s[2] * FH + 1 }); emit({ k: 'sfx', n: 'scream' }); /* (round 89) */
          modeSay('所有尸巢都毁了——母巢出现在营地' + dirTxt(s[0], s[1]) + '边，约 ' + Math.round(radioDist(s[0], s[1])) + ' 米！', '#8fe39a', true); } }
        continue;
      }
      q.cd -= dt;
      const near = nearPl(q.x, q.y, 26);
      if (q.hp < q.max && W.t - (q.hitT || 0) > 25 && !near) { q.hp = Math.min(q.max, q.hp + q.max * 0.004 * dt); W.bhp[q.ci] = q.hp; const st = Math.ceil(q.hp / q.max * 20); if (st !== q.st5) { q.st5 = st; W.dirty.add(q.ci); objChanged(); } } /* (round 89) left alone for 25 s, a nest grows back (0.4% a second) */
      if (nearPl(q.x + 0.5, q.y + 0.5, q.big ? 5 : 4)) { if (!q.pu && (q.puT = (q.puT == null ? 6 : q.puT) - dt) <= 0) { q.pu = r2(W.t + 1); emit({ k: 'ktell', s: 'disc', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH, r: q.big ? 4 : 3, t: 1 }); } } /* (round 89) stand at it too long and it pulses: 1 s warning, then a shove */
      if (q.pu && W.t >= q.pu) { q.pu = 0; q.puT = 30; emit({ k: 'sfx', n: 'mdash', x: q.x, y: q.y }); const R = q.big ? 4 : 3; for (const p of alivePl()) { const ex = p.x - q.x - 0.5, ey = p.y - q.y - 0.5, e = Math.hypot(ex, ey); if (e < R && !p.down) { hurtPlayer(p, 10 * W.D.dmg); knock(p, ex / (e || 1) * 9, ey / (e || 1) * 9); } } emit({ k: 'slam', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH, r: 2 }); }
      if (q.big && near && (q.bT = (q.bT == null ? 12 : q.bT) - dt) <= 0) { q.bT = 25; const g = zAround('brute', q.x, q.y, 2, 4); if (g) { g.nest = q.ci; modeSay('母巢吐出了一只巨尸！', '#ff6a5a'); emit({ k: 'scream', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1 }); } } /* (round 89) */
      if (q.cd <= 0 && (near || night)) {
        q.cd = (night ? 5 : 6) * (q.big ? 0.6 : 1);
        const mine = W.zs.filter(z => z.nest === q.ci).length;
        if (mine < (q.big ? 14 : night && !near ? 5 : 6 + Math.min(4, W.night)) && modeRoom()) /* (round 89) by night a far nest adds at most 5 (the +5% does the rest); a nest you're at grows meaner each night; a nest of a kind hatches it half the time */ for (let k = 0; k < (q.big ? 3 : rand() < 0.5 ? 2 : 1); k++) { const z = zAround(q.v && rand() < 0.5 ? NEST_K[q.v] : modeKind(W.night + 1), q.x, q.y, 1.5, 3.5); if (z) { z.nest = q.ci; if (night && !near && W.nightT < BAL.nightMin(W.night)) z.mz = 0; } } // (nest zombies stop holding back the dawn once the night has run its length)
      }
    }
  },
  hud() {
    const O = W.obj;
    if (O.mother) return { t: '母巢 ' + Math.ceil(O.mother.hp / O.mother.max * 100) + '%' + (nestShield(O.mother) ? ' · 护盾' : ''), s: nestShield(O.mother) ? '母巢身边有巨尸时只受一半伤害——先杀巨尸' : '母巢在 ' + distMe(O.mother.x, O.mother.y) + ' 米外，把它打掉', p: 1 - O.mother.hp / O.mother.max };
    const al = O.nests.filter(q => q.alive), left = al.length, nq = al.sort((a, b) => distMe(a.x, a.y) - distMe(b.x, b.y))[0]; /* (round 89) the closest one (the night penalty is in the mode's description: the line overflowed) */
    return { t: '尸巢 剩余 ' + left + '/5' + (W.phase === 'night' ? ' · 夜里多来 ' + left * 5 + '%' : ''), s: nq ? '最近的' + (NEST_N[nq.v] || '尸巢') + ' ' + distMe(nq.x, nq.y) + ' 米' + (nq.hp < nq.max ? '，还剩 ' + Math.ceil(nq.hp / nq.max * 100) + '%' + (W.t - (nq.hitT || 0) > 25 ? '（在长回来）' : '') : '') : '', p: (5 - left) / 5 };
  },
  marks() { const O = W.obj; return (O.mother ? [O.mother] : O.nests).filter(q => q.alive).map(q => ({ x: q.x + 0.5, y: q.y + 0.5, n: (q.big ? (nestShield(q) ? '母巢·护盾' : '母巢') : NEST_N[q.v] || '尸巢') + (q.hp < q.max ? ' ' + Math.ceil(q.hp / q.max * 100) + '%' : ''), c: '#ff5a6a', a: 1, hp: q.hp / q.max })); },
});

const NEST_K = { spit: 'spitter', run: 'runner', tank: 'armored', bloat: 'bloater' }, NEST_N = { spit: '酸液巢', run: '疾跑巢', tank: '铁甲巢', bloat: '爆尸巢' }; /* (round 89) */
const nestShield = q => W.zs.some(z => z.nest === q.ci && z.k === 'brute' && z.hp > 0);
/* ---------- 信号塔 ---------- */
const TOWER_R = 9, TOWER_T = 75, TOWER_T0 = 60, TOWER_TS = 10, EVAC_HELI = 120; /* (round 89) calibration 60 / 70 / 80 / 90 s (was 75 each); the helicopter 150 → 120 s */
Object.assign(MODES.towers, {
  init() {
    const towers = farSites(4, 26, 30, (x, y) => gAt(x, y) * 0.6).map(([x, y, L]) => ({ x, y, L, ci: placeObj(x, y, L, 45), st: 0, prog: 0, spT: 0 }));
    W.obj = { towers, phase: 'towers', t: 0, spT: 0 };
  },
  use(p, i, b) { if (b !== 45) return null; const q = W.obj.towers.find(q => q.ci === i); return q && q.st === 0 ? { k: 'obj', i, t: 2, name: '启动信号塔' } : null; },
  done(p, tgt) { const O = W.obj, q = O.towers.find(q => q.ci === tgt.i); if (!q || q.st) return; q.st = 1; emit({ k: 'sfx', n: 'ready', x: q.x, y: q.y }); q.T = TOWER_T0 + TOWER_TS * O.towers.filter(q => q.st === 2).length; modeSay('信号塔开始校准（' + q.T + ' 秒）——站在塔边的圈里守住，人越多越快', '#ffd76a'); objChanged(); },
  tick(dt) {
    const O = W.obj, night = W.phase === 'night';
    for (const q of O.towers) {
      if (q.st !== 1) continue;
      const on = nearPl(q.x + 0.5, q.y + 0.5, TOWER_R);
      if ((on ? 1 : 0) !== (q.on || 0)) { q.on = on ? 1 : 0; objChanged(); if (!on && q.prog > 0 && !(q.wT > W.t)) { q.wT = W.t + 20; modeSay('离开了塔圈：校准停下，还会慢慢倒退', '#ff9a6a'); } } /* (round 89) */
      const nOn = on ? alivePl().filter(p => Math.hypot(p.x - q.x - 0.5, p.y - q.y - 0.5) < TOWER_R).length : 0; q.off = on ? 0 : (q.off || 0) + dt; /* (round 89) more people, faster; it only slips back after 8 s away */
      const before = q.prog; q.prog = clamp(q.prog + (on ? dt / (q.T || TOWER_T) * (1 + 0.25 * (nOn - 1)) * (night ? 1.3 : 1) /* (round 89) the signal carries better at night: 30% faster */ : q.off > 8 ? -dt / 300 : 0), on ? 0 : Math.floor(q.prog * 4) / 4, 1); /* (round 89) it never slips below the last quarter it reached */
      if (Math.floor(before * 20) !== Math.floor(q.prog * 20)) objChanged();
      if (on && Math.floor(before * 10) !== Math.floor(q.prog * 10)) emit({ k: 'sfx', n: 'click', x: q.x, y: q.y }); /* (round 89) a beep every 10% */
      q.spT -= dt;
      if (q.prog >= 0.5 && !q.el) { q.el = 1; const z = zAround(ELITES[Math.floor(rand() * ELITES.length)], q.x, q.y, 14, 18); if (z) { modeSay('信号引来了能力者：' + ZT[z.k].name + '！', ZT[z.k].elite ? ZT[z.k].elite.col : '#ff9a6a', true); emit({ k: 'sfx', n: 'ambush', x: z.x, y: z.y }); } } /* (round 89) halfway: one 能力者 comes for the tower */
      if (on && q.spT <= 0) { q.spT = night ? 2.8 : 4.0; if (modeRoom()) for (let k = 0; k < dN(1 + nPl()); k++) zAround(modeKind(W.night + 1), q.x, q.y, 15, 22); } /* (round 89) 3.4 / 2.4 → 4.0 / 2.8 s: the count now grows with the players */
      if (q.prog >= 1) { towerGun(q); q.st = 2; W.res.parts += 8; giveAmmo(1); for (const p of alivePl()) if (Math.hypot(p.x - q.x - 0.5, p.y - q.y - 0.5) < TOWER_R && !p.down) p.hp = Math.min(p.maxHp, p.hp + 30); /* (round 89) those who held it get 30 hp back */ emit({ k: 'sfx', n: 'craft', x: q.x, y: q.y }); emit({ k: 'boom', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 3, s: 1 }); const n = O.towers.filter(q => q.st === 2).length; modeSay(n < O.towers.length ? '信号塔校准完成（' + n + '/' + O.towers.length + '）+8 零件、弹药' : '四座塔都连上了！直升机 2 分钟后到营地，守住！', '#8fe39a', true); if (n === O.towers.length) { O.phase = 'evac'; O.t = O.T0 = EVAC_HELI; } objChanged(); }
    }
    if (O.phase === 'evac') {
      const t0 = O.t; O.t -= dt; O.spT -= dt;
      if (O.spT <= 0) { O.spT = 2.6; if (modeRoom()) for (let k = 0; k < dN(1 + nPl()); k++) { const z = spawnZombie(modeKind(W.night + 2), Math.floor(rand() * 4)); z.mz = 1; } }
      if (t0 > 0 && O.t <= 0) { modeSay('直升机降落了！回营地黄框里登机', '#8fe39a', true); emit({ k: 'sfx', n: 'plane' }); } /* (round 89) */
      if (O.t > 0 && O.t <= 10 && Math.floor(O.t) !== Math.floor(t0)) emit({ k: 'sfx', n: 'click' });
      if (t0 > 30 && O.t <= 30) modeSay('直升机还有 30 秒', '#ffd76a');
      if (Math.floor(t0 / 30) !== Math.floor(O.t / 30) && O.t > 0 && modeRoom()) { const z = spawnZombie('brute', Math.floor(rand() * 4)); z.mz = 1; say('一只巨尸冲着营地来了', '#ff9a6a'); } /* (round 89) a brute every 30 s */
      if (Math.floor(O.t) !== Math.floor(t0)) objChanged();
      if (O.t <= 0) { if (alivePl().some(p => inZone(Math.floor(p.x), Math.floor(p.y)))) { O.phase = 'done'; objChanged(); endGame('win', '直升机降落在营地，你们撤离了'); } else if (Math.random() < dt / 12) say('直升机到了——回营地（黄框里）登机！', '#ffd76a'); }
    }
  },
  hud() {
    const O = W.obj;
    if (O.phase === 'evac') return { t: '直升机 ' + (O.t > 0 ? fmtT(O.t) + ' 后到达' : '到了！回营地'), s: O.t > 0 ? '守住营地，时间到时要有人在黄框里' : '直升机在营地等着：进黄框就走', p: 1 - Math.max(0, O.t) / (O.T0 || 150) };
    const done = O.towers.filter(q => q.st === 2).length, acts = O.towers.filter(q => q.st === 1), act = acts.find(q => q.on) || acts[0], idle = O.towers.filter(q => q.st === 0).sort((a, b) => distMe(a.x, a.y) - distMe(b.x, b.y))[0]; /* (round 89) several at once; the closest idle one */
    const eta = act && act.on ? Math.ceil((1 - act.prog) * (act.T || TOWER_T) / (W.phase === 'night' ? 1.3 : 1)) : 0; /* (round 89) about how long is left */
    return { warn: act && !act.on && act.prog > 0 ? 1 : 0, t: '信号塔 ' + done + '/' + O.towers.length + (act ? ' · 校准 ' + Math.floor(act.prog * 100) + '%' + (eta ? '（约 ' + eta + ' 秒）' : '') + (acts.length > 1 ? '（' + acts.length + ' 座在校准）' : '') : ''), s: act ? (act.on ? '守住！丧尸会围上来' : act.prog > 0 ? '塔边没人：校准在倒退，回到圈里' : '回到塔边的圈里，离开会停下') : idle ? '最近的信号塔 ' + distMe(idle.x, idle.y) + ' 米：去塔边按「交互」启动校准' : '去塔边按「交互」启动校准', p: (done + acts.reduce((s, q) => s + q.prog, 0)) / O.towers.length };
  },
  marks() { const O = W.obj; const m = O.towers.filter(q => q.st < 2).map(q => ({ x: q.x + 0.5, y: q.y + 0.5, n: q.st === 1 ? '校准中 ' + Math.floor(q.prog * 100) + '%' + (q.on ? '' : '（没人）') : '信号塔', c: q.st === 1 ? '#ffd76a' : '#9ad0ff', a: 1, ring: q.st === 1 ? TOWER_R : 0 })); if (O.phase === 'evac') m.push({ x: W.radio.x + 0.5, y: W.radio.y + 0.5, n: '直升机', c: '#8fe39a', a: 1 }); return m; },
});

/* (round 89) a calibrated tower puts up a machine-gun turret next to itself */
function towerGun(q) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = q.x + dx, y = q.y + dy; if (!inMap(x, y)) continue; const i = ci(x, y, q.L); if (W.blk[i] || !support(x, y, q.L)) continue; if (W.p.concat(W.zs).some(e => !e.gone && e.L === q.L && Math.floor(e.x) === x && Math.floor(e.y) === y)) continue; /* (round 89) never on top of someone */ setCell(i, 52, W.slab[i], 0, 'spawn'); say('塔边自动架起了一座机枪塔', '#9ad0ff'); return; } }
/* ---------- 抢空投 ---------- */
const DROP_NEED = 6, EVAC_R = 6, EVAC_T = 90;
Object.assign(MODES.airdrop, {
  init() { W.obj = { got: 0, drops: [], next: 45, phase: 'drops', ev: null }; },
  use(p, i, b) { if (b !== 46) return null; return W.obj.drops.find(q => q.ci === i && q.st === 1) ? { k: 'obj', i, t: 2.5, name: '打开空投' } : null; },
  done(p, tgt) {
    const O = W.obj, q = O.drops.find(q => q.ci === tgt.i && q.st === 1); if (!q) return;
    q.st = 2; setCell(tgt.i, 0, W.slab[tgt.i], null, 'loot'); emit({ k: 'sfx', n: 'parcel', x: q.x, y: q.y }); if (q.gold) emit({ k: 'boom', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1, s: 1 }); /* (round 89) */
    const parts = 10 + Math.floor(rand() * 7); W.res.parts += parts; giveAmmo(2); for (const pl of activeP()) { if (pl.meds < 8) pl.meds++; if (pl.nades < 8) pl.nades++; } /* (round 89) no hoarding past 8 from drops */
    const lock = WPN.map((w, k) => k).filter(k => !p.owned[k]); let gun = '';
    if (q.gold) { W.res.parts += parts; O.got = Math.min(DROP_NEED, O.got + 1); } /* (round 89) a golden drop: double parts, two beacons, a gun for sure */
    if (lock.length && (q.gold || rand() < (WPN.length - lock.length < 3 ? 0.6 : 0.4))) { /* (round 89) better odds while you have few guns */ const k = lock[Math.floor(rand() * lock.length)]; p.owned[k] = 1; p.ammo[k] += WPN[k].mag * 2; gun = '、' + (W.p.length > 1 ? p.name + ' 拿到了' : '') + WPN[k].name; } /* (round 89) in co-op: who got the gun */
    O.got++; modeSay((q.gold ? '金色空投！' : '空投到手：') + '信标 ' + O.got + '/' + DROP_NEED + '，+' + parts * (q.gold ? 2 : 1) + ' 零件、弹药、医疗包、手雷' + gun, '#8fe39a');
    emit({ k: 'loot', p: p.i, x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 1.2, text: '信标 ' + O.got + '/' + DROP_NEED + '  +' + parts + ' 零件' + gun });
    if (O.got >= DROP_NEED && O.phase === 'drops') { const s = farSites(1, 30, 0)[0] || [W.radio.x, W.radio.y + 20, 0]; O.phase = 'evac'; O.ev = { x: s[0], y: s[1], t: 0 }; modeSay('信标够了！去大地图上的撤离点守住 90 秒', '#ffd76a', true); }
    objChanged();
  },
  tick(dt) {
    const O = W.obj;
    if (!O.hi) { O.hi = 1; modeSay('第一个空投 ' + Math.round(O.next) + ' 秒后落下——听飞机声，看屏幕边的箭头', '#9ad0ff'); } /* (round 89) */
    O.next -= dt;
    if (O.next <= 0 && O.phase === 'drops') {
      O.next = 80 + rand() * 40; /* (round 89) 95–140 → 80–120 s */
      if (O.drops.filter(q => q.st < 2).length < 3) { O.skip = 0; const s = farSites(1, 22, 0)[0], gold = O.got >= 1 && O.got < DROP_NEED - 1 && rand() < 0.25; if (s) { O.drops.push({ x: s[0], y: s[1], L: s[2], st: 0, t: 10, ci: -1, gold: gold ? 1 : 0 }); modeSay((gold ? '金色空投正在落下（两个信标）！营地' : '空投正在落下！营地') + dirTxt(s[0], s[1]) + '边约 ' + Math.round(radioDist(s[0], s[1])) + ' 米', '#9ad0ff', true); emit({ k: 'sfx', n: 'plane' }); } }
      else if (!O.skip) { O.skip = 1; modeSay('还有 3 个空投没打开——开掉才会再来新的', '#ff9a6a'); } /* (round 89) it used to skip without a word */
      objChanged();
    }
    for (const q of O.drops) if (q.st === 0) {
      q.t -= dt;
      if (q.t <= 0) { q.st = 1; const i = placeObj(q.x, q.y, q.L, 46); q.ci = i; emit({ k: 'cell', i, b: 46, s: W.slab[i], d: 0, c: 'spawn' }); const n = dN((5 + 2 * W.night + 2 * (nPl() - 1)) * (q.gold ? 1.5 : 1)); for (let k = 0; k < n; k++) zAround(k === 0 && rand() < 0.3 ? 'screamer' : modeKind(W.night + 1), q.x, q.y, 9, 16); if (q.gold) zAround('brute', q.x, q.y, 6, 10); /* (round 89) a screamer sometimes; a brute by a golden one */ emit({ k: 'boom', x: q.x + 0.5, y: q.y + 0.5, z: q.L * FH + 0.3, s: 1 }); say('空投落地了——尸群也闻声赶过去', '#9ad0ff'); objChanged(); }
    }
    if (O.phase === 'evac') {
      const e = O.ev, on = nearPl(e.x + 0.5, e.y + 0.5, EVAC_R);
      if (on || e.t > 0) { const b0 = e.t; e.off = on ? 0 : (e.off || 0) + dt; if (on) e.t += dt; else if (e.off > 5) e.t = Math.max(0, e.t - dt * 0.5); /* (round 89) nobody in the ring for 5 s: the count slips back at half speed */ if (Math.floor(b0) !== Math.floor(e.t)) objChanged(); e.sp = (e.sp || 0) - dt; if (e.sp <= 0) { e.sp = 2.2; if (modeRoom()) for (let k = 0; k < dN(1 + nPl()); k++) zAround(modeKind(W.night + 2), e.x, e.y, 13, 20); } }
      if (on && EVAC_T - e.t <= 10 && Math.floor(EVAC_T - e.t) !== Math.floor(EVAC_T - e.t + dt)) emit({ k: 'sfx', n: 'click' }); /* (round 89) the last 10 s tick */
      if (e.t >= EVAC_T) { O.phase = 'done'; objChanged(); endGame('win', '撤离直升机接到了你们'); }
    }
  },
  hud() {
    const O = W.obj;
    const inR = O.phase === 'evac' ? alivePl().filter(p => Math.hypot(p.x - O.ev.x - 0.5, p.y - O.ev.y - 0.5) < EVAC_R).length : 0;
    if (O.phase === 'evac') return { warn: !inR && O.ev.t > 0 ? 1 : 0, t: '撤离点 ' + fmtT(EVAC_T - O.ev.t), s: inR ? '守在圈里！' + (W.p.length > 1 ? '（圈里 ' + inR + ' 人）' : '') : O.ev.t > 0 ? '圈里没人：计时在倒退——回撤离点（' + distMe(O.ev.x, O.ev.y) + ' 米）' : '去撤离点（' + distMe(O.ev.x, O.ev.y) + ' 米），站在圈里计时', p: O.ev.t / EVAC_T };
    const fall = O.drops.find(q => q.st === 0), open = O.drops.filter(q => q.st === 1).length;
    return { t: '信标 ' + O.got + '/' + DROP_NEED + (fall ? ' · 空投落下中' : open >= 3 ? ' · 先开掉地上的空投' : ' · 下个空投 ' + fmtT(O.next)), s: open ? '有 ' + open + ' 个空投还没打开——尸群在附近' : '空投落地会引来尸群，小心', p: O.got / DROP_NEED };
  },
  marks() { const O = W.obj; const m = O.drops.filter(q => q.st < 2).map(q => ({ x: q.x + 0.5, y: q.y + 0.5, n: (q.gold ? '金色' : '') + (q.st === 0 ? '空投落下 ' + Math.ceil(q.t) : '空投'), c: q.gold ? '#ffd24a' : '#9ad0ff', a: 1 })); if (O.phase === 'evac') m.push({ x: O.ev.x + 0.5, y: O.ev.y + 0.5, n: '撤离点', c: '#8fe39a', a: 1, ring: EVAC_R }); return m; },
});

/* ---------- 尸王狩猎 ---------- */
const BOSSES = ['leaper', 'digger', 'summoner', 'venom'], BOSS_LATE = 20;
Object.assign(MODES.boss, {
  init() { const order = BOSSES.slice(); for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; } W.obj = { order, dead: [], cur: null, pools: [] }; },
  night(n) { /* nights 2..5 bring one boss each, with the horde; (round 89) from night 6 one that got away comes back, so the hunt can always be finished; it arrives 20 s into the night */
    const O = W.obj; O.bs = O.bs || (O.cur != null ? [{ id: O.cur, k: O.curK }] : []);
    const k = n - 2 < O.order.length ? O.order[n - 2] : O.order.find(k => !O.dead.includes(k) && !O.bs.some(b => b.k === k)); if (!k || O.dead.includes(k) || O.bs.some(b => b.k === k)) return;
    O.pend = { k, n, t: r2(W.t + BOSS_LATE) }; modeSay(ZT[k].name + ' ' + BOSS_LATE + ' 秒后到——先清掉第一波', '#ff9a6a'); objChanged();
  },
  arrive(k, n) {
    const O = W.obj, z = spawnZombie(k, Math.floor(rand() * 4));
    if (O.dead.length === BOSSES.length - 1) { for (let j = 0; j < 2; j++) { const e = zAround(ELITES[Math.floor(rand() * ELITES.length)], z.x, z.y, 2, 5); if (e) e.mz = 1; } say('最后一只尸王带着两个能力者', '#ff9a6a'); } /* (round 89) the last one has an escort */ z.mz = 1; z.max = z.hp = ZT[k].hp * (1 + 0.25 * (W.p.length - 1)) * (W.D.hp || 1) * (1 + (Math.min(n, 6) - 2) * 0.12); O.cur = z.id; O.curK = k; O.bs.push({ id: z.id, k, x: r2(z.x), y: r2(z.y) }); emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z + 1) }); emit({ k: 'sfx', n: 'scream' }); /* (round 89) a roar you hear wherever you are */
    modeSay((n > 5 ? '尸王又回来了：' : '尸王来了：') + ZT[k].name + '！（从营地' + dirTxt(z.x, z.y) + '边来）', '#ff6a5a', true); objChanged();
  },
  tick(dt) {
    const O = W.obj; O.bs = O.bs || (O.cur != null ? [{ id: O.cur, k: O.curK }] : []); /* (round 89) every boss on the field is tracked (one that lived through its night used to drop out of the count when the next came) */
    if (O.pend && W.t >= O.pend.t) { const P = O.pend; O.pend = null; this.arrive(P.k, P.n); }
    for (const b of O.bs.slice()) {
      const z = W.zs.find(q => q.id === b.id); if (z && z.hp > 0) { b.x = r2(z.x); b.y = r2(z.y); continue; }
      O.bs.splice(O.bs.indexOf(b), 1); if (O.cur === b.id) O.cur = O.bs.length ? O.bs[O.bs.length - 1].id : null;
      if (b.k === 'summoner') for (const q of W.zs) if (q.sum === b.id) q.hp = 0; /* (round 89) its summons fall with it */
      if (!O.dead.includes(b.k)) { emit({ k: 'sfx', n: 'bigdie' }); const pr = 15 + 5 * O.dead.length; O.dead.push(b.k); W.res.parts += pr; giveAmmo(2); for (const pl of activeP()) pl.meds++; W.upg = Math.min(BAL.upgMax, (W.upg || 0) + 1); /* (round 89) a trophy: the bullets get one level better */ if (b.x != null) emit({ k: 'boom', x: b.x, y: b.y, z: 0.5, s: 2 }); modeSay(ZT[b.k].name + ' 倒下了！（' + O.dead.length + '/4）+' + pr + ' 零件、弹药、医疗包，弹头升一级', '#8fe39a', true); } /* (round 89) 15 → 15 / 20 / 25 / 30, and a med each */
      objChanged(); if (O.dead.length >= BOSSES.length) { endGame('win', '四只尸王都被你们猎杀了'); return; }
    }
    if (O.bs.length && Math.random() < dt * 2) objChanged();
    // acid pools from the venom king
    for (const q of O.pools) { q.t -= dt; for (const p of alivePl()) if (!p.down && Math.hypot(p.x - q.x, p.y - q.y) < q.r) { hurtPlayer(p, 10 * dt * W.D.dmg); /* (round 89) 12 → 10 */ mechCC(p, 'slw', 0.4, 0.45, true); if (!(p._plW > W.t)) { p._plW = W.t + 3; emit({ k: 'deny', p: p.i, why: '你站在毒液里——快离开绿圈' }); } } } /* (round 38g) venom pools bog mechs down; (round 89) and say so */
    const n0 = O.pools.length; O.pools = O.pools.filter(q => q.t > 0); if (n0 !== O.pools.length) objChanged();
  },
  hud() {
    const O = W.obj, ids = (O.bs || []).map(b => b.id).concat(O.cur != null ? [O.cur] : []), zz = W.zs.filter(q => ids.includes(q.id) && q.hp > 0).sort((a, b) => distMe(a.x, a.y) - distMe(b.x, b.y)), z = zz[0]; /* (round 89) the closest boss; how many are about */
    if (z) return { t: ZT[z.k].name + ' ' + Math.ceil(z.hp / z.max * 100) + '%' + (z.brg ? ' · 暴怒' : '') + (zz.length > 1 ? '（场上 ' + zz.length + ' 只）' : ''), s: z.xpT > 0 ? '破绽！现在打它伤害翻倍' : { leaper: '它会跳过墙扑向你——别站在一起', digger: '它会钻进地下从你脚下冒出来——看到土包就跑', summoner: '它会召唤小弟——先打它本体', venom: '它会喷毒，地上的绿圈别站' }[z.k], p: 1 - z.hp / z.max, boss: 1 };
    const nx = O.order.find(k => !O.dead.includes(k)), when = O.order.indexOf(nx) + 2;
    if (O.pend) return { t: '尸王 ' + O.dead.length + '/4', s: ZT[O.pend.k].name + ' ' + Math.max(0, Math.ceil(O.pend.t - W.t)) + ' 秒后到', p: O.dead.length / 4 };
    return { t: '尸王 ' + O.dead.length + '/4', s: nx ? (W.night >= when ? ZT[nx].name + ' 逃掉了，下一夜还会回来' : '第 ' + when + ' 夜：' + ZT[nx].name + '（' + (W.phase === 'day' && W.night + 1 === when ? '今晚就来！' : '还没来') + '）') : '', p: O.dead.length / 4 };
  },
  marks() { const O = W.obj, ids = (O.bs || []).map(b => b.id).concat(O.cur != null ? [O.cur] : []); return W.zs.filter(q => ids.includes(q.id) && q.hp > 0).map(z => ({ x: z.x, y: z.y, n: ZT[z.k].name + (z.brg ? '·暴怒' : ''), c: '#ff6a5a', a: 1, hp: z.hp / z.max })); },
});

/* ---------- hooks used by the rest of the game ---------- */
function modeInit() { const M = modeDef(); W.obj = {}; W.obv = 1; if (M.init) M.init(); W.obj.t0 = W.t || 0; /* (round 89) when the run started: the end screen shows how long it took */ }
/* (round 89) 经典守夜 gets an objective panel too: which night, how far to the rescue, blood moons */
MODES.classic.hud = function () {
  const N = BAL.nights, n = W.night, end = W.endless;
  if (W.phase === 'night') { const left = (NETROLE === 'guest' ? W.spawnLeft || 0 : W.spawnQ.length) + W.zs.filter(z => !z.mz && !z.sleep && z.hp > 0).length; return { t: (isBlood(n) ? '🩸 ' : '') + (end ? '无尽 · ' : '') + '第 ' + n + (end ? '' : '/' + N) + ' 夜 · 还剩 ' + left + ' 只', s: (isBlood(n) ? '血月：尸潮更凶——' : '') + (n >= N && !end ? '最后一夜！杀光这一波就获救' : '守住堡垒，杀光这一波就天亮'), p: end ? 0 : n / N }; }
  const nx = n + 1; return { t: end ? '无尽模式 · 下一夜第 ' + nx + ' 夜' : '第 ' + nx + '/' + N + ' 天 · 救援还差 ' + (N - n) + ' 夜', s: isBlood(nx) ? '今晚是血月：尸潮翻倍，多造防御' : nx >= N && !end ? '今晚是最后一夜！' : '白天搜刮、建造，天黑前回堡垒', p: end ? 0 : n / N };
};
/* (round 89) 经典守夜 mornings: the count of nights left; after a blood moon +15 零件; most mornings a military crate lands near the camp */
MODES.classic.morning = function (n) {
  const O = W.obj; if (n < 1) return; say('第 ' + n + ' 夜撑过去了' + (W.endless ? '' : '，还剩 ' + Math.max(0, BAL.nights - n) + ' 夜'), '#8fe39a');
  if (isBlood(n)) { W.res.parts += 15; modeSay('血月过去了：+15 零件', '#8fe39a'); }
  if (rand() < 0.6) for (let t = 0; t < 300; t++) { const a = rand() * Math.PI * 2, d = 18 + rand() * 27, x = Math.floor(W.radio.x + Math.cos(a) * d), y = Math.floor(W.radio.y + Math.sin(a) * d); if (!openCell(x, y, 1) || nearPl(x + 0.5, y + 0.5, 2)) continue; const L = gAt(x, y), i = placeObj(x, y, L, 36); emit({ k: 'cell', i, b: 36, s: W.slab[i], d: 0, c: 'spawn' }); emit({ k: 'sfx', n: 'plane' }); emit({ k: 'boom', x: x + 0.5, y: y + 0.5, z: L * FH + 0.3, s: 0 }); /* (round 89) */ O.cr = { x, y, L, ci: i }; modeSay('清晨的补给箱落在营地' + dirTxt(x, y) + '边（' + Math.round(d) + ' 米）', '#9ad0ff'); break; }
  objChanged();
};
MODES.classic.marks = function () { const c = W.obj && W.obj.cr; return c && W.blk[c.ci] === 36 && !W.srch.has(c.ci) ? [{ x: c.x + 0.5, y: c.y + 0.5, n: '补给箱', c: '#9ad0ff', a: W.phase === 'day' ? 1 : 0 }] : []; };
/* (round 89) the end screen: what this mode's objective came to */
function modeEndStats() {
  const O = W.obj || {}, m = W.mode, r = [];
  if (m === 'escape' && O.parts) r.push(['零件', O.parts.filter(q => q.got).length + '/' + O.parts.length]);
  if (m === 'nests' && O.nests) r.push(['尸巢', O.nests.filter(q => !q.alive).length + '/' + O.nests.length + (O.mother ? (O.mother.alive ? ' · 母巢未破' : ' · 母巢已破') : '')]);
  if (m === 'towers' && O.towers) r.push(['信号塔', O.towers.filter(q => q.st === 2).length + '/' + O.towers.length]);
  if (m === 'airdrop') r.push(['信标', (O.got || 0) + '/' + DROP_NEED]);
  if (m === 'boss' && O.dead) r.push(['尸王', O.dead.length + '/' + BOSSES.length]);
  if (isSiege() && O.occ) r.push(['清理楼', O.occ.filter(q => q.c).length + '/' + O.occ.length], ['蓝图', (O.bp || []).length + '/' + BP_LIST.length]);
  return r;
}
function modeUse(p, i, b) { const M = modeDef(); return M.use && W.obj ? M.use(p, i, b) : null; }
function modeDone(p, tgt) { const M = modeDef(); if (M.done) M.done(p, tgt); }
/* (round 89) a bug in one mode's hook must not stop the game loop: log it once and carry on */
function modeSafe(tag, f) { try { return f(); } catch (e) { const k = tag + ':' + e.message; if (!(W.mErr = W.mErr || {})[k]) { W.mErr[k] = 1; console.error('mode ' + tag, e); } return null; } }
function modeTick(dt) { const M = modeDef(); if (M.tick && W.obj && !W.over) modeSafe('tick', () => M.tick(dt)); if (W.obj && !W.over) modeGuard(); }
function modeNight(n) { const M = modeDef(); if (M.night) modeSafe('night', () => M.night(n)); }
/* (round 89) objective blocks that went missing (an old save, a stray blast) come back, so a run can always be finished */
function modeGuard() {
  if ((W.mgT = (W.mgT || 0) - 1) > 0) return; W.mgT = 120; const O = W.obj, put = (q, b) => { if (q && q.ci >= 0 && !W.blk[q.ci]) { W.blk[q.ci] = b; W.bhp[q.ci] = B[b].hp || 1; emit({ k: 'cell', i: q.ci, b, s: W.slab[q.ci], d: 0, c: 'spawn' }); } };
  if (W.mode === 'escape' && O.truck) { put(O.truck, 47); if (O.phase === 'collect') for (const q of O.parts) if (!q.got) put(q, 43); }
  if (W.mode === 'towers' && O.towers) for (const q of O.towers) put(q, 45);
  if (W.mode === 'airdrop' && O.drops) for (const q of O.drops) if (q.st === 1) put(q, 46);
}
function modeHit(i, dmg) { const M = modeDef(); if (M.hit) M.hit(i, dmg); }
function modeHud() { const M = modeDef(); return M.hud && W.obj && Object.keys(W.obj).length ? modeSafe('hud', () => M.hud()) : null; }
function modeMarks() { const M = modeDef(); try { return M.marks && W.obj && Object.keys(W.obj).length ? M.marks() : []; } catch (e) { return []; } }
// nests within reach of an explosion / a flame cone / a knife swing take damage
function modeAreaHit(x, y, R, dmg) { if (W.mode !== 'nests' || !W.obj.nests) return; for (const q of (W.obj.mother ? [W.obj.mother] : W.obj.nests)) if (q.alive && Math.hypot(q.x + 0.5 - x, q.y + 0.5 - y) < R + 0.6) modeHit(q.ci, dmg); }

/* ---------- boss abilities (host) ---------- */
function bossStep(z, dt) {
  const T = ZT[z.k]; if (!T.boss) return false;
  const tgt = alivePl().filter(p => !p.down).sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0];
  if (z.xpT > 0) z.xpT -= dt; /* (round 89) 破绽 after a big move (double damage) */
  if (!z.brg && z.hp < z.max * 0.5) { z.brg = 1; z.spd *= 1.15; say(T.name + '暴怒了！技能更快——抓住它落地、钻出时的破绽', '#ff6a5a'); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + 2) }); objChanged(); } /* (round 89) berserk at half health */
  z.abT = (z.abT == null ? 3 : z.abT) - dt * (z.brg ? 1.4 : 1);
  if (z.leap) { // a big arcing jump that ignores walls
    const J = z.leap; J.t += dt; const f = Math.min(1, J.t / J.T);
    z.x = lerp(J.x0, J.x1, f); z.y = lerp(J.y0, J.y1, f); z.z = lerp(J.z0, J.z1, f) + Math.sin(f * Math.PI) * 3; z.face = Math.atan2(J.y1 - J.y0, J.x1 - J.x0);
    if (f >= 1) { z.leap = null; z.L = J.L1; z.z = J.z1; bossSlam(z, 1.9, 30); zExpose(z, 1.5, 'land'); }
    return true;
  }
  if (z.dig) { // underground: invisible, invulnerable, homing in on the target, then bursts out
    const D = z.dig; D.t += dt;
    if (tgt) { D.tx = tgt.x; D.ty = tgt.y; D.L = tgt.L; }
    const dx = D.tx - z.x, dy = D.ty - z.y, d = Math.hypot(dx, dy), sp = 5.5 * dt;
    if (d > 0.1) { z.x += dx / d * Math.min(d, sp); z.y += dy / d * Math.min(d, sp); }
    if (Math.random() < dt * 12) emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z) });
    if (D.t > 2.4 || d < 0.3) { z.dig = null; z.hidden = 0; z.L = D.L; z.z = surfZ(z.x, z.y, z.L); bossSlam(z, 2.1, 36); zExpose(z, 1.5, 'stuck'); }
    return true;
  }
  if (!tgt) return false;
  const d = Math.hypot(tgt.x - z.x, tgt.y - z.y);
  if (z.abT <= 0) {
    if (z.k === 'leaper' && d > 2.5 && d < 13) { z.abT = 6; z.leap = { t: 0, T: 0.95, x0: z.x, y0: z.y, z0: z.z, x1: tgt.x, y1: tgt.y, z1: tgt.z, L1: tgt.L }; emit({ k: 'sfx', n: 'jump', x: z.x, y: z.y }); return true; }
    if (z.k === 'digger' && d > 3 && d < 24) { z.abT = 9; z.dig = { t: 0, tx: tgt.x, ty: tgt.y, L: tgt.L }; z.hidden = 1; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 }); return true; }
    if (z.k === 'summoner' && d < 26) { z.abT = 6; const mine = W.zs.filter(q => q.sum === z.id).length; if (mine < 10) /* (round 89) 12 → 10 */ for (let k = 0; k < 3; k++) { const m = zAround(rand() < 0.5 ? 'crawler' : 'walker', z.x, z.y, 1.5, 3); if (m) { m.sum = z.id; m.mz = 1; } } emit({ k: 'scream', x: r2(z.x), y: r2(z.y), z: r2(z.z) }); zExpose(z, 1, 'tired'); }
    if (z.k === 'venom' && d < T.range) { z.abT = 2.8; const [sx, sy, sz] = [z.x, z.y, z.z + z.h * 0.8], dz = (tgt.z + 0.3) - sz, t = Math.max(0.6, d / 8); W.proj.push({ k: 'acid', x: sx, y: sy, z: sz, vx: (tgt.x - sx) / t, vy: (tgt.y - sy) / t, vz: dz / t + 10 * t / 2, o: -1, pool: 1, t: 4 }); emit({ k: 'sfx', n: 'spit', x: z.x, y: z.y }); }
  }
  return false;
}
/* ---------- (round 34) kaiju skills (host): every one is telegraphed (z.kt 1 = winding up, 2 = doing it) ---------- */
// (round 36m) 翼龙兽, the flying kaiju: circles high over you; a swoop along a marked line (then it lands — an opening you can hit up close),
// an acid rain on the spots you are heading for (it splashes on roofs too and eats into them), a wing gust that blows people away when they crowd under it.
// Enough damage in a tell (8% of its health) or a hard stun knocks it out of the sky: 3 s on the ground, open. Berserk at half health (a flock of crows comes).
function wingStep(z, Z, dt) {
  const F = Z.fly, D = W.D.dmg || 1, CDK = z.rage2 ? 0.6 : 1; z.st = 'walk'; z.atk = 0; z.moving = true;
  z.kcd = (z.kcd == null ? 2.5 : z.kcd) - dt; if (z.xpT > 0) z.xpT -= dt;
  let tp = null, td = 1e9; for (const p of W.p) { if (p.gone || p.dead || p.down) continue; const d = Math.hypot(p.x - z.x, p.y - z.y) * (zExposed(p) ? 1 : 1.4); if (d < td) { td = d; tp = p; } }
  const ground = () => flyFloor(z.x, z.y), cruise = () => Math.max(ground(), flyFloor(z.x + Math.cos(z.face) * 2, z.y + Math.sin(z.face) * 2)) + F.alt;
  if (!z.rage2 && z.hp < z.max * 0.5) { z.rage2 = 1; z.spd *= 1.2; z.kcd = Math.min(z.kcd, 1); const fk = W.gid = (W.gid || 0) + 1; for (let k = 0; k < 5; k++) { const c = spawnZombie('crow', 0); c.x = z.x + (rand() - 0.5) * 3; c.y = z.y + (rand() - 0.5) * 3; c.z = z.z; c.L = z.L; c.fk = fk; }
    emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z) }); emit({ k: 'sfx', n: 'screech', x: z.x, y: z.y }); say(Z.name + '暴怒了！叫来了鸦群'); }
  let S = z.ks;
  if (S && z.kt === 1 && (z.stun > 0.3 || (S.dm || 0) >= z.max * 0.08)) { z.ks = S = null; z.gnd = 3; zExpose(z, 3, 'fall'); emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y }); } // shot out of the sky
  if (z.gnd > 0) { z.gnd -= dt; z.kt = 0; const g = ground(); z.z += (g - z.z) * Math.min(1, dt * 7); z.z = Math.max(z.z, g); z.L = clamp(Math.floor((z.z + 0.2) / FH), 0, ML - 1); if (z.gnd > 0) return; z.kcd = Math.max(z.kcd, 1.5); } // on the ground: open, then it takes off again
  let gx = z.x, gy = z.y, gz = cruise(), spd = z.spd, vzMax = 3.5;
  if (S) {
    S.t += dt;
    if (S.k === 'swoop') {
      if (S.t < 0.9) { z.kt = 1; spd = 0; gz = z.z + 0.2; z.face += angDiff(z.face, Math.atan2(S.y - z.y, S.x - z.x)) * Math.min(1, dt * 8); }
      else { z.kt = 2; vzMax = 10; spd = z.spd * F.spd; const toEnd = Math.hypot(S.x2 - z.x, S.y2 - z.y); gx = S.x2; gy = S.y2; gz = Math.max(S.hz, ground() + 0.6);
        for (const p of W.p) { if (p.gone || p.dead || S.hit.includes(p.i) || !zExposed(p)) continue; if (Math.hypot(p.x - z.x, p.y - z.y, flyAimZ(p) - z.z) < 1.8 + (inMech(p) ? 0.6 : 0)) { S.hit.push(p.i); hurtPlayer(p, 30 * D, z); knock(p, Math.cos(z.face) * 12, Math.sin(z.face) * 12); mechCC(p, 'stg', 0.8); /* (round 38g) */ emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y }); } }
        if (toEnd < 0.7 || S.t > 3.2) { z.ks = null; z.kt = 0; z.gnd = 1.7; zExpose(z, 1.7, 'land'); z.kcd = 5 * CDK; emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(ground()), r: 2 }); } }
    } else if (S.k === 'rain') {
      z.kt = S.t < 0.6 ? 1 : 2; spd = z.spd * 0.4; if (tp) { gx = tp.x + Math.cos(z.fa || 0) * 4; gy = tp.y + Math.sin(z.fa || 0) * 4; }
      if (S.t >= 0.6 && !S.g) { S.g = []; const ps = W.p.filter(p => !p.gone && !p.dead && !p.down), n = z.rage2 ? 5 : 3;
        for (let k = 0; k < n && ps.length; k++) { const p = ps[k % ps.length], j = k === 0 ? 0 : 2.2, a = rand() * Math.PI * 2, x = clamp(p.x + (p.vx || 0) * 1.0 + Math.cos(a) * j * rand(), 1, MW - 1), y = clamp(p.y + (p.vy || 0) * 1.0 + Math.sin(a) * j * rand(), 1, MH - 1), h = flyFloor(x, y);
          S.g.push({ x, y, h }); emit({ k: 'ktell', s: 'disc', x: r2(x), y: r2(y), z: r2(h), r: 1.7, t: 1.0 }); } emit({ k: 'sfx', n: 'screech', x: z.x, y: z.y }); }
      if (S.t >= 1.6) { for (const G of S.g || []) { for (const p of W.p) { if (p.gone || p.dead) continue; const pz = inAirZ(p) != null ? inAirZ(p) : p.z; if (Math.hypot(p.x - G.x, p.y - G.y) < 1.7 && Math.abs(pz - G.h) < 2) hurtPlayer(p, 18 * D, z); }
          const top = Math.round(G.h / FH) - 1; if (top >= 0) { const x0 = Math.floor(G.x), y0 = Math.floor(G.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!inMap(x0 + dx, y0 + dy)) continue; const i = ci(x0 + dx, y0 + dy, top); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, dx || dy ? 50 : 120); } } // eats into roofs
          emit({ k: 'vbomb', x: r2(G.x), y: r2(G.y), z: r2(G.h) }); }
        z.ks = null; z.kt = 0; z.kcd = 5 * CDK; }
    } else if (S.k === 'gust') {
      z.kt = S.t < 0.7 ? 1 : 2; spd = 0; gz = Math.max(ground() + 3, z.z - 0.5);
      if (S.t >= 0.7 && !S.done) { S.done = 1; for (const p of W.p) { if (p.gone || p.dead) continue; const ex = p.x - z.x, ey = p.y - z.y, e = Math.hypot(ex, ey); if (e < 6 && (inAirZ(p) != null ? inAirZ(p) : p.z) < z.z + 1) { hurtPlayer(p, 10 * D, z); knock(p, ex / (e || 1) * 13, ey / (e || 1) * 13); } }
        emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(ground() + 2) }); emit({ k: 'sfx', n: 'mdash', x: z.x, y: z.y }); }
      if (S.t >= 1.1) { z.ks = null; z.kt = 0; z.kcd = 4 * CDK; }
    }
  } else if (tp) { // circle high over the target
    z.kt = 0; if (z.fa == null) z.fa = rand() * Math.PI * 2; const R = F.orbit, dist = Math.hypot(tp.x - z.x, tp.y - z.y);
    if (dist < R + 4) z.fa += z.spd / R * dt * 0.7; else z.fa = Math.atan2(z.y - tp.y, z.x - tp.x);
    gx = tp.x + Math.cos(z.fa) * R; gy = tp.y + Math.sin(z.fa) * R; gz = Math.max(cruise(), flyFloor(tp.x, tp.y) + F.alt, inAirZ(tp) != null ? inAirZ(tp) + 1.5 : 0);
    if (z.kcd <= 0 && z.stun <= 0 && zSeen(z) && W.phase !== 'day' && dist < F.dive) {
      const under = W.p.some(p => !p.gone && !p.dead && Math.hypot(p.x - z.x, p.y - z.y) < 5), ex = zExposed(tp), r = rand();
      if (under && r < 0.45) { z.ks = { k: 'gust', t: 0 }; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(ground()), r: 6, t: 0.7 }); }
      else if (ex && r < 0.65) { const lx = clamp(tp.x + (tp.vx || 0) * 0.6, 1, MW - 1), ly = clamp(tp.y + (tp.vy || 0) * 0.6, 1, MH - 1), a = Math.atan2(ly - z.y, lx - z.x), x2 = clamp(lx + Math.cos(a) * 5, 1, MW - 1), y2 = clamp(ly + Math.sin(a) * 5, 1, MH - 1);
        z.ks = { k: 'swoop', t: 0, x: lx, y: ly, x2, y2, hz: flyAimZ(tp), hit: [] }; emit({ k: 'ktell', s: 'line', x: r2(z.x), y: r2(z.y), z: r2(flyFloor(lx, ly)), x2: r2(x2), y2: r2(y2), w: 2.2, t: 0.9 }); emit({ k: 'sfx', n: 'screech', x: z.x, y: z.y }); }
      else { z.ks = { k: 'rain', t: 0 }; }
    }
  }
  // fly (the same steering as the small flyers)
  const dx = gx - z.x, dy = gy - z.y, d = Math.hypot(dx, dy); let mx = 0, my = 0; if (d > 0.05 && spd > 0) { const v = Math.min(spd, d / Math.max(dt, 1e-3)); mx = dx / d * v; my = dy / d * v; }
  if (z.kt !== 1 && Math.hypot(mx, my) > 0.1) z.face += angDiff(z.face, Math.atan2(my, mx)) * Math.min(1, dt * 5);
  z.kbx = (z.kbx || 0) * Math.max(0, 1 - dt * 5); z.kby = (z.kby || 0) * Math.max(0, 1 - dt * 5);
  z.x = clamp(z.x + (mx + z.kbx) * dt, 1, MW - 1.01); z.y = clamp(z.y + (my + z.kby) * dt, 1, MH - 1.01);
  z.z += clamp((gz - z.z) * 3, -vzMax, vzMax) * dt; z.z = Math.max(z.z, ground() + 0.25); z.L = clamp(Math.floor((z.z - 1.0) / FH), 0, ML - 1);
}
function kaijuStep(z, dt) {
  // (round 36l) kaiju fights are about reading and punishing: every big move has a tell and leaves an opening (破绽, damage ×2) —
  // after a breath it pants, a sweep leaves it off balance, a charge into a wall knocks it silly (3 s), a burrow leaves it stuck half out, a pounce lands heavy;
  // enough damage during a tell (8% of its health) or a hard stun breaks the move and opens it up. At half health it goes berserk (roar, faster, shorter cooldowns).
  // It also presses you: a pounce (裂颚兽), a thrown boulder (钢尾兽) and a spike line (掘地兽) reach you at range or inside a solid building, and it smashes through wood.
  const T = ZT[z.k], D = W.D.dmg || 1, CDK = z.rage2 ? 0.6 : 1; z.kcd = (z.kcd == null ? 2.5 + rand() * 1.5 : z.kcd) - dt;
  if (z.xpT > 0) z.xpT -= dt;
  const tgt = alivePl().filter(p => !p.down).sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0];
  const expose = (t, w) => { z.xpT = t; z.stun = Math.max(z.stun || 0, t * 0.9); z.ks = null; z.kt = 0; z.kc = 0; z.hidden = 0; emit({ k: 'kxp', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + T.h), t: r2(t), w }); };
  const breakWeak = (x, y, R, dmg) => { const x0 = Math.floor(x), y0 = Math.floor(y), Rc = Math.ceil(R); for (let dy = -Rc; dy <= Rc; dy++) for (let dx = -Rc; dx <= Rc; dx++) { if (dx * dx + dy * dy > R * R + 0.5) continue; const cx = x0 + dx, cy = y0 + dy; if (!inMap(cx, cy)) continue; for (const L of [z.L, z.L + 1]) { if (L >= ML) continue; const i = ci(cx, cy, L); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, dmg); } } };
  const hitRound = (x, y, zz, R, dmg, kb, cc) => { for (const p of alivePl()) { const ex = p.x - x, ey = p.y - y, e = Math.hypot(ex, ey); if (e < R && Math.abs(p.z - zz) < 2.2) { hurtPlayer(p, dmg * D, z); knock(p, ex / (e || 1) * kb, ey / (e || 1) * kb); for (const c of cc || []) mechCC(p, c[0], c[1], c[2]); } } }; /* (round 38g) cc: control on mechs */
  if (!z.rage2 && z.hp < z.max * 0.5 && !z.hidden) { z.rage2 = 1; z.spd *= 1.2; z.kcd = Math.min(z.kcd, 1.2); // berserk: a roar that shoves everyone back, a few crawlers dig up
    for (const p of alivePl()) { const ex = p.x - z.x, ey = p.y - z.y, e = Math.hypot(ex, ey); if (e < 6) knock(p, ex / (e || 1) * 9, ey / (e || 1) * 9); }
    for (let k = 0; k < 3; k++) { const m = zAround('crawler', z.x, z.y, 2, 4.5); if (m) m.mz = 1; }
    emit({ k: 'kroar', id: z.id, x: r2(z.x), y: r2(z.y), z: r2(z.z + T.h * 0.8) }); emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); say(T.name + '暴怒了！技能更快——躲开大招，抓住破绽'); }
  const S = z.ks;
  if (S && z.kt === 1 && S.k !== 'burrow' && (z.stun > 0.3 || (S.dm || 0) >= z.max * 0.08)) { expose(2.0, 'break'); z.kcd = 3 * CDK; emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y }); return true; } // broke the tell
  if (S) {
    S.t += dt;
    if (S.k === 'breath') { // acid breath: a 1 s wind-up (head back, glowing throat), then 1.6 s of acid in a cone; it pants afterwards
      if (S.t < 1) { z.kt = 1; if (tgt) z.face = angLerp(z.face, Math.atan2(tgt.y - z.y, tgt.x - z.x), Math.min(1, dt * 4)); return true; }
      z.kt = 2; if (tgt) z.face = angLerp(z.face, Math.atan2(tgt.y - z.y, tgt.x - z.x), Math.min(1, dt * 0.9)); if ((S.tick = (S.tick || 0) - dt) <= 0) { S.tick = 0.25;
        for (const p of alivePl()) { const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d < 7.5 && Math.abs(p.z - z.z) < 2.5 && Math.cos(angDiff(Math.atan2(dy, dx), z.face)) > Math.cos(0.5)) { hurtPlayer(p, 8 * D, z); mechCC(p, 'slw', 1.2, 0.35, true); } }
        emit({ k: 'kacid', x: r2(z.x), y: r2(z.y), z: r2(z.z + T.h * 0.75), a: r2(z.face) }); }
      if (S.t >= 2.6) { expose(1.3, 'tired'); z.kcd = 5 * CDK; } return true;
    }
    if (S.k === 'sweep') { // tail sweep all round: 0.8 s wind-up (crouch, tail raised), then a 4.2 radius hit; off balance after
      z.kt = S.t < 0.8 ? 1 : 2;
      if (S.t >= 0.8 && !S.done) { S.done = 1; hitRound(z.x, z.y, z.z, 4.2, 38, 12, [['stg', 0.8], ['brk', 6]]); breakWeak(z.x, z.y, 2.2, 200);
        emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); }
      if (S.t >= 1.25) { expose(1.0, 'rec'); z.kcd = 4 * CDK; } return true;
    }
    if (S.k === 'charge') { // a head-down charge: 0.8 s wind-up facing the target, then up to 1.1 s at speed through anything light — dodge it into a wall and it is stunned silly
      z.kc = 1; z.face = S.a;
      if (S.t < 0.8) { z.kt = 1; return true; }
      z.kt = 2; const ox = z.x, oy = z.y, ca = Math.cos(S.a), sa = Math.sin(S.a); moveEnt(z, ca * 9 * dt, sa * 9 * dt, 'z', false); z.z = surfZ(z.x, z.y, z.L);
      for (const p of alivePl()) { if (S.hit.includes(p.i) || Math.abs(p.z - z.z) > 1.5) continue; if (Math.hypot(p.x - z.x, p.y - z.y) < z.r + 0.9) { S.hit.push(p.i); hurtPlayer(p, 40 * D, z); knock(p, ca * 14 - sa * 3, sa * 14 + ca * 3); mechCC(p, 'stg', 1.0); /* (round 38g) */ emit({ k: 'sfx', n: 'smash', x: p.x, y: p.y }); } }
      const stuck = Math.hypot(z.x - ox, z.y - oy) < 9 * dt * 0.35, weak = stuck && z.bump >= 0 && W.blk[z.bump] && B[W.blk[z.bump]].brk && B[W.blk[z.bump]].hp <= 330;
      if (stuck && z.bump >= 0 && W.blk[z.bump] && B[W.blk[z.bump]].brk) { damageCell(z.bump, 500); emit({ k: 'slam', x: r2(z.x + ca), y: r2(z.y + sa), z: r2(z.z), r: 1 }); }
      if (stuck && !weak) { expose(3.0, 'wall'); z.kcd = 6 * CDK; emit({ k: 'sfx', n: 'clank', x: z.x, y: z.y }); return true; } // slammed into something solid
      if (S.t >= 1.9) { expose(0.8, 'skid'); z.kcd = 6 * CDK; } return true;
    }
    if (S.k === 'burrow') { // dives under, homes in unseen and bursts out under the target with crawlers — then it is stuck half out of the ground
      z.hidden = 1; z.kt = 2; if (tgt) { S.tx = tgt.x; S.ty = tgt.y; S.L = tgt.L; }
      const dx = S.tx - z.x, dy = S.ty - z.y, d = Math.hypot(dx, dy), sp = 6 * dt; if (d > 0.1) { z.x += dx / d * Math.min(d, sp); z.y += dy / d * Math.min(d, sp); }
      if (Math.random() < dt * 14) emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 });
      if (!S.warn && (S.t > 2.0 || d < 1.2)) { S.warn = 1; S.wt = S.t; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(surfZ(z.x, z.y, S.L != null ? S.L : z.L)), r: 3, t: 0.55 }); } // the ground bulges first: a beat to step out
      if (S.warn && S.t - S.wt > 0.55) { z.hidden = 0; z.L = S.L != null ? S.L : z.L; z.z = surfZ(z.x, z.y, z.L);
        hitRound(z.x, z.y, z.z, 3, 42, 10, [['stg', 0.8]]); breakWeak(z.x, z.y, 1.5, 300);
        for (let k = 0; k < 2; k++) { const m = zAround('crawler', z.x, z.y, 1.5, 3.5); if (m) m.mz = 1; }
        emit({ k: 'boom', x: r2(z.x), y: r2(z.y), z: r2(z.z + 0.2), s: 1 }); emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2 }); expose(1.6, 'stuck'); z.kcd = 8 * CDK; }
      return true;
    }
    if (S.k === 'pounce') { // 裂颚兽: crouches 0.9 s (the landing spot is marked), leaps 0.55 s and lands heavy
      if (S.t < 0.9) { z.kt = 1; z.face = Math.atan2(S.y - z.y, S.x - z.x); return true; }
      z.kt = 2; const f = Math.min(1, (S.t - 0.9) / 0.55); z.x = S.ox + (S.x - S.ox) * f; z.y = S.oy + (S.y - S.oy) * f; z.z = surfZ(z.x, z.y, z.L) + Math.sin(f * Math.PI) * 3.2;
      if (f >= 1) { z.z = surfZ(z.x, z.y, z.L); hitRound(z.x, z.y, z.z, 2.4, 30, 9, [['stg', 0.7]]); breakWeak(z.x, z.y, 1.2, 260); emit({ k: 'slam', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 2 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); expose(1.0, 'land'); z.kcd = 5 * CDK; }
      return true;
    }
    if (S.k === 'rock') { // 钢尾兽: rips up a boulder (1 s), hurls it in a high arc at where you will be (the spot is marked), it smashes walls too
      z.kt = S.t < 1 ? 1 : 2; if (S.t < 1 && tgt) z.face = Math.atan2(tgt.y - z.y, tgt.x - z.x);
      if (S.t >= 1 && !S.thrown) { S.thrown = 1; emit({ k: 'krock', x: r2(z.x), y: r2(z.y), z: r2(z.z + T.h * 0.9), x2: r2(S.x), y2: r2(S.y), z2: r2(S.z), t: 0.9 }); emit({ k: 'sfx', n: 'launcher', x: z.x, y: z.y }); }
      if (S.t >= 1.9) { hitRound(S.x, S.y, S.z, 2.2, 28, 8, [['stg', 0.6]]); const L = Math.max(0, Math.round(S.z / FH)); { const x0 = Math.floor(S.x), y0 = Math.floor(S.y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const L2 of [L, L + 1]) { if (!inMap(x0 + dx, y0 + dy) || L2 >= ML) continue; const i = ci(x0 + dx, y0 + dy, L2); if (W.blk[i] && B[W.blk[i]].brk) damageCell(i, 220); } }
        emit({ k: 'boom', x: r2(S.x), y: r2(S.y), z: r2(S.z + 0.2), s: 1 }); emit({ k: 'slam', x: r2(S.x), y: r2(S.y), z: r2(S.z), r: 2 }); z.ks = null; z.kt = 0; z.kcd = 5 * CDK; }
      return true;
    }
    if (S.k === 'spikes') { // 掘地兽: a line of cracks runs at you (1 s), then spikes burst up along it, one after another
      z.kt = S.t < 1 ? 1 : 2;
      if (S.t >= 1) { const f = Math.min(1, (S.t - 1) / 0.4), n = Math.floor(f * S.n);
        for (let k = S.k2 || 0; k < n; k++) { const x = z.x + Math.cos(S.a) * (k + 1.2), y = z.y + Math.sin(S.a) * (k + 1.2), zz = surfZ(x, y, z.L);
          for (const p of alivePl()) { if (S.hit.includes(p.i)) continue; if (Math.hypot(p.x - x, p.y - y) < 0.95 && Math.abs(p.z - zz) < 2) { S.hit.push(p.i); hurtPlayer(p, 26 * D, z); knock(p, -Math.sin(S.a) * 6, Math.cos(S.a) * 6); } }
          breakWeak(x, y, 0.6, 250); emit({ k: 'kspike', x: r2(x), y: r2(y), z: r2(zz) }); }
        S.k2 = n; if (f >= 1) { z.ks = null; z.kt = 0; z.kcd = 5 * CDK; } }
      return true;
    }
    z.ks = null; return false;
  }
  z.kt = 0; z.kc = 0;
  if (!tgt || z.kcd > 0 || z.stun > 0 || z.xpT > 0 || z.sleep || !zSeen(z) || W.phase === 'day') return false; // (round 36) no skills from out of sight
  const d = Math.hypot(tgt.x - z.x, tgt.y - z.y), hide = skyTop(tgt.x, tgt.y) > tgt.L || !los(z.x, z.y, z.z + T.h * 0.7, tgt.x, tgt.y, tgt.z + 1), r = rand();
  const lead = t => ({ x: clamp(tgt.x + (tgt.vx || 0) * t, 1, MW - 1), y: clamp(tgt.y + (tgt.vy || 0) * t, 1, MH - 1) });
  if (T.kaiju === 'acid') {
    if (d < 6.5 && (r < 0.65 || hide)) { z.ks = { k: 'breath', t: 0 }; emit({ k: 'sfx', n: 'scream', x: z.x, y: z.y }); return true; }
    if (d > 4.5 && d < 12 && !hide) { const L = lead(0.5), at = zSpotNear(L.x, L.y, z.L, 0, 1.2, 10) || { x: L.x, y: L.y }; z.ks = { k: 'pounce', t: 0, ox: z.x, oy: z.y, x: at.x, y: at.y }; emit({ k: 'ktell', s: 'disc', x: r2(at.x), y: r2(at.y), z: r2(surfZ(at.x, at.y, z.L)), r: 2.4, t: 1.45 }); emit({ k: 'sfx', n: 'groan', x: z.x, y: z.y }); return true; }
  }
  if (T.kaiju === 'tail') {
    if (d < 3.8) { z.ks = { k: 'sweep', t: 0 }; emit({ k: 'ktell', s: 'disc', x: r2(z.x), y: r2(z.y), z: r2(z.z), r: 4.2, t: 0.8 }); return true; }
    if ((hide || d >= 11 || r < 0.45) && d > 5 && d < 18) { const L = lead(1.6); z.ks = { k: 'rock', t: 0, x: L.x, y: L.y, z: tgt.z }; emit({ k: 'ktell', s: 'disc', x: r2(L.x), y: r2(L.y), z: r2(tgt.z), r: 2.2, t: 1.9 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); return true; }
    if (d > 4.5 && d < 11 && !hide) { const a = Math.atan2(tgt.y - z.y, tgt.x - z.x); z.ks = { k: 'charge', t: 0, a, hit: [] }; emit({ k: 'ktell', s: 'line', x: r2(z.x), y: r2(z.y), z: r2(z.z), x2: r2(z.x + Math.cos(a) * 10), y2: r2(z.y + Math.sin(a) * 10), w: 1.6, t: 0.8 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); return true; }
  }
  if (T.kaiju === 'dig') {
    if (d > 3 && d < 13 && (r < 0.55 || hide)) { const a = Math.atan2(tgt.y - z.y, tgt.x - z.x), n = Math.min(14, Math.ceil(d + 2)); z.ks = { k: 'spikes', t: 0, a, n, hit: [] }; emit({ k: 'ktell', s: 'line', x: r2(z.x), y: r2(z.y), z: r2(z.z), x2: r2(z.x + Math.cos(a) * (n + 1.2)), y2: r2(z.y + Math.sin(a) * (n + 1.2)), w: 1.2, t: 1.0 }); emit({ k: 'sfx', n: 'smash', x: z.x, y: z.y }); return true; }
    if (d > 4 && d < 26) { z.ks = { k: 'burrow', t: 0, tx: tgt.x, ty: tgt.y, L: tgt.L }; emit({ k: 'dig', x: r2(z.x), y: r2(z.y), z: r2(z.z), big: 1 }); return true; }
  }
  return false;
}
function bossSlam(z, R, dmg) {
  for (const p of alivePl()) { const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < R && !p.down) { hurtPlayer(p, dmg * W.D.dmg); knock(p, (p.x - z.x) / (d || 1) * 7, (p.y - z.y) / (d || 1) * 7); } }
  const x0 = Math.floor(z.x), y0 = Math.floor(z.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = x0 + dx, y = y0 + dy; if (!inMap(x, y)) continue; const i = ci(x, y, z.L); if (W.blk[i] && B[W.blk[i]].brk && B[W.blk[i]].cost) damageCell(i, 140); }
  emit({ k: 'boom', x: r2(z.x), y: r2(z.y), z: r2(z.z + 0.2), s: 1 });
}
function acidPool(x, y) { if (W.mode === 'boss' && W.obj.pools) { W.obj.pools.push({ x: r2(x), y: r2(y), r: 1.7, t: 7 }); objChanged(); } }
