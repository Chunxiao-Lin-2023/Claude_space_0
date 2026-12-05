/* ===================== pawnshop: customers, magnifier, haggling, pledges, reputation, counter skills, recruit chains ===================== */
const OFFERS = [{ n: '压价', m: 0.3 }, { n: '公道', m: 0.65 }, { n: '厚价', m: 1.0 }, { n: '豪气', m: 1.6 }];
const PGOOD = [0.12, 0.42, 0.75, 0.95];
function pawnScale() { return (1 + 0.85 * (S.ch - 1)) * (1 + 0.05 * S.fl.dangpu.lv); }

/* ---------- round 17: magnifier spots. f: 0 正常 / 1 破绽(赝品) / 2 旧伤 / 3 宝光 ---------- */
const SPOTS = {
  antique: [['底款', '款识笔画老练，和窑口对得上', '底款是贴上去的，边缘翘起一角', '底足磕掉一小块，是老伤', '底款是失传的老字号「夜窑」'],
    ['纹饰', '纹饰线条一气呵成', '花纹是印上去的，放大能看到网点', '有一道细细的冲线，不碍事', '纹饰里藏着一圈极细的金线'],
    ['包浆', '包浆温润，是用出来的', '包浆一擦就掉，是刷上去的', '一侧包浆被磨薄了', '包浆里透出一层宝光'],
    ['接缝', '接缝严密，是原配', '接缝里有新胶，还没干透', '旧时修过一次，手艺不错', '整件一体，找不到一条接缝']],
  relic: [['符文', '符文笔顺正确', '符文写反了一笔，是照着描的', '符文褪掉了半个', '符文在镜片下自己动了起来'],
    ['灵光', '凑近有淡淡的灵光', '灵光是涂上去的荧粉', '灵光有点弱，像很久没用过', '灵光浓得能照亮半个柜台'],
    ['材质', '材质对，分量也对', '分量太轻，里面是空的', '表面起了些锈斑', '是罕见的星铁'],
    ['刻痕', '刻痕里积着岁月的灰', '刻痕边缘太锋利，是新刻的', '刻痕被磨平了一些', '刻着上古守夜人的徽记']],
  memory: [['开头', '开头的画面很清楚', '开头和别人的记忆一模一样，像抄来的', '开头有点模糊', '开头亮得像刚刚发生'],
    ['细节', '细节对得上季节和天气', '下雪天却有蝉鸣，接不上', '缺了几个小细节', '连风的味道都还在'],
    ['温度', '摸上去有一点暖', '冷冰冰的，是造出来的', '温度只剩一半了', '暖得像握着谁的手'],
    ['结尾', '结尾自然地收住', '结尾突然断了，像被剪过', '结尾被泪水泡皱了一段', '结尾藏着一句没说出口的话']],
  life: [['契约印', '守夜人的印清清楚楚', '印泥颜色不对，是仿的', '印有点糊', '是老守夜人亲手盖的印'],
    ['火苗', '瓶里的火苗稳稳地烧', '火苗是画在瓶壁上的', '火苗有点晃', '火苗是罕见的金色'],
    ['封口', '封蜡是原封', '封口被拆开又粘回去过', '封蜡缺了一角', '封口缠着一根月光丝'],
    ['气味', '有淡淡的魂火味', '一股香精味，像在盖着什么', '气味已经很淡了', '有雨后青草的味道']],
  egg: [['蛋壳', '蛋壳厚实', '蛋壳上有接缝，是拼起来的', '有一点小裂纹', '蛋壳上洒着星点'],
    ['纹路', '纹路很自然', '斑点是画上去的', '纹路被蹭掉一块', '纹路像一条盘起来的小龙'],
    ['温度', '温温的', '冰凉，像块石头', '有点凉', '烫手，里面的小家伙很精神'],
    ['心跳', '贴近能听到心跳', '什么声音都没有', '心跳有点慢', '心跳强得能看见壳在动']]
};
const SPOT_C = ['#6fdc8c', '#e0503a', '#e0a040', '#ffcf5a'], SPOT_T = ['正常', '破绽', '旧伤', '宝光'];
function makeSpots(cat, g) {
  const L = (SPOTS[cat] || SPOTS.antique).map(s => s), f = [0, 0, 0, 0], ix = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  if (g === 0) { f[ix[0]] = 1; if (Math.random() < 0.6) f[ix[1]] = 1; }
  else if (g === 1) { if (Math.random() < 0.3) f[ix[0]] = 2; }
  else if (g === 2) { if (Math.random() < 0.5) f[ix[0]] = 3; if (Math.random() < 0.3) f[ix[1]] = 2; }
  else { f[ix[0]] = 3; if (Math.random() < 0.4) f[ix[1]] = 3; }
  return L.map((s, i) => ({ k: s[0], t: s[1 + f[i]], f: f[i], seen: 0 }));
}

/* ---------- round 17: reputation (口碑) ---------- */
const REP = [
  { n: '无名小铺', p: 0, u: '刚开张，没人认识你' },
  { n: '街坊熟店', p: 12, u: '客人来时心情更好（每级 +4）' },
  { n: '夜市老字号', p: 35, u: '门口多排 1 位客人' },
  { n: '妖市名铺', p: 70, u: '贵客开始上门（必带精品以上）· 当票利息 25% → 30%' },
  { n: '百鬼信赖', p: 120, u: '门口再多排 1 位 · 陈列柜 +2 格' },
  { n: '魔城第一当', p: 200, u: '贵客更常来 · 陈列柜再 +2 格' }
];
function psFix() {
  if (!S.ps) S.ps = {};
  const d = { rep: 0, tk: [], shelf: [], tips: {}, n: 0, st: { flaw: 0, haggle: 0, redeem: 0, forfeit: 0, sold: 0, angry: 0 } };
  for (const k in d) if (S.ps[k] == null) S.ps[k] = d[k];
  return S.ps;
}
function repLv() { const r = psFix().rep; let l = 0; REP.forEach((x, i) => { if (r >= x.p) l = i; }); return l; }
function repQueue() { if (!S || !S.ps) return 0; const l = repLv(); return (l >= 2 ? 1 : 0) + (l >= 4 ? 1 : 0); }
function shelfCap() { const l = repLv(); return 4 + (l >= 4 ? 2 : 0) + (l >= 5 ? 2 : 0); }
function pledgeInt() { return repLv() >= 3 ? 0.3 : 0.25; }
function repAdd(v, why) {
  const ps = psFix(), l0 = repLv(); ps.rep = Math.max(0, ps.rep + v); const l1 = repLv();
  if (l1 > l0) { sfx('level'); setTimeout(() => toast('🏅 当铺口碑升到 <b>' + REP[l1].n + '</b>：' + REP[l1].u), 400); }
  else if (l1 < l0) toast('🏅 口碑掉到了「' + REP[l1].n + '」');
  return why;
}

