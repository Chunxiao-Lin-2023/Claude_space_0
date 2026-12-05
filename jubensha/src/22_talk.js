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
/* 护人者本人已经招认（where 破防）或认罪后不再护：直接用引擎的 protectsNow，规则只有一份 */
const tkProtects = (sc, by, r, g) => protectsNow(g, by, r);
/* 出示 id 给 r 的所有反应条目（show 可以写数组，编译后第一条带 list） */
const tkShowList = (sc, r, id) => { const e = id === '_' ? null : (sc.show[r] || {})[id]; return e ? (e.list || [e]) : []; };
/* 非命案本（noMurder）：界面和默认台词里的“凶手”换成 crimeWord，没写就是“真相背后的人” */
const tkCw = sc => sc.noMurder ? (sc.crimeWord || '真相背后的人') : '凶手';
/* 说“我不是 X”时的 X：剧本写了 crimeWord 就用它（“真正杀死甄有钱的人”比“凶手”准确），否则同上 */
const tkCw2 = sc => sc.crimeWord || tkCw(sc);
/* 语气：按 voice 里的关键词挑模板（话少 / 粗 / 文雅 / 江湖 / 古风），都不沾就是普通语气 */
const TK_VOICE = [
  ['short', /话少|话很少|话不多|话很短|说话很少|极少说话|寡言|简短|短句|只蹦|惜字如金|少言/],
  ['ancient', /古风|老夫|老奴|老朽|本座|在下|妾身|本官|本王|朕|老身|小女子|奴家|洒家|文言/],
  ['rough', /粗|嗓门大|冲|豪爽|老子|火药|暴躁|骂骂咧咧|俺/],
  ['jianghu', /江湖|称兄道弟|刺客|义气|道上/],
  ['refined', /文雅|儒雅|斯文|书生|书卷|学者|知识分子|温文|彬彬有礼|有礼|得体|慢条斯理|讲道理/]
];
function tkVoice(sc, r) { const v = ((sc.voice || {})[r] || (sc.roles[r] || {}).voice || '') + ''; const m = TK_VOICE.find(([, re]) => re.test(v)); return m ? m[0] : ''; }
/* 拼句时“……”前缀遇到以“……”开头的台词会叠成“…………”：并成一个 */
const tkDots = s => String(s).replace(/…{3,}/g, '……');
/* 他在这些话题上已经破防 / 说过 crack 级的改口 / 被证据逼出了实话（带 when 的 truth）：再追问没有意义，辩解也不能再用“不是我”开头 */
function tkCracked(g, r, topics) {
  const sc = SCRIPTS[g.sid], A = sc.ans[r] || {}, ts = topics || Object.keys(A);
  return ts.some(t => (g.brk[r] && g.brk[r][t]) || (A[t] || []).some(x => g.lastAns[r + ':' + t] === x.say && (x.kind === 'crack' || (x.kind === 'truth' && x.when))));
}
/* 这句证词出自哪种回答（lie / evade / truth / crack） */
function tkStmtKind(sc, r, id) { for (const t in sc.ans[r] || {}) for (const x of sc.ans[r][t]) if ((x.reveal || []).includes(id)) return x.kind; return null; }
/* 和这几条证据相关的话题：出示它能打开的话题（showTopic / show.brk） */
function tkTopicsOf(sc, r, ids) {
  const ts = new Set(); for (const id of ids) { const st = showTopicOf(sc, r, id); if (st) ts.add(st); for (const e of tkShowList(sc, r, id)) for (const t of e.brk || []) ts.add(t); }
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
  const text = tkDots((lead || '') + (again ? (rep == null ? '我刚才说过了，' : rep) + tkFirst(a.say) : a.say));
  g.lastAns[key] = a.say; if (!again) g.asked[key] = (g.asked[key] || 0) + 1;
  logPush(g, { k: 'ans', who: to, to: from, text, kind: a.kind, dyn: 1 });
  noteEvade(g, to, topic, a.kind); if (!again) reveal(g, a.reveal, to);
  return true;
}
/* 旁观的 AI 表态：谁最可疑、为什么（理由只取已公开、指向那个人的证据） */
/* press：要主动追问时，跳过已经破防/招认过的人。被自己护着的人（roles.protects）永远不当 top */
function tkView(g, viewer, press) {
  const sc = SCRIPTS[g.sid], s = suspicion(g, viewer);
  const skip = r => tkProtects(sc, viewer, r, g) || (press && tkCracked(g, r, tkTopicsOf(sc, r, voteReasons(g, r)).concat('where')));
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
/* 辩解的开头（态度句，不陈述事实）：按 voice 语气挑；凶手和无辜者各一套 */
const TK_LEAD = {
  inno: { '': ['不是我。', '你冤枉人了。', '你有证据就拿出来。'], short: ['不是我。', '不是。', '没有的事。'],
    rough: ['放屁，不是我！', '少往我身上泼脏水！', '有证据就拿出来，别瞎咬人！'], refined: ['您误会了，不是我。', '这话可不能乱说。请拿出证据。', '恕我直言，这是冤枉。'],
    jianghu: ['话可不能乱说，不是我。', '要指认我，先拿出真凭实据。', '这口锅我不背。'], ancient: ['此事并非我所为。', '空口无凭，还请拿出证据。', '冤枉，不是我。'] },
  killer: { '': ['凭什么是我？', '你有证据吗？别血口喷人。', '我没做过，你们别想冤枉我。'], short: ['凭什么？', '证据呢？', '不是我。'],
    rough: ['凭什么是我？别血口喷人！', '你再胡说一句试试！', '少来这套，证据呢？'], refined: ['这话从何说起？请拿出证据。', '我不明白您为什么认定是我。', '这未免太武断了。'],
    jianghu: ['朋友，话说出口可就收不回了。', '要指认我，拿真凭实据来。', '这顶帽子我可不戴。'], ancient: ['此话从何说起？', '空口无凭，休要血口喷人。', '你凭什么认定是我？'] }
};
/* 无辜者被拿“确实是他的事”的证据追问：不再说“你冤枉人了”，只否认自己是 crimeWord。
   admit = 相关话题他已经认了（破防 / crack / 被逼出的实话）：认下那件事；
   touch = 出示这条会让他破防，但他还没交代：不否认、也不细说（“有我的难处”）；
   found = 只是从他那儿搜出来的私有线索（可能是别人栽的）：只认“是从我这儿找到的” */
const TK_OWN = {
  admit: { '': (x, c) => x + '——这件事我不否认。可我不是' + c + '。', short: x => x + '，我认。可不是我。',
    rough: (x, c) => x + '那档子事，我认！可想把' + c + '的帽子扣我头上，没门！', refined: (x, c) => '关于' + x + '，我不否认。但这并不能说明我就是' + c + '。',
    jianghu: (x, c) => x + '的事，我认。可一码归一码，我不是' + c + '。', ancient: (x, c) => x + '之事，我不否认。但我并非' + c + '。' },
  touch: { '': (x, c) => x + '……这事我有我的难处，回头再说。可我不是' + c + '。', short: x => x + '……先不说。可不是我。',
    rough: (x, c) => x + '那事我自有说法，轮不到你逼！反正我不是' + c + '！', refined: (x, c) => x + '一事，我有不便之处，容后再谈。但我不是' + c + '。',
    jianghu: (x, c) => x + '的事，我有我的难处，改天再说。但我不是' + c + '。', ancient: (x, c) => x + '之事，另有隐情，容后再禀。但我并非' + c + '。' },
  found: { '': (x, c) => x + '是从我那儿找出来的，这我不赖。可这不等于我是' + c + '。', short: x => x + '是我的。别的，不是我。',
    rough: (x, c) => x + '是在我那儿翻出来的，那又怎样？凭这个就说我是' + c + '？', refined: (x, c) => x + '确实是在我这里找到的，这我承认。但仅凭这一点，说明不了我是' + c + '。',
    jianghu: (x, c) => x + '是从我这儿搜出来的，我不赖账。可凭这个就说我是' + c + '，不够。', ancient: (x, c) => x + '确是从我处搜出，我不抵赖。但我并非' + c + '。' }
};
/* 拿来追问他的证据里“确实是他的事”的那条：相关话题他已经认了（admit）> 出示会让他破防（touch）> 他名下的私有线索（found） */
function tkOwnDeed(g, to, ids) {
  const sc = SCRIPTS[g.sid];
  for (const id of ids || []) {
    if (!g.pub.includes(id)) continue;
    if (tkCracked(g, to, tkTopicsOf(sc, to, [id]))) return { id, how: 'admit' };
  }
  for (const id of ids || []) if (g.pub.includes(id) && ((showEnt(g, to, id) || {}).brk || []).length) return { id, how: 'touch' };
  const id = (ids || []).find(x => g.pub.includes(x) && sc.clues[x] && sc.clues[x].owner === to);
  return id ? { id, how: 'found' } : null;
}
/* 被质疑/指认的人辩解。ids：追问时摆出来的证据（AI 互相追问时传；玩家指认时没有） */
function tkDefend(g, to, from, ids) {
  const sc = SCRIPTS[g.sid], k = to === sc.killer, vc = tkVoice(sc, to);
  /* 已经招过的人不再说“不是我”：只把他认过的话再说一遍 */
  if (tkCracked(g, to, ['where']) && tkAnswer(g, to, from, 'where', k ? '……该说的我都说了：' : '我该说的都说了：', '')) return;
  /* 无辜者只用态度句（“我跟这事没关系”对下过手的无辜者是假话） */
  /* 这次要说的就是 crack 级的改口：不配嘴硬的开头 */
  const nx = pickAns(g, to, 'where');
  if (nx && nx.busted && tkAnswer(g, to, from, 'where', '')) return; /* 谎话已被戳穿（引擎给的“记错了”）：不再嘴硬 */
  if (nx && nx.kind === 'crack' && g.lastAns[to + ':where'] !== nx.say && tkAnswer(g, to, from, 'where', '……')) return;
  const L = TK_LEAD[k ? 'killer' : 'inno'];
  let lead = rnd(g, L[vc] || L['']);
  /* 无辜者被拿他确实做过的事追问：认下那件事、只否认是 crimeWord（不再说“你冤枉人了”） */
  const own = !k && tkOwnDeed(g, to, ids);
  if (own) { const T = TK_OWN[own.how]; lead = (T[vc] || T[''])(tkTitle(sc, own.id), tkCw2(sc)); }
  if (!tkAnswer(g, to, from, 'where', lead)) logPush(g, { k: 'ans', who: to, to: from, text: lead, kind: k ? 'lie' : 'evade', dyn: 1 });
}
function tkBystander(g, to, from) {
  const sc = SCRIPTS[g.sid], cand = aiRoles(g).filter(r => r !== to && r !== from); if (!cand.length) return;
  const by = cand[(g.idleI++) % cand.length], v = tkView(g, by);
  let text;
  if (tkProtects(sc, by, to, g)) text = rnd(g, ['别逮着' + tkName(sc, to) + '一个人问，证据呢？', '光凭这些就说是' + tkName(sc, to) + '？我不信。']);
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
  if (g.seats.includes(to)) { addPrompt(g, { to, from, topic: showTopicOf(sc, to, b) || topicOfStmt(sc, to, a) || '_', q: text, clue: b }); return true; }
  const i = sc.contra.findIndex(c => c.who === to && ((c.a === a && c.b === b) || (c.a === b && c.b === a)));
  if (i >= 0) {
    /* 正好撞上剧本里的矛盾：效果和 AI 自动发现完全一样；被抓的人按剧本改口或嘴硬 */
    if (!g.contraUsed[i]) { g.contraUsed[i] = 1; g.contraAdd[to] = (g.contraAdd[to] || 0) + sc.contra[i].add; }
    g.cfHit = (g.cfHit || 0) + 1;
    /* 回到那句谎话所属的话题；只在被出示时说过的谎话（不属于任何话题）回到那条出示反应——慌乱回避，不再去答 where */
    const t = topicOfStmt(sc, to, a);
    if (!(t && tkAnswer(g, to, from, t, '……'))) {
      const se = Object.keys(sc.show[to] || {}).find(id => tkShowList(sc, to, id).some(e => (e.reveal || []).includes(a)));
      const busted = tkDots('……' + pickOf(BUSTED, to + a + (g.cfN || 0)));
      logPush(g, { k: 'ans', who: to, to: from, text: se || !t ? busted : '……（一时答不上来。）', kind: se || !t ? 'evade' : 'crack', dyn: 1 });
    }
    const by = (sc.contra[i].by || []).find(r => !g.seats.includes(r) && r !== to && r !== from);
    if (by) logPush(g, { k: 'say', who: by, text: '对，' + contraSay(sc.contra[i], by), kind: 'truth', dyn: 1 });
    return true;
  }
  if (showEnt(g, to, b)) { showTo(g, from, to, b); return true; } /* 这条证据本来就能戳到他：等于出示 */
  const k = to === sc.killer;
  logPush(g, { k: 'ans', who: to, to: from, text: rnd(g, ['这两件事扯不到一块去。', '这说明不了什么。', '你想多了，这两件事不矛盾。']) + '我说的就是：' + tkShort(sc.facts[a].text) + '。', kind: k ? 'lie' : 'truth', dyn: 1 });
  return true;
}
/* 指认：当面说他就是凶手 */
function tkAccuse(g, from, to, q) {
  const sc = SCRIPTS[g.sid];
  logPush(g, { k: 'say', who: from, to, text: tkQ(q, tkName(sc, to) + '，我看' + tkCw2(sc) + '就是你。'), own: 1, acc: 1 });
  g.accN = (g.accN || 0) + 1;
  if (g.seats.includes(to)) addPrompt(g, { to, from, topic: 'where', q: q || '你说，' + tkCw2(sc) + '是不是你？' });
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
/* 追问句按追问者的 voice 换语气：话少的只拿一条证据、一句话问完 */
function tkPressText(sc, who, top, why, said) {
  const n = tkName(sc, top), w = why.join('、'), vc = tkVoice(sc, who);
  if (vc === 'short') return n + '。' + why[0] + (said ? '。你说“' + said + '”？' : '。怎么回事？');
  if (vc === 'rough') return n + '，' + w + (said ? '——你不是说“' + said + '”吗？糊弄谁呢！' : '，你给我说清楚！');
  if (vc === 'refined') return n + '，' + w + (said ? '，和你说的“' + said + '”对不上。能解释一下吗？' : '，这一点还请你解释一下。');
  if (vc === 'jianghu') return n + '，' + w + (said ? '，你说“' + said + '”——这话站不住，给个交代吧。' : '，这事你得给大伙一个交代。');
  if (vc === 'ancient') return n + '，' + w + (said ? '，你方才说“' + said + '”，此事作何解释？' : '，此事作何解释？');
  return n + '，' + w + (said ? '，可你说“' + said + '”——你怎么解释？' : why.length > 1 ? '，这些你怎么解释？' : '，这个你怎么解释？');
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
    const text = tkPressText(sc, who, v.top, v.why, st ? tkShort(sc.facts[st].text) : null);
    logPush(g, { k: 'ask', who, to: v.top, text, dyn: 1 });
    if (g.seats.includes(v.top)) addPrompt(g, { to: v.top, from: who, topic: 'where', q: text });
    else tkDefend(g, v.top, who, v.ids);
    return true;
  }
  return false;
}
