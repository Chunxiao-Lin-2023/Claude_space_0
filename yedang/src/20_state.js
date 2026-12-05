/* ===================== state: new game, saves, derived numbers, idle ticking ===================== */
const SLOTS = 3;
let SLOT = store.get('slot', 1);
let S = null;
const saveKey = n => 'save' + n;
function newState() {
  const fl = {}; FLOORS.forEach(f => fl[f.id] = { lv: f.id === 'dangpu' || f.id === 'hunhuo' ? 1 : 0, staff: null, serv: 0 });
  return {
    v: 1, t: now(), born: now(), ch: 1,
    res: { soul: 120, gem: 0, lantern: 3, potion: 2 },
    fl, heroes: { shuangli: { lv: 1, xp: 0, bond: 0 } },
    pets: [], uid: 1, party: [{ k: 'h', id: 'shuangli' }],
    serv: { goblin: 0, paper: 0, imp: 0, skeleton: 0 }, servHired: 0,
    pawn: { q: [], next: now() + 25000, served: 0, profit: 0, chain: {}, seen: {} },
    ps: { rep: 0, tk: [], shelf: [], tips: {}, n: 0, st: { flaw: 0, haggle: 0, redeem: 0, forfeit: 0, sold: 0, angry: 0 } }, /* round 17: pawnshop depth */
    reg: {}, patrol: null, raid: { next: 0, pending: null, won: 0, lost: 0 },
    cq: { won: {}, cd: {}, tac: {} }, cap: [], lost: {}, /* round 18: conquest */
    dungeon: [], story: { step: 'n01a', line: 2, flags: {}, done: {}, choices: {} }, goal: null,
    stats: { battles: 0, wins: 0, caught: 0, customers: 0, soulEarned: 0 }, lantMade: 0, logs: [], offlineShown: 0
  };
}
function slotInfo(n) { const s = store.get(saveKey(n), null); if (!s) return null; return { ch: s.ch, soul: s.res.soul, heroes: Object.keys(s.heroes).length, pets: s.pets.length, at: s.t }; }
let prevT = 0;
function save() { if (!S) return; S.t = now(); if (now() - prevT > 60000) { prevT = now(); const old = store.get(saveKey(SLOT), null); if (old && old.res) store.set('prev' + SLOT, old); } store.set(saveKey(SLOT), S); store.set('slot', SLOT); if (typeof cloudQueue === 'function') cloudQueue(); }
function useSlot(n) { SLOT = n; store.set('slot', n); }
function load(n) {
  let s = store.get(saveKey(n), null);
  if (!s || !s.res || !s.fl) { const p = store.get('prev' + n, null); if (p && p.res && p.fl) { s = p; setTimeout(() => toast('⚠ 存档读取失败，已用一分钟前的备份恢复'), 800); } else return false; }
  const base = newState();
  for (const k in base) if (!(k in s)) s[k] = base[k];
  FLOORS.forEach(f => { if (!s.fl[f.id]) s.fl[f.id] = { lv: 0, staff: null, serv: 0 }; });
  if (!s.story.line) s.story.line = 1;
  const L = s.story.line === 2 ? STEPS2 : STEPS1;
  if (!L.some(x => x.id === s.story.step)) s.story.step = L[0].id;
  S = s; setLine(); useSlot(n); return true;
}

/* ---------- derived numbers ---------- */
const heroLv = id => S.heroes[id] ? S.heroes[id].lv : 1;
function floorMaxLv() { return 5 + S.ch * 5; }
function upCost(id) { const f = FL[id], lv = S.fl[id].lv; return Math.round(f.base * Math.pow(f.grow, Math.max(0, lv - 1)) * (lv === 0 ? 1 : 1)); }
function servSlots(id) { const lv = S.fl[id].lv; return lv ? 1 + Math.floor(lv / 3) : 0; }
function servCost() { return Math.round(BAL.servCost[0] * Math.pow(BAL.servCost[1], S.servHired)); }
function staffBonus(id) {
  const h = S.fl[id].staff; if (!h || !S.heroes[h]) return 0;
  const H = HEROES[h], lv = heroLv(h);
  return (H.job[0] === id ? H.job[1] : 0.1) + 0.02 * (lv - 1) + 0.01 * (S.heroes[h].bond || 0);
}
function floorMul(id) {
  const f = S.fl[id]; return (1 + 0.15 * f.serv) * (1 + staffBonus(id)) * (S.raid.pending ? 1 - BAL.raidPenalty : 1);
}
function prodRate() {
  const r = { soul: 0, gem: 0 };
  for (const F of FLOORS) {
    const f = S.fl[F.id]; if (!f.lv || !F.prod) continue;
    for (const k in F.prod) r[k] += F.prod[k] * Math.pow(f.lv, 1.18) * floorMul(F.id);
  }
  r.soul *= 1 + maidBonus();
  return r;
}
function lanternEvery() { const f = S.fl.denglong; return f.lv ? BAL.lanternEvery / (Math.pow(f.lv, 0.6) * floorMul('denglong')) : Infinity; }
function lanternCap() { return 5 + S.fl.denglong.lv * 2; }
function custEvery() { const f = S.fl.dangpu; return BAL.custEvery / (Math.pow(f.lv, 0.45) * (1 + 0.15 * f.serv)); }
function custMax() { return BAL.custMax + Math.floor(S.fl.dangpu.lv / 5) + (typeof repQueue === 'function' ? repQueue() : 0); }
function offlineCap() { return (BAL.offlineCapH + S.fl.qindian.lv) * 3600; }
function canteenXp() { const f = S.fl.shitang; return f.lv ? 0.05 * Math.pow(f.lv, 1.1) * floorMul('shitang') : 0; }
function drillXp() { const f = S.fl.xunlian; return f.lv ? 0.05 * Math.pow(f.lv, 1.1) * floorMul('xunlian') : 0; }