/* ---------- round 17: counter companion skills (驻店伙伴) — the 当铺 staff slot ---------- */
const CSKILL = {
  eye: { n: '慧眼', d: '客人一上柜台，就替你照出一处破绽（没有破绽就照一处细节）' },
  abacus: { n: '精算', d: '再压一点的成功率 +25%，还价能多压一轮' },
  charm: { n: '魅惑', d: '客人心情 +20，被压价时心情只掉一半' },
  cute: { n: '萌', d: '客人耐心 +1，气走客人时口碑只掉 1 点' },
  lore: { n: '博识', d: '放大镜多看一处不耗耐心' },
  kind: { n: '诚信', d: '典当客回来赎当的几率 +15%，赎当时口碑多 +1' }
};
const CSK_OF = {
  manao: 'eye', cangyue: 'eye', xingyao: 'eye', yelan: 'eye', ziyuan: 'eye',
  yeqiang: 'abacus', suwan: 'abacus', liuruyan: 'abacus', dainiang: 'abacus', moqiang: 'abacus',
  feiluo: 'charm', yisha: 'charm', fule: 'charm', yuzao: 'charm', maoyou: 'charm', biyi: 'charm', kalin: 'charm',
  xuetuan: 'cute', lizi: 'cute', yingkui: 'cute', tuling: 'cute', jiaoling: 'cute', bobo: 'cute', jiujiu: 'cute', tuanzi: 'cute', linglan: 'cute', xiaofu: 'cute',
  shudeng: 'lore', feiye: 'lore', youlan: 'lore', mengniang: 'lore', xi: 'lore',
  rosalyn: 'kind', lanjing: 'kind', wenwan: 'kind', shanhu: 'kind', baiyu: 'kind', ailin: 'kind'
};
function cStaff() { const id = S.fl.dangpu.staff; return id && S.heroes[id] && HEROES[id] ? id : null; }
function cSkill(k) { const id = cStaff(); return !!id && CSK_OF[id] === k; }
function counterSheet() {
  const cur = cStaff(), ids = Object.keys(S.heroes).filter(id => HEROES[id]);
  ids.sort((a, b) => (CSK_OF[b] ? 1 : 0) - (CSK_OF[a] ? 1 : 0));
  sheet(H('柜台伙伴', '👤') + '<p class="small dim">坐柜台的伙伴就是当铺的驻场伙伴（城堡里的当铺加成照算），还会带来专属的柜台技能。</p><div class="opts">' +
    ids.map(id => { const k = CSK_OF[id], where = Object.keys(S.fl).find(f => S.fl[f].staff === id);
      return '<button class="li ' + (cur === id ? 'on' : '') + '" data-cs="' + id + '"><img src="' + face(id, 'n') + '"><div class="grow"><b>' + HEROES[id].n + '</b>' + (k ? ' <span class="tag gold">' + CSKILL[k].n + '</span>' : '') +
        '<div class="small ' + (k ? '' : 'dim') + '">' + (k ? CSKILL[k].d : '没有柜台技能，只会小声提醒你') + (where && where !== 'dangpu' ? ' · 现在在' + FL[where].n : '') + '</div></div></button>'; }).join('') +
    (cur ? '<button class="li" data-cs=""><span style="font-size:22px;width:44px;text-align:center">✕</span><div class="grow">让 ' + HEROES[cur].n + ' 下来休息</div></button>' : '') + '</div>');
  $$('.sheet [data-cs]').forEach(b => b.onclick = () => {
    const id = b.dataset.cs; for (const k in S.fl) if (id && S.fl[k].staff === id) S.fl[k].staff = null;
    S.fl.dangpu.staff = id || null; sfx('tap'); save(); closeSheet(); render(); if (id) toast(HEROES[id].n + ' 坐到了柜台后面' + (CSK_OF[id] ? '（' + CSKILL[CSK_OF[id]].n + '）' : ''));
  });
}

/* ---------- customers ---------- */
const PLEDGE_LINES = ['先说好，我只是暂时当掉，会回来赎的。', '急用一阵子，过些天一定来赎。', '开张当票吧，我很快就回来。', '这东西我舍不得卖，只当不卖。'];
function makeCustomer() {
  const ch = nextChainStep(); if (ch) return ch;
  psFix(); const rl = repLv();
  const [faceId, name] = pick(CUSTOMERS.filter(c => hasArt(c[0] + '_n') || hasArt(c[0])));
  const cats = ['antique', 'antique', 'relic', 'memory', 'life', 'egg'].filter(c => c !== 'egg' || S.ch >= 2);
  const cat = pick(cats), I = ITEMS[cat], k = ri(0, I.n.length - 1);
  /* round 17: reputation shifts the grade roll (+2% better goods per level) and brings 贵客 from 妖市名铺 */
  const vip = rl >= 3 && Math.random() < (rl >= 5 ? 0.15 : 0.1);
  const r = Math.random() - 0.02 * rl, g = vip ? (Math.random() < 0.35 ? 3 : 2) : r < 0.2 ? 0 : r < 0.62 ? 1 : r < 0.9 ? 2 : 3;
  /* round 9: goods are worth at least ~90 s of the castle's soul output, so dealing beats idling */
  const V = Math.round(Math.max(I.base * pawnScale(), prodRate().soul * BAL.pawnSoulSec) * rnd(0.8, 1.3));
  const T = Math.round(V * GRADES[g].m);
  const pledge = cat !== 'egg' && Math.random() < 0.3;
  let min = g === 0 ? Math.round(V * rnd(0.22, 0.5)) : Math.round(T * rnd(0.4, 0.7));
  if (pledge) min = Math.round(min * 0.85);
  const ask = Math.round(min * rnd(1.3, 1.6));
  const mood = Math.min(100, Math.round(rnd(48, 68) + 4 * rl + (cSkill('charm') ? 20 : 0)));
  const c = { id: 'c' + now() + ri(0, 999), face: faceId, name, line: pledge ? pick(PLEDGE_LINES) : pick(CUST_LINES.filter(l => !/赎/.test(l))), item: { cat, n: I.n[k], icon: I.icon[k], g, V, T }, min, ask, mood, hag: 0,
    pat: 3 + (S.fl.dangpu.serv >= 2 ? 1 : 0) + (cSkill('cute') ? 1 : 0), clues: [], tries: 0, spots: makeSpots(cat, g), looks: 0, kind: pledge ? 'pledge' : 'buy', vip: vip ? 1 : 0 };
  return c;
}
/* old saves: customers made before round 17 get the new fields on first sight */
function custFix(c) {
  if (c.chain || c.kind === 'redeem' || c.spots) return c;
  const I = c.item; c.spots = makeSpots(I.cat, I.g); c.looks = 0; c.kind = 'buy'; c.hag = 0;
  c.ask = Math.round(c.min * rnd(1.3, 1.6)); c.mood = 60; return c;
}
function counterEye(c) {
  /* 慧眼: done once when the customer reaches the counter */
  if (c.eyeDone || !cSkill('eye') || !c.spots) return; c.eyeDone = 1;
  const s = c.spots.find(x => x.f === 1 && !x.seen) || c.spots.find(x => !x.seen); if (s) { s.seen = 1; s.eye = 1; }
}
function freeLooks() { return 2 + (cSkill('lore') ? 1 : 0); }
function moodFace(m) { return m >= 80 ? '😊' : m >= 55 ? '🙂' : m >= 30 ? '😐' : '😠'; }
function appraiserHint(c) {
  const st = cStaff(); if (!st || CSK_OF[st] || !c.spots) return '';
  const seen = c.spots.filter(x => x.seen), bad = seen.some(x => x.f === 1), gem = seen.some(x => x.f === 3);
  const est = bad ? '这东西有问题' : gem ? '是好东西' : seen.length ? '说不准' : (c.item.g >= 2 ? '看着不错' : c.item.g === 0 ? '有点可疑' : '看着普通');
  return '<div class="clue" style="border-color:#b98cff">💭 ' + HEROES[st].n + '小声说：「' + est + '。」</div>';
}

