/* 剧本杀 · 对话层（2026-12）：让玩家像真实剧本杀一样互相审问、质疑、指认，AI 之间也会互相追问。
   硬性约束（不影响主线）：
   · 这里的动作都不公开新线索、不破防。唯一的“实质效果”：
     1）对质的两条正好是剧本里的矛盾（contra）——和自动发现矛盾的效果完全一样；
     2）对质用的证据正好是剧本里给这个人的出示反应——等于出示；
     3）被指认的人第一次被逼问行踪——等于问了他 where。
   · 其余都是“说法”：被质疑的人辩解、旁人表态（只引用已公开的证据）、AI 谈自己的怀疑。
     这些句子照样交给 Claude 改写、照样过 aiCheck。 */
const tkName = (sc, r) => (sc.roles[r] || {}).name || (r === sc.victimId ? sc.victim : r);
const tkShort = s => { const t = String(s || '').replace(/^[^：]{1,12}：/, '').replace(/\s+/g, ''), m = t.match(/^.{6,30}?[。；！？]/); if (m) return m[0].slice(0, -1); const c = t.match(/^.{8,30}?[，,]/); return c ? c[0].slice(0, -1) : t.length > 30 ? t.slice(0, 28) + '…' : t; };
/* 口头引用一条证据：线索用标题；证词/推论用可选的 title，没有就按标点取第一小句（itemTitle 的 18 字截断常断在破折号上） */
const tkTitle = (sc, id) => {
  if (!sc.facts[id] || sc.clues[id]) return itemTitle(sc, id);
  if (sc.facts[id].title) return '「' + sc.facts[id].title + '」';
  const t = String(sc.facts[id].text).replace(/^[^：]{1,12}：/, '').replace(/\s+/g, ''), m = t.match(/^.{6,26}?(?=[。；！？，,—]|$)/);
  return '「' + (m ? m[0] : t.slice(0, 22) + '…') + '」';
};
/* 重复回答时取的“第一句”：跳过“行行行，我说。”“好吧。”“董怀仁？”这类没有内容的铺垫句 */
const tkFirst = s => {
  const t = String(s || '').replace(/\n+/g, '').replace(/^[…\s]+/, ''), ss = t.match(/[^。！？…]+[。！？…]*/g) || [t];
  const ok = x => { const c = x.replace(/[。！？…，,、\s]/g, ''); return !/[？?]\s*$/.test(x) && (c.length > 8 || /\d/.test(c)); };
  const f = ss.find(ok) || ss[ss.length - 1], f2 = f.replace(/^(好吧|行吧|行行行|好好好|好|行|唉|哎|嗯|算了|对|是)[，,…\s]+/, '');
  return f2.length >= 4 ? f2 : f;
};
/* 立场：roles.<r>.protects = ['<被护的人>']——他不会附和指认、不会追问被护的人 */
const tkProtects = (sc, by, r) => ((sc.roles[by] || {}).protects || []).includes(r);
/* 他在这些话题上已经破防 / 说过 crack 级的改口 / 被证据逼出了实话（带 when 的 truth）：再追问没有意义，辩解也不能再用“不是我”开头 */
function tkCracked(g, r, topics) {
  const sc = SCRIPTS[g.sid], A = sc.ans[r] || {}, ts = topics || Object.keys(A);
  return ts.some(t => (g.brk[r] && g.brk[r][t]) || (A[t] || []).some(x => g.lastAns[r + ':' + t] === x.say && (x.kind === 'crack' || (x.kind === 'truth' && x.when))));
}
/* 这句证词出自哪种回答（lie / evade / truth / crack） */
function tkStmtKind(sc, r, id) { for (const t in sc.ans[r] || {}) for (const x of sc.ans[r][t]) if ((x.reveal || []).includes(id)) return x.kind; return null; }
/* 和这几条证据相关的话题：出示它能打开的话题（showTopic / show.brk） */
function tkTopicsOf(sc, r, ids) {
  const ts = new Set(); for (const id of ids) { if (sc.showTopic[id]) ts.add(sc.showTopic[id]); const e = (sc.show[r] || {})[id]; for (const t of (e && e.brk) || []) ts.add(t); }
  return [...ts];
}
/* 追问时引用他哪句话：① 和某条证据构成剧本 contra 的那句；② 证据指向的话题里他说的话；都没有就不引用 */
function tkPressStmt(g, r, ids) {
  const sc = SCRIPTS[g.sid], st = stmtsOf(g, r);
  for (const id of ids) for (const c of sc.contra) if (c.who === r) { if (c.a === id && st.includes(c.b)) return c.b; if (c.b === id && st.includes(c.a)) return c.a; }
  const ts = new Set(tkTopicsOf(sc, r, ids));
  /* 只引用他还在瞒、还在编的话（lie / evade）；已经说了实话的那句不拿来“可你说” */
  return st.filter(id => ts.has(topicOfStmt(sc, r, id)) && ['lie', 'evade'].includes(tkStmtKind(sc, r, id))).slice(-1)[0] || null;
}
/* 某人已公开的话（证词文本以“名字：”开头） */
function stmtsOf(g, r) { const sc = SCRIPTS[g.sid], p = tkName(sc, r) + '：'; return g.pub.filter(id => sc.facts[id] && id[0] !== 'd' && sc.facts[id].text.startsWith(p)); }
/* 这句证词是他回答哪个话题时说出来的 */
function topicOfStmt(sc, r, id) { for (const t in sc.ans[r] || {}) if (sc.ans[r][t].some(x => (x.reveal || []).includes(id))) return t; return null; }
/* AI 角色说出某话题的回答：第一次说就正常公开（等于被问到了），说过了就简短重复 */
function tkAnswer(g, to, from, topic, lead, rep) {
  const sc = SCRIPTS[g.sid], a = pickAns(g, to, topic), key = to + ':' + topic;
  if (!a) return false;
  const again = g.lastAns[key] === a.say;
  const text = (lead || '') + (again ? (rep == null ? '我刚才说过了，' : rep) + tkFirst(a.say) : a.say);
  g.lastAns[key] = a.say; if (!again) g.asked[key] = (g.asked[key] || 0) + 1;
  logPush(g, { k: 'ans', who: to, to: from, text, kind: a.kind, dyn: 1 });
  noteEvade(g, to, topic, a.kind); if (!again) reveal(g, a.reveal, to);
  return true;
}
/* 旁观的 AI 表态：谁最可疑、为什么（理由只取已公开、指向那个人的证据） */
/* press：要主动追问时，跳过已经破防/招认过的人。被自己护着的人（roles.protects）永远不当 top */
function tkView(g, viewer, press) {
  const sc = SCRIPTS[g.sid], s = suspicion(g, viewer);
  const skip = r => tkProtects(sc, viewer, r) || (press && tkCracked(g, r, tkTopicsOf(sc, r, voteReasons(g, r)).concat('where')));
  let top = null; for (const r in s) if (!skip(r) && (top == null || s[r] > s[top])) top = r;
  const F = sc.talk.find(t => t.diff === 'frame' && t.push), ft = F && Object.keys(F.push)[0];
  /* 凶手把矛头引向嫁祸对象：只在会嫁祸的难度（困难）；理由照样只取已公开的 */
  if (viewer === sc.killer && ft && ft !== viewer && g.phase === 'd2' && dif(g).frame && !skip(ft)) top = ft;
  const ids = top ? voteReasons(g, top) : [];
  return { top, score: top ? s[top] : 0, why: ids.map(id => tkTitle(sc, id)), ids };
}
function tkOpinionText(g, viewer, v) {
  const sc = SCRIPTS[g.sid];
  if (!v.top || v.score < 1 || !v.why.length) return rnd(g, ['现在下结论还太早，证据太少了。', '我心里还没底，再听听大家怎么说。', '说不好。每个人都有说不清的地方。']);
  return '要我说，' + tkName(sc, v.top) + '最可疑：' + v.why.join('、') + (v.why.length > 1 ? '，都指向这个人。' : '，这条证据指向这个人。');
}
/* 被质疑/指认的人辩解 */
function tkDefend(g, to, from) {
  const sc = SCRIPTS[g.sid], k = to === sc.killer;
  /* 已经招过的人不再说“不是我”：只把他认过的话再说一遍 */
  if (tkCracked(g, to, ['where']) && tkAnswer(g, to, from, 'where', k ? '……该说的我都说了：' : '我该说的都说了：', '')) return;
  /* 无辜者只用态度句（“我跟这事没关系”对下过手的无辜者是假话） */
  /* 这次要说的就是 crack 级的改口：不配嘴硬的开头 */
  const nx = pickAns(g, to, 'where');
  if (nx && nx.busted && tkAnswer(g, to, from, 'where', '')) return; /* 谎话已被戳穿（引擎给的“记错了”）：不再嘴硬 */
  if (nx && nx.kind === 'crack' && g.lastAns[to + ':where'] !== nx.say && tkAnswer(g, to, from, 'where', '……')) return;
  const lead = k ? rnd(g, ['凭什么是我？', '你有证据吗？别血口喷人。', '我没做过，你们别想冤枉我。']) : rnd(g, ['不是我。', '你冤枉人了。', '你有证据就拿出来。']);
  if (!tkAnswer(g, to, from, 'where', lead)) logPush(g, { k: 'ans', who: to, to: from, text: lead, kind: k ? 'lie' : 'evade', dyn: 1 });
}
function tkBystander(g, to, from) {
  const sc = SCRIPTS[g.sid], cand = aiRoles(g).filter(r => r !== to && r !== from); if (!cand.length) return;
  const by = cand[(g.idleI++) % cand.length], v = tkView(g, by);
  let text;
  if (tkProtects(sc, by, to)) text = rnd(g, ['别逮着' + tkName(sc, to) + '一个人问，证据呢？', '光凭这些就说是' + tkName(sc, to) + '？我不信。']);
  else if (v.top === to && v.score >= 1 && v.why.length) text = '我也觉得' + tkName(sc, to) + '有问题：' + v.why.join('、') + '，这些到现在都没说清楚。';
  else if (v.top && v.score >= 1 && v.why.length) text = '我看未必。要说可疑，' + tkName(sc, v.top) + '更说不清：' + v.why.join('、') + '。';
  else text = rnd(g, ['先别急着下结论，证据还不够。', '光凭感觉可不行，得有证据。']);
  logPush(g, { k: 'say', who: by, text, kind: by === sc.killer ? 'lie' : 'truth', dyn: 1 });
}
const tkQ = (q, d) => q || d;
/* 质疑：拿他说过的一句话（a）和一条证据（b）对质 */
function tkConfront(g, from, to, a, b, q) {
  const sc = SCRIPTS[g.sid];
  if (!sc.facts[a] || !g.pub.includes(a) || !(g.pub.includes(b) || (g.own[from] || []).includes(b)) || a === b) return false;
  if (!g.pub.includes(b)) reveal(g, [b], from);
  const text = tkQ(q, '你说“' + tkShort(sc.facts[a].text) + '”，可' + itemTitle(sc, b) + '摆在这儿——这怎么解释？');
  logPush(g, { k: 'ask', who: from, to, text, own: 1, cf: [a, b] });
  g.cfN = (g.cfN || 0) + 1;
  if (g.seats.includes(to)) { addPrompt(g, { to, from, topic: sc.showTopic[b] || topicOfStmt(sc, to, a) || '_', q: text, clue: b }); return true; }
  const i = sc.contra.findIndex(c => c.who === to && ((c.a === a && c.b === b) || (c.a === b && c.b === a)));
  if (i >= 0) {
    /* 正好撞上剧本里的矛盾：效果和 AI 自动发现完全一样；被抓的人按剧本改口或嘴硬 */
    if (!g.contraUsed[i]) { g.contraUsed[i] = 1; g.contraAdd[to] = (g.contraAdd[to] || 0) + sc.contra[i].add; }
    g.cfHit = (g.cfHit || 0) + 1;
    const t = topicOfStmt(sc, to, a) || 'where';
    if (!tkAnswer(g, to, from, t, '……')) logPush(g, { k: 'ans', who: to, to: from, text: '……（一时答不上来。）', kind: 'crack', dyn: 1 });
    const by = (sc.contra[i].by || []).find(r => !g.seats.includes(r) && r !== to && r !== from);
    if (by) logPush(g, { k: 'say', who: by, text: '对，' + sc.contra[i].say, kind: 'truth', dyn: 1 });
    return true;
  }
  const ent = (sc.show[to] || {})[b];
  if (ent && (!ent.when || ent.when(mkP(g, to)))) { showTo(g, from, to, b); return true; } /* 这条证据本来就能戳到他：等于出示 */
  const k = to === sc.killer;
  logPush(g, { k: 'ans', who: to, to: from, text: rnd(g, ['这两件事扯不到一块去。', '这说明不了什么。', '你想多了，这两件事不矛盾。']) + '我说的就是：' + tkShort(sc.facts[a].text) + '。', kind: k ? 'lie' : 'truth', dyn: 1 });
  return true;
}
/* 指认：当面说他就是凶手 */
function tkAccuse(g, from, to, q) {
  const sc = SCRIPTS[g.sid];
  logPush(g, { k: 'say', who: from, to, text: tkQ(q, tkName(sc, to) + '，我看' + (sc.crimeWord || '凶手') + '就是你。'), own: 1, acc: 1 });
  g.accN = (g.accN || 0) + 1;
  if (g.seats.includes(to)) addPrompt(g, { to, from, topic: 'where', q: q || '你说，凶手是不是你？' });
  else tkDefend(g, to, from);
  tkBystander(g, to, from);
  return true;
}
/* 问看法：“你觉得谁最可疑？” */
function tkOpinion(g, from, to, q) {
  const sc = SCRIPTS[g.sid];
  logPush(g, { k: 'ask', who: from, to, text: tkQ(q, '你觉得谁最可疑？'), own: 1 });
  if (g.seats.includes(to)) { addPrompt(g, { to, from, topic: '_', q: q || '你觉得谁最可疑？' }); return true; }
  logPush(g, { k: 'ans', who: to, to: from, text: tkOpinionText(g, to, tkView(g, to)), kind: to === sc.killer ? 'lie' : 'truth', dyn: 1 });
  return true;
}
/* 玩家对大家说了一段推理：被点名的人辩解；没点名就有人接话 */
function tkReact(g, from, about, q) {
  const sc = SCRIPTS[g.sid], ph = g.phase;
  g.reactN = g.reactN || {}; if ((g.reactN[ph] || 0) >= 8 || String(q || '').length < 6) return;
  g.reactN[ph] = (g.reactN[ph] || 0) + 1;
  if (about && sc.suspects.includes(about) && about !== from && !g.seats.includes(about)) { tkDefend(g, about, from); return; }
  const cand = aiRoles(g).filter(r => r !== from); if (!cand.length) return;
  const by = cand[(g.idleI++) % cand.length], v = tkView(g, by);
  logPush(g, { k: 'say', who: by, text: rnd(g, ['有点道理。', '嗯……', '这么说也说得通。', '我不太同意。']) + tkOpinionText(g, by, v), kind: by === sc.killer ? 'lie' : 'truth', dyn: 1 });
}
function tkCanPress(g) {
  const ph = g.phase, P = g.press || {};
  return aiRoles(g).some(who => { if (P[ph + ':' + who]) return false; const v = tkView(g, who, 1); return v.top && v.score >= 2 && v.why.length && !P[ph + '>' + v.top] && !(g.seats.includes(v.top) && promptFor(g, v.top)); });
}
/* AI 之间的追问：剧本台词说完后，每个 AI 每轮最多主动质问一次自己最怀疑的人 */
function tkAiPress(g) {
  const sc = SCRIPTS[g.sid], ph = g.phase; g.press = g.press || {};
  for (const who of aiRoles(g)) {
    const key = ph + ':' + who; if (g.press[key]) continue;
    const v = tkView(g, who, 1); if (!v.top || v.score < 2 || !v.why.length) continue;
    if (g.seats.includes(v.top) && promptFor(g, v.top)) continue;
    if (g.press[ph + '>' + v.top]) { g.press[key] = 1; continue; } /* 同一个人一轮只被追问一次，不排队围攻 */
    g.press[key] = 1; g.press[ph + '>' + v.top] = 1;
    /* 只引用和证据相关的那句话（剧本 contra 优先）；没有就直接拿证据问 */
    const st = tkPressStmt(g, v.top, v.ids);
    const text = tkName(sc, v.top) + '，' + v.why.join('、') + (st ? '，可你说“' + tkShort(sc.facts[st].text) + '”——你怎么解释？' : v.why.length > 1 ? '，这些你怎么解释？' : '，这个你怎么解释？');
    logPush(g, { k: 'ask', who, to: v.top, text, dyn: 1 });
    if (g.seats.includes(v.top)) addPrompt(g, { to: v.top, from: who, topic: 'where', q: text });
    else tkDefend(g, v.top, who);
    return true;
  }
  return false;
}
