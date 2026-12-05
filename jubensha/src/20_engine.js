/* 剧本杀 · 规则引擎（只在房主/单机上运行；队友把操作发给房主） */
function mkP(g, who) {
  const pub = new Set(g.pub);
  return { has: (...ids) => ids.every(i => pub.has(i)), any: (...ids) => ids.some(i => pub.has(i)), round: g.phase === 'r1' || g.phase === 'd1' ? 1 : 2,
    brk: (r, t) => !!(g.brk[r] && g.brk[r][t]), human: r => g.seats.includes(r), cut: id => !!(g.cut && g.cut[id]), who,
    /* 问过几次、上一次回答的原句、当前难度、某人说过某句话没有（看日志原句 text0） */
    asked: (r, t) => (g.asked || {})[r + ':' + t] || 0, last: (r, t) => (g.lastAns || {})[r + ':' + t], D: dif(g),
    said: (r, text) => g.log.some(e => e.who === r && (e.text0 || e.text) === text),
    /* 这句证词（谎话）已经被 contra 戳穿（AI 当场指出或玩家对质/指出关联都算） */
    busted: id => SCRIPTS[g.sid].contra.some((c, i) => g.contraUsed[i] && (c.a === id || c.b === id)),
    /* 某人已认罪（真人选了 confess: 1 的说法）；某人某话题的实话已经说完（told，见下） */
    confessed: r => !!(g.confess && g.confess[r]), told: (r, t) => toldTopic(g, r, t) };
}
/* r 在话题 t 上的实话（truth/crack）是不是都已经说出来了：带 reveal 的看证词都公开了没有，不带的看他说过这句没有（真人如实回答也算） */
function toldTopic(g, r, t) {
  const L = ((SCRIPTS[g.sid].ans[r] || {})[t] || []).filter(e => e.kind === 'truth' || e.kind === 'crack'); if (!L.length) return false;
  return L.every(e => (e.reveal || []).length ? e.reveal.every(x => g.pub.includes(x)) : g.log.some(x => x.who === r && (x.text0 || x.text) === e.say));
}
/* 立场：r 现在还护着 t 吗（roles.<r>.protects）。护人者本人 where 已破防或认罪后失效 */
function protectsNow(g, r, t) {
  const p = ((SCRIPTS[g.sid].roles[r] || {}).protects || []); if (!p.includes(t)) return false;
  return !(g.brk[r] && g.brk[r].where) && !(g.confess && g.confess[r]);
}
/* contra 的台词：say 可以按说话人写（编译后在 sayBy 里），缺省 say */
const contraSay = (c, who) => (c.sayBy && (c.sayBy[who] || c.sayBy._)) || c.say;
/* 出示反应：show[r][id] 可以写数组（编译后第一条带 list），取第一条 when 成立的；都不成立返回 null（用默认反应） */
function showEnt(g, to, id, P) {
  const e = ((SCRIPTS[g.sid].show || {})[to] || {})[id]; if (!e || id === '_') return null;
  P = P || mkP(g, to);
  return (e.list || [e]).find(x => !x.when || x.when(P)) || null;
}
/* 出示这条线索时真人从哪个话题选回答：showTopic 按人（showTopicBy）优先，再全局 */
const showTopicOf = (sc, r, id) => ((sc.showTopicBy || {})[r] || {})[id] || (sc.showTopic || {})[id];
/* 自动生成的 talk 的说话人：第一个不是真人、而且现在不护着 it.prot 的人 */
function talkWho(g, it) { return [].concat(it.who).find(r => r && !g.seats.includes(r) && !(it.prot && protectsNow(g, r, it.prot))); }
const aiRoles = g => SCRIPTS[g.sid].suspects.filter(r => !g.seats.includes(r));
const humanRoles = g => g.seats.filter(Boolean);
/* 重复回答时取“第一句有信息量的话”：跳过纯语气/让步/反问（“行行行，我说。”“……好吧。”“X？”）；取到的句子太短就再带一句 */
const sentences = s => (String(s).replace(/\n+/g, '').match(/[^。！？…]*[。！？…]+[”」』）)]?|[^。！？…]+$/g) || []).map(x => x.trim()).filter(Boolean);
const FILLER = /^[…\.\s，,]*(行行行|行了行了|行吧|行|好吧|好好好|好|好的|算了|罢了|唉|哎|哎呀|嗯|啊|呃|哼|是吗|是啊|那个|这个|我说|我说就是了|我说就是|我说我说|你们|你|反正|没错|对|对对|也罢|随便)?[，,、\s]*(我说|我承认|我认了|我讲|就是了)?[。！？…\s]*$/;
const isFiller = x => { const t = x.replace(/^[…\s]+/, ''); return !t.replace(/[。！？…，,、\s”“"「」]/g, '') || /[？?][”」]?$/.test(t) || FILLER.test(t); };
const firstSentence = s => {
  const ss = sentences(String(s).replace(/^[…\s]+/, '')); if (!ss.length) return String(s);
  const i = ss.findIndex(x => !isFiller(x)); if (i < 0) return ss[0];
  const a = ss[i].replace(/^[…\s]+/, ''), core = a.replace(/[。！？…，,、\s”“"「」]/g, '');
  return core.length < 8 && ss[i + 1] && !isFiller(ss[i + 1]) ? a + ss[i + 1] : a;
};
function topicQ(sc, t) {
  if (t === '_') return '看看这个，你有什么要说的？';
  if (t === 'final') return '投票前，你还有什么要说的？';
  return t.startsWith('about_') ? '你怎么看' + sc.roles[t.slice(6)].name + '？' : (sc.topics.find(x => x.id === t) || {}).q || t;
}
/* 线索/证词的短标题：有 title 用 title；证词在 24 字内的标点处截断（不断在引号、括号、破折号中间）；推论取第一个分句 */
function shortText(t, max) {
  t = String(t).replace(/\s+/g, ''); max = max || 24; if (t.length <= max) return t;
  const OPEN = '“「『（(《‘"', CLOSE = '”」』）)》’"'; let depth = 0, cut = -1, safe = -1;
  for (let i = 0; i < Math.min(t.length, max); i++) {
    const c = t[i];
    if (c === '"') depth = depth ? depth - 1 : depth + 1; else if (OPEN.includes(c)) depth++; else if (CLOSE.includes(c)) depth = Math.max(0, depth - 1);
    if (depth === 0 && c !== '—' && t[i + 1] !== '—' && !OPEN.includes(c)) safe = i;
    if (depth === 0 && '，。；！？,;：'.includes(c) && i >= 5) cut = i; /* 不在顿号处断：“只有甲、乙、丙”截成“只有甲”会变意思 */
  }
  if (cut >= 0) return t.slice(0, cut) + '…';
  return t.slice(0, (safe >= 5 ? safe : max - 1) + 1).replace(/[—…]+$/, '') + '…';
}
const itemTitle = (sc, id) => {
  if (sc.clues[id]) return '「' + sc.clues[id].title + '」';
  const f = sc.facts[id]; if (!f) return id;
  if (f.title) return '「' + f.title + '」';
  const t = f.text.replace(/^[^：]{1,12}：/, '');
  if (id[0] === 'd' || f.who === 'deduce') { const m = t.match(/^[^，。；！？,;]{4,}?[，。；！？,;]/); return '「' + shortText(m ? m[0].slice(0, -1) : t) + '」'; }
  return '「' + shortText(t) + '」';
};

function logPush(g, e) { e.i = g.nid++; e.ph = g.phase; g.log.push(e); if (g.log.length > 700) g.log.splice(0, g.log.length - 700); return e; }
/* echo：这条证词是刚才那句台词本身说出来的（界面渲染成小标签，不再整段重复） */
function reveal(g, ids, by, echo) {
  const sc = SCRIPTS[g.sid]; const added = [];
  for (const id of ids || []) if (!g.pub.includes(id)) {
    g.pub.push(id); added.push(id); (g.pubAt = g.pubAt || {})[id] = g.nid;
    for (const r in g.own) { const k = g.own[r].indexOf(id); if (k >= 0) g.own[r].splice(k, 1); }
    if (sc.facts[id]) logPush(g, Object.assign({ k: 'fact', who: by, ref: id, text: sc.facts[id].text }, echo ? { echo: true } : {}));
  }
  if (added.length) contraCheck(g);
  return added;
}
function fireContra(g, i, by) {
  const sc = SCRIPTS[g.sid], c = sc.contra[i]; if (g.contraUsed[i]) return false;
  g.contraUsed[i] = 1; g.contraAdd[c.who] = (g.contraAdd[c.who] || 0) + c.add;
  logPush(g, { k: 'contra', who: by, to: c.who, text: contraSay(c, by) });
  return true;
}
function contraCheck(g) {
  const sc = SCRIPTS[g.sid];
  if (pairNoAi(g)) return; /* 双人本标准/困难：矛盾留给侦探自己「指出关联」或对质指出，AI 不当场喊破 */
  sc.contra.forEach((c, i) => {
    if (g.contraUsed[i] || !g.pub.includes(c.a) || !g.pub.includes(c.b)) return;
    /* by 里都是真人时不让真人座位“说”这句：换一个在场、没被这句点名的无辜 AI（还没有就用不是被抓那个人的任意 AI） */
    const ais = aiRoles(g).filter(r => r !== c.who), nm = r => [roleName(r, g)].concat((sc.roles[r] || {}).alias || []).filter(x => x && x.length >= 2);
    const fine = r => !nm(r).some(n => contraSay(c, r).includes(n));
    const by = (c.by || []).find(r => !g.seats.includes(r) && r !== c.who) || ais.find(r => r !== sc.killer && fine(r)) || ais.find(fine) || ais[0];
    if (by) fireContra(g, i, by);
  });
}
const hashStr = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pickOf = (arr, key) => arr[hashStr(key) % arr.length];
/* 谎话被戳穿后的慌乱回避（不透露新东西） */
const BUSTED = ['那……那是我记错了。别问了。', '我、我刚才没说清楚……这个先别问了。', '……我不想再说这个了。', '记、记岔了而已。你们问别人吧。'];
/* 这句谎话是不是已经被矛盾戳穿（自动发现或玩家对质抓到都算：contraUsed） */
/* 只看这条回答“本条新增”的证词（同一话题下面几条没 reveal 过的）：分层坦白时高一层把低一层的证词重新 reveal，不能因为低一层被戳穿就把高一层也判成戳穿 */
const lieBusted = (g, sc, role, e, list) => {
  if (e.kind !== 'lie' || !(e.reveal || []).length) return false;
  const below = new Set(), L = list || [], k = L.indexOf(e); if (k >= 0) L.slice(k + 1).forEach(x => (x.reveal || []).forEach(y => below.add(y)));
  const own = e.reveal.filter(x => !below.has(x)), ids = own.length ? own : e.reveal;
  return sc.contra.some((c, i) => g.contraUsed[i] && c.who === role && (ids.includes(c.a) || ids.includes(c.b)));
};
const evade0 = (sc, role) => (sc.evade0 || {})[role] || (sc.dodge || {})[role] || ((sc.show || {})[role] || {})._ || ['这个我不想多说。'];
function pickAns(g, role, topic) {
  const sc = SCRIPTS[g.sid], list = (sc.ans[role] || {})[topic]; if (!list) return null;
  const P = mkP(g, role), a = list.find(x => !x.when || x.when(P));
  /* 每条都带 when 且都不满足：回这个人的中性回避（不含事实的那几句），不要随机回一句 */
  if (!a) return { kind: 'evade', say: pickOf(evade0(sc, role), role + topic), soft: 1 };
  if (lieBusted(g, sc, role, a, list)) return { kind: 'evade', say: pickOf(BUSTED, role + topic + (g.asked[role + ':' + topic] || 0)), busted: 1 };
  return a;
}
function noteEvade(g, role, topic, kind) {
  if ((kind === 'evade' || kind === 'crack') && !g.evadeT[role][topic]) { g.evadeT[role][topic] = 1; g.evade[role]++; }
}
const promptFor = (g, r) => g.prompts.some(p => p.to === r);
const ownText = q => { const t = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 120); return t || null; };
/* AI 回答一个问题；对真人则弹出问题 */
function answer(g, from, to, topic, q) {
  const sc = SCRIPTS[g.sid], key = to + ':' + topic;
  g.asked[key] = (g.asked[key] || 0) + 1;
  logPush(g, { k: 'ask', who: from, to, topic, text: q || topicQ(sc, topic), own: q ? 1 : 0 });
  if (g.seats.includes(to)) { addPrompt(g, { to, from, topic }); return; }
  const a = pickAns(g, to, topic);
  if (!a) { logPush(g, { k: 'ans', who: to, to: from, text: rnd(g, evade0(sc, to)), kind: 'evade' }); return; }
  /* 同一个问题再问：说过的话不再整段重复 */
  const again = g.lastAns[key] === a.say, dodge = (a.kind === 'evade' || a.kind === 'crack') && !a.soft;
  let text = a.say;
  if (again) { const fs = firstSentence(String(a.say).replace(/^[…\s]+/, '')); text = dodge ? '我说了，' + fs + '（明显不耐烦了。）' : '我刚才说过了。' + fs; }
  g.lastAns[key] = a.say;
  logPush(g, { k: 'ans', who: to, to: from, text, kind: a.kind });
  if (again && dodge) g.evade[to] += 0.25;
  noteEvade(g, to, topic, a.soft ? 'soft' : a.kind); reveal(g, a.reveal, to, 1); /* soft：剧本没写、引擎补的中性回避，不算“回避”嫌疑 */
}
function breakTopics(g, to, from, topics) {
  for (const t of topics) {
    if (g.brk[to][t]) continue; g.brk[to][t] = 1;
    if (g.seats.includes(to)) continue;
    const a = pickAns(g, to, t); if (a) { logPush(g, { k: 'ans', who: to, to: from, text: a.say, kind: a.kind, broke: 1 }); g.lastAns[to + ':' + t] = a.say; reveal(g, a.reveal, to, 1); }
  }
}
/* 没写反应的出示：回一句提到这件东西的回避；是他自己的东西就说“这是我的” */
const SHOW_OWN = ['这是我的东西，怎么了？', '这是我的。有什么问题吗？', '我的东西，你拿它做什么？'];
/* 不表态（以前是“这个我不清楚”——对知情的无辜者就是假话） */
const SHOW_DEF = ['{t}……这个我不想多说。', '{t}？……我现在没什么要说的。', '你给我看{t}……这个先别问我。', '{t}……（看了一眼，没接话。）'];
function showDefault(g, sc, to, id) {
  const c = sc.clues[id];
  if (c && c.owner === to) return rnd(g, SHOW_OWN);
  if (sc.showAuto && sc.showAuto[to]) return rnd(g, SHOW_DEF).replace('{t}', itemTitle(sc, id));
  return rnd(g, (sc.show[to] || {})._ || ['……']);
}
function showTo(g, from, to, id) {
  const sc = SCRIPTS[g.sid];
  if (!g.pub.includes(id)) { if (!g.seats.includes(from)) return; reveal(g, [id], from); } /* AI 只出示已公开的线索，绝不从真人手里拿走 */
  logPush(g, { k: 'show', who: from, to, ref: id, text: '出示了' + itemTitle(sc, id) });
  if (g.seats.includes(to)) { addPrompt(g, { to, from, topic: showTopicOf(sc, to, id) || '_', clue: id }); return; }
  const ent = showEnt(g, to, id);
  if (ent) {
    const quiet = !ent.say || ent.say === '……';
    if (!quiet) logPush(g, { k: 'ans', who: to, to: from, text: ent.say });
    if (ent.brk) { if (quiet) logPush(g, { k: 'ans', who: to, to: from, text: '……（沉默了很久。）' }); breakTopics(g, to, from, ent.brk); }
    else if (quiet) logPush(g, { k: 'ans', who: to, to: from, text: '（' + roleName(to, g) + '看了一眼，没说话。）', kind: 'evade' });
    reveal(g, ent.reveal, to, !quiet);
  } else logPush(g, { k: 'ans', who: to, to: from, text: showDefault(g, sc, to, id), kind: 'evade' });
}
function rnd(g, arr) { if (!arr || !arr.length) return '……'; g.seed = (g.seed * 1103515245 + 12345) & 0x7fffffff; return arr[g.seed % arr.length]; }
function addPrompt(g, p) { p.id = g.nid++; g.prompts.push(p); }

/* 真人的发言（回答问题、主动说、最终陈述） */
function deckFor(g, role, topic) {
  const sc = SCRIPTS[g.sid];
  let list = topic === 'final' ? (sc.finals[role] || []) : ((sc.deck[role] || {})[topic] || (sc.deck[role] || {})._ || []);
  if (role !== sc.killer) list = list.filter(x => x.kind !== 'lie');
  const P = mkP(g, role);
  if (topic === 'final') return list.filter(x => !x.when || x.when(P)); /* 最终陈述：条件不满足的不给选（比如没嫁祸过就没有“我还是那句话”） */
  /* 条件不满足的不能主动说（被问到时仍可选）；无辜者从 ans 复制来的实话例外：真人想说实话随时能说。
     排序：条件满足的放前面，没满足的放后面并标 wait（提示“时机未到”）——以前整段坦白排第一，真人一上来就自曝 */
  const ok = [], later = [];
  for (const x of list) {
    if (!x.when || x.when(P)) { ok.push(x); continue; }
    const keep = x.fromAns && role !== sc.killer;
    later.push(Object.assign({}, x, { wait: 1, tip: (x.tip ? x.tip + ' · ' : '') + '时机未到' }, keep ? {} : { vol: 0 }));
  }
  return ok.concat(later);
}
const saidKey = (role, ent) => role + ':' + ent.say.slice(0, 12);
function applyEffects(g, role, ent) {
  for (const r in ent.push || {}) g.contraAdd[r] = (g.contraAdd[r] || 0) + ent.push[r];
  if (ent.cut) g.cut[ent.cut] = g.seats.includes(role) ? .4 : .6;
  if (ent.uncut) delete g.cut[ent.uncut];
}
function humanSay(g, role, ent, prompt, topic, own) {
  logPush(g, Object.assign({ k: topic === 'final' ? 'final' : prompt ? 'ans' : 'say', who: role, to: prompt ? prompt.from : null, text: own || ent.say, kind: ent.kind, own: own ? 1 : 0 }, prompt && prompt.topic ? { topic: prompt.topic } : {}));
  if (prompt) noteEvade(g, role, prompt.topic, ent.kind);
  if (ent.confess === 1) { g.confess[role] = 1; g.contraAdd[role] = (g.contraAdd[role] || 0) + 30; }
  if (ent.confess === 2) g.confess[role + '2'] = 1;
  applyEffects(g, role, ent);
  if (ent.vol && !prompt) g.saidV[saidKey(role, ent)] = 1;
  reveal(g, ent.reveal, role, !own);
}

/* AI 怀疑度：只看已公开的东西 */
function suspicion(g, viewer) {
  const sc = SCRIPTS[g.sid], s = {};
  for (const r of sc.suspects) s[r] = 0.5 * (g.evade[r] || 0) + (g.contraAdd[r] || 0) + (g.introStyle[r] === 'strong' ? .5 : 0);
  for (const id of g.pub) { const w = sc.sus[id], k = (g.cut && g.cut[id]) || 1; if (w) for (const r in w) s[r] += w[r] * k; }
  if (viewer) delete s[viewer];
  return s;
}
/* 剧本里的话说完后，AI 追问真人的话题顺序（默认：所有不带条件的话题） */
const pressTopics = sc => sc.pressTopics || sc.topics.filter(t => !t.when).map(t => t.id);
function aiVote(g, viewer) {
  /* 平票时按 voteOrder 取第一个；默认凶手排最后（平票不会让凶手被投） */
  /* 立场：还护着的人不投（roles.protects；护人者本人破防/认罪后失效） */
  const sc = SCRIPTS[g.sid], s = suspicion(g, viewer), order = sc.voteOrder || sc.suspects.filter(r => r !== sc.killer).concat(sc.killer);
  if (viewer) for (const r in s) if (protectsNow(g, viewer, r)) delete s[r];
  let best = null; for (const r of order) if (r in s && (best == null || s[r] > s[best])) best = r;
  return best;
}
/* AI 投某人的理由：贡献最大的两条已公开线索/推论。已经解释清楚的不拿来当理由：
   ① 这条出示后打开的话题他已经破防并如实说了（或他已认罪）；② 有一条已公开的推论给他减分，而这条正是得出那条推论的材料（links 的 a/b） */
function voteReasons(g, target) {
  const sc = SCRIPTS[g.sid], w = id => sc.sus[id][target] * (g.cut[id] || 1);
  const cleared = new Set();
  for (const d of g.pub) if (sc.sus[d] && sc.sus[d][target] < 0) for (const L of sc.links || []) if ((L.reveal || []).includes(d)) { cleared.add(L.a); cleared.add(L.b); }
  const explained = id => {
    if (cleared.has(id)) return true;
    const se = ((sc.show || {})[target] || {})[id], ts = new Set([showTopicOf(sc, target, id)].concat(...(se ? se.list || [se] : []).map(x => x.brk || [])).filter(Boolean));
    for (const t of ts) if (g.brk[target] && g.brk[target][t]) { if (g.seats.includes(target)) return true; const a = pickAns(g, target, t); if (a && a.kind === 'truth') return true; }
    return false;
  };
  return g.pub.filter(id => sc.sus[id] && sc.sus[id][target] > 0 && !explained(id)).sort((a, b) => w(b) - w(a)).slice(0, 2);
}

/* AI 的下一步：按剧本里的顺序挑第一条能说的 */
function aiStep(g) {
  const sc = SCRIPTS[g.sid], ph = g.phase; if (ph !== 'd1' && ph !== 'd2') return false;
  const ais = aiRoles(g); if (!ais.length) return false;
  const round = ph === 'd1' ? 1 : 2, D = dif(g);
  /* 人多的剧本 AI 发言预算按人数放大（4 人本不变）；第二轮先说第二轮的新话（新证据、推论、反驳），第一轮没轮到的寒暄式追问放到后面 */
  const budget = aiBudget(g, ph);
  const order = round === 2 ? sc.talk.filter(t => t.r === 2).concat(sc.talk.filter(t => t.r !== 2)) : sc.talk;
  if (g.aiN[ph] < budget) {
    for (const it of order) {
      if (g.used[it.id] || it.r > round) continue;
      if (it.diff && !D[it.diff]) continue;
      if (noAiDeduce(g) && (it.reveal || []).some(x => /^d_/.test(x))) continue; /* 困难·当侦探：推论留给真人自己指出（入局时 AI 们才是查案的人，照常推理） */
      const P0 = mkP(g); if (it.when && !it.when(P0)) continue;
      if (aiShowBlocked(g, it, P0)) continue;
      const who = talkWho(g, it);
      if (!who) { if (![].concat(it.who).some(r => r && !g.seats.includes(r))) g.used[it.id] = 1; continue; } /* 只是被立场挡住：先留着，护人者招认后还能说 */
      if (it.ask && it.ask.to === who) { g.used[it.id] = 1; continue; }
      const tgt = it.ask ? it.ask.to : it.show && !it.self ? it.show.to : null;
      if (tgt && g.seats.includes(tgt) && promptFor(g, tgt)) continue; /* 真人还有没答的问题：先不追问 */
      g.used[it.id] = 1; g.aiN[ph]++;
      const P = mkP(g, who);
      if (it.say) { logPush(g, { k: 'say', who, text: typeof it.say === 'function' ? it.say(P) : it.say }); applyEffects(g, who, it); reveal(g, it.reveal, who, 1); }
      if (it.ask) answer(g, who, it.ask.to, it.ask.topic);
      if (it.show) { const id = showId(it, P); if (it.self) selfThink(g, who, id); else showTo(g, who, it.show.to, id); }
      return true;
    }
    /* 剧本里的话说完了：真人是嫌疑人时，AI 轮流追问他还没被问过的话题 */
    const hs = humanRoles(g).filter(r => !isDet(r) && !promptFor(g, r));
    for (const h of hs) for (const t of pressTopics(SCRIPTS[g.sid])) {
      if (g.asked[h + ':' + t]) continue;
      const who = ais[(g.idleI++) % ais.length]; g.aiN[ph]++; answer(g, who, h, t); return true;
    }
  }
  /* 剧本台词说完了：AI 互相追问（每个 AI 每轮最多一次，只引用已公开的证据） */
  if (tkAiPress(g)) return true;
  /* 没新话了：每个讨论阶段最多一句闲话，之后不再刷屏 */
  g.idleN = g.idleN || {}; if (g.idleN[ph]) return false;
  g.idleN[ph] = 1;
  const who = ais[(g.idleI++) % ais.length];
  logPush(g, { k: 'idle', who, text: rnd(g, sc.idle[who]) });
  return false;
}
const showId = (it, P) => typeof it.show.id === 'function' ? it.show.id(P) : it.show.id;
/* AI 主动出示（talk 的 show）能不能做：只出示已公开的线索；双人本标准/困难不替侦探逼破防（会 brk 或 reveal 东西的出示不做） */
function aiShowBlocked(g, it, P) {
  if (!it.show || it.self) return false;
  const sc = SCRIPTS[g.sid], id = showId(it, P);
  if (!g.pub.includes(id)) return true;
  if (!pairNoAi(g) || g.seats.includes(it.show.to)) return false;
  const ent = showEnt(g, it.show.to, id);
  return !!(ent && ((ent.brk || []).length || (ent.reveal || []).length));
}
/* 双人本（标准/困难）：AI 不替两位侦探推理——不说推论、不出示逼破防、不当场喊破矛盾 */
function pairNoAi(g) { return !!SCRIPTS[g.sid].pair && g.diff !== 'easy' && g.seats.some(isDet); }
/* AI 不替侦探下结论：困难难度的侦探局；双人探案（复原案情就是玩法本身）除了简单难度都这样 */
function noAiDeduce(g) { return g.seats.includes('det') && (!dif(g).aiDeduce || (SCRIPTS[g.sid].pair && g.diff !== 'easy')); }
function aiBudget(g, ph) { return Math.round(dif(g).budget[ph] * Math.max(1, SCRIPTS[g.sid].suspects.length / 4)); }
function aiHasMore(g) {
  const ph = g.phase; if (ph !== 'd1' && ph !== 'd2') return false;
  if (tkCanPress(g)) return true;
  if (g.aiN[ph] >= aiBudget(g, ph)) return false;
  const sc = SCRIPTS[g.sid], D = dif(g), round = ph === 'd1' ? 1 : 2, P = mkP(g);
  if (sc.talk.some(it => !g.used[it.id] && it.r <= round && (!it.diff || D[it.diff]) && (!noAiDeduce(g) || !(it.reveal || []).some(x => /^d_/.test(x))) && (!it.when || it.when(P)) && !aiShowBlocked(g, it, P) && talkWho(g, it))) return true;
  return humanRoles(g).some(h => !isDet(h) && pressTopics(sc).some(t => !g.asked[h + ':' + t]));
}
function selfThink(g, who, id) {
  const ent = showEnt(g, who, id);
  if (ent) { logPush(g, { k: 'say', who, text: ent.say }); reveal(g, ent.reveal, who, 1); }
}

/* 玩家把两条放在一起 */
function linkItems(g, role, a, b) {
  const sc = SCRIPTS[g.sid], has = id => g.pub.includes(id) || g.own[role].includes(id);
  if (!has(a) || !has(b) || a === b) return;
  const same = x => (x.a === a && x.b === b) || (x.a === b && x.b === a);
  const cIdx = sc.contra.findIndex(same), L = sc.links.find(same);
  const intro = () => logPush(g, { k: 'say', who: role, text: '我把' + itemTitle(sc, a) + '和' + itemTitle(sc, b) + '放在一起看——' });
  if (cIdx >= 0 && !g.contraUsed[cIdx]) { reveal(g, [a, b].filter(id => !g.pub.includes(id)), role); if (!g.contraUsed[cIdx]) { intro(); fireContra(g, cIdx, role); } return; }
  if (L) {
    const newR = (L.reveal || []).filter(id => !g.pub.includes(id)), newB = Object.keys(L.brk || {}).some(r => L.brk[r].some(t => !g.brk[r][t]));
    if (!newR.length && !newB) { g.hintText[role] = { n: g.nid++, text: '这个结论已经有了。' }; return; }
    reveal(g, [a, b].filter(id => !g.pub.includes(id)), role); intro();
    reveal(g, newR, role);
    for (const r in L.brk || {}) { if (g.seats.includes(r)) continue; logPush(g, { k: 'sys', text: roleName(r, g) + '的脸色变了。' }); breakTopics(g, r, role, L.brk[r]); }
    return;
  }
  g.wrong[role] = (g.wrong[role] || 0) + 1;
  logPush(g, { k: 'sys', who: role, text: roleName(role, g) + '把' + itemTitle(sc, a) + '和' + itemTitle(sc, b) + '放在一起，但看不出有什么联系。' });
}
/* 提示：找一个现在就能推进的地方 */
function hintFor(g, role) {
  const sc = SCRIPTS[g.sid], pub = new Set(g.pub.concat(g.own[role] || [])), ais = aiRoles(g), P = mkP(g);
  const topicOK = t => { const x = sc.topics.find(y => y.id === t); return !x || !x.when || x.when(P); };
  for (const to of ais) for (const id in sc.show[to] || {}) {
    if (id === '_' || !pub.has(id)) continue; const e = showEnt(g, to, id); if (!e) continue;
    if ((e.brk && e.brk.some(t => !g.brk[to][t])) || (e.reveal && e.reveal.some(x => !g.pub.includes(x)))) return '试试把' + itemTitle(sc, id) + '出示给' + roleName(to, g) + '。';
  }
  for (const to of ais) for (const t of Object.keys(sc.ans[to] || {})) {
    const a = pickAns(g, to, t); if (a && a.reveal && a.reveal.some(x => !g.pub.includes(x)) && topicOK(t)) return '问问' + roleName(to, g) + '：' + topicQ(sc, t);
  }
  for (const L of sc.links) if (pub.has(L.a) && pub.has(L.b) && ((L.reveal || []).some(x => !g.pub.includes(x)) || Object.keys(L.brk || {}).some(r => !g.seats.includes(r) && L.brk[r].some(t => !g.brk[r][t])))) return '试试用「🔗 指出关联」，把' + itemTitle(sc, L.a) + '和' + itemTitle(sc, L.b) + '放在一起。';
  if (g.phase === 'r2' && Object.keys(sc.clues).some(id => sc.clues[id].r === 2 && !g.taken[id] && sc.clues[id].owner !== role)) return '还有没搜的线索，先把行动点用完。';
  if ((g.own[role] || []).length) return '你手上还有没公开的线索。公开或出示出去，别人才会对它有反应。';
  return sc.hintLast || '能逼出来的都逼出来了。打开 🕒 时间线板，看看' + (sc.noMurder ? '事发' : '案发') + '那段时间里，谁的说法没有人能作证、谁的说法前后对不上。';
}

/* 第二轮：真人每搜一次，AI 轮流搜一次；结束时 AI 用完剩下的点 */
function aiSearch(g, one) {
  const sc = SCRIPTS[g.sid], ais = aiRoles(g).filter(a => (g.aiAp[a] || 0) > 0);
  for (let n = 0; n < 12 && ais.some(a => g.aiAp[a] > 0); n++) {
    const a = ais[(g.idleI++) % ais.length]; if (!(g.aiAp[a] > 0)) continue; g.aiAp[a]--; const k = g.aiAp[a];
    const s = suspicion(g, a), rank = Object.keys(s).sort((x, y) => s[y] - s[x]);
    /* 不搜自己还护着的人（roles.protects） */
    const pool = Object.keys(sc.clues).filter(id => sc.clues[id].r === 2 && !g.taken[id] && sc.clues[id].owner !== a && !(sc.clues[id].owner && protectsNow(g, a, sc.clues[id].owner)));
    if (!pool.length) return;
    /* 先搜被搜得最少的人（同样少的先搜更可疑的），让 AI 和真人一起把线索铺开，不会全挤在一两个人身上 */
    const cnt = o => Object.keys(g.taken).filter(id => sc.clues[id].owner === o).length;
    const owners = [...new Set(pool.map(id => sc.clues[id].owner || 'scene'))].sort((x, y) => cnt(x) - cnt(y) || rank.indexOf(x) - rank.indexOf(y));
    const pref = pool.filter(id => (sc.clues[id].owner || 'scene') === owners[0]), from = pref.length ? pref : pool;
    const id = from[Math.floor(rng(g.seed + g.nid * 13 + k)() * from.length)];
    g.taken[id] = a; const c = sc.clues[id];
    logPush(g, { k: 'sys', who: a, text: roleName(a, g) + (c.scene ? '深入调查了现场，' : '搜查了' + roleName(c.owner, g) + '，') + '公开了' + itemTitle(sc, id) + '。', ref: id });
    reveal(g, [id], a);
    const ent = showEnt(g, a, id); if (ent && !ent.brk && ent.say && ent.say !== '……') { logPush(g, { k: 'say', who: a, text: ent.say }); reveal(g, ent.reveal, a, 1); }
    if (one) return;
  }
}
/* 真人掉线：他的位置交给 AI，手上没公开的线索也公开 */
function seatLeft(g, seat) {
  const r = g.seats[seat]; if (!r) return;
  g.guestRole = r; g.seats[seat] = null; g.prompts = g.prompts.filter(p => p.to !== r); delete g.status[r];
  logPush(g, { k: 'sys', text: '朋友断开了，' + roleName(r, g) + '由 AI 接手。把房间码再发给他就能接回来。' });
  if (g.phase === 'intro' && !g.introStyle[r]) logPush(g, { k: 'intro', who: r, text: SCRIPTS[g.sid].roles[r].intro });
  if ((g.own[r] || []).length) { logPush(g, { k: 'sys', text: roleName(r, g) + '手上没公开的线索，AI 接手后公开了。' }); reveal(g, g.own[r].slice(), r); }
  if (humanRoles(g).length && allReady(g)) advance(g);
}
function seatBack(g, seat) { if (!g.seats[seat] && g.guestRole) { g.seats[seat] = g.guestRole; logPush(g, { k: 'sys', text: '朋友回来了，接回' + roleName(g.guestRole, g) + '。' }); } }

function enterPhase(g, id) {
  const sc = SCRIPTS[g.sid]; g.phase = id; g.pt0 = Date.now(); g.ready = {};
  if (id === 'intro') for (const r of aiRoles(g)) logPush(g, { k: 'intro', who: r, text: sc.roles[r].intro });
  if (id === 'r1') logPush(g, { k: 'sys', text: '第一轮：现场勘查开始。' + (sc.planCaption ? sc.planCaption.split(' · ')[0] + '：' : '') + '能查看的地方都标出来了。' });
  if (id === 'd1') { for (const c in sc.clues) if (sc.clues[c].r === 1 && !g.pub.includes(c)) g.pub.push(c); logPush(g, { k: 'sys', text: '第一轮讨论开始。现场线索已全部放进线索箱。' }); aiStep(g); /* 开场先有人说话，不冷场 */ }
  if (id === 'r2') {
    /* 线索多的剧本（5–6 人本第二轮常有 20 多条）多给行动点：每多 4 条多 1 点，AI 每多 8 条多 1 点 */
    const D = dif(g), n2 = Object.keys(sc.clues).filter(c => sc.clues[c].r === 2).length, more = Math.max(0, Math.round((n2 - 14) / 4));
    g.apMax = D.ap + more;
    /* 双人本：两位侦探合起来搜，每人 max(3, ⌊(第二轮线索数 − 1) / 2⌋) 点、不超过难度的 ap——两人加起来比线索少，要商量取舍；AI 嫌疑人不搜（不会互相搜身拿走线索）。
       一个人玩双人本：min(难度 ap + 3, max(4, 线索数 − 2))，也搜不完 */
    if (sc.pair && g.seats.includes('det2')) g.apMax = Math.min(D.ap, Math.max(3, Math.floor((n2 - 1) / 2)));
    else if (sc.pair) g.apMax = Math.min(D.ap + 3, Math.max(4, n2 - 2));
    for (const r of humanRoles(g)) g.ap[r] = g.apMax;
    g.aiAp = {}; for (const a of aiRoles(g)) g.aiAp[a] = sc.pair ? 0 : (g.seats.includes('det') ? 1 : D.aiAp) + Math.max(0, Math.round((n2 - 14) / 8));
    logPush(g, { k: 'sys', text: sc.pair ? (g.seats.includes('det2') ? '第二轮：搜证。两位侦探每人 ' + g.apMax + ' 点行动点，搜到的线索先在自己手里，可以公开（告诉搭档）。' : '第二轮：搜证。你有 ' + g.apMax + ' 点行动点，线索搜不完，挑着搜。')
      : '第二轮：搜身搜屋。每人 ' + g.apMax + ' 点行动点；你每查一次，AI 也轮流查一次，结束时 AI 把剩下的点用完。' });
  }
  if (id === 'r2') g.prompts = []; /* 第一轮没回答的问题不带进第二轮 */
  if (id === 'd2') { aiSearch(g); logPush(g, { k: 'sys', text: '第二轮讨论开始。把证词和线索对起来。' }); aiStep(g); }
  if (id === 'final') {
    g.prompts = [];
    if (sc.pair) { logPush(g, { k: 'sys', text: '讨论结束。两位侦探，写下你们复原的真相吧。' }); return; } /* 双人本没有投票：AI 嫌疑人不“投票” */
    logPush(g, { k: 'sys', text: '讨论结束。投票前，每个人说最后一句话。' });
    for (const a of aiRoles(g)) {
      const v = aiVote(g, a), why = voteReasons(g, v).map(x => itemTitle(sc, x));
      let t = '我投' + roleName(v, g) + '。' + (why.length ? '因为' + why.join('，还有') + '。' : '说不上为什么，就是觉得不对劲。');
      if (g.seats.includes(v) && g.introStyle[v] === 'strong') t += '而且你一上来就那么冲，反倒让人起疑。';
      if (g.seats.includes(v) && g.introStyle[v] === 'mislead') t += '你一开场就把话头往别人身上引，我记着呢。';
      logPush(g, { k: 'final', who: a, to: v, text: t });
    }
  }
  if (id === 'reveal') finalize(g);
}
function finalize(g) {
  const sc = SCRIPTS[g.sid], q0 = sc.questions[0], D = dif(g);
  if (!sc.pair) for (const a of aiRoles(g)) g.votes[a] = aiVote(g, a);
  for (const h of humanRoles(g)) { const ans = g.answers[h] || []; g.votes[h] = ans[0] != null ? q0.roles[ans[0]] : null; }
  if (g.seats.includes('det')) g.verdict = g.votes.det;
  else {
    const n = {}; for (const r in g.votes) if (g.votes[r]) n[g.votes[r]] = (n[g.votes[r]] || 0) + 1;
    const top = Object.keys(n).sort((a, b) => n[b] - n[a]);
    g.verdict = top.length && (top.length === 1 || n[top[0]] > n[top[1]]) ? top[0] : null;
  }
  g.score = {};
  for (const h of humanRoles(g)) {
    const ans = g.answers[h] || [], right = sc.questions.map((q, i) => ans[i] === q.a);
    /* 凶手不能指认自己：他的指认题按“有没有逃脱”算 */
    if (h === sc.killer) right[0] = g.verdict !== sc.killer;
    let s = (right[0] ? 50 : 0) + right.slice(1).filter(Boolean).length * 50 / (sc.questions.length - 1);
    let side = null; if (sc.sides[h]) { side = !!sc.sides[h](g, h); if (side) s += 10; }
    const pen = (g.hints[h] || 0) * D.hintCost + (g.wrong[h] || 0) * 2, adj = Math.round(s) - pen;
    g.score[h] = { s: Math.round(s), right, side, pen, rate: adj >= 95 ? 'S' : adj >= 80 ? 'A' : adj >= 60 ? 'B' : 'C' };
  }
  g.missed = {
    clues: Object.keys(sc.clues).filter(id => !g.pub.includes(id)),
    deduce: Object.keys(sc.facts).filter(id => id[0] === 'd' && !g.pub.includes(id)),
    unbroken: sc.suspects.filter(r => r !== sc.killer && !g.seats.includes(r) && hiddenTruth(g, r, 'where'))
  };
}
/* 这个人在某话题还有没打开的实话：ans 里有带条件的 truth/crack 条目，它的证词没公开（或没 reveal 的条目没说过）。一开始就说实话的人不算 */
function hiddenTruth(g, r, t) {
  const sc = SCRIPTS[g.sid], list = (sc.ans[r] || {})[t] || []; if (g.brk[r] && g.brk[r][t]) return false;
  return list.some(e => e.when && (e.kind === 'truth' || e.kind === 'crack') && ((e.reveal || []).length ? e.reveal.some(x => !g.pub.includes(x)) : !g.log.some(x => x.who === r && (x.text0 || x.text) === e.say)));
}
function allReady(g) { return humanRoles(g).every(r => g.ready[r]); }
function advance(g) { const i = phaseIdx(g.phase); if (i < PHASES.length - 1) enterPhase(g, PHASES[i + 1].id); }

/* 所有改动状态的操作 */
function apply(g, a, seat) {
  const sc = SCRIPTS[g.sid], role = g.seats[seat];
  if (!role) return;
  const disc = g.phase === 'd1' || g.phase === 'd2';
  switch (a.t) {
    case 'ready':
      if (g.phase === 'answer' && !(g.answers[role])) return;
      if (g.phase === 'intro' && !g.introStyle[role]) return;
      g.ready[role] = 1; if (allReady(g)) advance(g); break;
    case 'unready': delete g.ready[role]; break;
    case 'intro': {
      const it = ((sc.intros || {})[role] || [])[a.i]; if (g.phase !== 'intro' || !it || g.introStyle[role]) return;
      g.introStyle[role] = it.style; logPush(g, { k: 'intro', who: role, text: it.say });
      for (const r in it.push || {}) g.contraAdd[r] = (g.contraAdd[r] || 0) + it.push[r];
      break;
    }
    case 'look': if (g.phase === 'r1' && sc.clues[a.id] && sc.clues[a.id].r === 1 && !g.pub.includes(a.id)) { g.pub.push(a.id); logPush(g, { k: 'sys', who: role, text: roleName(role, g) + '查看了' + itemTitle(sc, a.id) + '。', ref: a.id }); } break;
    case 'search': {
      const c = sc.clues[a.id];
      if (g.phase !== 'r2' || !c || c.r !== 2 || g.taken[a.id] || c.owner === role || !(g.ap[role] > 0)) return;
      g.taken[a.id] = role; g.ap[role]--;
      /* 现场的发现是公开的（大家都在场），只有搜别人身上/房里的线索才能先藏着 */
      if (c.scene) { logPush(g, { k: 'sys', who: role, text: roleName(role, g) + '深入调查了现场，发现了' + itemTitle(sc, a.id) + '（现场线索直接公开）。', ref: a.id }); reveal(g, [a.id], role); }
      else { g.own[role].push(a.id); logPush(g, { k: 'sys', who: role, text: roleName(role, g) + '搜查了' + roleName(c.owner, g) + '，拿到一条线索（还没公开）。' }); }
      aiSearch(g, 1); break;
    }
    case 'publish': if (g.own[role].includes(a.id)) { logPush(g, { k: 'pub', who: role, ref: a.id, text: '公开了' + itemTitle(sc, a.id) }); reveal(g, [a.id], role); } break;
    case 'ask': if (disc && a.to !== role && sc.suspects.includes(a.to)) { answer(g, role, a.to, a.topic, ownText(a.q)); g.acts++; } break;
    case 'show': if (disc && (g.pub.includes(a.id) || g.own[role].includes(a.id)) && sc.suspects.includes(a.to) && a.to !== role) { if (ownText(a.q)) logPush(g, { k: 'say', who: role, to: a.to, text: ownText(a.q), own: 1 }); showTo(g, role, a.to, a.id); g.acts++; } break;
    case 'free': { /* 自由打字但不属于任何话题：记下原话，对方只回一句不含事实的话 */
      const q = ownText(a.q); if (!disc || !q) return;
      if (a.to && sc.suspects.includes(a.to) && a.to !== role) { logPush(g, { k: 'ask', who: role, to: a.to, text: q, own: 1 }); if (g.seats.includes(a.to)) addPrompt(g, { to: a.to, from: role, topic: '_', q }); else logPush(g, { k: 'ans', who: a.to, to: role, text: rnd(g, (sc.dodge || sc.idle)[a.to]), kind: 'evade', free: 1, q }); }
      else { logPush(g, { k: 'say', who: role, text: q, own: 1, kind: a.kind || 'truth' }); if (a.react) tkReact(g, role, a.about, q); }
      g.acts++; break;
    }
    case 'confront': if (disc && sc.suspects.includes(a.to) && a.to !== role && tkConfront(g, role, a.to, a.a, a.b, ownText(a.q))) g.acts++; break;
    case 'accuse': if (disc && sc.suspects.includes(a.to) && a.to !== role && tkAccuse(g, role, a.to, ownText(a.q))) g.acts++; break;
    case 'opinion': if (disc && sc.suspects.includes(a.to) && a.to !== role && tkOpinion(g, role, a.to, ownText(a.q))) g.acts++; break;
    case 'freeText': { const q = ownText(a.text); if (!q) return; g.freeQ = g.freeQ || []; if (!disc && a.pid == null) return; g.freeQ.push({ id: g.nid++, role, text: q, pid: a.pid != null ? a.pid : null, to: a.to || null, say: !!a.say }); return; }
    case 'link': if (disc) { linkItems(g, role, a.a, a.b); g.acts++; } break;
    case 'hint': if (disc || g.phase === 'r2') { g.hints[role] = (g.hints[role] || 0) + 1; g.hintText[role] = { n: g.nid++, text: hintFor(g, role) }; } break;
    case 'say': {
      const pr = a.pid != null ? g.prompts.find(p => p.id === a.pid && p.to === role) : null;
      const topic = pr ? pr.topic : a.topic; const ent = deckFor(g, role, topic)[a.i]; if (!ent) return;
      if (topic === 'final') { if (g.phase !== 'final' || g.finalSaid[role]) return; g.finalSaid[role] = 1; humanSay(g, role, ent, null, 'final'); break; }
      if (pr) g.prompts.splice(g.prompts.indexOf(pr), 1); else if (!ent.vol || g.saidV[saidKey(role, ent)]) return;
      humanSay(g, role, ent, pr, null, a.fromFree ? ownText(a.q) : null); g.acts++; break;
    }
    case 'chat': { const t = String(a.text || '').trim().slice(0, 120); if (t && humanRoles(g).length > 1) logPush(g, { k: 'chat', who: role, text: t }); return; }
    case 'status': g.status[role] = String(a.s || '').slice(0, 20); return;
    case 'again': if (g.phase === 'reveal') { g.again[role] = 1; if (humanRoles(g).every(r => g.again[r])) g.restartReq = 1; } return;
    case 'listen': if (disc) aiStep(g); break;
    case 'answers': if (g.phase === 'answer' && Array.isArray(a.v) && a.v.length === sc.questions.length && a.v.every(x => Number.isInteger(x)) && !(sc.questions[0].roles && sc.questions[0].roles[a.v[0]] === role)) { g.answers[role] = a.v.slice(); g.ready[role] = 1; if (allReady(g)) advance(g); } break;
  }
  if (disc && OPT.autoAI && ['ask', 'show', 'say', 'link', 'confront', 'accuse', 'opinion'].includes(a.t) && g.acts % 2 === 0) aiStep(g);
}