/* ---------- first-time tips (one line, shown once per feature) ---------- */
const PTIPS = {
  mag: '🔍 新玩法：点下面的细节用放大镜看，前 2 处免费。找到「破绽」可以当面指出来压价。',
  mood: '🙂 客人有心情：出价太狠她会不高兴，被拒后还能还价；心情见底或耐心用完，她就走了，口碑也会掉。',
  haggle: '🤏 客人还价了：可以直接成交，也可以「再压一点」——成不成看她的心情。',
  pledge: '🎫 这位是来「典当」的：钱先给她，当期内她会带着利息回来赎；过期不赎，东西归你，进陈列柜。',
  redeem: '💰 典当客回来赎当了：收下本金和利息，把东西还给她，口碑 +2。',
  rep: '🏅 上面是当铺口碑：客人满意会涨，把人气走会掉。升级后排队更长、贵客上门。点它看详情。',
  staff: '👤 坐柜台的伙伴有专属技能（上面的「柜台」），点它可以换人。',
  vip: '👑 贵客：口碑够高才会来，带来的一定是精品以上。'
};
let pTipNow = null;
function pawnTip(c) {
  const t = psFix().tips; let k = null;
  if (c.kind === 'redeem') k = 'redeem';
  else if (c.counter != null) k = 'haggle';
  else if (c.kind === 'pledge') k = 'pledge';
  else if (c.vip) k = 'vip';
  if (k && t[k]) k = null;
  if (!k) k = ['mag', 'mood', 'rep', 'staff'].find(x => !t[x] && (x !== 'staff' || cStaff()) && (x !== 'rep' || t.mag)) || null;
  if (k && t[k]) k = null;
  pTipNow = k;
  return k ? '<div class="ptip">' + PTIPS[k] + '<button class="ptx" aria-label="知道了">✕</button></div>' : '';
}
/* any tap on the pawn page marks the tip on screen as read (capture runs before the button's own handler) */
document.addEventListener('click', e => {
  if (!S || !pTipNow || TAB !== 'pawn' || !e.target.closest || !e.target.closest('#main button')) return;
  psFix().tips[pTipNow] = 1; pTipNow = null;
  if (e.target.closest('.ptx')) { const p = e.target.closest('.ptip'); if (p) p.remove(); save(); }
}, true);

