/* ===================== round 18: 攻城掠营 — raid cities and monster camps, place companions on three defence lines,
   play tactic cards, capture the enemy commander. Losing can cost a companion (captured, rescue her at the same site). ===================== */
const SITES = [
  { id: 'wolfcamp', n: '狼骑营地', ch: 2, lv: 4, cap: 'langya', icon: '🐺', bg: ['#1a2214', '#3a4a22'], kind: '营地',
    f: [['pet:dog', '骨犬哨队', 'dark'], ['raid:adv_ranger', '狼骑游哨', 'wood'], ['raid:adv_sword', '狼骑副将', 'none']], l: ['外围栅栏', '狼圈'],
    desc: '草原上的狼骑营，最近总来抢魔王城的商队。', say: '魔王城的人？正好，狼饿了。' },
  { id: 'eagle', n: '鹰崖', ch: 2, lv: 7, cap: 'qiongyu', icon: '🦅', bg: ['#22201a', '#5a4a2a'], kind: '营地',
    f: [['pet:bird', '骨雀群', 'wood'], ['pet:bat', '崖洞夜蝠', 'dark'], ['raid:adv_ranger', '鹰巢守卫', 'wood']], l: ['山道', '鹰巢'],
    desc: '悬崖顶上的鹰身人巢穴，抢走了当铺三箱亮晶晶的当品。', say: '亮晶晶的都是我的！你也挺亮的，一起带走！' },
  { id: 'sandfort', n: '沙盗寨', ch: 3, lv: 11, cap: 'shayue', icon: '🏜', bg: ['#2a2010', '#6a4a1a'], kind: '营地',
    f: [['raid:adv_sword', '沙盗刀手', 'none'], ['raid:adv_mage', '沙巫', 'fire'], ['raid:adv_ranger', '沙盗二当家', 'wood']], l: ['寨门', '骆驼棚'],
    desc: '沙海边的土寨子。听说寨主劫完人还要留一张笑脸字条。', say: '哟，来了个大买卖。留下买路钱，人可以走——人不走也行。' },
  { id: 'spider', n: '蛛丝洞', ch: 3, lv: 14, cap: 'yinzhu', icon: '🕸', bg: ['#16121e', '#2e2440'], kind: '魔窟',
    f: [['pet:imp', '洞口小恶魔', 'dark'], ['pet:wisp', '网中鬼火', 'fire'], ['pet:jelly', '洞底灯水母', 'water']], l: ['洞口', '织网厅'],
    desc: '城北山里的老洞，洞口挂满银丝。进去的人都说里面的主人很客气。', say: '有客人呀。请坐，网上就行。'},
  { id: 'bailu', n: '白鹭城·外城', ch: 4, lv: 18, cap: 'mingxian', icon: '🏯', bg: ['#141c26', '#2a3e56'], kind: '城池',
    f: [['raid:adv_sword', '城门卫兵', 'none'], ['raid:adv_ranger', '城墙弓手', 'wood'], ['raid:baiyan', '外城书记官', 'none']], l: ['护城河', '箭楼'],
    desc: '人类的边城，外城的弓骑队一直盯着魔王城的方向。', say: '再近一步，箭就不长眼了。' },
  { id: 'medtent', n: '前线医帐', ch: 4, lv: 21, cap: 'heyu', icon: '⛺', bg: ['#1a1e1a', '#3a4a3a'], kind: '营地',
    f: [['raid:adv_sword', '帐外卫兵', 'none'], ['raid:adv_mage', '随军法师', 'fire'], ['raid:yongzhe', '护送骑士', 'light']], l: ['营门', '药帐'],
    desc: '讨伐军的后方医帐。拿下它，前线的勇者就得自己包扎了。', say: '这里只有伤员。要打，先等我把这条绷带缠完。' },
  { id: 'chapel', n: '圣堂驻地', ch: 5, lv: 27, cap: 'lingshuang', icon: '⛪', bg: ['#22201a', '#5a5030'], kind: '城池',
    f: [['raid:adv_sword', '见习骑士', 'none'], ['raid:baiyan', '圣堂执事', 'light'], ['raid:yongzhe', '圣堂骑士', 'light']], l: ['圣堂广场', '钟楼'],
    desc: '圣堂骑士团的前哨。团长发过誓：要踏平魔王城。', say: '魔物，跪下。我会给你一个体面的结局。' },
  { id: 'manor', n: '白鹭城·城主府', ch: 5, lv: 31, cap: 'zhuyan', icon: '🏛', bg: ['#26141a', '#5a2a3a'], kind: '城池',
    f: [['raid:adv_ranger', '府兵', 'wood'], ['raid:adv_mage', '府中术士', 'fire'], ['raid:yongzhe', '城主府侍卫长', 'light']], l: ['内城门', '花厅'],
    desc: '白鹭城的心脏。城主过世以后，一直是城主夫人在撑着。', say: '总管大人亲自登门，妾身有失远迎。……来人，关门。' }
];
const SITE = Object.fromEntries(SITES.map(s => [s.id, s]));
/* tactic cards: collected from raids (first conquest of a site always gives one); duplicates level a card up (+6% each) */
const TAC = {
  fire: { n: '火攻', i: '🔥', d: '己方 ×1.5（对木、无属性），其他 ×1.15' },
  night: { n: '夜袭', i: '🌙', d: '敌方 ×0.8' },
  drum: { n: '战鼓', i: '🥁', d: '己方 ×1.25' },
  ram: { n: '攻城锤', i: '🪵', d: '前两道防线 己方 ×1.45；帅帐无效' },
  holy: { n: '圣水', i: '💧', d: '对暗属性 己方 ×1.6，其他 ×1.1' },
  smoke: { n: '迷烟', i: '🌫', d: '敌方 ×0.7，己方 ×0.9' },
  charm: { n: '魅惑', i: '💋', d: '35% 让守军倒戈（这一线直接赢）' },
  vow: { n: '誓约', i: '💍', d: '己方 +6%×这一线伙伴的平均羁绊（最多 +60%）' },
  ambush: { n: '伏兵', i: '🏹', d: '这一线输了就再拼一次，己方 ×1.2' },
  beast: { n: '兽群', i: '🐾', d: '后援魔物的战力全部加到这一线' }
};
const TAC_START = ['fire', 'night', 'drum', 'ram'];
function cqInit() {
  S.cq = S.cq || { won: {}, cd: {}, tac: {} }; S.cap = S.cap || []; S.lost = S.lost || {};
  for (const k of TAC_START) if (!S.cq.tac[k]) S.cq.tac[k] = 1;
}
const refPow = L => 106 * (1 + 0.11 * (L - 1));
const siteLv = s => s.lv + Math.min(12, 2 * (S.cq.won[s.id] || 0));
const capFree = id => !S.heroes[id] && !S.cap.some(c => c.id === id) && !S.lost[id] && !S.dungeon.some(d => d.id === id);
const siteOpen = s => S.ch >= s.ch;
const lostAt = sid => Object.keys(S.lost).filter(id => S.lost[id].site === sid);
function unitArt(k, seed) {
  const [t, x] = k.split(':');
  if (t === 'pet') return petImg(x, 1);
  if (t === 'raid') { const R = RAIDERS.find(r => r.id === x); if (R.art === 'adv') { let h = 0; for (const ch of k + (seed || '')) h = (h * 31 + ch.charCodeAt(0)) % 9973; return ART('adv' + h % 24); } return face(R.art.replace(/_n$/, ''), 'a'); }
  return face(x, 'a');
}
function siteLines(s) {
  const L = siteLv(s), P = refPow(L), capOk = capFree(s.cap);
  return [
    { n: s.l[0], foe: s.f[0][1], art: unitArt(s.f[0][0], s.id), e: s.f[0][2], pow: P * 1.25 },
    { n: s.l[1], foe: s.f[1][1], art: unitArt(s.f[1][0], s.id + 1), e: s.f[1][2], pow: P * 1.5 },
    capOk ? { n: '帅帐', foe: HEROES[s.cap].n, art: face(s.cap, 'a'), e: HEROES[s.cap].e, pow: P * 1.9, cap: s.cap }
      : { n: '帅帐', foe: s.f[2][1], art: unitArt(s.f[2][0], s.id + 2), e: s.f[2][2], pow: P * 1.7 }
  ];
}
/* our side: party members who are home (captured companions are not in S.heroes) */
function heroPow(id) { const s = heroStats(id); return (s.hp / 4 + s.atk * 2 + s.def * 1.5 + s.spd) * (1 + 0.02 * (S.heroes[id].bond || 0)); }
function cqMembers() {
  return S.party.map(m => {
    if (m.k === 'h') return S.heroes[m.id] ? { k: 'h', id: m.id, n: HEROES[m.id].n, img: face(m.id), e: HEROES[m.id].e, pow: heroPow(m.id), bond: S.heroes[m.id].bond || 0 } : null;
    const p = S.pets.find(x => x.uid === m.id); return p ? { k: 'p', id: p.uid, n: petName(p), img: petImg(p.sp, p.evo), e: SPECIES[p.sp].e, pow: petPower(p), bond: 0 } : null;
  }).filter(Boolean);
}
const supPow = () => (S.support || []).map(u => S.pets.find(p => p.uid === u)).filter(Boolean).reduce((a, p) => a + petPower(p), 0);
const tacLv = k => S.cq.tac[k] || 0;
function linePow(A, i) {
  const ln = A.lines[i], card = ln.c, foe = A.def[i];
  if (!ln.m.length) return { us: 0, them: foe.pow, note: '' };
  let us = ln.m.reduce((a, m) => a + m.pow * elemMul(m.e, foe.e), 0) * (1 + 0.05 * (S.support || []).length), them = foe.pow, note = '';
  const lvB = card ? 1 + 0.06 * (tacLv(card) - 1) : 1;
  if (card === 'fire') us *= (foe.e === 'wood' || foe.e === 'none' ? 1.5 : 1.15) * lvB;
  if (card === 'night') them *= 0.8 / lvB;
  if (card === 'drum') us *= 1.25 * lvB;
  if (card === 'ram' && !foe.cap && i < 2) us *= 1.45 * lvB;
  if (card === 'holy') us *= (foe.e === 'dark' ? 1.6 : 1.1) * lvB;
  if (card === 'smoke') { them *= 0.7 / lvB; us *= 0.9; }
  if (card === 'vow') us *= 1 + Math.min(0.6, 0.06 * ln.m.reduce((a, m) => a + m.bond, 0) / ln.m.length) * lvB;
  if (card === 'beast') us += supPow() * lvB;
  return { us, them, note };
}
/* ---------- the expedition tab block ---------- */
function conqHtml() {
  cqInit();
  if (S.ch < 2) return '<div class="sec">攻城掠营</div><div class="card small dim">第 2 章开启：带着伙伴去攻打城池和魔物营地，抓回敌方女将。</div>';
  const lost = Object.keys(S.lost);
  let h = '<div class="sec">攻城掠营 <button class="btn sm" id="cqTac" style="margin-left:auto">🃏 战术卡 ' + Object.keys(S.cq.tac).length + ' / ' + Object.keys(TAC).length + '</button></div>';
  if (lost.length) h += '<div class="card row" style="border-color:#a8462a;background:#2a1210"><div class="grow"><b class="redc">⛓ ' + lost.map(id => HEROES[id].n).join('、') + ' 被敌人抓走了</b><div class="small dim">去「' + lost.map(id => SITE[S.lost[id].site].n).join('、') + '」打赢一仗就能把她救回来。</div></div></div>';
  h += '<div class="cqsites">' + SITES.map(s => {
    const op = siteOpen(s), w = S.cq.won[s.id] || 0, cd = (S.cq.cd[s.id] || 0) - now(), cap = HEROES[s.cap], lost = lostAt(s.id);
    const st = !op ? '第 ' + s.ch + ' 章开启' : lost.length ? '<b class="redc">营救 ' + lost.map(id => HEROES[id].n).join('、') + '</b>' : capFree(s.cap) ? (w ? '守将逃过一次，还在里面' : '守将：<b>' + cap.n + '</b>') : '<span class="gold">已占领</span> · 可以再去掠夺';
    return '<button class="cqsite ' + (op ? '' : 'lock ') + (lost.length ? 'resc' : '') + '" data-cq="' + s.id + '" style="background:linear-gradient(120deg,' + s.bg[1] + ',' + s.bg[0] + ')">' +
      '<img class="cqcap" src="' + (op ? face(s.cap, capFree(s.cap) ? 'a' : 'h') : heroPlaceholder(s.cap)) + '"><span class="cqi">' + s.icon + '</span><b>' + s.n + '</b><small class="dim">' + s.kind + ' · Lv' + siteLv(s) + '</small><small>' + st + '</small>' +
      (op && cd > 0 && !lost.length ? '<small class="dim">' + fmtDur(cd / 1000) + '后可再去</small>' : '') + '</button>';
  }).join('') + '</div>';
  return h;
}
function bindConq() {
  if ($('#cqTac')) $('#cqTac').onclick = tacSheet;
  $$('[data-cq]').forEach(b => b.onclick = () => { const s = SITE[b.dataset.cq]; if (!siteOpen(s)) return toast('第 ' + s.ch + ' 章开启'); sfx('tap'); siteSheet(s.id); });
}
function tacSheet() {
  sheet(H('战术卡', '🃏') + '<p class="small dim">每次攻城随机抽 ' + handSize() + ' 张，每道防线能放一张。攻下新据点必得一张新卡；掠夺时也可能捡到，重复的卡会升级（每级 +6%）。</p><div class="opts">' +
    Object.keys(TAC).map(k => { const T = TAC[k], lv = tacLv(k); return '<div class="li ' + (lv ? '' : 'lock') + '"><span class="tci">' + (lv ? T.i : '❔') + '</span><div class="grow"><b>' + (lv ? T.n + ' <span class="small gold">Lv' + lv + '</span>' : '？？？') + '</b><div class="small dim">' + (lv ? T.d : '还没得到') + '</div></div></div>'; }).join('') + '</div>');
}
const handSize = () => 3 + (Object.keys(S.cq.tac).length >= 6 ? 1 : 0);
function siteSheet(sid) {
  const s = SITE[sid], L = siteLines(s), cd = (S.cq.cd[sid] || 0) - now(), lost = lostAt(sid), first = !S.cq.won[sid];
  sheet(H(s.n, s.icon) + '<p class="small dim">' + s.desc + '</p>' +
    '<div class="cqdef">' + L.map(l => '<div><img src="' + l.art + '"><b>' + l.n + '</b><small>' + l.foe + ' ' + elTag(l.e) + '</small><small class="dim">战力 ' + Math.round(l.pow) + '</small></div>').join('') + '</div>' +
    '<p class="small">' + (lost.length ? '⛓ <b>' + lost.map(id => HEROES[id].n).join('、') + '</b> 被关在这里。赢下三道防线中的两道就能把她救回来。' : L[2].cap ? '赢下两道防线就算攻下据点；<b>帅帐那一线赢了</b>才能抓住 <b>' + HEROES[s.cap].n + '</b>。' : '这里已经是你的地盘了。再来掠夺能拿魂火、魔晶，有机会捡到战术卡和魔物蛋。') + '</p>' +
    '<p class="small dim">输了（三线输两线）：损失一点魂火，出战的伙伴有一半几率被抓走一位，之后可以来营救。</p>' +
    '<div class="opts">' + (cd > 0 && !lost.length ? '<button class="btn no w">' + fmtDur(cd / 1000) + '后可以再来</button>' : '<button class="btn red w" id="cqGo">⚔ ' + (lost.length ? '营救' : first ? '进攻' : capFree(s.cap) ? '再攻一次' : '掠夺') + '</button>') + '</div>');
  if ($('#cqGo')) $('#cqGo').onclick = () => { if (!cqMembers().length) return toast('出战队伍是空的'); closeSheet(); assault(sid); };
}
/* ---------- the assault screen ---------- */
let CQ = null;
function raidLines(R) {
  const P = refPow(R.lv), M = [1.2, 1.45, 1.8], N = ['城门', '城墙', '内殿'];
  return R.list.slice(0, 3).map((x, i) => {
    if (x.startsWith('hero:')) { const id = x.slice(5); return { n: N[i], foe: HEROES[id].n, art: face(id, 'a'), e: HEROES[id].e, pow: P * M[i] * 1.1 }; }
    const Rd = RAIDERS.find(r => r.id === x); return { n: N[i], foe: Rd.n, art: unitArt('raid:' + x, 'r' + i + R.at), e: Rd.e, pow: P * M[i] };
  });
}
function assault(sid, raid) {
  cqInit();
  const s = raid ? { id: '_raid', n: '守城 · 勇者小队', icon: '🛡', lv: raid.lv, raid } : SITE[sid], own = Object.keys(S.cq.tac), hand = [];
  const pool = own.filter(k => !(raid && k === 'ram')); while (hand.length < handSize() && pool.length) hand.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  CQ = { s, def: raid ? raidLines(raid) : siteLines(s), lines: [0, 1, 2].map(() => ({ m: [], c: null })), mem: cqMembers(), hand, sel: 0, pickCard: null };
  autoPlace(); const d = document.createElement('div'); d.id = 'cq'; document.body.appendChild(d); music('battle'); cqDraw();
  return new Promise(res => { CQ.done = res; });
}
function placed(m) { return CQ.lines.findIndex(l => l.m.includes(m)); }
function autoPlace() {
  CQ.lines.forEach(l => { l.m = []; l.c = null; });
  const ms = CQ.mem.slice().sort((a, b) => b.pow - a.pow);
  /* greedy: each member goes where it helps most toward closing the gap, captain line first priority */
  for (const m of ms) {
    let best = -1, bv = -1e9;
    CQ.lines.forEach((l, i) => { if (l.m.length >= 2) return; const need = CQ.def[i].pow - l.m.reduce((a, x) => a + x.pow * elemMul(x.e, CQ.def[i].e), 0);
      const v = Math.min(need, m.pow * elemMul(m.e, CQ.def[i].e)) + (i === 2 ? 15 : 0) - (need <= 0 ? 999 : 0); if (v > bv) { bv = v; best = i; } });
    if (best >= 0) CQ.lines[best].m.push(m);
  }
  const hand = CQ.hand.slice();
  CQ.lines.forEach((l, i) => { if (!hand.length) return; let bi = 0, bv = 0;
    hand.forEach((k, j) => { l.c = k; const p = linePow(CQ, i); const v = p.us / p.them; if (v > bv) { bv = v; bi = j; } l.c = null; });
    l.c = hand.splice(bi, 1)[0]; });
}
function cqDraw() {
  const A = CQ, d = $('#cq'); if (!d) return;
  const usedCards = A.lines.map(l => l.c).filter(Boolean);
  d.innerHTML = '<div class="cqtop"><b>' + A.s.icon + ' ' + A.s.n + '</b><span class="small dim">Lv' + siteLv(A.s) + ' · ' + (A.s.raid ? '守住两道就算赢' : '三线赢两线就算胜利') + '</span><button class="btn sm" id="cqX">撤退</button></div>' +
    '<div class="cqlines">' + A.lines.map((l, i) => { const f = A.def[i], p = linePow(A, i), r = p.us / p.them;
      return '<div class="cqln ' + (A.sel === i ? 'sel' : '') + '" data-ln="' + i + '"><div class="cqfoe"><img src="' + f.art + '"><b>' + f.n + '</b><small>' + f.foe + ' ' + elTag(f.e) + '</small></div>' +
        '<div class="cqmid"><div class="cqbar"><i style="width:' + Math.min(100, Math.round(r / 2 * 100)) + '%;background:' + (r >= 1.15 ? '#5fd38a' : r >= 0.95 ? '#f2c45a' : '#e0605a') + '"></i><u></u></div><small>' + Math.round(p.us) + ' : ' + Math.round(p.them) + (r >= 1.15 ? ' 稳' : r >= 0.95 ? ' 五五开' : ' 劣势') + '</small>' +
        '<button class="cqcard ' + (l.c ? 'on' : '') + '" data-lc="' + i + '">' + (l.c ? TAC[l.c].i + ' ' + TAC[l.c].n : '＋ 战术卡') + '</button></div>' +
        '<div class="cqus">' + [0, 1].map(j => { const m = l.m[j]; return m ? '<button class="cqm" data-rm="' + i + '_' + j + '"><img src="' + m.img + '"><small>' + m.n + '</small></button>' : '<span class="cqm empty">空</span>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
    '<div class="cqpool"><div class="small dim">' + (A.pickCard ? '选一道防线放「' + TAC[A.pickCard].n + '」' : '点一道防线选中它，再点下面的伙伴放上去（每线最多 2 位）') + '</div><div class="cqrow">' + A.mem.map((m, i) => { const pl = placed(m);
      return '<button class="cqm ' + (pl >= 0 ? 'used' : '') + '" data-mm="' + i + '"><img src="' + m.img + '"><small>' + m.n + '</small><em>' + Math.round(m.pow) + ' ' + elTag(m.e) + '</em>' + (pl >= 0 ? '<i>' + '①②③'[pl] + '</i>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="cqrow">' + A.hand.map(k => '<button class="cqtc ' + (usedCards.includes(k) ? 'used ' : '') + (A.pickCard === k ? 'sel' : '') + '" data-tc="' + k + '"><b>' + TAC[k].i + ' ' + TAC[k].n + (tacLv(k) > 1 ? '<sup>' + tacLv(k) + '</sup>' : '') + '</b><small>' + TAC[k].d + '</small></button>').join('') + '</div>' +
    '<div class="row"><button class="btn grow" id="cqAuto">⚡ 自动布阵</button><button class="btn red grow" id="cqFight">⚔ 进攻</button></div></div>';
  $('#cqX').onclick = () => cqEnd(null); if (A.s.raid) $('#cqX').textContent = '先不打';
  $$('[data-ln]', d).forEach(b => b.onclick = e => { if (e.target.closest('[data-rm],[data-lc]')) return; const i = +b.dataset.ln;
    if (A.pickCard) { A.lines.forEach(l => { if (l.c === A.pickCard) l.c = null; }); A.lines[i].c = A.pickCard; A.pickCard = null; } A.sel = i; sfx('tap'); cqDraw(); });
  $$('[data-rm]', d).forEach(b => b.onclick = () => { const [i, j] = b.dataset.rm.split('_').map(Number); A.lines[i].m.splice(j, 1); sfx('tap'); cqDraw(); });
  $$('[data-lc]', d).forEach(b => b.onclick = () => { const i = +b.dataset.lc; if (A.lines[i].c) A.lines[i].c = null; else if (A.pickCard) { A.lines[i].c = A.pickCard; A.pickCard = null; } else { A.sel = i; return toast('点下面一张战术卡'); } sfx('tap'); cqDraw(); });
  $$('[data-mm]', d).forEach(b => b.onclick = () => { const m = A.mem[+b.dataset.mm], pl = placed(m);
    if (pl >= 0) { A.lines[pl].m = A.lines[pl].m.filter(x => x !== m); if (pl === A.sel) { sfx('tap'); return cqDraw(); } }
    const L = A.lines[A.sel]; if (L.m.length >= 2) { const nx = A.lines.findIndex(l => l.m.length < 2); if (nx < 0) return toast('三道防线都站满了'); A.sel = nx; }
    A.lines[A.sel].m.push(m); if (A.lines[A.sel].m.length >= 2) { const nx = A.lines.findIndex(l => l.m.length < 1); if (nx >= 0) A.sel = nx; } sfx('tap'); cqDraw(); });
  $$('[data-tc]', d).forEach(b => b.onclick = () => { const k = b.dataset.tc; const at = A.lines.findIndex(l => l.c === k);
    if (at >= 0) { A.lines[at].c = null; A.pickCard = null; } else if (A.sel != null && !A.lines[A.sel].c) { A.lines[A.sel].c = k; A.pickCard = null; } else A.pickCard = A.pickCard === k ? null : k; sfx('tap'); cqDraw(); });
  $('#cqAuto').onclick = () => { autoPlace(); sfx('tap'); cqDraw(); };
  if (A.s.raid) $('#cqFight').textContent = '🛡 迎战';
  $('#cqFight').onclick = () => { if (A.lines.every(l => !l.m.length)) return toast('至少放一位上去'); cqResolve(); };
}
async function cqResolve() {
  const A = CQ, d = $('#cq'); $$('button', d).forEach(b => b.disabled = true); const res = [];
  for (let i = 0; i < 3; i++) {
    const ln = A.lines[i], f = A.def[i]; let p = linePow(A, i), us = p.us * rnd(0.88, 1.12), them = p.them * rnd(0.9, 1.1), note = '';
    if (ln.c === 'charm' && ln.m.length && Math.random() < 0.35 + 0.03 * (tacLv('charm') - 1)) { us = Math.max(us, them * 1.01); note = '💋 守军倒戈！'; }
    let win = us >= them;
    if (!win && ln.c === 'ambush' && ln.m.length) { us *= 1.2 * (1 + 0.06 * (tacLv('ambush') - 1)); win = us >= them; note = '🏹 伏兵杀出！' + (win ? '' : '可惜还是差一点'); }
    res.push({ win, us, them, cap: f.cap });
    const el = $$('.cqln', d)[i]; el.classList.add('fight'); el.scrollIntoView({ block: 'nearest' });
    const bar = el.querySelector('.cqbar i'); bar.style.transition = 'width .9s'; bar.style.width = '0%'; await sleep(60); bar.style.width = Math.min(100, Math.round(us / them / 2 * 100)) + '%';
    sfx(ln.m.length ? 'hit' : 'tap'); await sleep(950); sfx(win ? 'crit' : 'grumble');
    el.classList.add(win ? 'won' : 'lost'); el.insertAdjacentHTML('beforeend', '<div class="cqstamp ' + (win ? 'w' : 'l') + '">' + (win ? '胜' : '败') + '</div>' + (note ? '<div class="cqnote">' + note + '</div>' : ''));
    await sleep(650);
  }
  await sleep(400); cqOutcome(res);
}
function cqEnd(r) { const d = $('#cq'); if (d) d.remove(); music(B ? 'battle' : 'castle'); const f = CQ && CQ.done; CQ = null; f && f(r); }
async function cqOutcome(res) {
  const A = CQ, s = A.s, wins = res.filter(r => r.win).length, win = wins >= 2, L = siteLv(s);
  S.stats.battles++; if (win) S.stats.wins++;
  if (s.raid) { const used = A.lines.map((l, i) => ({ m: l.m, win: res[i].win })); cqEnd({ win, wins, used }); return; }
  cqEnd({ win });
  const lines = [];
  if (win) {
    const first = !S.cq.won[s.id];
    S.cq.won[s.id] = (S.cq.won[s.id] || 0) + 1; S.cq.cd[s.id] = now() + 15 * 60e3;
    const soul = Math.round(L * 9 * 3 * 3 * (1 + 0.6 * (S.ch - 1)) * (first ? 2 : 1)), gem = first ? 8 : ri(1, 3);
    addRes('soul', soul); addRes('gem', gem); lines.push('🔥 +' + fmt(soul) + ' · 💎 +' + gem);
    const xp = Math.round(L * 7 * 3); const ups = [];
    for (const l of A.lines) for (const m of l.m) { const o = m.k === 'h' ? S.heroes[m.id] : S.pets.find(p => p.uid === m.id); if (o && giveXp(o, xp)) ups.push(m.n); }
    lines.push('出阵的伙伴经验 +' + xp + (ups.length ? ' · ⬆ ' + ups.join('、') : ''));
    const notOwn = Object.keys(TAC).filter(k => !S.cq.tac[k]);
    if (first && notOwn.length) { const k = pick(notOwn); S.cq.tac[k] = 1; lines.push('🃏 新战术卡「' + TAC[k].n + '」'); }
    else if (Math.random() < 0.35) { const k = notOwn.length && Math.random() < 0.5 ? pick(notOwn) : pick(Object.keys(S.cq.tac)); S.cq.tac[k] = (S.cq.tac[k] || 0) + 1; lines.push('🃏 战术卡「' + TAC[k].n + '」' + (S.cq.tac[k] > 1 ? ' 升到 Lv' + S.cq.tac[k] : '')); }
    if (!first && Math.random() < 0.4) { const sp = randomSpecies(), p = addPet(sp, Math.max(1, L - 2)); if (p) { S.story.flags['dex_' + sp] = 1; lines.push('🥚 捡到一只「' + SPECIES[sp].n + '」'); } }
    const freed = lostAt(s.id); for (const id of freed) { S.heroes[id] = S.lost[id].h; S.heroes[id].bond = Math.min(10, (S.heroes[id].bond || 0) + 1); delete S.lost[id]; lines.push('💗 救回了 ' + HEROES[id].n + '（羁绊 +1）'); }
    sfx('fanfare'); save();
    sheet(H(first ? '攻下了' + s.n : '凯旋', '🏴') + '<p>三道防线赢了 <b>' + wins + '</b> 道。</p>' + lines.map(x => '<p>' + x + '</p>').join('') + '<div class="opts"><button class="btn pri w x">好</button></div>');
    await new Promise(r => { sheetOnClose = r; });
    for (const id of freed) await rescueScene(id);
    if (res[2].win && res[2].cap && capFree(res[2].cap)) await captureCaptain(res[2].cap);
    else if (res[2].cap && !res[2].win) toast('🏃 ' + HEROES[s.cap].n + ' 趁乱逃回了帅帐深处。下次帅帐那一线要赢。');
  } else {
    const l = Math.round(S.res.soul * 0.05); S.res.soul -= l; S.cq.cd[s.id] = now() + 5 * 60e3;
    let taken = null;
    const cand = []; A.lines.forEach((ln, i) => { if (!res[i].win) for (const m of ln.m) if (m.k === 'h') cand.push(m.id); });
    if (cand.length && Object.keys(S.heroes).length > 2 && Math.random() < 0.5) {
      taken = pick(cand); S.lost[taken] = { h: S.heroes[taken], site: s.id, at: now() }; delete S.heroes[taken];
      S.party = S.party.filter(m => !(m.k === 'h' && m.id === taken)); for (const f in S.fl) if (S.fl[f].staff === taken) S.fl[f].staff = null;
      if (!S.party.length) recommendParty();
    }
    sfx('grumble'); save();
    sheet(H('攻城失败', '💥') + '<p>三道防线只赢了 <b>' + wins + '</b> 道，队伍撤了回来。</p><p>🔥 -' + fmt(l) + '</p>' +
      (taken ? '<div class="card row" style="border-color:#a8462a"><img src="' + face(taken, 's') + '" style="width:56px;height:56px;border-radius:10px;object-fit:cover;object-position:top"><div class="grow"><b class="redc">' + HEROES[taken].n + ' 被抓走了</b><div class="small dim">她被关在「' + s.n + '」。练强一点再来，赢了就能救她回来。</div></div></div>' : '<p class="small dim">好在大家都平安回来了。</p>') +
      '<p class="small dim">提示：把克制守军属性的伙伴放上去，战术卡放在差一点的那一线。</p><div class="opts"><button class="btn w x">知道了</button></div>');
    await new Promise(r => { sheetOnClose = r; });
    if (taken) await lostScene(taken, s);
  }
  storyCheck(); render();
}
async function captureCaptain(id) {
  S.cap.push({ id, ob: 0, md: 30, en: 3, et: now(), at: now() }); save();
  const sc = CAP_IN[id]; if (sc) { vnOpen(); vnBg(sc.bg || 'dungeon'); for (const l of sc.l) await vnShow(l[0], l[1], l[2]); vnClose(); }
  LOG.unshift([now(), '⛓ 俘虏了 ' + HEROES[id].n]);
  await notice('⛓', '俘虏了 ' + HEROES[id].n + '！', HEROES[id].t + ' · 去「伙伴」页的俘虏营使唤她', heroFull(id));
}
async function lostScene(id, s) {
  const a = ARCH[id] || 'gentle', L = LOST_L[a] || LOST_L.gentle;
  vnOpen(); vnBg('night'); await vnShow('', '', '撤退的号角响起来的时候，你回头看了一眼。'); await vnShow(id, 's', L[0]); await vnShow('', '', HEROES[id].n + ' 被「' + s.n + '」的人团团围住，押进了营地深处。'); await vnShow(id, 'a', L[1]); vnClose();
}
async function rescueScene(id) {
  const a = ARCH[id] || 'gentle', L = RESC_L[a] || RESC_L.gentle;
  vnOpen(); vnBg('hall'); await vnShow('', '', '牢门打开的时候，' + HEROES[id].n + ' 抬起头。'); for (const [ex, t] of L) await vnShow(id, ex, t); vnClose();
}
const LOST_L = {
  tsun: ['别管我！……我是说，先撤，听见没有！', '你要是敢不来接我，我就自己打出去，再回来打你。'], gentle: ['我没事的，快走！大家先走！', '……我等你。我一直都等得住。'],
  play: ['哎呀，被抓住了～记得来接我哦，晚了要请吃饭！', '饭要两份，加肉。'], cool: ['走。别回头。', '……我会在这里活着。你来的时候，别迟到。'],
  shy: ['总、总管……我不怕的……', '我、我会乖乖等你的……'], sultry: ['总管，别这种表情。我会让他们好好招待我的。', '不过别让我等太久，我的耐心比美貌短。']
};
const RESC_L = {
  tsun: [['a', '慢死了！我都数了一千二百块砖了！'], ['s', '……不过，谢谢。这句话只说一次。']], gentle: [['h', '我就知道你会来。'], ['l', '回家吧。我想喝一碗热汤。']],
  play: [['h', '来啦来啦！我就说总管最靠谱！'], ['w', '饭呢？说好的两份呢？']], cool: [['n', '……来了。'], ['l', '比我想的早。不错。']],
  shy: [['s', '总管……呜……'], ['h', '我、我一点都没哭。']], sultry: [['w', '真慢。我还以为要在这里过年了。'], ['l', '不过你冲进来的样子，还挺好看的。']]
};