/* xp curves */
const xpNeed = lv => Math.round(30 * Math.pow(lv, 1.55));
function lvCap() { return 10 + S.ch * 8; }
function giveXp(obj, amt) {
  let ups = 0; obj.xp = (obj.xp || 0) + amt;
  while (obj.lv < lvCap() && obj.xp >= xpNeed(obj.lv)) { obj.xp -= xpNeed(obj.lv); obj.lv++; ups++; }
  if (obj.lv >= lvCap()) obj.xp = Math.min(obj.xp, xpNeed(obj.lv));
  return ups;
}
function addRes(k, v) { S.res[k] = (S.res[k] || 0) + v; if (k === 'soul' && v > 0) S.stats.soulEarned += v; }
function spend(cost) {
  for (const k in cost) if ((S.res[k] || 0) < cost[k] - 1e-9) return false;
  for (const k in cost) S.res[k] -= cost[k]; return true;
}

/* ---------- idle simulation: dt seconds (online ticks and offline catch-up share it) ---------- */
function simulate(dt, offline) {
  const g = { soul: 0, gem: 0, lantern: 0, cust: 0, xpP: 0, xpH: 0 };
  const r = prodRate(); g.soul = r.soul * dt; g.gem = r.gem * dt;
  addRes('soul', g.soul); addRes('gem', g.gem);
  /* lanterns */
  const le = lanternEvery();
  if (isFinite(le)) { S.lantMade = (S.lantMade || 0) + dt / le; const n = Math.floor(S.lantMade); if (n > 0) { S.lantMade -= n; const room = Math.max(0, lanternCap() - S.res.lantern); const add = Math.min(n, room); S.res.lantern += add; g.lantern = add; } }
  /* customers */
  if (S.fl.dangpu.lv && storyAllows('cust')) {
    if (typeof psTick === 'function') psTick(offline); /* round 17: pledges come back / forfeit, listed goods sell */
    while (S.pawn.q.length < custMax() && now() >= S.pawn.next) { S.pawn.q.push(makeCustomer()); if (!offline) sfx('bell'); S.pawn.next = Math.max(S.pawn.next, now() - custEvery() * 1000 * 3) + custEvery() * 1000; g.cust++; }
    if (S.pawn.q.length >= custMax() && S.pawn.next < now()) S.pawn.next = now() + custEvery() * 1000;
  }
  /* canteen / drill */
  const cx = canteenXp() * dt; if (cx) { S.pets.forEach(p => giveXp(p, cx)); g.xpP = cx; }
  const hx = drillXp() * dt; if (hx) { for (const id in S.heroes) giveXp(S.heroes[id], hx); g.xpH = hx; }
  /* raid timer */
  if (S.ch >= 3 && S.story.flags.raidsOn && !S.raid.pending && S.raid.next && now() >= S.raid.next) { S.raid.pending = makeRaid(); if (!offline) { sfx('alarm'); toast('⚠ 勇者小队来到了城门外！'); } }
  return g;
}
let lastTick = 0;
function tick() {
  if (!S || !GAME_ON) return;
  const t = now(); const dt = Math.min(5, (t - lastTick) / 1000); lastTick = t;
  if (dt > 0) simulate(dt, false);
  if (document.hidden) return;
  hudUpdate(); if (now() - sideT > 2000) { sideT = now(); renderSide(); } if (TAB === 'castle') castleLive(); if (TAB === 'pawn') pawnLive(); if (TAB === 'expe') expeLive();
}
function catchUp() {
  const gap = (now() - S.t) / 1000; if (gap < 30) return null;
  const dt = Math.min(gap, offlineCap());
  const before = { soul: S.res.soul, gem: S.res.gem, lantern: S.res.lantern, q: S.pawn.q.length };
  const g = simulate(dt, true);
  return { gap, dt, soul: S.res.soul - before.soul, gem: S.res.gem - before.gem, lantern: S.res.lantern - before.lantern, cust: S.pawn.q.length - before.q, raid: !!S.raid.pending, capped: gap > dt };
}