/* ---------- pledges: tickets, redemption, forfeits (流当), the display case ---------- */
function psTick(offline) {
  if (!S) return; const ps = psFix(), t = now();
  for (const tk of ps.tk.slice()) {
    if (tk.back && !tk.came && t >= tk.back) {
      tk.came = 1; const due = Math.round(tk.paid * (1 + tk.int));
      S.pawn.q.push({ id: 'r' + tk.id, face: tk.face, name: tk.who, kind: 'redeem', tk: tk.id, due, line: '我来赎' + tk.n + '了，本金和利息都带来了。' });
      if (!offline) { sfx('bell'); toast('🎫 ' + esc(tk.who) + ' 回来赎当了'); }
    } else if (!tk.back && t >= tk.due) {
      ps.tk.splice(ps.tk.indexOf(tk), 1); ps.st.forfeit++;
      const it = { id: tk.id, n: tk.n, icon: tk.icon, g: tk.g, V: tk.V, T: tk.T, paid: tk.paid, sellAt: 0 };
      if (ps.shelf.length < shelfCap()) { ps.shelf.push(it); if (!offline) toast('🗄 ' + tk.n + ' 过了当期没人赎，成了流当品，放进了陈列柜'); }
      else { const v = quickPrice(it); addRes('soul', v); S.pawn.profit += v - tk.paid; if (!offline) toast('🗄 陈列柜满了，流当的 ' + tk.n + ' 直接卖给夜市，得 🔥' + fmt(v)); }
    }
  }
  for (const it of ps.shelf.slice()) if (it.sellAt && t >= it.sellAt) {
    ps.shelf.splice(ps.shelf.indexOf(it), 1); const v = listPrice(it); addRes('soul', v); S.pawn.profit += v - it.paid; ps.st.sold++;
    if (!offline) { sfx('deal'); toast('🗄 有买家买走了 ' + it.icon + ' ' + it.n + '，得 🔥' + fmt(v)); }
  }
}
const listPrice = it => Math.round(it.T * 1.25 * (1 + staffBonus('dangpu')));
const quickPrice = it => Math.round(it.T * 0.9);
function shelfSheet() {
  const ps = psFix(), t = now();
  const tks = ps.tk.map(tk => '<div class="li"><span class="sic">' + tk.icon + '</span><div class="grow"><b>' + tk.n + '</b> <span class="small dim">' + esc(tk.who) + '</span><div class="small dim">付了 🔥' + fmt(tk.paid) + ' · 赎回要付 🔥' + fmt(Math.round(tk.paid * (1 + tk.int))) + ' · ' + (tk.came ? '<span class="okc">人在门口</span>' : (t < tk.due ? '还有 ' + fmtDur((tk.due - t) / 1000) + ' 到期' : '已到期')) + '</div></div></div>').join('');
  const sh = ps.shelf.map((it, i) => '<div class="li"><span class="sic" style="border-color:' + GRADES[it.g].c + '">' + it.icon + '</span><div class="grow"><b>' + it.n + '</b> <span class="small" style="color:' + GRADES[it.g].c + '">' + GRADES[it.g].n + '</span>' +
    '<div class="small dim">' + (it.sellAt ? '挂牌中 🔥' + fmt(listPrice(it)) + '，约 ' + fmtDur(Math.max(0, it.sellAt - t) / 1000) + ' 后有人买' : '当时付了 🔥' + fmt(it.paid)) + '</div></div>' +
    (it.sellAt ? '' : '<div class="shb"><button class="btn sm pri" data-ls="' + i + '">挂牌<small>🔥' + fmt(listPrice(it)) + '</small></button><button class="btn sm" data-qs="' + i + '">速卖<small>🔥' + fmt(quickPrice(it)) + '</small></button></div>') + '</div>').join('');
  sheet(H('陈列柜 · 当票', '🗄') +
    (!ps.tips.shelf ? '<div class="ptip">🗄 流当品可以「挂牌」等买家（价高，要等十来分钟），或者马上「速卖」给夜市（价低）。</div>' : '') +
    '<div class="sec">🎫 当票（' + ps.tk.length + '）</div>' + (tks || '<p class="small dim">还没有开出去的当票。遇到说「会回来赎」的客人，成交就会开当票。</p>') +
    '<div class="sec">🗄 陈列柜（' + ps.shelf.length + ' / ' + shelfCap() + '）</div>' + (sh || '<p class="small dim">空的。过了当期没人赎的东西会放到这里。</p>') +
    '<p class="small dim">已赎回 ' + ps.st.redeem + ' · 流当 ' + ps.st.forfeit + ' · 卖出 ' + ps.st.sold + '</p>');
  ps.tips.shelf = 1;
  $$('[data-ls]').forEach(b => b.onclick = () => { const it = ps.shelf[+b.dataset.ls]; if (!it) return; it.sellAt = now() + ri(8, 15) * 60e3; sfx('stamp'); save(); shelfSheet(); });
  $$('[data-qs]').forEach(b => b.onclick = () => { const it = ps.shelf[+b.dataset.qs]; if (!it) return; ps.shelf.splice(+b.dataset.qs, 1); const v = quickPrice(it); addRes('soul', v); S.pawn.profit += v - it.paid; ps.st.sold++; sfx('coin'); toast(it.icon + ' ' + it.n + ' 卖给了夜市，得 🔥' + fmt(v)); save(); shelfSheet(); });
}
function repSheet() {
  const ps = psFix(), l = repLv();
  sheet(H('当铺口碑', '🏅') + '<p class="small">现在：<b class="gold">' + REP[l].n + '</b>（' + ps.rep + ' 点）' + (REP[l + 1] ? ' · 再 ' + (REP[l + 1].p - ps.rep) + ' 点升级' : ' · 已经是最高级') + '</p>' +
    '<p class="small dim">成交时客人心情好 +1、很好 +2，赎当 +2；把客人气走 −3。每级好货多 2%。</p><div class="opts">' +
    REP.map((x, i) => '<div class="li ' + (i === l ? 'on' : i > l ? 'no' : '') + '"><span class="sic">' + (i <= l ? '🏅' : '🔒') + '</span><div class="grow"><b>Lv' + i + ' ' + x.n + '</b> <span class="small dim">' + x.p + ' 点</span><div class="small dim">' + x.u + '</div></div></div>').join('') + '</div>');
}

