/* ===================== monsters (pets) + party ===================== */
const EVO_LV = [10, 25], EVO_GEM = [6, 24];
function randomSpecies() {
  const open = REGIONS.filter(r => S.ch >= r.ch).flatMap(r => r.foes);
  return pick(open.length ? open : ['slime', 'mush', 'wisp', 'bat']);
}
function addPet(sp, lv = 1, q) {
  if (S.pets.length >= BAL.petMax) return null;
  const p = { uid: S.uid++, sp, lv: Math.max(1, Math.min(lv, lvCap())), xp: 0, evo: 0, q: q == null ? rollQ() : q }; S.pets.push(p); S.stats.caught++;
  S.story.flags.pets = (S.story.flags.pets || 0) + 1; return p;
}
const petName = p => p.nick || SPECIES[p.sp].evo[p.evo];
function petStats(p) {
  const Sp = SPECIES[p.sp], m = (1 + 0.1 * (p.lv - 1)) * [1, 1.3, 1.65][p.evo] * QUAL[p.q == null ? 1 : p.q].m;
  return { hp: Math.round(Sp.st[0] * m), atk: Math.round(Sp.st[1] * m), def: Math.round(Sp.st[2] * m), spd: Math.round(Sp.st[3] * (1 + 0.02 * (p.lv - 1))) };
}
function canEvolve(p) { return p.evo < 2 && p.lv >= EVO_LV[p.evo]; }
function petsEvolvable() { return S.pets.filter(p => canEvolve(p) && S.res.gem >= EVO_GEM[p.evo]).length; }
const inParty = (k, id) => S.party.some(x => x.k === k && x.id === id);
const inSup = uid => (S.support || []).includes(uid);
function supToggle(uid) {
  S.support = (S.support || []).filter(u => S.pets.some(p => p.uid === u));
  const i = S.support.indexOf(uid); if (i >= 0) { S.support.splice(i, 1); return true; }
  if (inParty('p', uid)) { toast('它已经在出战队伍里了'); return false; }
  if (S.support.length >= BAL.supMax) { toast('后援最多 ' + BAL.supMax + ' 只'); return false; }
  S.support.push(uid); return true;
}
/* what a support monster does at the start of each round (about half power) */
function supKind(sp) { const k = SKILLS[SPECIES[sp].sk].kind; return k === 'heal' || k === 'healall' ? 'heal' : k === 'shield' ? 'shield' : ['debuff', 'stun', 'dot'].includes(k) ? 'debuff' : 'dmg'; }
const SUP_TXT = { dmg: '每回合开始时朝敌人放一发魔法弹', heal: '每回合开始时给最虚弱的队友回血', shield: '每回合开始时给最虚弱的队友加护盾', debuff: '每回合开始时让一个敌人虚弱' };
function partyToggle(k, id) {
  const i = S.party.findIndex(x => x.k === k && x.id === id);
  if (i >= 0) { if (S.party.length <= 1) { toast('队伍里至少要有一位'); return false; } S.party.splice(i, 1); return true; }
  if (S.party.length >= BAL.partyMax) { toast('队伍最多 ' + BAL.partyMax + ' 位，先让谁下来'); return false; }
  if (k === 'p' && inSup(id)) S.support = S.support.filter(u => u !== id);
  S.party.push({ k, id }); return true;
}
function partyHtml() {
  let h = '<div class="party">';
  for (let i = 0; i < BAL.partyMax; i++) {
    const m = S.party[i];
    if (!m) { h += '<div class="pslot">空位</div>'; continue; }
    if (m.k === 'h') h += '<div class="pslot full" data-ph="' + m.id + '"><img src="' + heroFull(m.id) + '"><div class="nm">' + HEROES[m.id].n + ' Lv' + heroLv(m.id) + '</div></div>';
    else { const p = S.pets.find(x => x.uid === m.id); if (!p) continue; h += '<div class="pslot" data-pp="' + p.uid + '"><img class="pet" src="' + petImg(p.sp, p.evo) + '"><div class="nm">' + petName(p) + ' Lv' + p.lv + '</div></div>'; }
  }
  h += '<button class="pslot rec" data-rec="1">⚡<div class="nm">一键编队</div></button></div>';
  const sup = (S.support || []).map(u => S.pets.find(p => p.uid === u)).filter(Boolean);
  h += '<div class="supline"><span class="small dim">后援魔物</span>';
  for (let i = 0; i < BAL.supMax; i++) { const p = sup[i]; h += p ? '<div class="sslot" data-pp="' + p.uid + '"><img src="' + petImg(p.sp, p.evo) + '"><span>' + petName(p) + '<small>' + SUP_TXT[supKind(p.sp)].replace('每回合开始时', '') + '</small></span></div>' : '<div class="sslot empty">空 · 在魔物详情里设为后援</div>'; }
  return h + '</div>' + partyInfoHtml();
}
function bindParty() { $$('[data-ph]').forEach(b => b.onclick = () => heroSheet(b.dataset.ph)); $$('[data-pp]').forEach(b => b.onclick = () => petSheet(+b.dataset.pp));
  $$('[data-rec]').forEach(b => b.onclick = () => { recommendParty(); render(); }); }
