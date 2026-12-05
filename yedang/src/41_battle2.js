/* ===================== battle depth (round 10): leader, resonance, ultimates, break, follow-ups, MVP, stars ===================== */
function partyBonus(units) {
  /* units: [{k, id|sp, e}] → { lead, leadN, res: [text], atk, hp, spd, crit } */
  const o = { lead: null, leadN: '', res: [], atkE: {}, hpE: {}, spd: 0, crit: 0 };
  const first = units[0];
  if (first && first.k === 'h') { const g = ROLE_G[HEROES[first.id].role]; if (g) { o.lead = g; o.leadN = HEROES[first.id].n + '「' + LEADER[g].n + '」' + LEADER[g].d; } }
  const cnt = {}; units.forEach(u => cnt[u.e] = (cnt[u.e] || 0) + 1);
  for (const [e, n] of Object.entries(cnt)) {
    if (e === 'none') continue;
    if (n >= 3) { o.atkE[e] = 0.15; o.hpE[e] = 0.1; o.res.push(ELEM[e].n + '×3 攻击 +15%、生命 +10%'); }
    else if (n === 2) { o.atkE[e] = 0.08; o.res.push(ELEM[e].n + '×2 攻击 +8%'); }
  }
  if (units.length >= 3 && Object.keys(cnt).length >= 3) { o.spd = 0.1; o.res.push('三种属性 全队速度 +10%'); }
  if (cnt.light && cnt.dark) { o.crit = 0.08; o.res.push('光暗同行 暴击 +8%'); }
  return o;
}
function partyUnits() { return S.party.map(m => m.k === 'h' ? { k: 'h', id: m.id, e: HEROES[m.id].e } : (p => p && { k: 'p', sp: p.sp, e: SPECIES[p.sp].e })(S.pets.find(x => x.uid === m.id))).filter(Boolean); }
function setupParty(al, foes) {
  const P = partyBonus(al.map(u => ({ k: u.k, id: u.id, e: u.e })));
  B.lead = P.lead; B.aura = al.reduce((a, u) => a + (u.tr && u.tr.aura ? u.tr.aura * u.tp : 0), 0) + P.crit;
  for (const u of al) {
    const ka = P.atkE[u.e] || 0, kh = P.hpE[u.e] || 0;
    u.atk = Math.round(u.atk * (1 + ka + (P.lead === 'atk' ? 0.1 : 0))); u.max = u.hp = Math.round(u.max * (1 + kh)); u.spd = Math.round(u.spd * (1 + P.spd));
    if (P.lead === 'shield') addSt(u, 'shield', 3, Math.round(u.max * 0.12));
    if (u.tr && u.tr.sh) addSt(u, 'shield', 3, Math.round(u.max * u.tr.sh * u.tp));
    if (u.tr && u.tr.cdm) u.cdm = 1;
  }
  for (const f of foes) { f.brk = 0; if (P.lead === 'slow') f.spd = Math.round(f.spd * 0.88); if (P.lead === 'armor') f.def = Math.round(f.def * 0.88); }
}
function setupSupport(al, foes) {
  B.sup = (S.support || []).map(u => S.pets.find(p => p.uid === u)).filter(p => p && !S.party.some(m => m.k === 'p' && m.id === p.uid))
    .map(p => { const st = petStats(p); return { n: petName(p), img: petImg(p.sp, p.evo), e: SPECIES[p.sp].e, atk: st.atk, k: supKind(p.sp), sk: SKILLS[SPECIES[p.sp].sk].n, m: 0.5 + 0.1 * p.evo }; });
  /* bigger parties face sturdier foes so fights stay fair */
  const extra = Math.max(0, al.length - 3) * 0.22 + B.sup.length * 0.06;
  if (extra > 0) for (const f of foes) { f.max = f.hp = Math.round(f.max * (1 + extra)); f.atk = Math.round(f.atk * (1 + extra * 0.35)); }
}
function supportCast() {
  if (!B.sup || !B.sup.length) return;
  for (const s of B.sup) {
    const fo = alive('f'), al = alive('a'); if (!fo.length || !al.length) return;
    if (s.k === 'heal') { const m = al.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; const h = Math.min(m.max - m.hp, Math.round(s.atk * 1.4 * s.m)); if (h > 0) { m.hp += h; float(m, '+' + h, 'h'); } }
    else if (s.k === 'shield') { const m = al.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; const v = Math.round(m.max * 0.08 * (s.m / 0.5)); addSt(m, 'shield', 2, v); float(m, '护盾 ' + v, 's'); }
    else { const d = pick(fo); const v = Math.max(1, Math.round(s.atk * 1.2 * s.m * elemMul(s.e, d.e) - d.def * 0.3)); d.hp = Math.max(0, d.hp - v); float(d, '-' + v, ''); if (s.k === 'debuff' && d.hp > 0) addSt(d, 'weak', 1, 0.15); }
  }
  setLog('🐾 后援 ' + B.sup.map(s => esc(s.n) + '「' + esc(s.sk) + '」').join('、'));
}
function roundStart() {
  supportCast();
  for (const u of B.u) {
    if (u.hp <= 0) continue;
    let h = 0;
    if (u.side === 'a' && B.lead === 'heal') h += u.max * 0.04;
    if (u.tr && u.tr.regen) h += u.max * u.tr.regen * u.tp;
    if (u.elite && u.elite.k === 'regen') h += u.max * u.elite.m;
    if (h >= 1 && u.hp < u.max) { h = Math.min(Math.round(h), u.max - u.hp); u.hp += h; float(u, '+' + h, 'h'); }
  }
}
const brkMax = u => u.boss ? 100 : 60;
function est(a, d, m) { const def = d.def * (1 - stv(d, 'expose')) * (has(d, 'taunt') ? 1.5 : 1), atk = a.atk * (1 - stv(a, 'weak')) * (1 + stv(a, 'rage')); return Math.max(1, Math.round(atk * m * a.slm * (m !== 1 && a.skm ? a.skm : 1) * 50 / (50 + def) * elemMul(a.e, d.e) * (1 + stv(d, 'broken')) * (has(d, 'def') ? 0.5 : 1))); }
function gain(n) { if (!B) return; const was = B.gauge; B.gauge = Math.min(100, B.gauge + n); if (was < 100 && B.gauge >= 100) { sfx('level'); float(alive('a')[0] || B.u[0], '奥义就绪', 'c'); } }
function gaugeHtml() { return '<div class="gauge"><span>奥义</span><div><i style="width:' + B.gauge + '%"></i></div><b>' + Math.floor(B.gauge) + '</b></div>'; }
function canUlt(u) { return u && u.k === 'h' && B.gauge >= 100 && (S.heroes[u.id].bond || 0) >= 3 && ROLE_G[HEROES[u.id].role]; }
const track = (M, u, v) => M.set(u, (M.get(u) || 0) + v);
function afterHit(u, d, v, r, sk) {
  track(B.dmg, u, v);
  if (u.side !== 'a') return;
  gain(5 + (r.crit ? 4 : 0) + (r.el > 1 ? 4 : 0));
  if (u.tr && u.tr.ls) { const h = Math.max(1, Math.round(v * u.tr.ls * u.tp)); u.hp = Math.min(u.max, u.hp + h); float(u, '+' + h, 'h'); }
  if (d.hp > 0 && u.tr && u.tr.onHit && Math.random() < u.tr.onHit[3] * u.tp) addSt(d, u.tr.onHit[0], u.tr.onHit[1], u.tr.onHit[2]);
  if (d.hp > 0 && d.side === 'f') {
    d.brk = (d.brk || 0) + (r.el > 1 ? 22 : 8) + (sk ? 8 : 0) + (r.crit ? 6 : 0);
    if (d.brk >= brkMax(d)) {
      d.brk = 0; addSt(d, 'broken', 2, 0.3); if (!d.boss || Math.random() < 0.5) addSt(d, 'stun', 1, 1);
      if (d.charging) { d.charging = 0; d.chargeDmg = 0; d.cd = 3; }
      gain(15); banner('破绽！'); sfx('interrupt'); setLog('<span class="g">💥 ' + esc(d.n) + ' 露出破绽：受到伤害 +30%，2 回合</span>');
    }
  }
}
async function followUp(h, t) {
  const p = alive('a').find(x => x.k === 'p' && x.e === h.e && x !== h); if (!p || t.hp <= 0) return;
  await wait(180); const r = dmgCalc(p, t, 0.45), v = hurt(t, r.v, p); if (!v) return;
  float(t, '协力 -' + v, 'c'); sfx('hit'); afterHit(p, t, v, r, false); setLog(esc(h.n) + ' 与 ' + esc(p.n) + ' 协力追击 ' + v);
}
function bark(u, k) {
  if (!u || u.k !== 'h' || !BARK[ARCH[u.id] || 'gentle']) return;
  const i = B.u.indexOf(u), e = $('.u[data-i="' + i + '"] .pic'); if (!e) return;
  const b = document.createElement('div'); b.className = 'bark'; b.textContent = BARK[ARCH[u.id] || 'gentle'][k]; e.appendChild(b); setTimeout(() => b.remove(), 1700 / bSpd());
}
function onDown(u) {
  if (u.downed) return; u.downed = 1;
  { const S0 = unitStage(u); if (S0 && S0.stage.actor.anim !== 'ko') { S0.stage.actor.setFace('front'); S0.stage.play('ko'); } }
  if (u.side === 'a') { gain(10); bark(u, 'ko'); for (const x of alive('a')) if (x.tr && x.tr.loyal && !x.loyalOn) { x.loyalOn = 1; addSt(x, 'rage', 99, x.tr.loyal * x.tp); float(x, '忠犬之怒', 'c'); } }
}
async function doUlt(u) {
  const g = ROLE_G[HEROES[u.id].role], U = ULT[g], b = S.heroes[u.id].bond || 0, pw = b >= 6 ? 1.2 : 1;
  B.gauge = 0; sfx('crit');
  const ci = document.createElement('div'); ci.className = 'cutin'; ci.innerHTML = '<img src="' + face(u.id, g === 'heal' || g === 'shield' ? 'l' : 'w') + '"><div><b>奥义·' + U.n + '</b><span>' + esc(BARK[ARCH[u.id] || 'gentle'].ult) + '</span></div>';
  $('#bt').appendChild(ci); await wait(1300); ci.remove();
  const foes = alive('f'), mates = alive('a');
  const hitAll = (m, pen, fx) => { let tot = 0; for (const d of foes) { const r = dmgCalc(u, d, m * pw, pen); const v = hurt(d, r.v, u); if (!v) continue; tot += v; float(d, '-' + v, 'c'); track(B.dmg, u, v); if (fx && d.hp > 0) fx(d); } return tot; };
  let msg = '';
  if (g === 'atk') msg = '全体共 ' + hitAll(2.4, 0.3);
  else if (g === 'skill') msg = '全体共 ' + hitAll(2.0, 0, d => { addSt(d, 'burn', 3, 0.3); d.st.find(s => s.k === 'burn').dmg = Math.round(u.atk * 0.3); });
  else if (g === 'armor') msg = '全体共 ' + hitAll(1.5, 0, d => { addSt(d, 'expose', 3, 0.3); addSt(d, 'weak', 3, 0.25); });
  else if (g === 'slow') msg = '全体共 ' + hitAll(1.3, 0, d => { if (!d.boss || Math.random() < 0.5) { addSt(d, 'stun', 1, 1); float(d, '眩晕', 's'); } });
  else if (g === 'heal') { for (const m of mates) { const h = Math.round(m.max * 0.45 * pw); m.hp = Math.min(m.max, m.hp + h); m.st = m.st.filter(s => !['weak', 'expose', 'slow', 'curse', 'burn', 'stun'].includes(s.k)); float(m, '+' + h, 'h'); track(B.heal, u, h); } sfx('heal'); msg = '全队回复并清除负面状态'; }
  else if (g === 'shield') { for (const m of mates) { const v = Math.round(m.max * 0.35 * pw); addSt(m, 'shield', 3, v); float(m, '护盾 ' + v, 's'); } addSt(u, 'taunt', 2, 1); sfx('heal'); msg = '全队护盾，自己吸引火力'; }
  if (b >= 9 && g !== 'heal') for (const m of alive('a')) { const h = Math.round(m.max * 0.15); m.hp = Math.min(m.max, m.hp + h); float(m, '+' + h, 'h'); }
  setLog('<span class="g">★ ' + esc(u.n) + ' 奥义「' + U.n + '」：' + msg + (b >= 9 && g !== 'heal' ? '，羁绊之力回复全队' : '') + '</span>');
}
function mvp() {
  let best = null, bv = 0;
  for (const u of B.u) if (u.side === 'a') { const v = (B.dmg.get(u) || 0) + (B.heal.get(u) || 0) * 0.8; if (v > bv) { bv = v; best = u; } }
  if (!best) return null;
  return { id: best.id, uid: best.uid, n: best.n, img: best.k === 'h' ? face(best.id, 'h') : best.img, k: best.k, dmg: Math.round(B.dmg.get(best) || 0), heal: Math.round(B.heal.get(best) || 0),
    line: best.k === 'h' ? BARK[ARCH[best.id] || 'gentle'].win : '', all: B.u.filter(x => x.side === 'a').map(x => [x.n, Math.round(B.dmg.get(x) || 0), Math.round(B.heal.get(x) || 0)]) };
}
function mvpHtml(m) {
  if (!m) return '';
  return '<div class="mvp"><img class="' + (m.k === 'h' ? 'por' : '') + '" src="' + m.img + '"><div class="grow"><b class="gold">MVP · ' + esc(m.n) + '</b>' + (m.line ? '<div class="small">「' + esc(m.line) + '」</div>' : '') +
    '<div class="small dim">' + m.all.map(([n, d, h]) => esc(n) + ' ' + d + (h ? '/+' + h : '')).join(' · ') + '</div><div class="small okc">MVP 经验 +20%</div></div></div>';
}
/* ---------- elite foes in stages ---------- */
function makeElite(u) {
  const A = pick(ELITE); u.elite = A; u.max = u.hp = Math.round(u.max * 1.3);
  if (A.k !== 'regen') u[A.k] = Math.round(u[A.k] * A.m);
  return u;
}
/* ---------- recommended party ---------- */
function unitPower(c) { const s = c.k === 'h' ? heroStats(c.id) : petStats(S.pets.find(p => p.uid === c.uid)); return s.hp / 4 + s.atk * 2 + s.def * 1.5 + s.spd; }
function recommendSupport() {
  const used = new Set(S.party.filter(m => m.k === 'p').map(m => m.id));
  S.support = S.pets.filter(p => !used.has(p.uid)).sort((a, b) => petPower(b) - petPower(a)).slice(0, BAL.supMax).map(p => p.uid);
}
function recommendParty(foeEls) {
  const C = Object.keys(S.heroes).filter(id => HEROES[id]).map(id => ({ k: 'h', id, e: HEROES[id].e, g: ROLE_G[HEROES[id].role] }))
    .concat(S.pets.map(p => ({ k: 'p', uid: p.uid, e: SPECIES[p.sp].e })));
  for (const c of C) { const adv = (foeEls || []).reduce((a, e) => a + (elemMul(c.e, e) > 1 ? 1 : 0) - (elemMul(e, c.e) > 1 ? 0.6 : 0), 0); c.sc = unitPower(c) * (1 + 0.15 * adv) * (c.k === 'h' && (S.heroes[c.id].bond || 0) >= 3 ? 1.08 : 1); }
  C.sort((a, b) => b.sc - a.sc);
  const pick3 = [], heroes = C.filter(c => c.k === 'h');
  if (heroes.length) pick3.push(heroes[0]);
  const sup = C.find(c => c.k === 'h' && (c.g === 'heal' || c.g === 'shield') && !pick3.includes(c));
  for (const c of C) { if (pick3.length >= BAL.partyMax) break; if (pick3.includes(c)) continue;
    if (pick3.length === BAL.partyMax - 1 && sup && !pick3.some(x => x.g === 'heal' || x.g === 'shield') && sup.sc > c.sc * 0.8) { pick3.push(sup); continue; } pick3.push(c); }
  S.party = pick3.map(c => c.k === 'h' ? { k: 'h', id: c.id } : { k: 'p', id: c.uid }); recommendSupport();
  save(); sfx('tap'); toast('⚡ 已按' + (foeEls ? '敌人属性' : '战力') + '排好队伍：' + S.party.map(m => m.k === 'h' ? HEROES[m.id].n : petName(S.pets.find(p => p.uid === m.id))).join('、'));
}
function partyInfoHtml() {
  const P = partyBonus(partyUnits());
  return '<div class="pinfo small">' + (P.leadN ? '<div>👑 队长技：' + P.leadN + '</div>' : '<div class="dim">👑 第一位是伙伴时，她的队长技生效</div>') + (P.res.length ? '<div>🔗 共鸣：' + P.res.join('；') + '</div>' : '<div class="dim">🔗 两个同属性、三种不同属性或光暗同行会触发共鸣</div>') + '</div>';
}
/* ---------- round 11: 3D full-body units, attack / hit animations, effects ---------- */
const u3d = u => { const id = u.k === 'h' ? u.id : u.hid; return id && Y3.has(id) ? id : null; };
function attachStages() {
  B.st = B.st || {};
  $$('#bt .pic.y3p').forEach(p => {
    const i = +p.dataset.pi, u = B.u[i], id = u3d(u); if (!id) return;
    let S0 = B.st[i];
    if (!S0) { const box = document.createElement('div'); box.className = 'y3box'; const allies = B.u.filter(x => x.side === 'a'), k = allies.indexOf(u);
      /* three angles, turned towards the middle of the party */
      const n = allies.length, home = u.side === 'a' ? (n === 1 ? 'front' : n === 2 ? ['three', 'threeL'][k] : ['three', 'front', 'threeL'][k % 3]) : 'front';
      S0 = B.st[i] = { box, home, stage: null }; p.prepend(box); S0.stage = Y3.mount(box, id, { face: home, home, still: heroFull(id), top: 1.08 }); }
    else if (S0.box.parentNode !== p) p.prepend(S0.box);
  });
}
const unitEl = u => $('.u[data-i="' + B.u.indexOf(u) + '"]');
const unitStage = u => { const S0 = B.st && B.st[B.u.indexOf(u)]; return S0 && S0.stage && S0.stage.actor ? S0 : null; };
async function actAnim(u, kind) {
  const el = unitEl(u); if (el && SET.motion) { el.classList.remove('atk', 'cast'); void el.offsetWidth; el.classList.add(kind === 'attack' ? 'atk' : 'cast'); setTimeout(() => el && el.classList.remove('atk', 'cast'), 650); }
  const S0 = unitStage(u);
  if (S0) { const st = S0.stage, a = Y3.pickMove ? Y3.pickMove(kind === 'attack' ? 'attack' : 'skill', u.id) : (kind === 'attack' ? 'attack' : 'skill'); st.actor.setFace(kind === 'attack' ? (S0.home === 'threeL' ? 'sideL' : 'side') : 'front'); st.play(a);
    setTimeout(() => { if (st.actor && st.actor.anim !== 'ko') st.actor.setFace(S0.home); }, (Y3.ANIM[a].d * 1000 + 150) / bSpd()); }
  if (kind !== 'attack') fx(u, 'aura', u.e);
  if (S0) fx(u, 'stars', u.e);
  await wait(S0 ? (kind === 'attack' ? 430 : 620) : (kind === 'attack' ? 300 : 420));
}
function hitAnim(d, crit, el, sk) {
  fx(d, sk ? 'magic' : 'slash', el, crit); sfx(crit ? 'impact2' : 'impact');
  const e = unitEl(d); if (e && SET.motion) { e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); }
  const S0 = unitStage(d); if (!S0) return;
  if (d.hp <= 0) { S0.stage.actor.setFace('front'); S0.stage.play('ko'); }
  else { S0.stage.actor.setFace('front'); S0.stage.play('hit', { onEnd: () => S0.stage.actor && S0.stage.actor.setFace(S0.home) }); }
}
function fx(u, kind, el, big) {
  const p = $('.u[data-i="' + B.u.indexOf(u) + '"] .pic'); if (!p || !SET.motion) return;
  const c = (ELEM[el] || ELEM.none).c, f = document.createElement('div');
  f.className = 'fx ' + kind + (big ? ' big' : ''); f.style.setProperty('--c', c); f.style.setProperty('--r', (Math.random() * 50 - 25) + 'deg');
  p.appendChild(f); setTimeout(() => f.remove(), 700);
}
function winPose() { if (!B || !B.st) return; for (const [i, S0] of Object.entries(B.st)) { const u = B.u[i]; if (u && u.side === 'a' && u.hp > 0 && S0.stage && S0.stage.actor) { S0.stage.actor.setFace('front'); S0.stage.actor.setEx('h'); S0.stage.play(Y3.pickMove ? Y3.pickMove('win', u.id) : 'win'); } } }