/* ---------- the pawn page ---------- */
function pbar() {
  const ps = psFix(), l = repLv(), nx = REP[l + 1], pr = nx ? (ps.rep - REP[l].p) / (nx.p - REP[l].p) : 1, st = cStaff();
  return '<div class="row pbar"><button class="pchip" id="pRep">🏅 <b>' + REP[l].n + '</b><span class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></span></button>' +
    '<button class="pchip" id="pShelf">🗄 ' + ps.shelf.length + '/' + shelfCap() + (ps.tk.length ? ' · 🎫' + ps.tk.length : '') + '</button>' +
    '<button class="pchip" id="pStaff">' + (st ? '<img src="' + face(st, 'n') + '">' + (CSK_OF[st] ? CSKILL[CSK_OF[st]].n : HEROES[st].n) : '👤 柜台') + '</button></div>';
}
function pbarBind() {
  $('#pRep').onclick = () => { sfx('tap'); repSheet(); };
  $('#pShelf').onclick = () => { sfx('tap'); shelfSheet(); };
  $('#pStaff').onclick = () => { sfx('tap'); counterSheet(); };
}
/* last deal result: big, coloured, stays on the counter until the next one (round 17b: the toast alone was easy to miss) */
function pawnResult(r) { r.at = now(); S.pawn.last = r; }
function presHtml() {
  const r = S.pawn.last; if (!r) return '';
  const fresh = now() - r.at < 1500, cls = r.net > 0 ? 'win' : r.net < 0 ? 'loss' : 'even';
  return '<div class="pres ' + cls + (fresh ? ' fresh' : '') + '"><div class="pr1">' + r.t + '</div>' +
    (r.net != null ? '<div class="pr2">' + (r.net > 0 ? '赚 +' : r.net < 0 ? '亏 −' : '不赚不亏 ') + (r.net ? '🔥' + fmt(Math.abs(r.net)) : '') + '</div>' : '') +
    (r.d ? '<div class="pr3">' + r.d + '</div>' : '') + '</div>';
}
function counterHtml(bub, img) {
  return '<div class="counter"><div class="cbg"></div><div class="lamps"><span>🏮</span><span>🏮</span><span>🏮</span></div>' + presHtml() + (bub ? '<div class="bubble">' + bub + '</div>' : '') + img + '<div class="desk"></div></div>';
}
function renderPawn() {
  psFix(); psTick(false); pTipNow = null;
  const q = S.pawn.q, c = q[0];
  let h = '<div class="ptop"><div class="queue">' + (q.length ? q.map((x, i) => '<div class="qface' + (x.vip ? ' vip' : x.kind === 'redeem' ? ' rdm' : '') + '" style="' + (i ? 'opacity:.65' : 'border-color:#f2c45a') + '"><img src="' + face(x.face, 'n') + '"></div>').join('') : '<span class="small dim">门口没人</span>') + '</div>' +
    '<span class="pstats small dim">今夜 ' + S.stats.customers + ' 位 · 共赚 🔥' + fmt(S.pawn.profit) + '</span><span id="pNext" class="small dim"></span></div>';
  h += pbar();
  if (!c) {
    h += counterHtml('', '<div class="cust" style="align-items:center"><div class="serif" style="color:#c8a878;letter-spacing:.3em;font-size:1.2em">当 铺 营 业 中</div></div>');
    if (cStaff()) h += '<p class="small dim" style="text-align:center">' + HEROES[cStaff()].n + ' 在柜台后面打着算盘。</p>';
    $('#main').innerHTML = h; pbarBind(); pawnLive(); return;
  }
  if (c.chain) {
    const CH = CHAINS[c.chain.hid], stp = CH.steps[c.chain.step];
    h += counterHtml(esc(stp.hello), '<div class="cust"><img src="' + face(c.face, 'n') + '"></div>') +
      '<div class="card" style="margin-top:8px"><div class="item"><div class="ic">' + stp.icon + '</div><div class="grow"><b>' + stp.item + '</b><div class="small dim">' + stp.desc + '</div></div></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri grow" id="chTalk">💬 听她说</button><button class="btn" id="chLater">请她晚点再来</button></div></div>';
    $('#main').innerHTML = h; pbarBind();
    $('#chTalk').onclick = () => { sfx('tap'); playChain(c); };
    $('#chLater').onclick = () => { q.push(q.shift()); sfx('tap'); save(); renderPawn(); };
    pawnLive(); return;
  }
  const img = '<div class="cust"><img' + (/^px/.test(c.face) ? ' class="px"' : '') + ' src="' + face(c.face, 'n') + '"></div>';
  if (c.kind === 'redeem') {
    const tk = psFix().tk.find(x => x.id === c.tk);
    if (!tk) { q.shift(); save(); return renderPawn(); }
    h += counterHtml('<b>' + esc(c.name) + '</b>：' + esc(c.msg || c.line), img) +
      '<div class="card" style="margin-top:8px">' + pawnTip(c) + '<div class="item"><div class="ic">' + tk.icon + '</div><div class="grow"><b>' + tk.n + '</b> <span class="tag okc">赎当</span><div class="small dim">当时付 🔥' + fmt(tk.paid) + ' · 利息 ' + Math.round(tk.int * 100) + '%</div></div></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri grow" id="pRdm">🤝 还给她，收 🔥' + fmt(c.due) + '</button></div></div>';
    $('#main').innerHTML = h; pbarBind();
    $('#pRdm').onclick = () => {
      const ps = psFix(); ps.tk.splice(ps.tk.indexOf(tk), 1); q.shift(); S.stats.customers++; ps.st.redeem++;
      addRes('soul', c.due); S.pawn.profit += c.due - tk.paid; repAdd(cSkill('kind') ? 3 : 2);
      pawnResult({ t: '🎫 ' + tk.icon + ' ' + tk.n + ' 被赎回', net: c.due - tk.paid, d: '当时付 🔥' + fmt(tk.paid) + ' → 收回 🔥' + fmt(c.due) + '（利息）' });
      sfx('deal'); toast('🎫 ' + esc(c.name) + ' 赎回了 ' + tk.icon + ' ' + tk.n + '，收到 🔥' + fmt(c.due) + '（利息 🔥' + fmt(c.due - tk.paid) + '）'); save(); renderPawn();
    };
    pawnLive(); return;
  }
  custFix(c); counterEye(c);
  const I = c.item, fl = c.spots.find(x => x.seen && (x.f === 1 || x.f === 2)), extra = c.looks >= freeLooks();
  h += counterHtml('<b>' + esc(c.name) + '</b>：' + esc(c.msg || c.line), img);
  h += '<div class="card" style="margin-top:8px">' + pawnTip(c) +
    '<div class="item"><div class="ic">' + I.icon + '</div><div class="grow"><b>' + I.n + '</b>' + (c.kind === 'pledge' ? ' <span class="tag" style="color:#9ad0ff">🎫 典当</span>' : '') + (c.vip ? ' <span class="tag gold">👑 贵客</span>' : '') +
    '<div class="small dim">市价约 🔥' + fmt(I.V) + ' · 开价 <b class="gold">🔥' + fmt(c.ask) + '</b></div>' +
    '<div class="small pstat"><span>耐心 ' + '❤'.repeat(Math.max(0, c.pat)) + '<span class="dim">' + '♡'.repeat(Math.max(0, 4 - c.pat)) + '</span></span><span class="mood">' + moodFace(c.mood) + '<span class="bar"><i style="width:' + c.mood + '%;background:' + (c.mood >= 55 ? '#6fdc8c' : c.mood >= 30 ? '#e0c040' : '#e0503a') + '"></i></span></span></div></div></div>' +
    (c.kind === 'pledge' ? '<div class="small dim pnote" style="margin-top:4px">🎫 当期约 30 分钟 · 赎回收本金 +' + Math.round(pledgeInt() * 100) + '% · 不赎归你</div>' : '') +
    (c.story ? '<div class="clue pstory" style="border-color:#d9b86a" onclick="this.classList.toggle(\'open\')">📖 来历：' + esc(c.story.t) + '</div>' : '') +
    '<div class="mag">' + c.spots.map((s, i) => '<button class="spot' + (s.seen ? ' on' : '') + '" data-sp="' + i + '" style="' + (s.seen ? 'border-color:' + SPOT_C[s.f] : '') + '">' + (s.seen ? '<b style="color:' + SPOT_C[s.f] + '">' + SPOT_T[s.f] + '</b>' : '🔍') + '<small>' + s.k + '</small></button>').join('') + '</div>' +
    c.spots.filter(s => s.seen && s.f).map(s => '<div class="clue" style="border-color:' + SPOT_C[s.f] + '">' + (s.eye && cStaff() ? '👁 ' + HEROES[cStaff()].n + '：' : '') + s.k + '：' + s.t + '</div>').join('') +
    '<div class="small dim mlook" id="pLookN">' + (c.spots.every(s => s.seen) ? '细节都看过了' : extra ? '再看一处要耗 1 点耐心' : '放大镜还能免费看 ' + (freeLooks() - c.looks) + ' 处') + '</div>' +
    appraiserHint(c);
  if (fl && !c.flawUsed) h += '<button class="btn red w" id="pFlaw" style="margin-top:6px">☝ 指出' + (fl.f === 1 ? '破绽' : '旧伤') + '：「' + fl.k + '」<small>她会降价</small></button>';
  if (c.counter != null) {
    const mid = Math.round((c.last + c.counter) / 2), hmax = cSkill('abacus') ? 3 : 2;
    h += '<div class="hag"><div class="small">她还价 <b class="gold">🔥' + fmt(c.counter) + '</b>' + (c.hag >= hmax ? '，说不能再少了' : '') + '</div>' +
      '<div class="row" style="margin-top:6px"><button class="btn pri grow" id="pAcc">✅ 成交<small>🔥' + fmt(c.counter) + '</small></button>' +
      (c.hag < hmax ? '<button class="btn grow" id="pHag">🤏 再压一点<small>🔥' + fmt(mid) + '</small></button>' : '') + '</div></div>';
  } else {
    if (c.flawUsed === 1) h += '<button class="btn pri w" id="pFake" style="margin-top:8px">🧾 按赝品价收<small>🔥' + fmt(c.fakeP) + ' · 稳赚</small></button>';
    h += '<div class="offers">' + OFFERS.map((o, i) => { const p = Math.round(I.V * o.m), poor = S.res.soul < p;
      return '<button class="btn ' + (poor ? 'no' : i === 1 && c.flawUsed !== 1 ? 'pri' : '') + '" data-o="' + i + '">' + o.n + '<small>' + (poor ? '魂火不够' : '🔥' + fmt(p)) + '</small></button>'; }).join('') + '</div>';
  }
  h += '<div class="row" style="margin-top:6px"><button class="btn grow" id="pLook" ' + (c.spots.every(s => s.seen) || (extra && c.pat <= 1) ? 'disabled' : '') + '>🔍 放大镜' + (extra ? '<small>耗耐心</small>' : '<small>免费 ' + (freeLooks() - c.looks) + '</small>') + '</button><button class="btn" id="pAsk" ' + (c.story || now() - (c.storyBusy || 0) < 30e3 ? 'disabled' : '') + '>' + (now() - (c.storyBusy || 0) < 30e3 && !c.story ? '💬 在讲……' : '💬 问来历') + '<small>免费</small></button><button class="btn red" id="pNo">🚪 不收</button></div></div>';
  $('#main').innerHTML = h; pbarBind();
  const look = i => {
    const s = i == null ? c.spots.find(x => !x.seen) : c.spots[i]; if (!s || s.seen) return;
    if (c.looks >= freeLooks()) { if (c.pat <= 1) return toast('客人已经不耐烦了，再看就要走了'); c.pat--; }
    c.looks++; s.seen = 1; sfx('page'); save(); renderPawn();
  };
  $$('[data-sp]').forEach(b => b.onclick = () => look(+b.dataset.sp));
  $('#pLook').onclick = () => look(null);
  if ($('#pAsk')) $('#pAsk').onclick = () => { sfx('tap'); pawnStory(c); };
  $('#pNo').onclick = () => { sfx('door'); q.shift(); S.stats.customers++; pawnResult({ t: '🚪 没收 ' + I.icon + ' ' + I.n, net: null, d: '客人走了，不赚不亏' }); save(); renderPawn(); };
  $$('[data-o]').forEach(b => b.onclick = () => offer(c, OFFERS[+b.dataset.o].m));
  if ($('#pFlaw')) $('#pFlaw').onclick = () => {
    psFix().st.flaw++; sfx('stamp');
    if (fl.f === 1) { c.flawUsed = 1; c.fakeP = Math.max(1, Math.round(I.T * 0.7)); c.counter = null; c.mood = Math.max(5, c.mood - 10); c.msg = pick(['……被你看出来了。那就按赝品的价吧。', '唉，瞒不过你。便宜点，你收了吧。', '我、我也是被人骗的……']); }
    else { c.flawUsed = 2; c.min = Math.round(c.min * 0.85); c.ask = Math.round(c.ask * 0.85); if (c.counter != null) c.counter = Math.max(c.min, Math.round(c.counter * 0.85)); c.msg = '是有点旧伤……那我少要一点。'; }
    save(); renderPawn();
  };
  if ($('#pFake')) $('#pFake').onclick = () => deal(c, c.fakeP);
  if ($('#pAcc')) $('#pAcc').onclick = () => deal(c, c.counter);
  if ($('#pHag')) $('#pHag').onclick = () => haggle(c);
  pawnLive();
}
function custLeave(c, msg) {
  S.pawn.q.shift(); S.stats.customers++; psFix().st.angry++; repAdd(cSkill('cute') ? -1 : -3);
  pawnResult({ t: '😠 ' + c.name + ' ' + msg, net: null, d: '没成交 · 口碑 −' + (cSkill('cute') ? 1 : 3) });
  toast(esc(c.name) + ' ' + msg + '（口碑 −' + (cSkill('cute') ? 1 : 3) + '）'); save(); renderPawn();
}
function moodHit(c, v) { c.mood = Math.max(0, c.mood - (cSkill('charm') ? Math.ceil(v / 2) : v)); }
function offer(c, m) {
  const I = c.item, price = Math.round(I.V * m);
  if (S.res.soul < price) return toast('魂火不够付这个价');
  const need = Math.round(c.min * (c.mood < 30 ? 1.1 : 1));
  if (price >= need) return deal(c, price);
  /* refused: she counters (round 17) instead of just grumbling */
  c.pat--; c.tries++; moodHit(c, price < c.ask * 0.5 ? 30 : 15); sfx('grumble');
  if (c.pat <= 0 || c.mood <= 0) return custLeave(c, '生气地走了');
  c.last = price; c.counter = Math.max(c.min, Math.round(c.ask - (c.ask - price) * 0.3)); c.hag = 0;
  c.msg = pick(['这也太低了吧！🔥' + fmt(c.counter) + '，不能再少了。', '你在开玩笑吗？至少 🔥' + fmt(c.counter) + '。', '再加点嘛……🔥' + fmt(c.counter) + ' 怎么样？']);
  save(); renderPawn();
}
function haggle(c) {
  const mid = Math.round((c.last + c.counter) / 2);
  if (S.res.soul < mid) return toast('魂火不够付这个价');
  c.hag++; psFix().st.haggle++;
  const p = Math.max(0.05, Math.min(0.95, 0.15 + c.mood / 120 + (mid >= c.min ? 0.3 : 0) + (cSkill('abacus') ? 0.25 : 0)));
  if (Math.random() < p) { c.msg = '……好吧好吧，就 🔥' + fmt(mid) + '。'; return deal(c, mid); }
  c.pat--; moodHit(c, 20); sfx('grumble');
  if (c.pat <= 0 || c.mood <= 0) return custLeave(c, '摇摇头走了');
  c.last = mid; c.counter = Math.max(c.min, Math.round(c.counter * 0.97));
  c.msg = pick(['不行不行，🔥' + fmt(c.counter) + '，最后的价。', '你再压我就走了啊。🔥' + fmt(c.counter) + '。', '……🔥' + fmt(c.counter) + '，看在老主顾的份上。']);
  save(); renderPawn();
}
function deal(c, price) {
  const I = c.item;
  if (S.res.soul < price) return toast('魂火不够付这个价');
  S.res.soul -= price; S.pawn.q.shift(); S.stats.customers++;
  const fair = price >= c.ask ? 15 : 0, mood = Math.min(100, c.mood + fair), rg = mood >= 80 ? 2 : mood >= 55 ? 1 : 0;
  if (rg) repAdd(rg);
  const repTxt = rg ? ' · 口碑 +' + rg : '';
  let msg;
  if (c.kind === 'pledge' && I.cat !== 'egg') {
    const ps = psFix(), term = ri(20, 35) * 60e3, pb = [0.3, 0.6, 0.75, 0.85][I.g] + (cSkill('kind') ? 0.15 : 0);
    ps.tk.push({ id: 't' + now() + ri(0, 999), n: I.n, icon: I.icon, cat: I.cat, g: I.g, V: I.V, T: I.T, paid: price, who: c.name, face: c.face, int: pledgeInt(), due: now() + term, back: Math.random() < pb ? now() + term * rnd(0.35, 0.9) : 0 });
    msg = '🎫 开出当票：' + I.icon + ' ' + I.n + '，付 🔥' + fmt(price) + '。当期 ' + fmtDur(term / 1000) + '，回来赎要付 🔥' + fmt(Math.round(price * (1 + pledgeInt()))) + repTxt; sfx('stamp');
    pawnResult({ t: '🎫 收当 ' + I.icon + ' ' + I.n, net: null, d: '先付 🔥' + fmt(price) + '。赎回能收 🔥' + fmt(Math.round(price * (1 + pledgeInt()))) + '，过期不赎就归你（值约 🔥' + fmt(I.T) + '）' + repTxt });
  } else {
    const sell = Math.round(I.T * (1 + staffBonus('dangpu')));
    if (I.cat === 'egg') {
      const sp = randomSpecies(); const p = addPet(sp, Math.max(1, S.ch * 3 - 2));
      msg = '🥚 蛋孵出来了：<b>' + SPECIES[sp].n + '</b>！' + (p ? '' : '（魔物栏满了，送去了夜市）') + repTxt;
      if (!p) addRes('soul', sell);
      pawnResult({ t: '🥚 孵出了 ' + SPECIES[sp].n, net: p ? null : sell - price, d: '付 🔥' + fmt(price) + (p ? '，进了魔物栏' : '，魔物栏满了，卖了 🔥' + fmt(sell)) + repTxt });
    } else { addRes('soul', sell); S.pawn.profit += sell - price; msg = I.icon + ' ' + I.n + ' 是<b style="color:' + GRADES[I.g].c + '">' + GRADES[I.g].n + '</b>，转手卖了 🔥' + fmt(sell) + '（' + (sell - price >= 0 ? '赚 ' : '亏 ') + fmt(Math.abs(sell - price)) + '）' + repTxt;
      pawnResult({ t: I.icon + ' ' + I.n + ' · <b style="color:' + GRADES[I.g].c + '">' + GRADES[I.g].n + '</b>', net: sell - price, d: '收 🔥' + fmt(price) + ' → 卖 🔥' + fmt(sell) + repTxt }); }
    sfx(sell >= price ? 'deal' : 'fail');
  }
  toast(msg);
  S.pawn.since = (S.pawn.since || 0) + 1;
  save(); storyCheck(); renderPawn();
}
function pawnLive() {
  const e = $('#pNext'); if (!e) return;
  const full = S.pawn.q.length >= custMax();
  e.textContent = full ? '门口排满了' : '下一位 ' + fmtDur((S.pawn.next - now()) / 1000);
  if (TAB === 'pawn' && !sheetOpen() && S.pawn.q.length && !$('.counter .cust img') && !$('#chTalk')) renderPawn();
}
/* ----- recruit chains (pawnshop heroines) ----- */
const CHAINS = {
  xuetuan: { ch: 2, steps: [
    { hello: '喵……老板，这里收“命”吗？', item: '第九条命', icon: '🐾', desc: '一团暖乎乎的白光，像猫在打呼噜。', scene: 'xt1' },
    { hello: '老板，上次那条命……你没卖掉吧？', item: '一根逗猫棒', icon: '🪶', desc: '她说是来“顺便还个东西”的。', scene: 'xt2' },
    { hello: '我想好了。', item: '雪团自己', icon: '🤍', desc: '她把爪子搭在柜台上。', scene: 'xt3' }] },
  lizi: { ch: 2, steps: [
    { hello: '您好……请问，方子能当吗？', item: '栗子糕方子', icon: '📜', desc: '一张发黄的油纸，字是用毛笔写的。', scene: 'lz1' },
    { hello: '老板！我又来啦，这次带了点心！', item: '一盒栗子糕', icon: '🍡', desc: '还是热的。', scene: 'lz2' },
    { hello: '那群地痞又来了……', item: '被砸坏的招牌', icon: '🪧', desc: '“栗子铺”三个字裂成两半。', scene: 'lz3' }] },
  ziyuan: { ch: 3, steps: [
    { hello: '嘘——老板，想不想买个秘密？', item: '一个秘密', icon: '🤫', desc: '装在小瓶子里，晃一晃能听见窃窃私语。', scene: 'zy1' },
    { hello: '债主追到夜市来了，借我躲一下！', item: '欠条一沓', icon: '🧾', desc: '厚得像一本书。', scene: 'zy2' },
    { hello: '老板，我查到一件事，关于魔王。', item: '一张旧地图', icon: '🗺️', desc: '标着城堡下面的暗道。', scene: 'zy3' }] },
  fule: { ch: 3, steps: [
    { hello: 'Bonsoir～这里能当掉一个名字吗？', item: '主人起的名字', icon: '🎀', desc: '写在缎带上，墨迹有点晕开了。', scene: 'fl1' },
    { hello: '哼，我才不是想你了才来的。', item: '缺了一只眼的玩偶', icon: '🧸', desc: '她说这是她的“前任”。', scene: 'fl2' },
    { hello: '……我想把名字赎回来。', item: '当票一张', icon: '🎫', desc: '她攥得皱巴巴的。', scene: 'fl3' }] },
  yeqiang: { ch: 4, steps: [
    { hello: '晚上好。我不是来当东西的——我是来应聘的。', item: '一本账册', icon: '📒', desc: '把你这个月的流水算得一清二楚，连你自己都不知道的漏账都标出来了。', scene: 'yq1' },
    { hello: '试用期的第一份报告，请过目。', item: '利润报告', icon: '📈', desc: '数字很好看。', scene: 'yq2' },
    { hello: '所以，我可以留下了吗？', item: '入职申请', icon: '✒️', desc: '签名栏空着。', scene: 'yq3' }] },
  yingkui: { ch: 4, steps: [
    { hello: '这条围巾……我不想要了，能当吗？', item: '很长很长的围巾', icon: '🧣', desc: '粉红色的，有十几米长。', scene: 'yk1' },
    { hello: '那个……围巾还在吗？', item: '一个樱饼', icon: '🌸', desc: '说是来“看看”围巾的。', scene: 'yk2' },
    { hello: '神社那边，出事了。', item: '烧焦的御守', icon: '🔥', desc: '还冒着一点烟。', scene: 'yk3' }] },
  lanjing: { ch: 4, steps: [
    { hello: '咕噜……这里，是陆地上的当铺吗？', item: '沉船里的罗盘', icon: '🧭', desc: '指针一直指着海的方向。', scene: 'lj1' },
    { hello: '我的头鱼说，你是好人。', item: '一串珍珠', icon: '🦪', desc: '每一颗都在轻轻唱歌。', scene: 'lj2' },
    { hello: '我想留在陆地上。', item: '生锈的发条', icon: '⚙️', desc: '她背后的那一根。', scene: 'lj3' }] },
  dainiang: { ch: 2, steps: [
    { hello: '老板，收酒吗？三十年的女儿红。', item: '一坛女儿红', icon: '🍶', desc: '封泥上写着一个名字，被人用指甲划掉了。', scene: 'dn1' },
    { hello: '上回那坛酒……你没卖吧？', item: '醉月楼的旧算盘', icon: '🧮', desc: '珠子磨得发亮。她说这本账算不清了。', scene: 'dn2' },
    { hello: '我把醉月楼关了。', item: '一把钥匙', icon: '🗝️', desc: '醉月楼后门的钥匙，系着一根红绳。', scene: 'dn3' }] },
  yisha: { ch: 3, steps: [
    { hello: '……主人？不，你不是。', item: '一盏擦不亮的油灯', icon: '🪔', desc: '灯里有香料和沙子的味道。', scene: 'ys1' },
    { hello: '我又从灯里出来了。你好像一点也不惊讶。', item: '一串金脚铃', icon: '🔔', desc: '走一步，响三声。', scene: 'ys2' },
    { hello: '这次我想当掉的，是“契约”。', item: '灯灵契约', icon: '📜', desc: '上面写着：灯在谁手里，她就属于谁。', scene: 'ys3' }] },
  suwan: { ch: 4, steps: [
    { hello: '这位就是新来的总管？果然……很年轻。', item: '一支紫玉簪', icon: '🪮', desc: '簪头雕着一朵紫苑花，价值连城。', scene: 'sw1' },
    { hello: '我来赎簪子。顺便，和你谈一笔生意。', item: '紫苑阁的账本', icon: '📕', desc: '妖市一半的生意都记在上面。', scene: 'sw2' },
    { hello: '阁主令，我押给你。', item: '紫苑阁阁主令', icon: '🀄', desc: '拿着它，妖市一半的人都要听你的。', scene: 'sw3' }] },
  feiluo: { ch: 5, steps: [
    { hello: '听说，我的账房跑到你这里来了？', item: '一顶褪色的王冠', icon: '👑', desc: '魅魔之国的王冠，宝石掉了两颗。', scene: 'fr1' },
    { hello: '别紧张，我今天不抢人。', item: '魅魔的契约书', icon: '💋', desc: '签了名的人，会做一个很长很长的梦。', scene: 'fr2' },
    { hello: '我的国，没了。', item: '王座的钥匙', icon: '🗝️', desc: '王座已经被天界的人占了。', scene: 'fr3' }] }
};
function nextChainStep() {
  const since = S.pawn.since || 0;
  for (const hid in CHAINS) {
    const C = CHAINS[hid]; if (S.heroes[hid] || S.ch < C.ch) continue;
    const st = S.pawn.chain[hid] || 0; if (st >= C.steps.length) continue;
    if (S.pawn.q.some(x => x.chain && x.chain.hid === hid)) continue;
    const last = S.pawn.seen[hid] || 0; if (st > 0 && since - last < 3) continue;
    if (st === 0 && since < 2) continue;
    return { id: 'ch' + hid + st, face: hid, name: HEROES[hid].n, chain: { hid, step: st } };
  }
  return null;
}
async function playChain(c) {
  const { hid, step } = c.chain, stp = CHAINS[hid].steps[step];
  const r = await playScene(stp.scene);
  if (r === 'later') return renderPawn();
  S.pawn.q.shift(); S.pawn.chain[hid] = step + 1; S.pawn.seen[hid] = S.pawn.since || 0; S.stats.customers++;
  if (step + 1 >= CHAINS[hid].steps.length) recruit(hid);
  save(); storyCheck(); render();
}