let petSort = 'lv';
const PET_SORT = { lv: '等级', sp: '种类', pw: '战力', el: '属性' };
function petPower(p) { const s = petStats(p); return Math.round(s.hp / 4 + s.atk * 2 + s.def * 1.5 + s.spd); }
function matchupTxt(e) {
  const K = Object.keys(ELEM).filter(k => k !== 'none'), up = K.filter(k => elemMul(e, k) > 1), dn = K.filter(k => elemMul(k, e) > 1);
  return up.length || dn.length ? '<div class="small" style="margin-top:4px">' + (up.length ? '克制 ' + up.map(elTag).join(' ') : '') + (dn.length ? '　怕 ' + dn.map(elTag).join(' ') : '') + '</div>' : '<div class="small dim" style="margin-top:4px">无属性：不克制也不怕谁</div>';
}
function renderPets() {
  const L = S.pets.slice().sort((a, b) => petSort === 'lv' ? b.lv - a.lv : petSort === 'pw' ? petPower(b) - petPower(a) : petSort === 'el' ? SPECIES[a.sp].e.localeCompare(SPECIES[b.sp].e) || b.lv - a.lv : a.sp.localeCompare(b.sp) || b.lv - a.lv);
  let h = '<div class="sec">出战队伍（伙伴和魔物混编，最多 ' + BAL.partyMax + ' 位）</div>' + partyHtml() +
    '<div class="sec">魔物 ' + S.pets.length + ' / ' + BAL.petMax + '<button class="btn sm" id="pSort" style="margin-left:auto">按' + PET_SORT[petSort] + ' ⇅</button></div>';
  if (!S.pets.length) h += '<div class="card small dim" style="text-align:center;padding:24px">还没有魔物。<br>去「出征」把野生魔物打到残血，再丢一个契约灯笼 🪔 就能收服。<br>当铺偶尔也会收到魔物蛋。</div>';
  else h += '<div class="grid" data-pg="pets">' + L.map(p => '<div class="pcard" data-p="' + p.uid + '">' + (inParty('p', p.uid) ? '<span class="pt">出战</span>' : inSup(p.uid) ? '<span class="pt sp">后援</span>' : '') + (p.lock ? '<span class="lk">🔒</span>' : '') + '<span class="qb" style="color:' + QUAL[p.q == null ? 1 : p.q].c + '">' + QUAL[p.q == null ? 1 : p.q].n + '</span><img src="' + petImg(p.sp, p.evo) + '"><div class="nm">' + elTag(SPECIES[p.sp].e) + ' ' + petName(p) + '</div><div class="lv">Lv' + p.lv + (canEvolve(p) ? ' <span class="gold">可进化</span>' : '') + '</div></div>').join('') + '</div>';
  h += '<div class="sec">图鉴 ' + Object.keys(SPECIES).filter(k => S.story.flags['dex_' + k]).length + ' / ' + Object.keys(SPECIES).length + '</div><div class="grid dex">' +
    Object.keys(SPECIES).map(k => '<div class="pcard" data-dx="' + k + '" style="padding:2px" title="' + SPECIES[k].n + '"><img src="' + petImg(k, 0) + '" style="' + (S.story.flags['dex_' + k] ? '' : 'filter:brightness(0) opacity(.4)') + '"></div>').join('') + '</div>';
  $('#main').innerHTML = h; bindParty();
  $$('[data-p]').forEach(b => b.onclick = () => petSheet(+b.dataset.p));
  $('#pSort').onclick = () => { const k = Object.keys(PET_SORT); petSort = k[(k.indexOf(petSort) + 1) % k.length]; sfx('tap'); renderPets(); };
  $$('[data-dx]').forEach(b => b.onclick = () => { const k = b.dataset.dx, Sp = SPECIES[k], rs = REGIONS.filter(r => r.foes.includes(k)).map(r => r.n);
    toast(S.story.flags['dex_' + k] ? elTag(Sp.e) + ' <b>' + Sp.n + '</b> · ' + (rs.length ? '出没：' + rs.join('、') : '只在当铺的蛋里见过') : '？？？ · ' + (rs.length ? '传闻出没于「' + rs[0] + '」' : '也许会从当铺的蛋里孵出来')); });
  fitGrid();
}
function petSheet(uid) {
  const p = S.pets.find(x => x.uid === uid); if (!p) return;
  const Sp = SPECIES[p.sp], st = petStats(p), K = SKILLS[Sp.sk], ip = inParty('p', uid);
  const ev = p.evo < 2 ? '<button class="btn ' + (canEvolve(p) && S.res.gem >= EVO_GEM[p.evo] ? 'pri' : 'no') + '" id="pEvo">✨ 进化成「' + Sp.evo[p.evo + 1] + '」<small>Lv' + EVO_LV[p.evo] + ' · 💎' + EVO_GEM[p.evo] + '</small></button>' : '<span class="small gold">已是最终形态</span>';
  sheet(H(petName(p), elTag(Sp.e)) +
    '<div class="row"><img src="' + petImg(p.sp, p.evo) + '" style="width:120px;height:120px"><div class="grow small">' +
    '<div>Lv <b>' + p.lv + '</b> / ' + lvCap() + '</div><div class="bar"><i style="width:' + Math.round(p.xp / xpNeed(p.lv) * 100) + '%"></i></div>' +
    '<div style="margin-top:6px">生命 ' + st.hp + ' · 攻击 ' + st.atk + '<br>防御 ' + st.def + ' · 速度 ' + st.spd + '</div><div class="dim" style="margin-top:4px">' + Sp.d + '</div>' + matchupTxt(Sp.e) + '</div></div>' +
    '<div class="card" style="margin-top:8px"><b>' + K.n + '</b> <span class="small dim">冷却 ' + K.cd + ' 回合' + (p.evo ? ' · 进化后技能 +' + p.evo * 12 + '%' : '') + '</span><div class="small">' + K.d + '</div>' +
    '<div class="small" style="margin-top:6px"><b>特性「' + TRAITS[p.sp].n + '」' + (p.evo >= 2 ? '<span class="gold">·觉醒</span>' : '') + '</b> ' + TRAITS[p.sp].d + (p.evo >= 2 ? '（效果 ×1.5）' : '<span class="dim">（最终形态觉醒，效果 ×1.5）</span>') + '</div>' +
    '<div class="small" style="margin-top:4px">资质 <b style="color:' + QUAL[p.q == null ? 1 : p.q].c + '">' + QUAL[p.q == null ? 1 : p.q].n + '</b> <span class="dim">全属性 ×' + QUAL[p.q == null ? 1 : p.q].m + ' · 精英魔物收服后资质更高</span></div></div>' +
    '<div class="opts"><div class="row"><button class="btn grow ' + (ip ? 'red' : 'ok') + '" id="pParty">' + (ip ? '下阵' : '上阵') + '</button><button class="btn grow ' + (inSup(uid) ? 'red' : '') + '" id="pSup">' + (inSup(uid) ? '撤下后援' : '设为后援') + '<small>' + SUP_TXT[supKind(p.sp)] + '</small></button></div>' + ev +
    '<div class="row"><button class="btn sm grow" id="pName">✎ 起名</button><button class="btn sm grow ' + (p.lock ? 'ok' : '') + '" id="pLock">' + (p.lock ? '🔒 已锁定' : '🔓 锁定') + '</button><button class="btn sm red grow" id="pFree">放生<small>得 🔥' + fmt(p.lv * 20 * (p.evo + 1)) + '</small></button></div></div>');
  $('#pParty').onclick = () => { if (partyToggle('p', uid)) { sfx('tap'); save(); petSheet(uid); render(); } };
  $('#pSup').onclick = () => { if (supToggle(uid)) { sfx('tap'); save(); petSheet(uid); render(); } };
  if ($('#pEvo')) $('#pEvo').onclick = () => {
    if (!canEvolve(p)) return toast('要先升到 Lv' + EVO_LV[p.evo]); if (!spend({ gem: EVO_GEM[p.evo] })) return toast('魔晶不够：需要 ' + EVO_GEM[p.evo]);
    p.evo++; sfx('evolve'); toast('✨ 进化成了「' + Sp.evo[p.evo] + '」！'); save(); petSheet(uid); render();
  };
  $('#pName').onclick = async () => { const n = await askText('给它起个名字', petName(p), 6); if (n != null) { p.nick = n || undefined; save(); render(); } petSheet(uid); };
  $('#pLock').onclick = () => { p.lock = p.lock ? undefined : 1; sfx('tap'); save(); petSheet(uid); render(); };
  let arm = 0; $('#pFree').onclick = e => {
    if (p.lock) return toast('它被锁定了，先解锁才能放生');
    if (ip && S.party.length <= 1) return toast('它是队里唯一的一位');
    if (!arm) { arm = 1; e.currentTarget.innerHTML = '再点一次确认'; return; }
    S.party = S.party.filter(x => !(x.k === 'p' && x.id === uid)); S.pets = S.pets.filter(x => x.uid !== uid); addRes('soul', p.lv * 20 * (p.evo + 1)); sfx('coin'); save(); closeSheet(); render();
  };
}
