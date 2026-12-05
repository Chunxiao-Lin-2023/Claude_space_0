/* ===================== battle: 3v3 turn based with intents, capture, potions ===================== */
let B = null;
const STN = { weak: '虚弱', expose: '破甲', slow: '迟缓', burn: '灼烧', curse: '诅咒', stun: '眩晕', rage: '振奋', taunt: '嘲讽', def: '防御', guard: '守护', broken: '破绽' };
function mkAlly(m) {
  if (m.k === 'h') { const Hh = HEROES[m.id], st = heroStats(m.id);
    return { side: 'a', k: 'h', id: m.id, n: Hh.n, img: face(m.id, 'n'), por: 1, e: Hh.e, max: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd, sk: Hh.sk, slm: 1 + 0.12 * (st.sl - 1), cd: 1, st: [], crit: m.id === 'yanli' ? 0.25 : 0.1, lv: heroLv(m.id) }; }
  const p = S.pets.find(x => x.uid === m.id); if (!p) return null; const st = petStats(p);
  const T = TRAITS[p.sp], tp = p.evo >= 2 ? 1.5 : 1;
  return { side: 'a', k: 'p', uid: p.uid, sp: p.sp, n: petName(p), img: petImg(p.sp, p.evo), e: SPECIES[p.sp].e, max: st.hp, hp: st.hp, atk: st.atk, def: Math.round(st.def * (1 + (T.defm || 0) * tp)), spd: Math.round(st.spd * (1 + (T.spdm || 0) * tp)), sk: SPECIES[p.sp].sk, slm: 1, skm: 1 + 0.12 * p.evo, cd: 1, st: [], crit: 0.1 + (T.crit || 0) * tp, lv: p.lv, tr: T, tp };
}
function mkFoe(def, lv, boss) {
  /* def: species id | 'hero:<id>' | 'cust:<face>' | raider object */
  let u;
  if (typeof def === 'object') { const m = 1 + 0.11 * (lv - 1); u = { n: def.n, img: def.art === 'adv' ? ART('adv' + ri(0, 23)) : face(def.art.replace(/_n$/, ''), 'a'), por: 1, e: def.e, max: Math.round(def.st[0] * m), atk: Math.round(def.st[1] * m), def: Math.round(def.st[2] * m), spd: def.st[3], sk: def.sk, lead: def.lead }; }
  else if (def.startsWith('hero:')) { const id = def.slice(5), Hh = HEROES[id], m = 1 + 0.11 * (lv - 1); u = { boss: 1, n: Hh.n, hid: id, img: face(id, 'a'), por: 1, e: Hh.e, max: Math.round(Hh.st[0] * m * 2.6), atk: Math.round(Hh.st[1] * m * 1.05), def: Math.round(Hh.st[2] * m), spd: Hh.st[3], sk: Hh.sk, charge: 'boss_slam' }; }
  else if (def.startsWith('cust:')) { const m = 1 + 0.11 * (lv - 1); u = { boss: 1, n: boss || '恶霸', img: face(def.slice(5), 'n'), por: 1, e: 'dark', max: Math.round(170 * m * 2.4), atk: Math.round(21 * m), def: Math.round(13 * m), spd: 11, sk: 'bite', charge: 'boss_slam' }; }
  else { const Sp = SPECIES[def], evo = lv >= 30 ? 2 : lv >= 14 ? 1 : 0, m = (1 + 0.1 * (lv - 1)) * [1, 1.3, 1.65][evo] * 0.92; u = { n: Sp.evo[evo], sp: def, evo, img: petImg(def, evo), e: Sp.e, max: Math.round(Sp.st[0] * m), atk: Math.round(Sp.st[1] * m), def: Math.round(Sp.st[2] * m), spd: Sp.st[3], sk: Sp.sk, wild: 1 }; }
  return Object.assign(u, { side: 'f', hp: u.max, st: [], cd: ri(0, 1), crit: 0.08, lv, slm: 1 });
}
const alive = s => B.u.filter(x => x.side === s && x.hp > 0);
const stv = (u, k) => u.st.filter(x => x.k === k).reduce((a, x) => a + x.v, 0);
const has = (u, k) => u.st.some(x => x.k === k);
function addSt(u, k, t, v) { const o = u.st.find(x => x.k === k); if (o) { o.t = Math.max(o.t, t); o.v = Math.max(o.v, v); } else u.st.push({ k, t, v }); }
function effSpd(u) { return u.spd * (1 - stv(u, 'slow')); }
function startBattle(cfg) {
  return new Promise(res => {
    const al = S.party.map(mkAlly).filter(Boolean);
    music('battle'); B = { cfg, u: [...al, ...cfg.foes], round: 0, res, auto: SET.autoBattle, busy: false, tgt: null, log: '', caught: [], over: false, potUsed: 0, gauge: 0, dmg: new Map(), heal: new Map(), order: [], oi: 0, lead: null };
    setupParty(al, cfg.foes); setupSupport(al, cfg.foes);
    const bt = $('#bt'); bt.classList.add('on');
    bt.innerHTML = '<div class="bbg" style="background:radial-gradient(120% 70% at 50% 20%,' + (cfg.bg ? cfg.bg[1] : '#3a2458') + ',' + (cfg.bg ? cfg.bg[0] : '#120d1c') + ')"></div>' +
      '<div class="btop"><span class="t">' + esc(cfg.title) + '</span><span id="bRound" class="dim"></span><button class="btn sm" id="bSpd"></button><button class="btn sm" id="bAuto"></button>' + (cfg.flee !== false ? '<button class="btn sm" id="bFlee">撤退</button>' : '') + '</div>' +
      '<div class="tl" id="bTl"></div><div class="side" id="sF"></div><div class="bmid"><div class="blog" id="bLog"></div></div><div class="side" id="sA"></div><div class="bacts" id="bActs"></div>';
    $('#bSpd').onclick = () => { SET.bspd = (bSpd() % 3) + 1; saveSet(); drawBattle(); };
    $('#bAuto').onclick = () => { B.auto = !B.auto; SET.autoBattle = B.auto ? 1 : 0; saveSet(); drawBattle(); if (B.auto && B.waiting) { const w = B.waiting; B.waiting = null; w(aiAct(B.cur)); } };
    if ($('#bFlee')) $('#bFlee').onclick = () => { let a = $('#bFlee'); if (a.dataset.arm) { endBattle(false, true); } else { a.dataset.arm = 1; a.textContent = '再点确认'; } };
    planIntents(); drawBattle(); setTimeout(loop, 500);
  });
}
function unitHtml(u, i) {
  const pct = Math.max(0, u.hp / u.max * 100), sh = stv(u, 'shield'), cap = B.cfg.capture && u.side === 'f' && u.wild && u.hp > 0 && u.hp / u.max <= 0.5;
  const it = u.side === 'f' && u.hp > 0 && u.intent ? '<div class="it ' + (u.intent.big ? 'big' : '') + '">' + u.intent.txt + '</div>' : '';
  return '<div class="u ' + (u.side === 'a' ? 'ally' : 'foe') + (u.hp <= 0 ? ' dead' : '') + (B.cur === u && !B.over ? ' act' : '') + (B.tgt === u ? ' tgt' : '') + (cap ? ' cap' : '') + (u3d(u) ? ' y3u' : '') + '" data-i="' + i + '">' + it +
    '<div class="pic' + (u3d(u) ? ' y3p' : '') + '" data-pi="' + i + '">' + (u3d(u) ? '' : '<img class="' + (u.por ? 'por' : '') + '" src="' + u.img + '">') + '<div class="sts">' + u.st.filter(s => STN[s.k]).map(s => '<i>' + STN[s.k] + s.t + '</i>').join('') + '</div></div>' +
    '<div class="nm">' + elTag(u.e) + (u.elite ? '<span class="eli">' + u.elite.n + '</span>' : '') + (u.side === 'f' && u.hp > 0 && B.waiting && B.cur && B.cur.side === 'a' ? (elemMul(B.cur.e, u.e) > 1 ? '<span class="adv">克</span>' : elemMul(B.cur.e, u.e) < 1 ? '<span class="dis">抗</span>' : '') : '') + '<b>' + esc(u.n) + '</b><span class="dim">' + u.lv + '</span></div>' +
    '<div class="hp"><i style="width:' + pct + '%"></i>' + (sh ? '<em style="width:' + Math.min(100, sh / u.max * 100) + '%"></em>' : '') + '</div>' + (u.side === 'f' && u.hp > 0 ? '<div class="brk"><i style="width:' + Math.min(100, (u.brk || 0) / brkMax(u) * 100) + '%"></i></div>' : '') + '<div class="ht"><span>' + Math.max(0, Math.ceil(u.hp)) + '/' + u.max + '</span>' + (u.side === 'a' && u.cd > 0 ? '<span>技 ' + u.cd + '</span>' : u.side === 'a' ? '<span class="gold">技 OK</span>' : '') + '</div></div>';
}
function drawBattle() {
  if (!B) return;
  $('#sF').innerHTML = B.u.map((u, i) => u.side === 'f' ? unitHtml(u, i) : '').join('');
  $('#sA').innerHTML = B.u.map((u, i) => u.side === 'a' ? unitHtml(u, i) : '').join('');
  $('#sA').classList.toggle('many', B.u.filter(u => u.side === 'a').length > 3); $('#sF').classList.toggle('many', B.u.filter(u => u.side === 'f').length > 3);
  attachStages();
  $('#bRound').textContent = '第 ' + Math.max(1, B.round) + ' 回合'; $('#bAuto').textContent = B.auto ? '⏸ 手动' : '▶ 自动'; $('#bSpd').textContent = '⏩ ' + bSpd() + '×';
  const rest = B.order.slice(B.oi).filter(x => x.hp > 0); $('#bTl').innerHTML = '<span class="dim">出手</span>' + rest.slice(0, 7).map((x, i) => '<img class="' + (x.side === 'a' ? 'a' : 'f') + (i === 0 && B.cur === x ? ' now' : '') + '" src="' + x.img + '">').join('');
  $('#bAuto').classList.toggle('ok', B.auto);
  $$('#sF .u').forEach(e => e.onclick = () => { const u = B.u[+e.dataset.i]; if (u.hp > 0) { B.tgt = u; sfx('tap'); drawBattle(); } });
  drawActs();
}
function drawActs() {
  const A = $('#bActs'), u = B.cur;
  /* keep the action bar's height while a unit acts, so the field does not jump */
  if (!B.waiting || !u) { if (A.offsetHeight > 40 && !B.auto) A.style.minHeight = A.offsetHeight + 'px'; else A.style.minHeight = ''; A.innerHTML = '<div class="who">' + (B.auto ? '自动战斗中……点「手动」接手' : '……') + '</div>'; return; }
  const K = SKILLS[u.sk], ready = u.cd <= 0, t = B.tgt && B.tgt.hp > 0 ? B.tgt : null;
  const capOk = B.cfg.capture && t && t.wild && t.hp / t.max <= 0.5;
  const ultOk = canUlt(u), ug = ROLE_G[(HEROES[u.id] || {}).role], pv = t ? est(u, t, 1) : 0;
  A.innerHTML = gaugeHtml() + '<div class="who">轮到 <b>' + esc(u.n) + '</b> · 目标：' + (t ? esc(t.n) + '（点敌人可换）' : '自动') + '</div>' +
    '<div class="rw">' + (u.k === 'h' && ug ? '<button class="btn ' + (ultOk ? 'ult' : 'no') + '" data-a="ult">★ ' + ULT[ug].n + '<small>' + (ultOk ? '奥义 · 能量满' : (S.heroes[u.id].bond || 0) < 3 ? '羁绊 ♥3 解锁' : '奥义 ' + Math.floor(B.gauge) + '/100') + '</small></button>' : '') + '<button class="btn" data-a="hit">⚔ 攻击<small>' + (t ? '预计 ' + pv : Math.round(u.atk)) + '</small></button><button class="btn ' + (ready ? 'pri' : 'no') + '" data-a="sk">✦ ' + K.n + '<small>' + (ready ? K.d.slice(0, 10) : '冷却 ' + u.cd) + '</small></button><button class="btn" data-a="def">🛡 防御<small>受伤减半</small></button></div>' +
    '<div class="rw">' + (B.cfg.capture ? '<button class="btn ' + (capOk && S.res.lantern ? 'ok' : 'no') + '" data-a="cap">🪔 收服<small>' + (t && t.wild ? (t.hp / t.max <= 0.5 ? '成功率 ' + Math.round(capChance(t) * 100) + '%' : '先打到半血以下') : '选一个野生魔物') + ' · 剩 ' + S.res.lantern + '</small></button>' : '') +
    '<button class="btn ' + (S.res.potion ? '' : 'no') + '" data-a="pot">🧪 回魂药<small>不占回合 · 剩 ' + S.res.potion + '</small></button></div>';
  $$('#bActs [data-a]').forEach(b => b.onclick = () => {
    const a = b.dataset.a; if (!B.waiting) return;
    if (a === 'sk' && !ready) return toast('技能还在冷却');
    if (a === 'ult' && !canUlt(u)) return toast((S.heroes[u.id].bond || 0) < 3 ? '和她的羁绊到 ♥3 才能用奥义' : '奥义能量还没满');
    if (a === 'pot') return usePotion(lowestAlly());
    if (a === 'cap') { if (!S.res.lantern) return toast('没有契约灯笼了'); if (!t || !t.wild) return toast('先点选一个野生魔物'); if (t.hp / t.max > 0.5) return toast('要先把它打到半血以下'); }
    const w = B.waiting; B.waiting = null; sfx('tap'); w({ a, t });
  });
}
const lowestAlly = () => alive('a').sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
function usePotion(u) {
  if (!S.res.potion) return toast('没有回魂药了'); if (!u) return;
  S.res.potion--; const h = Math.round(u.max * 0.45); u.hp = Math.min(u.max, u.hp + h); sfx('heal'); float(u, '+' + h, 'h'); setLog('🧪 ' + u.n + ' 喝下回魂药，回复 ' + h); drawBattle(); save();
}
function capChance(t) { const r = SPECIES[t.sp] ? SPECIES[t.sp].r : 2; return clamp(0.3 + 0.65 * (1 - t.hp / t.max) - 0.07 * (r - 1) + (t.evo ? -0.08 * t.evo : 0), 0.08, 0.95); }
function setLog(h) { B.log = h; const e = $('#bLog'); if (e) e.innerHTML = h; }
function float(u, txt, cls) { const i = B.u.indexOf(u); const e = $('.u[data-i="' + i + '"] .pic'); if (!e) return; const f = document.createElement('div'); f.className = 'flt ' + (cls || ''); f.textContent = txt; f.style.left = (40 + Math.random() * 20) + '%'; e.appendChild(f); setTimeout(() => f.remove(), 900); }
function shake(u) { const i = B.u.indexOf(u); const e = $('.u[data-i="' + i + '"]'); if (e && SET.motion) { e.classList.remove('hurt'); void e.offsetWidth; e.classList.add('hurt'); } }
function banner(t, foe) { const b = document.createElement('div'); b.className = 'banner' + (foe ? ' f' : ''); b.textContent = t; $('#bt').appendChild(b); setTimeout(() => b.remove(), 900); }
const bSpd = () => SET.bspd || (SET.fast ? 2 : 1);
const wait = ms => sleep(ms / bSpd());
function pickTarget(att, pool) {
  const tt = pool.filter(x => has(x, 'taunt')); if (tt.length) return tt[0];
  if (att.side === 'f') { const w = pool.map(x => 1 + (1 - x.hp / x.max) * 1.5); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; } return pool[0]; }
  return pool.slice().sort((a, b) => (elemMul(att.e, b.e) - elemMul(att.e, a.e)) || (a.hp - b.hp))[0];
}
function planIntents() {
  for (const f of alive('f')) {
    if (f.charging) { f.intent = { txt: '⚠ ' + SKILLS[f.charge].n + '！全体', big: 1, k: 'release' }; continue; }
    if (f.charge && f.cd <= 0 && f.hp < f.max * 0.85 && Math.random() < 0.6) { f.intent = { txt: '⚠ 蓄力：' + SKILLS[f.charge].n, big: 1, k: 'charge' }; continue; }
    const K = SKILLS[f.sk]; const useSk = f.cd <= 0 && Math.random() < 0.75;
    const tg = pickTarget(f, alive('a'));
    const one = tg && ['dmg', 'dot', 'debuff', 'stun', 'drain', 'taunt'].includes(K.kind);
    f.intent = useSk ? { k: 'sk', txt: '✦' + K.n + (['aoe', 'healall', 'shield', 'multi'].includes(K.kind) && !K.self ? '·全体' : tg ? '→' + tg.n : '') + (one ? ' ~' + est(f, tg, K.m) : ''), t: tg } : { k: 'hit', txt: '⚔→' + (tg ? tg.n + ' ~' + est(f, tg, 1) : ''), t: tg };
  }
}
async function loop() {
  while (B && !B.over) {
    B.round++; planIntents();
    const order = B.u.filter(x => x.hp > 0).sort((a, b) => effSpd(b) - effSpd(a) || (a.side === 'a' ? -1 : 1));
    B.order = order; B.oi = 0; roundStart();
    for (const u of order) {
      if (!B || B.over) return; B.oi = order.indexOf(u); if (u.hp <= 0) continue;
      B.cur = u; u.st = u.st.filter(s => s.k !== 'def');
      /* dots */
      for (const s of u.st.filter(s => s.k === 'burn' || s.k === 'curse')) { const d = Math.max(1, Math.round(s.dmg || u.max * 0.04)); u.hp -= d; float(u, '-' + d, 'm'); }
      if (u.hp <= 0) { setLog(esc(u.n) + ' 倒下了'); onDown(u); drawBattle(); if (checkEnd()) return; await wait(400); continue; }
      if (has(u, 'stun')) { tickSt(u); setLog('💫 ' + esc(u.n) + ' 动弹不得'); drawBattle(); await wait(600); continue; }
      drawBattle();
      let act;
      if (u.side === 'a' && !B.auto) { act = await new Promise(r => { B.waiting = r; drawActs(); }); if (!B) return; }
      else if (u.side === 'a' && canUlt(u)) { await wait(300); act = { a: 'ult' }; }
      else { await wait(380); act = u.side === 'a' ? aiAct(u) : foeAct(u); }
      await doAct(u, act); tickSt(u); if (u.cd > 0) u.cd--;
      for (const x of B.u) if (x.hp <= 0 && !x.downed) onDown(x);
      drawBattle(); if (checkEnd()) return; await wait(520);
    }
  }
}
function tickSt(u) { u.st.forEach(s => { if (s.k !== 'shield' && s.k !== 'def') s.t--; }); u.st = u.st.filter(s => s.k === 'shield' ? s.v > 0 && s.t > 0 : s.t > 0); }
function aiAct(u) {
  const K = SKILLS[u.sk], al = alive('a'), low = lowestAlly();
  const br = alive('f').filter(f => has(f, 'broken')).sort((a, b) => a.hp - b.hp)[0];
  const pickT = act => (br && !B.tgt ? Object.assign(act, { t: br }) : act);
  if (S.res.potion && low && low.hp / low.max < 0.28 && B.potUsed < 2) { B.potUsed++; usePotion(low); }
  if (u.cd <= 0) {
    if (K.kind === 'heal' && low.hp / low.max > 0.75) return { a: 'hit' };
    if (K.kind === 'healall' && al.reduce((a, x) => a + x.hp / x.max, 0) / al.length > 0.8) return { a: 'hit' };
    if (K.kind === 'shield' && al.every(x => x.hp / x.max > 0.7) && !K.self) return { a: 'hit' };
    return pickT({ a: 'sk' });
  }
  const charging = alive('f').some(f => f.charging);
  if (charging && u.hp / u.max < 0.5 && Math.random() < 0.6) return { a: 'def' };
  return pickT({ a: 'hit' });
}
function foeAct(u) {
  const i = u.intent || { k: 'hit' };
  if (i.k === 'charge') return { a: 'charge' };
  if (i.k === 'release') return { a: 'release' };
  return { a: i.k === 'sk' ? 'sk' : 'hit', t: i.t && i.t.hp > 0 ? i.t : null };
}
function dmgCalc(a, d, m, pen = 0) {
  const def = d.def * (1 - stv(d, 'expose')) * (1 - pen) * (has(d, 'taunt') ? 1.5 : 1);
  const atk = a.atk * (1 - stv(a, 'weak')) * (1 + stv(a, 'rage'));
  let v = atk * m * a.slm * (m !== 1 && a.skm ? a.skm : 1) * 50 / (50 + def) * elemMul(a.e, d.e) * rnd(0.92, 1.08) * (1 + stv(d, 'broken'));
  if (a.tr && a.tr.big && (d.boss || d.elite)) v *= 1 + a.tr.big * a.tp;
  if (a.side === 'a' && m !== 1 && B.lead === 'skill') v *= 1.15;
  if (d.tr && d.tr.dr) v *= 1 - d.tr.dr * d.tp;
  const crit = Math.random() < a.crit + (a.side === 'a' ? B.aura || 0 : 0); if (crit) v *= 1.5;
  if (has(d, 'def')) v *= 0.5;
  return { v: Math.max(1, Math.round(v)), crit, el: elemMul(a.e, d.e) };
}
function hurt(d, v, src) {
  if (d.tr && d.tr.dodge && src && Math.random() < d.tr.dodge * d.tp) { float(d, '闪避', 's'); return 0; }
  let sh = d.st.find(s => s.k === 'shield');
  if (sh) { const ab = Math.min(sh.v, v); sh.v -= ab; v -= ab; if (ab) float(d, '盾-' + ab, 's'); }
  d.hp -= v; if (d.charging) { d.chargeDmg = (d.chargeDmg || 0) + v; if (d.chargeDmg >= d.max * 0.16) { d.charging = 0; d.chargeDmg = 0; d.cd = 3; float(d, '打断！', 'c'); banner('打断了蓄力！'); sfx('interrupt'); } }
  shake(d);
  if (d.side === 'a') gain(3); 
  if (src && src.hp > 0) {
    if (d.tr && d.tr.thorns) { const r = Math.max(1, Math.round(v * d.tr.thorns * d.tp)); src.hp -= r; float(src, '-' + r, 'm'); }
    if (d.tr && d.tr.onHurt && Math.random() < d.tr.onHurt[3] * d.tp) addSt(src, d.tr.onHurt[0], d.tr.onHurt[1], d.tr.onHurt[2]);
  }
  if (d.boss && !d.phase2 && d.hp > 0 && d.hp <= d.max * 0.5) { d.phase2 = 1; d.st = d.st.filter(s => !['weak', 'expose', 'slow', 'curse', 'burn'].includes(s.k)); addSt(d, 'rage', 99, 0.25); d.cd = 0; banner(d.n + ' 狂暴了！', 1); sfx('charge'); setLog('<span class="w">🔥 ' + esc(d.n) + ' 被逼急了：攻击 +25%，负面状态全部清除</span>'); }
  return v;
}
async function doAct(u, act) {
  const foes = alive(u.side === 'a' ? 'f' : 'a'), mates = alive(u.side);
  if (!foes.length) return;
  if (act.a === 'def') { addSt(u, 'def', 1, 1); setLog('🛡 ' + esc(u.n) + ' 摆好了防御架势'); float(u, '防御', 's'); return; }
  if (act.a === 'charge') { u.charging = 1; u.chargeDmg = 0; setLog('<span class="w">⚠ ' + esc(u.n) + ' 正在蓄力「' + SKILLS[u.charge].n + '」！防御，或者在它出手前打出足够伤害打断</span>'); banner(u.n + ' 蓄力', 1); sfx('charge'); return; }
  if (act.a === 'release') { u.charging = 0; u.cd = 4; const K = SKILLS[u.charge]; banner(K.n, 1); sfx('crit'); let tot = 0;
    for (const d of foes) { const r = dmgCalc(u, d, K.m), g = has(d, 'def'); tot += hurt(d, r.v, u); float(d, '-' + r.v, 'c');
      if (g && d.hp > 0 && u.hp > 0) { const c = dmgCalc(d, u, 0.6); hurt(u, c.v); float(u, '反击 -' + c.v, 'c'); gain(20); banner('完美防御！'); } }
    setLog('<span class="w">💥 ' + esc(u.n) + ' 释放「' + K.n + '」，共造成 ' + tot + ' 伤害</span>'); return; }
  if (act.a === 'cap') { return capture(u, act.t); }
  if (act.a === 'ult') { return doUlt(u); }
  const useSk = act.a === 'sk' && u.cd <= 0;
  const K = useSk ? SKILLS[u.sk] : SKILLS.hit;
  let t = act.t && act.t.hp > 0 && act.t.side !== u.side ? act.t : pickTarget(u, foes);
  if (u.side === 'a' && !act.t && B.tgt && B.tgt.hp > 0) t = B.tgt;
  if (has(t, 'taunt') === false) { const tt = foes.filter(x => has(x, 'taunt')); if (tt.length) t = tt[0]; }
  if (useSk) { u.cd = Math.max(1, K.cd + 1 - (u.cdm || 0)); banner(K.n, u.side === 'f'); sfx('magic'); await wait(250); }
  const k = K.kind;
  const applySt = d => { if (K.st) { const [sk, tt, v] = K.st; if (sk === 'burn' || sk === 'curse') { addSt(d, sk, tt, v); d.st.find(s => s.k === sk).dmg = Math.round(u.atk * v * u.slm); } else if (sk === 'rage') addSt(d, sk, tt, v); else addSt(d, sk, tt, v); } };
  if (['dmg', 'aoe', 'multi', 'dot', 'debuff', 'stun', 'drain', 'taunt'].includes(k)) await actAnim(u, useSk ? 'skill' : 'attack');
  else if (useSk) await actAnim(u, 'cast');
  const hitOne = (d, m, pen) => { const r = dmgCalc(u, d, m, pen); const v = hurt(d, r.v, u); if (!v) return 0; float(d, '-' + v + (r.el > 1 ? ' 克制' : ''), r.crit ? 'c' : ''); sfx(r.crit ? 'crit' : 'hit'); hitAnim(d, r.crit, u.e, useSk); afterHit(u, d, v, r, useSk); return v; };
  if (k === 'dmg') { const v = hitOne(t, K.m, K.pen || 0); setLog(esc(u.n) + (useSk ? ' 使出「' + K.n + '」' : ' 攻击') + ' → ' + esc(t.n) + ' ' + v); }
  else if (k === 'aoe') { let tot = 0; for (const d of foes) { tot += hitOne(d, K.m); applySt(d); } if (K.heal) for (const m of mates) { const h = Math.round(m.max * K.heal * 0.4); m.hp = Math.min(m.max, m.hp + h); float(m, '+' + h, 'h'); } setLog(esc(u.n) + ' 的「' + K.n + '」打中全体，共 ' + tot); }
  else if (k === 'multi') { let tot = 0; for (let i = 0; i < (K.n2 || 3); i++) { const pool = alive(u.side === 'a' ? 'f' : 'a'); if (!pool.length) break; const d = pick(pool); tot += hitOne(d, K.m); await wait(140); } setLog(esc(u.n) + ' 「' + K.n + '」连击，共 ' + tot); }
  else if (k === 'dot' || k === 'debuff') { const v = hitOne(t, K.m); applySt(t); setLog(esc(u.n) + ' 「' + K.n + '」→ ' + esc(t.n) + ' ' + v + '，' + STN[K.st[0]] + ' ' + K.st[1] + ' 回合'); }
  else if (k === 'stun') { const v = hitOne(t, K.m); const ok = Math.random() < K.p * (t.charge ? 0.5 : 1); if (ok && t.hp > 0) { addSt(t, 'stun', 1, 1); float(t, '眩晕', 's'); } setLog(esc(u.n) + ' 「' + K.n + '」→ ' + esc(t.n) + ' ' + v + (ok ? '，眩晕！' : '')); }
  else if (k === 'drain') { const v = hitOne(t, K.m); const h = Math.round(v * K.pct); u.hp = Math.min(u.max, u.hp + h); float(u, '+' + h, 'h'); setLog(esc(u.n) + ' 「' + K.n + '」吸取了 ' + h + ' 生命'); }
  else if (k === 'heal') { const m = mates.sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; const h = Math.round(u.atk * K.m * u.slm * 1.6); m.hp = Math.min(m.max, m.hp + h); track(B.heal, u, h); float(m, '+' + h, 'h'); applySt(m); sfx('heal'); setLog(esc(u.n) + ' 「' + K.n + '」给 ' + esc(m.n) + ' 回复 ' + h); }
  else if (k === 'healall') { let tot = 0; for (const m of mates) { const h = Math.round(u.atk * K.m * u.slm * 1.1); m.hp = Math.min(m.max, m.hp + h); tot += h; track(B.heal, u, h); float(m, '+' + h, 'h'); } sfx('heal'); setLog(esc(u.n) + ' 「' + K.n + '」全体回复'); }
  else if (k === 'shield') { const tg = K.self ? [u] : K.all ? mates : [mates.sort((a, b) => a.hp / a.max - b.hp / b.max)[0]]; for (const m of tg) { const v = Math.round(m.max * K.m * u.slm); addSt(m, 'shield', 3, v); float(m, '护盾 ' + v, 's'); } sfx('heal'); setLog(esc(u.n) + ' 「' + K.n + '」张开了护盾'); }
  else if (k === 'taunt') { addSt(u, 'taunt', 2, 1); const v = hitOne(t, K.m); setLog(esc(u.n) + ' 「' + K.n + '」吸引了所有敌人的注意'); }
  if (t && t.hp <= 0) float(t, '击倒', 'c');
  if (u.side === 'a' && u.k === 'h' && t && t.hp > 0 && ['dmg', 'dot', 'debuff', 'stun', 'drain', 'taunt'].includes(k)) await followUp(u, t);
}
function capture(u, t) {
  if (!t || t.hp <= 0 || !S.res.lantern) return;
  S.res.lantern--; sfx('throw'); sfx('lantern');
  const ok = Math.random() < capChance(t);
  if (ok) { t.hp = 0; t.caught = 1; B.caught.push(t); sfx('catch'); float(t, '收服！', 'c'); setLog('<span class="g">🪔 ' + esc(t.n) + ' 被收进了契约灯笼！</span>'); }
  else { float(t, '挣脱了', 'm'); setLog('🪔 灯笼晃了晃……' + esc(t.n) + ' 挣脱了'); }
  save();
}
function checkEnd() {
  if (!alive('f').length) { endBattle(true); return true; }
  if (!alive('a').length) { endBattle(false); return true; }
  return false;
}
async function endBattle(win, fled) {
  if (!B || B.over) return; B.over = 1; B.waiting = null; drawBattle(); if (win) winPose();
  const cfg = B.cfg, caught = B.caught; S.stats.battles++; if (win) S.stats.wins++;
  let rw = { soul: 0, gem: 0, xp: 0 };
  if (win) {
    const lvSum = cfg.foes.reduce((a, f) => a + f.lv, 0);
    const eli = cfg.foes.filter(f => f.elite).length;
    rw.xp = Math.round(lvSum * 7 * (cfg.xpMul || 1)); rw.soul = Math.round(lvSum * 9 * (cfg.soulMul || 1) * (1 + 0.6 * (S.ch - 1)) * (1 + 0.5 * eli)); rw.gem = (cfg.gem || (Math.random() < 0.25 ? 1 : 0)) + eli;
    rw.stars = 1 + (B.u.every(x => x.side !== 'a' || x.hp > 0) ? 1 : 0) + (B.round <= (cfg.foes.some(f => f.boss) ? 7 : 5) ? 1 : 0);
    rw.mvp = mvp();
    addRes('soul', rw.soul); addRes('gem', rw.gem);
    const ups = []; for (const m of S.party) { const o = m.k === 'h' ? S.heroes[m.id] : S.pets.find(p => p.uid === m.id); const isM = rw.mvp && (m.k === 'h' ? rw.mvp.id === m.id : rw.mvp.uid === m.id); if (o && giveXp(o, Math.round(rw.xp * (isM ? 1.2 : 1)))) ups.push(m.k === 'h' ? HEROES[m.id].n : petName(o)); }
    rw.ups = ups;
    for (const c of caught) { addPet(c.sp, c.lv, c.elite ? Math.max(2, rollQ(0.2)) : rollQ()); }
    for (const f of cfg.foes) if (f.sp) S.story.flags['dex_' + f.sp] = 1;
  }
  sfx(win ? 'win' : fled ? 'tap' : 'lose'); if (win && rw.ups && rw.ups.length) setTimeout(() => sfx('level'), 700);
  const card = '<div class="bres"><div class="card"><div style="font-size:1.6em;font-weight:800;color:' + (win ? 'var(--gold)' : '#ff9a8a') + '">' + (win ? '胜 利' : fled ? '撤 退' : '败 北') + '</div>' +
    (win ? '<div class="stars">' + '★★★'.slice(0, rw.stars) + '<i>' + '★★★'.slice(rw.stars) + '</i></div><div class="small dim">★ 胜利 · ★ 无人倒下 · ★ ' + (cfg.foes.some(f => f.boss) ? 7 : 5) + ' 回合内</div>' + mvpHtml(rw.mvp) + '<p>🔥 +' + fmt(rw.soul) + (rw.gem ? ' · 💎 +' + rw.gem : '') + ' · 经验 +' + rw.xp + '</p>' + (rw.ups.length ? '<p class="okc">⬆ ' + rw.ups.join('、') + ' 升级了</p>' : '') + (caught.length ? '<p class="gold">🪔 收服：' + caught.map(c => c.n).join('、') + '</p>' : '') + (cfg.winNote || '')
      : fled ? '<p class="dim">队伍退回了城里。</p>' : '<p class="dim">队伍被打回了城里。升级伙伴、换上克制属性的魔物、带上回魂药再来。</p>' + (cfg.loseNote || '')) +
    '<button class="btn pri w" id="bOk" style="margin-top:8px">继续</button></div></div>';
  await sleep(400); $('#bt').insertAdjacentHTML('beforeend', card); save();
  $('#bOk').onclick = () => { music('castle'); $('#bt').classList.remove('on'); $('#bt').innerHTML = ''; const r = B.res; const out = { win, fled, caught, rw, stars: rw.stars || 0 }; B = null; r(out); };
}
