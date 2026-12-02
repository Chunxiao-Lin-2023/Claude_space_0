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
/* 某人已公开的话（证词文本以“名字：”开头） */
function stmtsOf(g, r) { const sc = SCRIPTS[g.sid], p = tkName(sc, r) + '：'; return g.pub.filter(id => sc.facts[id] && id[0] !== 'd' && sc.facts[id].text.startsWith(p)); }
/* 这句证词是他回答哪个话题时说出来的 */
function topicOfStmt(sc, r, id) { for (const t in sc.ans[r] || {}) if (sc.ans[r][t].some(x => (x.reveal || []).includes(id))) return t; return null; }
/* AI 角色说出某话题的回答：第一次说就正常公开（等于被问到了），说过了就简短重复 */
function tkAnswer(g, to, from, topic, lead) {
  const sc = SCRIPTS[g.sid], a = pickAns(g, to, topic), key = to + ':' + topic;
  if (!a) return false;
  const again = g.lastAns[key] === a.say;
  const text = (lead || '') + (again ? '我刚才说过了，' + firstSentence(String(a.say).replace(/^[…\s]+/, '')) : a.say);
  g.lastAns[key] = a.say; if (!again) g.asked[key] = (g.asked[key] || 0) + 1;
  logPush(g, { k: 'ans', who: to, to: from, text, kind: a.kind, dyn: 1 });
  noteEvade(g, to, topic, a.kind); if (!again) reveal(g, a.reveal, to);
  return true;
}
/* 旁观的 AI 表态：谁最可疑、为什么（理由只取已公开、指向那个人的证据） */
function tkView(g, viewer) {
  const sc = SCRIPTS[g.sid], s = suspicion(g, viewer);
  let top = null; for (const r in s) if (top == null || s[r] > s[top]) top = r;
  const F = sc.talk.find(t => t.diff === 'frame' && t.push), ft = F && Object.keys(F.push)[0];
  if (viewer === sc.killer && ft && ft !== viewer && g.phase === 'd2') top = ft; /* 凶手把矛头引向嫁祸对象（理由照样只取已公开的） */
  const why = top ? voteReasons(g, top).map(id => itemTitle(sc, id)) : [];
  return { top, score: top ? s[top] : 0, why };
}
function tkOpinionText(g, viewer, v) {
  const sc = SCRIPTS[g.sid];
  if (!v.top || v.score < 1 || !v.why.length) return rnd(g, ['现在下结论还太早，证据太少了。', '我心里还没底，再听听大家怎么说。', '说不好。每个人都有说不清的地方。']);
  return '要我说，' + tkName(sc, v.top) + '最可疑：' + v.why.join('、') + (v.why.length > 1 ? '，都指向这个人。' : '，这条证据指向这个人。');
}
/* 被质疑/指认的人辩解 */
function tkDefend(g, to, from) {
  const sc = SCRIPTS[g.sid], k = to === sc.killer;
  const lead = k ? rnd(g, ['凭什么是我？', '你有证据吗？别血口喷人。', '我没做过，你们别想冤枉我。']) : rnd(g, ['不是我。', '你冤枉人了。', '我跟这事没关系。']);
  if (!tkAnswer(g, to, from, 'where', lead)) logPush(g, { k: 'ans', who: to, to: from, text: lead, kind: k ? 'lie' : 'evade', dyn: 1 });
}
function tkBystander(g, to, from) {
  const sc = SCRIPTS[g.sid], cand = aiRoles(g).filter(r => r !== to && r !== from); if (!cand.length) return;
  const by = cand[(g.idleI++) % cand.length], v = tkView(g, by);
  let text;
  if (v.top === to && v.score >= 1 && v.why.length) text = '我也觉得' + tkName(sc, to) + '有问题：' + v.why.join('、') + '，这些到现在都没说清楚。';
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
  return aiRoles(g).some(who => { if (P[ph + ':' + who]) return false; const v = tkView(g, who); return v.top && v.score >= 2 && v.why.length && !P[ph + '>' + v.top] && !(g.seats.includes(v.top) && promptFor(g, v.top)); });
}
/* AI 之间的追问：剧本台词说完后，每个 AI 每轮最多主动质问一次自己最怀疑的人 */
function tkAiPress(g) {
  const sc = SCRIPTS[g.sid], ph = g.phase; g.press = g.press || {};
  for (const who of aiRoles(g)) {
    const key = ph + ':' + who; if (g.press[key]) continue;
    const v = tkView(g, who); if (!v.top || v.score < 2 || !v.why.length) continue;
    if (g.seats.includes(v.top) && promptFor(g, v.top)) continue;
    if (g.press[ph + '>' + v.top]) { g.press[key] = 1; continue; } /* 同一个人一轮只被追问一次，不排队围攻 */
    g.press[key] = 1; g.press[ph + '>' + v.top] = 1;
    const st = stmtsOf(g, v.top).slice(-1)[0];
    const text = tkName(sc, v.top) + '，' + v.why.join('、') + (st ? '，可你说“' + tkShort(sc.facts[st].text) + '”' : '') + '——你怎么解释？';
    logPush(g, { k: 'ask', who, to: v.top, text, dyn: 1 });
    if (g.seats.includes(v.top)) addPrompt(g, { to: v.top, from: who, topic: 'where', q: text });
    else tkDefend(g, v.top, who);
    return true;
  }
  return false;
}
