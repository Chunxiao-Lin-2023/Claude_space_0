/* ===================== monsters (pets) + party ===================== */
const EVO_LV = [10, 25], EVO_GEM = [6, 24];
function randomSpecies() {
  const open = REGIONS.filter(r => S.ch >= r.ch).flatMap(r => r.foes);
  return pick(open.length ? open : ['slime', 'mush', 'wisp', 'bat']);
}
function addPet(sp, lv = 1) {
  if (S.pets.length >= BAL.petMax) return null;
  const p = { uid: S.uid++, sp, lv: Math.max(1, Math.min(lv, lvCap())), xp: 0, evo: 0 }; S.pets.push(p); S.stats.caught++;
  S.story.flags.pets = (S.story.flags.pets || 0) + 1; return p;
}
const petName = p => p.nick || SPECIES[p.sp].evo[p.evo];
function petStats(p) {
  const Sp = SPECIES[p.sp], m = (1 + 0.1 * (p.lv - 1)) * [1, 1.3, 1.65][p.evo];
  return { hp: Math.round(Sp.st[0] * m), atk: Math.round(Sp.st[1] * m), def: Math.round(Sp.st[2] * m), spd: Math.round(Sp.st[3] * (1 + 0.02 * (p.lv - 1))) };
}
function canEvolve(p) { return p.evo < 2 && p.lv >= EVO_LV[p.evo]; }
function petsEvolvable() { return S.pets.filter(p => canEvolve(p) && S.res.gem >= EVO_GEM[p.evo]).length; }
const inParty = (k, id) => S.party.some(x => x.k === k && x.id === id);
function partyToggle(k, id) {
  const i = S.party.findIndex(x => x.k === k && x.id === id);
  if (i >= 0) { if (S.party.length <= 1) { toast('队伍里至少要有一位'); return false; } S.party.splice(i, 1); return true; }
  if (S.party.length >= BAL.partyMax) { toast('队伍最多 ' + BAL.partyMax + ' 位，先让谁下来'); return false; }
  S.party.push({ k, id }); return true;
}
function partyHtml() {
  let h = '<div class="party">';
  for (let i = 0; i < BAL.partyMax; i++) {
    const m = S.party[i];
    if (!m) { h += '<div class="pslot">空位</div>'; continue; }
    if (m.k === 'h') h += '<div class="pslot" data-ph="' + m.id + '"><img src="' + face(m.id, 'n') + '"><div class="nm">' + HEROES[m.id].n + ' Lv' + heroLv(m.id) + '</div></div>';
    else { const p = S.pets.find(x => x.uid === m.id); if (!p) continue; h += '<div class="pslot" data-pp="' + p.uid + '"><img class="pet" src="' + petImg(p.sp, p.evo) + '"><div class="nm">' + petName(p) + ' Lv' + p.lv + '</div></div>'; }
  }
  return h + '</div>';
}
function bindParty() { $$('[data-ph]').forEach(b => b.onclick = () => heroSheet(b.dataset.ph)); $$('[data-pp]').forEach(b => b.onclick = () => petSheet(+b.dataset.pp)); }
let petSort = 'lv';
function renderPets() {
  const L = S.pets.slice().sort((a, b) => petSort === 'lv' ? b.lv - a.lv : a.sp.localeCompare(b.sp) || b.lv - a.lv);
  let h = '<div class="sec">出战队伍（伙伴和魔物混编，最多 ' + BAL.partyMax + ' 位）</div>' + partyHtml() +
    '<div class="sec">魔物 ' + S.pets.length + ' / ' + BAL.petMax + '<button class="btn sm" id="pSort" style="margin-left:auto">按' + (petSort === 'lv' ? '等级' : '种类') + '</button></div>';
  if (!S.pets.length) h += '<div class="card small dim" style="text-align:center;padding:24px">还没有魔物。<br>去「出征」把野生魔物打到残血，再丢一个契约灯笼 🪔 就能收服。<br>当铺偶尔也会收到魔物蛋。</div>';
  else h += '<div class="grid">' + L.map(p => '<div class="pcard" data-p="' + p.uid + '">' + (inParty('p', p.uid) ? '<span class="pt">出战</span>' : '') + '<img src="' + petImg(p.sp, p.evo) + '"><div class="nm">' + elTag(SPECIES[p.sp].e) + ' ' + petName(p) + '</div><div class="lv">Lv' + p.lv + (canEvolve(p) ? ' <span class="gold">可进化</span>' : '') + '</div></div>').join('') + '</div>';
  h += '<div class="sec">图鉴 ' + Object.keys(SPECIES).filter(k => S.story.flags['dex_' + k]).length + ' / ' + Object.keys(SPECIES).length + '</div><div class="grid" style="grid-template-columns:repeat(6,1fr)">' +
    Object.keys(SPECIES).map(k => '<div class="pcard" style="padding:2px" title="' + SPECIES[k].n + '"><img src="' + petImg(k, 0) + '" style="' + (S.story.flags['dex_' + k] ? '' : 'filter:brightness(0) opacity(.4)') + '"></div>').join('') + '</div>';
  $('#main').innerHTML = h; bindParty();
  $$('[data-p]').forEach(b => b.onclick = () => petSheet(+b.dataset.p));
  $('#pSort').onclick = () => { petSort = petSort === 'lv' ? 'sp' : 'lv'; renderPets(); };
}
function petSheet(uid) {
  const p = S.pets.find(x => x.uid === uid); if (!p) return;
  const Sp = SPECIES[p.sp], st = petStats(p), K = SKILLS[Sp.sk], ip = inParty('p', uid);
  const ev = p.evo < 2 ? '<button class="btn ' + (canEvolve(p) && S.res.gem >= EVO_GEM[p.evo] ? 'pri' : 'no') + '" id="pEvo">✨ 进化成「' + Sp.evo[p.evo + 1] + '」<small>Lv' + EVO_LV[p.evo] + ' · 💎' + EVO_GEM[p.evo] + '</small></button>' : '<span class="small gold">已是最终形态</span>';
  sheet(H(petName(p), elTag(Sp.e)) +
    '<div class="row"><img src="' + petImg(p.sp, p.evo) + '" style="width:120px;height:120px"><div class="grow small">' +
    '<div>Lv <b>' + p.lv + '</b> / ' + lvCap() + '</div><div class="bar"><i style="width:' + Math.round(p.xp / xpNeed(p.lv) * 100) + '%"></i></div>' +
    '<div style="margin-top:6px">生命 ' + st.hp + ' · 攻击 ' + st.atk + '<br>防御 ' + st.def + ' · 速度 ' + st.spd + '</div><div class="dim" style="margin-top:4px">' + Sp.d + '</div></div></div>' +
    '<div class="card" style="margin-top:8px"><b>' + K.n + '</b> <span class="small dim">冷却 ' + K.cd + ' 回合</span><div class="small">' + K.d + '</div></div>' +
    '<div class="opts"><button class="btn ' + (ip ? 'red' : 'ok') + '" id="pParty">' + (ip ? '下阵' : '上阵') + '</button>' + ev +
    '<div class="row"><button class="btn sm grow" id="pName">✎ 起名</button><button class="btn sm red grow" id="pFree">放生<small>得 🔥' + fmt(p.lv * 20 * (p.evo + 1)) + '</small></button></div></div>');
  $('#pParty').onclick = () => { if (partyToggle('p', uid)) { sfx('tap'); save(); petSheet(uid); render(); } };
  if ($('#pEvo')) $('#pEvo').onclick = () => {
    if (!canEvolve(p)) return toast('要先升到 Lv' + EVO_LV[p.evo]); if (!spend({ gem: EVO_GEM[p.evo] })) return toast('魔晶不够：需要 ' + EVO_GEM[p.evo]);
    p.evo++; sfx('catch'); toast('✨ 进化成了「' + Sp.evo[p.evo] + '」！'); save(); petSheet(uid); render();
  };
  $('#pName').onclick = () => { const n = prompt('给它起个名字（最多 6 个字）', petName(p)); if (n != null) { p.nick = n.trim().slice(0, 6) || undefined; save(); petSheet(uid); render(); } };
  let arm = 0; $('#pFree').onclick = e => {
    if (ip && S.party.length <= 1) return toast('它是队里唯一的一位');
    if (!arm) { arm = 1; e.currentTarget.innerHTML = '再点一次确认'; return; }
    S.party = S.party.filter(x => !(x.k === 'p' && x.id === uid)); S.pets = S.pets.filter(x => x.uid !== uid); addRes('soul', p.lv * 20 * (p.evo + 1)); sfx('coin'); save(); closeSheet(); render();
  };
}
